#!/usr/bin/env python3
"""Tests for positions.py. Run: python3 scripts/seo/test_positions.py  (no network, temporary files only)"""
import io
import json
import os
import sys
import tempfile
import unittest
from contextlib import redirect_stdout

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import positions  # noqa: E402


def organic(rank, domain, url="https://x/"):
    return {"type": "organic", "rank_group": rank, "domain": domain, "url": url}


class SameSite(unittest.TestCase):
    def test_site_and_subdomains_match(self):
        for d in ("lanbilder.se", "www.lanbilder.se", "WWW.Lanbilder.SE", "lanbilder.se."):
            self.assertTrue(positions.same_site(d, "lanbilder.se"), d)

    def test_look_alikes_and_empty_do_not_match(self):
        # "notlanbilder.se" ends with the site's name but is another site.
        for d in ("notlanbilder.se", "lanbilder.se.evil.com", "lanbilder.com", "", None):
            self.assertFalse(positions.same_site(d, "lanbilder.se"), d)


class Row(unittest.TestCase):
    def test_best_position_page_top3_and_blocks(self):
        result = {
            "keyword": "heavenhack",
            "item_types": ["organic", "images", "ai_overview"],
            "items": [
                {"type": "ai_overview", "rank_group": 1, "domain": "lanbilder.se"},  # not an organic result
                organic(3, "c.se"),
                organic(2, "www.lanbilder.se", "https://www.lanbilder.se/heavenhack/"),
                organic(1, "www.a.se"),
                organic(4, "lanbilder.se", "https://lanbilder.se/"),
            ],
        }
        r = positions.row(result, "lanbilder.se")
        self.assertEqual(r["position"], 2)  # the best of our two, and the AI block does not count
        self.assertEqual(r["page"], "https://www.lanbilder.se/heavenhack/")
        self.assertEqual(r["top3"], "a.se, lanbilder.se, c.se")
        self.assertEqual(r["blocks"], "ai_overview,images")
        self.assertEqual(r["results"], 4)

    def test_not_found_gives_empty_position(self):
        r = positions.row({"keyword": "retro", "items": [organic(1, "retrobar.se")]}, "lanbilder.se")
        self.assertEqual((r["position"], r["page"]), ("", ""))

    def test_empty_answer_does_not_crash(self):
        # Bad path: Google returned nothing, or the fields are missing or null.
        for result in ({}, {"keyword": "x", "items": None, "item_types": None}):
            r = positions.row(result, "lanbilder.se")
            self.assertEqual((r["position"], r["top3"], r["results"]), ("", "", 0))

    def test_item_without_rank_is_not_a_position(self):
        # An organic item with no rank used to sort first and be reported as our
        # position. It cannot be placed, so it is left out.
        items = [{"type": "organic", "domain": "lanbilder.se"}, organic(2, "lanbilder.se", "https://lanbilder.se/")]
        r = positions.row({"items": items}, "lanbilder.se")
        self.assertEqual((r["position"], r["results"]), (2, 1))

    def test_odd_items_and_fields_do_not_crash(self):
        # Bad path: every field of a saved answer can be null or of another type.
        result = {
            "keyword": "x",
            "item_types": [None, "images", 7],
            "items": [None, "text", organic("2", "a.se"), organic(1, 123), organic(3, "WWW.Foo.se", None)],
        }
        r = positions.row(result, "lanbilder.se")
        self.assertEqual(r["top3"], "123, foo.se")  # the string rank "2" is not a rank
        self.assertEqual(r["blocks"], "images")

    def test_fields_of_the_wrong_type_and_booleans(self):
        # "items": 5 is not a list, and true is not a rank although Python counts it as 1.
        for result in ({"items": 5, "item_types": 7}, {"items": [organic(True, "lanbilder.se")]}):
            r = positions.row(result, "lanbilder.se")
            self.assertEqual((r["position"], r["results"], r["blocks"]), ("", 0, ""))

    def test_same_site_ignores_case_of_the_site_and_empty_values(self):
        self.assertTrue(positions.same_site("lanbilder.se", "Lanbilder.SE"))
        self.assertFalse(positions.same_site(None, ""))
        self.assertFalse(positions.same_site(123, "lanbilder.se"))


class Files(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.raw = os.path.join(self.tmp.name, "raw")
        os.makedirs(self.raw)
        self.vol = os.path.join(self.tmp.name, "vol.json")
        self.out = os.path.join(self.tmp.name, "out.tsv")
        self.save(self.vol, {"tasks": [{"result": [
            {"keyword": "lan", "search_volume": 5400},
            {"keyword": "heavenhack", "search_volume": 10},
            {"keyword": "odd", "search_volume": None},
        ]}]})
        for name, kw, items in (
            ("1", "heavenhack", [organic(1, "lanbilder.se", "https://lanbilder.se/heavenhack/")]),
            ("2", "lan", [organic(1, "sv.wikipedia.org")]),
            ("3", "odd", []),
            ("4", "brand", [organic(1, "example.org")]),  # not in the volume file
        ):
            self.save(os.path.join(self.raw, name + ".json"),
                      {"tasks": [{"result": [{"keyword": kw, "items": items}]}]})

    def save(self, path, data):
        with open(path, "w") as f:
            json.dump(data, f)

    def test_volumes_null_counts_as_zero_and_no_tasks_is_empty(self):
        self.assertEqual(positions.volumes(self.vol), {"lan": 5400, "heavenhack": 10, "odd": 0})
        self.save(self.vol, {"tasks": None})
        self.assertEqual(positions.volumes(self.vol), {})

    def test_build_sorts_by_volume_then_term(self):
        rows = positions.build(self.vol, self.raw)
        self.assertEqual([r["term"] for r in rows], ["lan", "heavenhack", "brand", "odd"])
        self.assertEqual(rows[1]["position"], 1)

    def test_build_skips_answers_without_results(self):
        self.save(os.path.join(self.raw, "5.json"), {"tasks": [{"result": None}]})
        self.save(os.path.join(self.raw, "6.json"), {"tasks": None})
        self.assertEqual(len(positions.build(self.vol, self.raw)), 4)

    def test_main_writes_the_table_and_counts(self):
        out = io.StringIO()
        with redirect_stdout(out):
            positions.main([self.vol, self.raw, self.out])
        with open(self.out) as f:
            lines = f.read().splitlines()
        self.assertEqual(lines[0].split("\t"), positions.COLUMNS)
        self.assertEqual(lines[2].split("\t")[:4], ["heavenhack", "10", "1", "https://lanbilder.se/heavenhack/"])
        self.assertIn("4 terms, lanbilder.se found for 1", out.getvalue())

    def test_tab_and_line_break_in_a_term_stay_in_one_cell(self):
        # A tab or line break inside a value would split the row and shift the columns.
        self.save(os.path.join(self.raw, "8.json"),
                  {"tasks": [{"result": [{"keyword": "a\tx\ny", "items": []}]}]})
        with redirect_stdout(io.StringIO()):
            positions.main([self.vol, self.raw, self.out])
        with open(self.out) as f:
            lines = f.read().splitlines()
        self.assertEqual(len(lines), 6)  # header and five terms, no split row
        self.assertTrue(all(len(l.split("\t")) == len(positions.COLUMNS) for l in lines))
        self.assertIn("a x y", [l.split("\t")[0] for l in lines])

    def test_a_term_saved_twice_gives_one_row_with_the_fuller_answer(self):
        # "0.json" sorts first and is empty; the answer that has results must win.
        self.save(os.path.join(self.raw, "0.json"),
                  {"tasks": [{"result": [{"keyword": "heavenhack", "items": []}]}]})
        rows = [r for r in positions.build(self.vol, self.raw) if r["term"] == "heavenhack"]
        self.assertEqual([(r["position"], r["volume"]) for r in rows], [(1, 10)])

    def test_results_without_a_term_or_with_odd_shapes_are_skipped(self):
        for n, answer in enumerate(({"tasks": 7}, {"tasks": [{"result": 5}]},
                                    {"tasks": [{"result": [{"keyword": 123, "items": []}, {"items": []}]}]})):
            self.save(os.path.join(self.raw, f"odd{n}.json"), answer)
        self.assertEqual(len(positions.build(self.vol, self.raw)), 4)

    def test_folder_name_with_brackets_is_a_name_not_a_pattern(self):
        raw = os.path.join(self.tmp.name, "r[1]")
        os.makedirs(raw)
        self.save(os.path.join(raw, "1.json"), {"tasks": [{"result": [{"keyword": "lan", "items": []}]}]})
        self.assertEqual(len(positions.build(self.vol, raw)), 1)

    def test_main_refuses_an_input_under_another_name(self):
        hard = os.path.join(self.tmp.name, "hard.tsv")
        os.link(self.vol, hard)  # the same file, so writing it would empty the volume file
        soft = os.path.join(self.tmp.name, "soft.tsv")
        os.symlink(os.path.join(self.raw, "new.json"), soft)  # would create an "answer" in RAWDIR
        for out in (hard, soft):
            with self.assertRaises(SystemExit) as e:
                positions.main([self.vol, self.raw, out])
            self.assertIn("refused", str(e.exception))
        with open(self.vol) as f:
            self.assertIn("tasks", json.load(f))

    def test_true_is_not_a_search_volume(self):
        self.save(self.vol, {"tasks": [{"result": [{"keyword": "lan", "search_volume": True}]}]})
        self.assertEqual(positions.volumes(self.vol), {"lan": 0})

    def test_answers_of_another_shape_are_skipped(self):
        self.save(os.path.join(self.raw, "10.json"), [])
        self.save(os.path.join(self.raw, "11.json"), {"tasks": [None, {"result": [None, 5]}]})
        self.assertEqual(len(positions.build(self.vol, self.raw)), 4)

    def test_volume_as_text_or_without_keyword_counts_as_zero_or_is_skipped(self):
        self.save(self.vol, {"tasks": [{"result": [{"keyword": "lan", "search_volume": "50"}, {"search_volume": 9}]}]})
        self.assertEqual(positions.volumes(self.vol), {"lan": 0})

    def test_main_refuses_to_overwrite_an_input(self):
        for out in (self.vol, os.path.join(self.raw, "1.json"), os.path.join(self.raw, "new.json")):
            with self.assertRaises(SystemExit) as e:
                positions.main([self.vol, self.raw, out])
            self.assertIn("refused", str(e.exception))
        with open(self.vol) as f:
            self.assertIn("tasks", json.load(f))  # the volume file is untouched

    def test_main_stops_with_a_message_for_expected_faults(self):
        cases = {
            "no folder": [self.vol, os.path.join(self.tmp.name, "nope"), self.out],
            "stopped": [os.path.join(self.tmp.name, "missing.json"), self.raw, self.out],
            "stopped:": [self.vol, self.raw, os.path.join(self.tmp.name, "nodir", "o.tsv")],
        }
        for text, args in cases.items():
            with self.assertRaises(SystemExit) as e:
                positions.main(args)
            self.assertIn(text, str(e.exception))

    def test_main_stops_on_broken_json_and_writes_no_table(self):
        with open(os.path.join(self.raw, "7.json"), "w") as f:
            f.write("{not json")
        with self.assertRaises(SystemExit):
            positions.main([self.vol, self.raw, self.out])
        self.assertFalse(os.path.exists(self.out))

    def test_main_for_another_site(self):
        out = io.StringIO()
        with redirect_stdout(out):
            positions.main([self.vol, self.raw, self.out, "example.org"])
        self.assertIn("example.org found for 1", out.getvalue())

    def test_main_with_wrong_arguments_prints_usage(self):
        for args in ([], ["a"], ["a", "b", "c", "d", "e"]):
            with self.assertRaises(SystemExit) as e:
                positions.main(args)
            self.assertIn("positions.py VOLUME.json", str(e.exception))

    def test_broken_json_file_is_reported_not_hidden(self):
        with open(os.path.join(self.raw, "7.json"), "w") as f:
            f.write("{not json")
        with self.assertRaises(json.JSONDecodeError):
            positions.build(self.vol, self.raw)

    def test_run_as_a_program_without_arguments(self):
        import subprocess

        r = subprocess.run([sys.executable, positions.__file__], capture_output=True, text=True)
        self.assertNotEqual(r.returncode, 0)
        self.assertIn("positions.py VOLUME.json", r.stderr)


if __name__ == "__main__":
    unittest.main()
