#!/usr/bin/env python3
"""DataForSEO calls for the lanbilder.se SEO analysis (backlog row SEO-10).

  dfs.py balance                      free: account balance
  dfs.py volume TERMS.tsv OUT.json    paid: Google Ads search volume, Sweden/Swedish, one live task
  dfs.py serp-post TERMS.txt OUT.json paid: Google organic, standard queue, one task per line
  dfs.py serp-get POSTED.json OUTDIR  free: collect the finished tasks

Standard library only. The login is read at run time from the file named in
DATAFORSEO_CREDS and is never printed or stored. Every paid call appends two
lines to docs/seo/dataforseo-spend.tsv: the estimate before the call, and after
it the difference to what the call did cost (often negative). A run that is
stopped during the call leaves the estimate, so the file says too much rather
than nothing (too little only if the call cost more than its estimate). A call
that would pass BUDGET is refused.

How a paid call is kept from being paid twice: OUT is created before the call
(the call is refused if it exists) and holds a "pending" note until the answer
replaces it. If the call fails in any way, the note stays and the estimate is
left counted, marked unconfirmed; if the answer cannot be saved, the cost is logged and the
note stays. Then: read the balance, correct the spend file by hand (a negative
line is allowed) and remove OUT before trying again.
"""
import base64
import datetime
import fcntl
import json
import math
import os
import re
import sys
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
SPEND = os.path.join(HERE, "..", "..", "docs", "seo", "dataforseo-spend.tsv")
CREDS = os.environ.get("DATAFORSEO_CREDS", "")
BUDGET = 5.00  # USD until 2027-01-31 (operator 2026-12-24)
LOCATION = 2752  # Sweden
LANGUAGE = "sv"
try:
    DEPTH = int(os.environ.get("DFS_DEPTH", "100"))
except ValueError:
    sys.exit("DFS_DEPTH must be a whole number")
PER_RESULT = 0.00012  # USD, estimate with margin: 100 results cost 0.0066 a term in 2026-12
UNIT = 10000  # money is summed in whole 0.0001 USD, so 50 x 0.1 is exactly 5
TASK_ID = re.compile(r"[0-9A-Za-z-]+")  # a task id becomes a file name


class NoRedirect(urllib.request.HTTPRedirectHandler):
    """Refuse redirects: urllib would send the login header on to the new address."""

    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


OPENER = urllib.request.build_opener(NoRedirect)


def auth():
    if not CREDS or not os.path.isfile(CREDS):
        sys.exit("set DATAFORSEO_CREDS to the login file (see the access index)")
    vals = {}
    with open(CREDS, encoding="utf-8") as f:
        for line in f:
            if "=" in line:
                k, v = line.split("=", 1)
                vals[k.strip()] = v.strip().strip("\"'")
    if vals.get("API_B64"):
        return "Basic " + vals["API_B64"]
    if not vals.get("API_LOGIN") or not vals.get("API_PASSWORD"):
        sys.exit("the login file needs API_B64, or API_LOGIN and API_PASSWORD")
    pair = vals["API_LOGIN"] + ":" + vals["API_PASSWORD"]
    return "Basic " + base64.b64encode(pair.encode()).decode()


def call(path, body=None):
    req = urllib.request.Request(
        "https://api.dataforseo.com/v3" + path,
        data=json.dumps(body).encode() if body is not None else None,
        headers={"Authorization": auth(), "Content-Type": "application/json"},
    )
    with OPENER.open(req, timeout=120) as resp:
        return json.load(resp)


def units(text):
    """An amount in the spend file as whole 0.0001 USD; anything else stops the run."""
    value = float(text)
    if not math.isfinite(value):
        raise ValueError(f"not an amount: {text}")
    return round(value * UNIT)


def spent():
    total = 0
    if os.path.exists(SPEND):
        with open(SPEND, encoding="utf-8-sig") as f:  # a Windows editor may add a BOM
            for n, line in enumerate(f.read().splitlines(), 1):
                if not line.strip() or (n == 1 and line.startswith("time\t")):
                    continue
                parts = line.split("\t")
                try:
                    total += units(parts[1])
                except (IndexError, ValueError):
                    # Never guess: an unreadable line could hide money already spent.
                    sys.exit(f"spend file line {n} is unreadable, fix it by hand: {SPEND}")
    return total / UNIT


def guard(estimate, out):
    """Stop before a paid call: never over BUDGET, never the same order twice."""
    if os.path.exists(out):
        sys.exit(f"refused: {out} exists, this call was already paid for or is pending")
    s = spent()
    if round(s * UNIT) + round(estimate * UNIT) > round(BUDGET * UNIT):
        sys.exit(f"refused: spent {s:.4f} + estimate {estimate:.4f} > {BUDGET}")


def reserve(out, what):
    """Create OUT before paying. Fails if it exists or the folder cannot be written."""
    with open(out, "x", encoding="utf-8") as f:
        json.dump({"pending": what}, f)


def book(estimate, out, what):
    """Count the estimate before paying. If that cannot be written, nothing is bought."""
    line = f"{datetime.datetime.now():%Y-%m-%d %H:%M}\t{round(estimate * UNIT) / UNIT:.4f}\testimate {' '.join(str(what).split())}: counted before the call\n"
    try:
        append(line)
    except OSError as e:
        os.remove(out)  # the reservation made a moment ago: no call was made
        sys.exit(f"refused: the spend file cannot be written ({e}); nothing was paid")


def save(d, path):
    """Write the whole file or leave the old one: a half-written answer is worse than none."""
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(d, f, ensure_ascii=False)
    os.replace(tmp, path)


def log(cost, what):
    what = " ".join(str(what).split())  # one line, no tabs: it is a table cell
    line = f"{datetime.datetime.now():%Y-%m-%d %H:%M}\t{cost:.4f}\t{what}\n"
    try:
        append(line)
    except OSError as e:
        # The money is spent whether or not the file can be written: show the line.
        sys.exit(f"could not write the spend file ({e}); add this line by hand:\n{line}")
    print(f"logged {cost:.4f} USD, total {spent():.4f} of {BUDGET}")


def append(line):
    new = not os.path.exists(SPEND) or os.path.getsize(SPEND) == 0
    with open(SPEND, "a+", encoding="utf-8") as f:
        if new:
            f.write("time\tusd\twhat\n")
        else:
            f.seek(0)
            if not f.read().endswith("\n"):
                f.write("\n")  # or this line would be glued to the last one and lost
        f.write(line)


def cost_of(answer, estimate):
    """The cost the API reports, or the estimate when the answer does not say."""
    try:
        cost = float(answer.get("cost"))
        if math.isfinite(cost) and cost >= 0:
            return cost, ""
    except (AttributeError, TypeError, ValueError):
        pass
    return estimate, " (estimate: the answer gave no cost)"


def buy(path, body, estimate, out, what):
    """One paid call, with the budget check, the pending note and the spend line."""
    with open(SPEND, "a", encoding="utf-8") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)  # two runs at once must not both pass the check
        auth()  # a missing login must stop the run before anything is reserved
        guard(estimate, out)
        reserve(out, what)
        # The estimate is counted before the call. Whatever stops the run during the call
        # (Ctrl-C, a kill, a power cut), the spend file then holds the estimate and not
        # nothing. The line after the call corrects it to what the call did cost.
        book(estimate, out, what)
        try:
            answer = call(path, body)
        except Exception as e:  # any fault: the server may have charged before it
            log(0, f"UNCONFIRMED {what}: the call failed ({type(e).__name__}), the estimate stays; check the balance")
            sys.exit(f"stopped: the call failed, {out} is left as pending: {e}")
        cost, note = cost_of(answer, estimate)
        # before saving: a full disk must not lose the cost
        # whole 0.0001 USD on both lines, so that their sum is the cost and no rounding is lost
        log((round(cost * UNIT) - round(estimate * UNIT)) / UNIT, f"settled {what}: cost {cost:.4f}, estimate {estimate:.4f}{note}")
        try:
            save(answer, out)
        except (OSError, TypeError, ValueError) as e:
            sys.exit(f"paid and logged, but the answer could not be saved; {out} stays pending: {e}")
    return answer


def tasks_of(answer):
    if not isinstance(answer, dict):
        return []
    tasks = answer.get("tasks")
    return [t for t in tasks if isinstance(t, dict)] if isinstance(tasks, list) else []


def read_lines(path):
    with open(path, encoding="utf-8") as f:
        return f.read().splitlines()


def balance():
    try:
        return float(tasks_of(call("/appendix/user_data"))[0]["result"][0]["money"]["balance"])
    except (IndexError, KeyError, TypeError, ValueError):
        sys.exit("the balance answer had an unexpected form")


def main(a):
    need = {"balance": 1, "volume": 3, "serp-post": 3, "serp-get": 3}
    if not a or a[0] not in need or len(a) != need[a[0]]:
        sys.exit(__doc__)
    if a[0] == "balance":
        print(f"balance {balance():.2f} USD; this project has spent {spent():.4f}")
    elif a[0] == "volume":
        lines = read_lines(a[1])
        if lines and lines[0].split("\t")[0] == "term":
            lines = lines[1:]  # the header of the term list
        terms = [l.split("\t")[0].strip() for l in lines if l.strip()]
        if not terms:
            sys.exit("no terms")
        d = buy(
            "/keywords_data/google_ads/search_volume/live",
            [{"keywords": terms, "location_code": LOCATION, "language_code": LANGUAGE}],
            0.10, a[2], f"search volume, {len(terms)} terms",
        )
        for t in tasks_of(d):
            print(t.get("status_code"), t.get("status_message"))
    elif a[0] == "serp-post":
        terms = [l.strip() for l in read_lines(a[1]) if l.strip()]
        if not terms:
            sys.exit("no terms")
        body = [
            {"keyword": t, "location_code": LOCATION, "language_code": LANGUAGE,
             "depth": DEPTH}
            for t in terms
        ]
        d = buy(
            "/serp/google/organic/task_post", body, len(terms) * DEPTH * PER_RESULT, a[2],
            f"Google results depth {DEPTH}, {len(terms)} terms (reserved; the settled price can be lower)",
        )
        bad = [t for t in tasks_of(d) if t.get("status_code") != 20100]
        print(f"posted {len(tasks_of(d))}, not accepted {len(bad)}")
    elif a[0] == "serp-get":
        with open(a[1], encoding="utf-8") as f:
            posted = tasks_of(json.load(f))
        os.makedirs(a[2], exist_ok=True)
        done = 0
        settled = 0.0
        for t in posted:
            tid = t.get("id")
            if not isinstance(tid, str) or not TASK_ID.fullmatch(tid):
                print(f"skipped a task without a usable id: {tid!r}")
                continue
            out = os.path.join(a[2], tid + ".json")
            if os.path.exists(out):
                done += 1
                continue
            try:
                d = call(f"/serp/google/organic/task_get/regular/{tid}")
            except OSError as e:  # network fault or HTTP error: try this one next time
                print(f"{tid}: {e}")
                continue
            got = tasks_of(d)
            if got and got[0].get("status_code") == 20000 and got[0].get("result"):
                save(d, out)
                done += 1
                settled += cost_of(d, 0.0)[0]
        print(f"collected {done} of {len(posted)}")
        if settled:
            # Not a new charge: the order was paid when it was posted. Shown so the
            # spend file can be corrected down by hand to the settled price.
            print(f"settled price of the tasks collected now: {settled:.4f} USD (not logged)")


def run(a):
    """main() with a message, not a stack trace, for a missing file or broken JSON."""
    try:
        main(a)
    except (OSError, ValueError) as e:
        sys.exit(f"stopped: {e}")


if __name__ == "__main__":
    run(sys.argv[1:])
