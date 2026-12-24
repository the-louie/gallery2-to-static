#!/usr/bin/env python3
"""Tests for dfs.py. Run: python3 scripts/seo/test_dfs.py

No test can reach DataForSEO or spend money. The module's opener is replaced for
the whole test run by one that fails the test (see `block_network`), so a test
that forgets to fake `dfs.call` stops instead of sending a request. The spend
file and the login file live in a temporary folder.
"""
import io
import json
import os
import subprocess
import sys
import tempfile
import unittest
import urllib.error
from contextlib import redirect_stdout
from unittest import mock

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import dfs  # noqa: E402

HEADER = "time\tusd\twhat\n"


def block_network(*args, **kwargs):
    raise AssertionError("a test tried to reach the network")


# For every test in this file, not per test: forgetting it in one place must be harmless.
dfs.OPENER.open = block_network


class Base(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.dir = self.tmp.name
        # Point the module at a spend file and a login file of our own.
        for name, value in (
            ("SPEND", self.path("spend.tsv")),
            ("CREDS", self.path("creds.txt")),
        ):
            p = mock.patch.object(dfs, name, value)
            p.start()
            self.addCleanup(p.stop)

    def path(self, name):
        return os.path.join(self.dir, name)

    def write(self, name, text):
        with open(self.path(name), "w") as f:
            f.write(text)
        return self.path(name)

    def read(self, name):
        with open(self.path(name)) as f:
            return f.read()

    def run_main(self, args, answer=None, side_effect=None):
        """Run main() with a fake API. Returns (output, the fake)."""
        fake = mock.Mock(return_value=answer, side_effect=side_effect)
        out = io.StringIO()
        with mock.patch.object(dfs, "call", fake), redirect_stdout(out):
            dfs.main(args)
        return out.getvalue(), fake

    def quiet_log(self, cost, what):
        with redirect_stdout(io.StringIO()):
            dfs.log(cost, what)


class Spend(Base):
    def test_no_file_means_nothing_spent(self):
        self.assertEqual(dfs.spent(), 0.0)

    def test_log_writes_header_once_and_sums(self):
        self.quiet_log(0.09, "first")
        self.quiet_log(0.5082, "second")
        lines = self.read("spend.tsv").splitlines()
        self.assertEqual(lines[0], "time\tusd\twhat")
        self.assertEqual(len(lines), 3)
        self.assertEqual(dfs.spent(), 0.5982)

    def test_negative_correction_line_lowers_the_sum(self):
        self.write("spend.tsv", HEADER + "x\t0.5082\torder\nx\t-0.0294\tcorrection\n")
        self.assertEqual(dfs.spent(), 0.4788)

    def test_fifty_times_ten_cents_is_exactly_five(self):
        # Plain float addition gives 4.999999999999998 here, which would let one
        # more call through. Money is summed in whole 0.0001 USD.
        self.write("spend.tsv", HEADER + "x\t0.1\ta\n" * 50)
        self.assertEqual(dfs.spent(), 5.0)

    def test_blank_line_and_missing_header_are_handled(self):
        self.write("spend.tsv", "x\t1.5000\ta\n\nx\t0.5\tb\n")  # no header: line 1 counts
        self.assertEqual(dfs.spent(), 2.0)

    def test_log_after_a_file_without_final_newline_keeps_both_lines(self):
        # A hand edit can leave the last line open; the next cost must not be glued to it.
        self.write("spend.tsv", HEADER + "x\t1.0000\ta")
        self.quiet_log(2.0, "b")
        self.assertEqual(dfs.spent(), 3.0)

    def test_log_keeps_the_text_in_one_cell(self):
        # A line break or tab in the text could forge a line such as "-9".
        self.quiet_log(1.0, "a\nz\t-9")
        self.assertEqual(dfs.spent(), 1.0)
        self.assertEqual(len(self.read("spend.tsv").splitlines()), 2)

    def test_unreadable_amounts_stop_the_run(self):
        # Bad path: a line we cannot read must never count as "nothing spent".
        for bad in ("x\tabc\ta", "x\tnan\ta", "x\tinf\ta", "only-one-field", "x,1.0"):
            self.write("spend.tsv", HEADER + bad + "\n")
            with self.assertRaises(SystemExit) as e:
                dfs.spent()
            self.assertIn("line 2 is unreadable", str(e.exception))


class Guard(Base):
    def test_allows_up_to_the_budget_exactly(self):
        # Boundary: spent + estimate == BUDGET is allowed, one unit more is not.
        self.write("spend.tsv", HEADER + "x\t0.07\ta\n" * 71)  # 4.97
        dfs.guard(0.03, self.path("new.json"))

    def test_refuses_over_the_budget(self):
        self.write("spend.tsv", HEADER + "x\t4.9000\ta\n")
        with self.assertRaises(SystemExit) as e:
            dfs.guard(0.1001, self.path("new.json"))
        self.assertIn("refused: spent", str(e.exception))

    def test_refuses_when_the_answer_file_exists(self):
        out = self.write("old.json", "{}")
        with self.assertRaises(SystemExit) as e:
            dfs.guard(0.0, out)
        self.assertIn("already paid", str(e.exception))


class Auth(Base):
    def test_ready_made_value_is_used_and_quotes_are_dropped(self):
        self.write("creds.txt", 'API_B64 = "QUJD"\n')
        self.assertEqual(dfs.auth(), "Basic QUJD")

    def test_login_and_password_are_encoded(self):
        self.write("creds.txt", "note without equals sign\nAPI_LOGIN = a\nAPI_PASSWORD=b=c\n")
        # "a:b=c" in base64; the password may itself contain "=".
        self.assertEqual(dfs.auth(), "Basic YTpiPWM=")

    def test_missing_file_and_empty_setting_give_a_clear_stop(self):
        with self.assertRaises(SystemExit) as e:
            dfs.auth()
        self.assertIn("DATAFORSEO_CREDS", str(e.exception))
        with mock.patch.object(dfs, "CREDS", ""), self.assertRaises(SystemExit):
            dfs.auth()

    def test_file_without_login_names_the_fields_not_the_values(self):
        self.write("creds.txt", "API_LOGIN=someone\n")
        with self.assertRaises(SystemExit) as e:
            dfs.auth()
        self.assertIn("API_PASSWORD", str(e.exception))
        self.assertNotIn("someone", str(e.exception))


class Call(Base):
    def setUp(self):
        super().setUp()
        self.write("creds.txt", "API_B64=QUJD\n")

    def test_get_and_post_requests(self):
        seen = []

        def fake_open(req, timeout):
            seen.append(req)
            return io.BytesIO(b'{"ok": 1}')

        with mock.patch.object(dfs.OPENER, "open", fake_open):
            self.assertEqual(dfs.call("/appendix/user_data"), {"ok": 1})
            self.assertEqual(dfs.call("/x", [{"keyword": "lan"}]), {"ok": 1})
        self.assertEqual(seen[0].full_url, "https://api.dataforseo.com/v3/appendix/user_data")
        self.assertIsNone(seen[0].data)  # no body means a GET
        self.assertEqual(json.loads(seen[1].data), [{"keyword": "lan"}])
        self.assertEqual(seen[1].get_header("Authorization"), "Basic QUJD")

    def test_http_error_is_passed_on(self):
        err = urllib.error.HTTPError("u", 403, "Forbidden", {}, None)
        with mock.patch.object(dfs.OPENER, "open", side_effect=err):
            with self.assertRaises(urllib.error.HTTPError):
                dfs.call("/appendix/user_data")

    def test_redirects_are_refused(self):
        # urllib would send the login header on to the redirect target, which may be
        # another host or plain http. Returning None makes urllib raise the 3xx.
        handler = dfs.NoRedirect()
        self.assertIsNone(handler.redirect_request(None, None, 302, "Found", {}, "http://elsewhere/"))
        self.assertTrue(any(isinstance(h, dfs.NoRedirect) for h in dfs.OPENER.handlers))

    def test_a_test_that_forgets_the_fake_cannot_reach_the_network(self):
        with self.assertRaises(AssertionError):
            dfs.call("/appendix/user_data")


class CostOf(unittest.TestCase):
    def test_number_and_numeric_text(self):
        self.assertEqual(dfs.cost_of({"cost": 0.09}, 0.1), (0.09, ""))
        self.assertEqual(dfs.cost_of({"cost": "0.05"}, 0.1)[0], 0.05)

    def test_missing_odd_or_negative_cost_falls_back_to_the_estimate(self):
        # Never log less than could have been charged when the answer is unclear.
        for answer in ({}, {"cost": None}, {"cost": "n/a"}, {"cost": float("nan")}, {"cost": -1}, [], None):
            cost, note = dfs.cost_of(answer, 0.1)
            self.assertEqual(cost, 0.1)
            self.assertIn("estimate", note)


class Buy(Base):
    def setUp(self):
        super().setUp()
        self.write("creds.txt", "API_B64=QUJD\n")

    def buy(self, answer=None, side_effect=None, out="out.json"):
        fake = mock.Mock(return_value=answer, side_effect=side_effect)
        with mock.patch.object(dfs, "call", fake), redirect_stdout(io.StringIO()):
            result = dfs.buy("/p", [1], 0.10, self.path(out), "thing")
        return result, fake

    def test_normal_call_saves_the_answer_and_logs_its_cost(self):
        answer = {"cost": 0.09, "tasks": []}
        result, fake = self.buy(answer)
        fake.assert_called_once_with("/p", [1])
        self.assertEqual(json.loads(self.read("out.json")), answer)
        self.assertEqual(dfs.spent(), 0.09)

    def test_normal_call_books_the_estimate_and_then_corrects_it(self):
        # Two lines: the estimate before the call, then the difference to the real cost.
        self.buy({"cost": 0.09})
        amounts = [line.split("\t")[1] for line in self.read("spend.tsv").splitlines()[1:]]
        self.assertEqual(amounts, ["0.1000", "-0.0100"])

    def test_call_that_cost_more_than_the_estimate_is_corrected_upwards(self):
        self.buy({"cost": 0.25})
        self.assertEqual(dfs.spent(), 0.25)

    def test_two_lines_sum_to_the_cost_in_whole_units(self):
        # An estimate and a cost with more than four decimals: each line is rounded, and
        # rounding the difference by itself would lose 0.0001 (0.0001 - 0.0001 = 0).
        fake = mock.Mock(return_value={"cost": 0.00006})
        with mock.patch.object(dfs, "call", fake), redirect_stdout(io.StringIO()):
            dfs.buy("/p", [1], 0.00012, self.path("small.json"), "thing")
        self.assertEqual(dfs.spent(), 0.0001)

    def test_free_call_sums_to_nothing(self):
        self.buy({"cost": 0})
        self.assertEqual(dfs.spent(), 0.0)

    def test_estimate_is_in_the_file_while_the_call_runs(self):
        seen = []
        self.buy(side_effect=lambda *a: seen.append(dfs.spent()) or {"cost": 0.09})
        self.assertEqual(seen, [0.10])

    def test_interrupted_call_leaves_the_estimate_counted(self):
        # Ctrl-C is not an Exception, so no handler runs. The estimate written before
        # the call is all that stops the spend file from saying too little.
        for stop in (KeyboardInterrupt, SystemExit):
            with self.subTest(stop=stop.__name__):
                out = f"{stop.__name__}.json"
                before = dfs.spent()
                with self.assertRaises(stop):
                    self.buy(side_effect=stop(), out=out)
                self.assertEqual(round(dfs.spent() - before, 4), 0.10)
                self.assertEqual(json.loads(self.read(out)), {"pending": "thing"})

    def test_spend_file_that_cannot_be_written_stops_before_paying(self):
        # Bad path: without a line for the estimate there must be no call and no
        # leftover reservation, or the next run would refuse a call nobody paid for.
        fake = mock.Mock()
        with mock.patch.object(dfs, "append", side_effect=OSError("disk full")):
            with mock.patch.object(dfs, "call", fake), self.assertRaises(SystemExit) as e:
                dfs.buy("/p", [1], 0.10, self.path("out.json"), "thing")
        self.assertIn("nothing was paid", str(e.exception))
        fake.assert_not_called()
        self.assertFalse(os.path.exists(self.path("out.json")))

    def test_odd_answer_is_kept_and_the_estimate_is_logged(self):
        self.buy(["not", "a", "dict"])
        self.assertEqual(json.loads(self.read("out.json")), ["not", "a", "dict"])
        self.assertEqual(dfs.spent(), 0.10)

    def test_failed_call_leaves_a_pending_note_and_blocks_a_second_payment(self):
        # The server may have charged before the connection broke. The note in OUT
        # stops a rerun, and the estimate is counted until someone checks the balance.
        with self.assertRaises(SystemExit) as e:
            self.buy(side_effect=urllib.error.URLError("timed out"))
        self.assertIn("pending", str(e.exception))
        self.assertEqual(json.loads(self.read("out.json")), {"pending": "thing"})
        self.assertEqual(dfs.spent(), 0.10)
        self.assertIn("UNCONFIRMED", self.read("spend.tsv"))
        fake = mock.Mock()
        with mock.patch.object(dfs, "call", fake), self.assertRaises(SystemExit):
            dfs.buy("/p", [1], 0.10, self.path("out.json"), "thing")
        fake.assert_not_called()

    def test_call_failing_in_another_way_is_counted_too(self):
        # A 200 answer that is not JSON raises ValueError, not OSError; the server
        # has charged all the same.
        with self.assertRaises(SystemExit):
            self.buy(side_effect=ValueError("not JSON"))
        self.assertEqual(dfs.spent(), 0.10)
        self.assertEqual(json.loads(self.read("out.json")), {"pending": "thing"})

    def test_answer_that_cannot_be_saved_is_still_logged_and_stays_pending(self):
        # A set cannot be written as JSON. The cost must be in the spend file and the
        # pending note must be whole, not a half-written answer.
        with self.assertRaises(SystemExit) as e:
            self.buy({"cost": 0.07, "x": {1, 2}})
        self.assertIn("paid and logged", str(e.exception))
        self.assertEqual(dfs.spent(), 0.07)
        self.assertEqual(json.loads(self.read("out.json")), {"pending": "thing"})

    def test_missing_login_stops_before_anything_is_reserved(self):
        os.remove(self.path("creds.txt"))
        fake = mock.Mock()
        with mock.patch.object(dfs, "call", fake), self.assertRaises(SystemExit) as e:
            dfs.buy("/p", [1], 0.10, self.path("out.json"), "thing")
        self.assertIn("DATAFORSEO_CREDS", str(e.exception))
        self.assertFalse(os.path.exists(self.path("out.json")))
        self.assertEqual(dfs.spent(), 0.0)

    def test_spend_file_that_cannot_be_written_shows_the_line(self):
        with mock.patch.object(dfs, "append", side_effect=OSError("disk full")):
            with self.assertRaises(SystemExit) as e:
                dfs.log(0.09, "thing")
        self.assertIn("0.0900\tthing", str(e.exception))

    def test_unwritable_output_folder_stops_before_paying(self):
        fake = mock.Mock()
        with mock.patch.object(dfs, "call", fake), self.assertRaises(FileNotFoundError):
            dfs.buy("/p", [1], 0.10, self.path("nodir/out.json"), "thing")
        fake.assert_not_called()
        self.assertEqual(dfs.spent(), 0.0)

    def test_over_budget_stops_before_paying(self):
        self.write("spend.tsv", HEADER + "x\t4.95\ta\n")
        fake = mock.Mock()
        with mock.patch.object(dfs, "call", fake), self.assertRaises(SystemExit):
            dfs.buy("/p", [1], 0.10, self.path("out.json"), "thing")
        fake.assert_not_called()
        self.assertFalse(os.path.exists(self.path("out.json")))


class Main(Base):
    def setUp(self):
        super().setUp()
        self.write("creds.txt", "API_B64=QUJD\n")

    def test_task_id_with_a_trailing_line_break_is_not_usable(self):
        self.assertIsNone(dfs.TASK_ID.fullmatch("abc\n"))
        self.assertIsNotNone(dfs.TASK_ID.fullmatch("12160924-1535-0066-0000-abc"))

    def test_serp_post_estimate_follows_the_depth(self):
        terms = self.write("serp.txt", "x\n" * 100)
        fake = mock.Mock()
        # 100 terms at depth 500 is estimated at 6.00, over the budget; at 100 it is 1.20.
        with mock.patch.object(dfs, "DEPTH", 500), mock.patch.object(dfs, "call", fake):
            with self.assertRaises(SystemExit) as e:
                dfs.main(["serp-post", terms, self.path("posted.json")])
        self.assertIn("refused: spent", str(e.exception))
        fake.assert_not_called()

    def test_bad_depth_setting_stops_with_a_message(self):
        r = subprocess.run([sys.executable, dfs.__file__, "balance"], capture_output=True,
                           text=True, env={"DFS_DEPTH": "many"})
        self.assertIn("DFS_DEPTH must be a whole number", r.stderr)

    def test_spend_file_saved_by_a_windows_editor_is_read(self):
        with open(self.path("spend.tsv"), "w", encoding="utf-8-sig") as f:
            f.write(HEADER + "x\t1.25\ta\n")
        self.assertEqual(dfs.spent(), 1.25)

    def test_serp_get_with_tasks_of_the_wrong_type(self):
        posted = self.write("posted.json", json.dumps({"tasks": 5}))
        out, _ = self.run_main(["serp-get", posted, self.path("raw")])
        self.assertIn("collected 0 of 0", out)

    def test_no_command_and_unknown_command_print_usage(self):
        for args in ([], ["nonsense"], ["volume", "only-one-argument"]):
            with self.assertRaises(SystemExit) as e:
                dfs.main(args)
            self.assertIn("dfs.py balance", str(e.exception))

    def test_balance(self):
        answer = {"tasks": [{"result": [{"money": {"balance": 50.86}}]}]}
        out, fake = self.run_main(["balance"], answer)
        self.assertIn("balance 50.86 USD", out)
        fake.assert_called_once_with("/appendix/user_data")

    def test_balance_with_an_unexpected_answer_stops_with_a_message(self):
        for answer in ({}, {"tasks": None}, {"tasks": [{"result": [{}]}]}, []):
            with self.assertRaises(SystemExit) as e:
                self.run_main(["balance"], answer)
            self.assertIn("unexpected form", str(e.exception))

    def test_volume_sends_terms_logs_cost_and_saves(self):
        terms = self.write("terms.tsv", "term\tpage\tgroup\nlanparty\t/\tgeneric\n\ndreamhack\t/dreamhack/\tgeneric\n")
        answer = {"cost": 0.09, "tasks": [{"status_code": 20000, "status_message": "Ok."}]}
        out, fake = self.run_main(["volume", terms, self.path("vol.json")], answer)
        body = fake.call_args[0][1]
        self.assertEqual(body[0]["keywords"], ["lanparty", "dreamhack"])
        self.assertEqual((body[0]["location_code"], body[0]["language_code"]), (2752, "sv"))
        self.assertEqual(json.loads(self.read("vol.json")), answer)
        self.assertEqual(dfs.spent(), 0.09)
        self.assertIn("20000 Ok.", out)

    def test_volume_keeps_the_first_term_of_a_list_without_header(self):
        terms = self.write("terms.tsv", "lan\nretro\n")
        _, fake = self.run_main(["volume", terms, self.path("vol.json")], {"cost": 0.05, "tasks": None})
        self.assertEqual(fake.call_args[0][1][0]["keywords"], ["lan", "retro"])

    def test_empty_term_lists_are_refused_before_paying(self):
        for cmd, text in (("volume", "term\tpage\n\n"), ("serp-post", "\n  \n")):
            terms = self.write("empty.txt", text)
            fake = mock.Mock()
            with mock.patch.object(dfs, "call", fake), self.assertRaises(SystemExit) as e:
                dfs.main([cmd, terms, self.path("o.json")])
            self.assertEqual(str(e.exception), "no terms")
            fake.assert_not_called()

    def test_volume_refused_when_already_bought(self):
        terms = self.write("terms.tsv", "term\nlan\n")
        out_file = self.write("vol.json", "{}")
        fake = mock.Mock()
        with mock.patch.object(dfs, "call", fake), self.assertRaises(SystemExit):
            dfs.main(["volume", terms, out_file])
        fake.assert_not_called()  # the API was never reached, so nothing was paid

    def test_serp_post_one_task_per_term(self):
        terms = self.write("serp.txt", "lanparty\n\n  dreamhack  \n")
        answer = {"cost": 0.0132, "tasks": [{"id": "1", "status_code": 20100}, {"id": "2", "status_code": 40501}]}
        out, fake = self.run_main(["serp-post", terms, self.path("posted.json")], answer)
        body = fake.call_args[0][1]
        self.assertEqual([t["keyword"] for t in body], ["lanparty", "dreamhack"])
        self.assertEqual(body[0]["depth"], dfs.DEPTH)
        self.assertIn("posted 2, not accepted 1", out)
        self.assertEqual(dfs.spent(), 0.0132)

    def test_serp_post_refused_when_the_estimate_passes_the_budget(self):
        # 417 terms at the estimate of 0.012 is 5.004, just over 5.00; 416 is 4.992.
        terms = self.write("serp.txt", "x\n" * 417)
        fake = mock.Mock()
        with mock.patch.object(dfs, "call", fake), self.assertRaises(SystemExit):
            dfs.main(["serp-post", terms, self.path("posted.json")])
        fake.assert_not_called()
        self.assertFalse(os.path.exists(self.path("posted.json")))

    def test_serp_get_saves_finished_skips_saved_and_survives_errors(self):
        ids = ["a", "b", "c", "d", "e", "../evil", None]
        posted = self.write("posted.json", json.dumps({"tasks": [{"id": i} for i in ids] + [{}]}))
        outdir = self.path("raw")
        os.makedirs(outdir)
        with open(os.path.join(outdir, "a.json"), "w") as f:
            f.write("{}")  # collected on an earlier run

        def api(path):
            tid = path.rsplit("/", 1)[1]
            if tid == "b":
                return {"cost": 0.0042, "tasks": [{"status_code": 20000, "result": [{"items": []}]}]}
            if tid == "c":
                return {"cost": 0.0042, "tasks": [{"status_code": 40602, "result": None}]}  # in queue
            if tid == "d":
                raise urllib.error.URLError("timed out")
            return {"cost": 0.001, "tasks": None}  # "e": an answer of another shape

        out, fake = self.run_main(["serp-get", posted, outdir], side_effect=api)
        self.assertEqual(sorted(os.listdir(outdir)), ["a.json", "b.json"])
        self.assertEqual(fake.call_count, 4)  # not "a" again, and never an unusable id
        self.assertIn("collected 2 of 8", out)
        self.assertIn("d: ", out)
        self.assertEqual(out.count("skipped a task without a usable id"), 3)
        # Only the saved task's price is shown, and collecting is never logged as spend.
        self.assertIn("settled price of the tasks collected now: 0.0042", out)
        self.assertFalse(os.path.exists(dfs.SPEND))

    def test_serp_get_does_not_save_a_finished_task_without_results(self):
        posted = self.write("posted.json", json.dumps({"tasks": [{"id": "a"}]}))
        answer = {"cost": 0, "tasks": [{"status_code": 20000, "result": None}]}
        out, _ = self.run_main(["serp-get", posted, self.path("raw")], answer)
        self.assertEqual(os.listdir(self.path("raw")), [])
        self.assertIn("collected 0 of 1", out)
        self.assertNotIn("settled", out)

    def test_serp_get_with_a_posted_file_of_another_shape(self):
        posted = self.write("posted.json", json.dumps({"tasks": None}))
        out, fake = self.run_main(["serp-get", posted, self.path("raw")])
        self.assertIn("collected 0 of 0", out)
        fake.assert_not_called()


class Run(Base):
    def test_missing_file_and_broken_json_give_a_message(self):
        broken = self.write("posted.json", "{not json")
        for args in (["serp-post", self.path("missing.txt"), self.path("o.json")],
                     ["serp-get", broken, self.path("raw")]):
            with self.assertRaises(SystemExit) as e:
                dfs.run(args)
            self.assertTrue(str(e.exception).startswith("stopped: "))

    def test_run_as_a_program_without_arguments(self):
        # The real entry point: usage on stderr and a non-zero exit code, no network.
        r = subprocess.run([sys.executable, dfs.__file__], capture_output=True, text=True, env={})
        self.assertNotEqual(r.returncode, 0)
        self.assertIn("dfs.py balance", r.stderr)


if __name__ == "__main__":
    unittest.main()
