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

    def test_item_without_rank_or_domain(self):
        r = positions.row({"items": [{"type": "organic"}, organic(1, "a.se")]}, "lanbilder.se")
        self.assertEqual(r["results"], 2)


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
