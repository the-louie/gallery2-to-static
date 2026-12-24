#!/usr/bin/env python3
"""Tests for dfs.py. Run: python3 scripts/seo/test_dfs.py

No test can reach DataForSEO or spend money: `dfs.call` (or, for the two tests
of `call` itself, `urllib.request.urlopen`) is always replaced by a fake, and the
spend file and the login file live in a temporary folder.
"""
import io
import json
import os
import sys
import tempfile
import unittest
import urllib.error
from contextlib import redirect_stdout
from unittest import mock

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import dfs  # noqa: E402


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

    def run_main(self, args, answer=None, side_effect=None):
        """Run main() with a fake API. Returns (output, the fake)."""
        fake = mock.Mock(return_value=answer, side_effect=side_effect)
        out = io.StringIO()
        with mock.patch.object(dfs, "call", fake), redirect_stdout(out):
            dfs.main(args)
        return out.getvalue(), fake


class Spend(Base):
    def test_no_file_means_nothing_spent(self):
        self.assertEqual(dfs.spent(), 0.0)

    def test_log_writes_header_once_and_sums(self):
        with redirect_stdout(io.StringIO()):
            dfs.log(0.09, "first")
            dfs.log(0.5082, "second")
        with open(dfs.SPEND) as f:
            lines = f.read().splitlines()
        self.assertEqual(lines[0], "time\tusd\twhat")
        self.assertEqual(len(lines), 3)
        self.assertAlmostEqual(dfs.spent(), 0.5982, places=4)

    def test_blank_line_in_spend_file_is_skipped(self):
        # A hand edit can leave an empty line; it must not stop every later call.
        self.write("spend.tsv", "time\tusd\twhat\nx\t1.5000\ta\n\n")
        self.assertEqual(dfs.spent(), 1.5)

    def test_broken_amount_stops_instead_of_counting_zero(self):
        # Bad path: a line we cannot read must never be treated as "nothing spent".
        self.write("spend.tsv", "time\tusd\twhat\nx\tabc\ta\n")
        with self.assertRaises(ValueError):
            dfs.spent()


class Guard(Base):
    def test_allows_up_to_the_budget_exactly(self):
        # Boundary: spent + estimate == BUDGET is allowed, one cent more is not.
        self.write("spend.tsv", "time\tusd\twhat\nx\t4.9000\ta\n")
        dfs.guard(0.10, self.path("new.json"))

    def test_refuses_over_the_budget(self):
        self.write("spend.tsv", "time\tusd\twhat\nx\t4.9000\ta\n")
        with self.assertRaises(SystemExit) as e:
            dfs.guard(0.11, self.path("new.json"))
        self.assertIn("refused: spent", str(e.exception))

    def test_refuses_when_the_answer_file_exists(self):
        # The same order must never be paid for twice.
        out = self.write("old.json", "{}")
        with self.assertRaises(SystemExit) as e:
            dfs.guard(0.0, out)
        self.assertIn("already paid", str(e.exception))


class Auth(Base):
    def test_ready_made_value_is_used(self):
        self.write("creds.txt", "API_B64=QUJD\n")
        self.assertEqual(dfs.auth(), "Basic QUJD")

    def test_login_and_password_are_encoded(self):
        self.write("creds.txt", "note without equals sign\nAPI_LOGIN=a\nAPI_PASSWORD=b=c\n")
        # "a:b=c" in base64; the password may itself contain "=".
        self.assertEqual(dfs.auth(), "Basic YTpiPWM=")

    def test_missing_file_gives_a_clear_stop(self):
        with self.assertRaises(SystemExit) as e:
            dfs.auth()
        self.assertIn("DATAFORSEO_CREDS", str(e.exception))

    def test_empty_setting_gives_a_clear_stop(self):
        with mock.patch.object(dfs, "CREDS", ""), self.assertRaises(SystemExit):
            dfs.auth()

    def test_file_without_login_fails(self):
        self.write("creds.txt", "SOMETHING=else\n")
        with self.assertRaises(KeyError):
            dfs.auth()


class Call(Base):
    def setUp(self):
        super().setUp()
        self.write("creds.txt", "API_B64=QUJD\n")

    def test_get_and_post_requests(self):
        seen = []

        def fake_urlopen(req, timeout):
            seen.append(req)
            return io.BytesIO(b'{"ok": 1}')

        with mock.patch.object(dfs.urllib.request, "urlopen", fake_urlopen):
            self.assertEqual(dfs.call("/appendix/user_data"), {"ok": 1})
            self.assertEqual(dfs.call("/x", [{"keyword": "lan"}]), {"ok": 1})
        self.assertEqual(seen[0].full_url, "https://api.dataforseo.com/v3/appendix/user_data")
        self.assertIsNone(seen[0].data)  # no body means a GET
        self.assertEqual(json.loads(seen[1].data), [{"keyword": "lan"}])
        self.assertEqual(seen[1].get_header("Authorization"), "Basic QUJD")

    def test_http_error_is_passed_on(self):
        err = urllib.error.HTTPError("u", 403, "Forbidden", {}, None)
        with mock.patch.object(dfs.urllib.request, "urlopen", side_effect=err):
            with self.assertRaises(urllib.error.HTTPError):
                dfs.call("/appendix/user_data")


class Main(Base):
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

    def test_volume_sends_terms_logs_cost_and_saves(self):
        terms = self.write("terms.tsv", "term\tpage\tgroup\nlanparty\t/\tgeneric\n\ndreamhack\t/dreamhack/\tgeneric\n")
        answer = {"cost": 0.09, "tasks": [{"status_code": 20000, "status_message": "Ok."}]}
        out, fake = self.run_main(["volume", terms, self.path("vol.json")], answer)
        body = fake.call_args[0][1]
        self.assertEqual(body[0]["keywords"], ["lanparty", "dreamhack"])
        self.assertEqual((body[0]["location_code"], body[0]["language_code"]), (2752, "sv"))
        with open(self.path("vol.json")) as f:
            self.assertEqual(json.load(f), answer)
        self.assertAlmostEqual(dfs.spent(), 0.09)
        self.assertIn("20000 Ok.", out)

    def test_volume_counts_the_cost_even_when_the_answer_has_no_tasks(self):
        terms = self.write("terms.tsv", "term\nlan\n")
        out, _ = self.run_main(["volume", terms, self.path("vol.json")], {"cost": 0.075, "tasks": None})
        self.assertAlmostEqual(dfs.spent(), 0.075)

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
        self.assertAlmostEqual(dfs.spent(), 0.0132)

    def test_serp_post_refused_when_the_estimate_passes_the_budget(self):
        # 417 terms at the estimate of 0.012 is 5.004, just over 5.00; 416 would pass.
        terms = self.write("serp.txt", "x\n" * 417)
        fake = mock.Mock()
        with mock.patch.object(dfs, "call", fake), self.assertRaises(SystemExit):
            dfs.main(["serp-post", terms, self.path("posted.json")])
        fake.assert_not_called()
        self.assertFalse(os.path.exists(self.path("posted.json")))

    def test_serp_get_saves_finished_skips_saved_and_survives_errors(self):
        posted = self.write("posted.json", json.dumps({"tasks": [{"id": i} for i in "abcde"]}))
        outdir = self.path("raw")
        os.makedirs(outdir)
        with open(os.path.join(outdir, "a.json"), "w") as f:
            f.write("{}")  # collected on an earlier run

        def api(path):
            tid = path.rsplit("/", 1)[1]
            if tid == "b":
                return {"cost": 0, "tasks": [{"status_code": 20000, "result": [{"items": []}]}]}
            if tid == "c":
                return {"cost": 0, "tasks": [{"status_code": 40602, "result": None}]}  # in queue
            if tid == "d":
                raise urllib.error.URLError("timed out")
            return {"cost": 0.001, "tasks": None}  # "e": odd answer that carries a cost

        out, fake = self.run_main(["serp-get", posted, outdir], side_effect=api)
        self.assertEqual(sorted(os.listdir(outdir)), ["a.json", "b.json"])
        self.assertEqual(fake.call_count, 4)  # "a" was not asked for again
        self.assertIn("collected 2 of 5", out)
        self.assertIn("d: ", out)
        self.assertAlmostEqual(dfs.spent(), 0.001)  # an unexpected cost is still counted

    def test_serp_get_does_not_save_a_finished_task_without_results(self):
        # Found by breaking the code on purpose: status 20000 with an empty result was
        # saved as "collected" and would never be asked for again.
        posted = self.write("posted.json", json.dumps({"tasks": [{"id": "a"}]}))
        answer = {"cost": 0, "tasks": [{"status_code": 20000, "result": None}]}
        out, _ = self.run_main(["serp-get", posted, self.path("raw")], answer)
        self.assertEqual(os.listdir(self.path("raw")), [])
        self.assertIn("collected 0 of 1", out)

    def test_serp_get_free_run_writes_no_spend_line(self):
        posted = self.write("posted.json", json.dumps({"tasks": [{"id": "a"}]}))
        answer = {"cost": 0, "tasks": [{"status_code": 20000, "result": [{}]}]}
        self.run_main(["serp-get", posted, self.path("raw")], answer)
        self.assertFalse(os.path.exists(dfs.SPEND))


class CommandLine(unittest.TestCase):
    def test_run_as_a_program_without_arguments(self):
        # The real entry point: usage on stderr and a non-zero exit code, no network.
        import subprocess

        r = subprocess.run(
            [sys.executable, dfs.__file__], capture_output=True, text=True, env={}
        )
        self.assertNotEqual(r.returncode, 0)
        self.assertIn("dfs.py balance", r.stderr)


if __name__ == "__main__":
    unittest.main()
