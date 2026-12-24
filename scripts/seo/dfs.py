#!/usr/bin/env python3
"""DataForSEO calls for the lanbilder.se SEO analysis (backlog row SEO-10).

  dfs.py balance                      free: account balance
  dfs.py volume TERMS.tsv OUT.json    paid: Google Ads search volume, Sweden/Swedish, one live task
  dfs.py serp-post TERMS.txt OUT.json paid: Google organic, standard queue, one task per line
  dfs.py serp-get POSTED.json OUTDIR  free: collect the finished tasks

Standard library only. The login is read at run time from the file named in
DATAFORSEO_CREDS and is never printed or stored. Every paid call appends one
line to docs/seo/dataforseo-spend.tsv; a call that would pass BUDGET is refused.
"""
import base64
import datetime
import json
import os
import sys
import urllib.error
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
SPEND = os.path.join(HERE, "..", "..", "docs", "seo", "dataforseo-spend.tsv")
CREDS = os.environ.get("DATAFORSEO_CREDS", "")
BUDGET = 5.00  # USD until 2027-01-31 (operator 2026-12-24)
LOCATION = 2752  # Sweden
LANGUAGE = "sv"
DEPTH = int(os.environ.get("DFS_DEPTH", "100"))


def auth():
    if not CREDS or not os.path.isfile(CREDS):
        sys.exit("set DATAFORSEO_CREDS to the login file (see the access index)")
    vals = {}
    with open(CREDS) as f:
        for line in f:
            if "=" in line:
                k, v = line.strip().split("=", 1)
                vals[k] = v
    b64 = vals.get("API_B64") or base64.b64encode(
        (vals["API_LOGIN"] + ":" + vals["API_PASSWORD"]).encode()
    ).decode()
    return "Basic " + b64


def call(path, body=None):
    req = urllib.request.Request(
        "https://api.dataforseo.com/v3" + path,
        data=json.dumps(body).encode() if body is not None else None,
        headers={"Authorization": auth(), "Content-Type": "application/json"},
    )
    with urllib.request.urlopen(req, timeout=120) as resp:
        return json.load(resp)


def spent():
    total = 0.0
    if os.path.exists(SPEND):
        with open(SPEND) as f:
            for line in f.read().splitlines()[1:]:
                if line.strip():
                    total += float(line.split("\t")[1])
    return total


def guard(estimate, out):
    """Stop before a paid call: never over BUDGET, never the same order twice."""
    if os.path.exists(out):
        sys.exit(f"refused: {out} exists, this call was already paid for")
    s = spent()
    if s + estimate > BUDGET:
        sys.exit(f"refused: spent {s:.4f} + estimate {estimate:.4f} > {BUDGET}")


def save(d, path):
    with open(path, "w") as f:
        json.dump(d, f, ensure_ascii=False)


def log(cost, what):
    new = not os.path.exists(SPEND)
    with open(SPEND, "a") as f:
        if new:
            f.write("time\tusd\twhat\n")
        f.write(f"{datetime.datetime.now():%Y-%m-%d %H:%M}\t{cost:.4f}\t{what}\n")
    print(f"cost {cost:.4f} USD, total {spent():.4f} of {BUDGET}")


def balance():
    d = call("/appendix/user_data")
    return float(d["tasks"][0]["result"][0]["money"]["balance"])


def main(a):
    need = {"balance": 1, "volume": 3, "serp-post": 3, "serp-get": 3}
    if not a or a[0] not in need or len(a) != need[a[0]]:
        sys.exit(__doc__)
    if a[0] == "balance":
        print(f"balance {balance():.2f} USD; this project has spent {spent():.4f}")
    elif a[0] == "volume":
        with open(a[1]) as f:
            terms = [l.split("\t")[0] for l in f.read().splitlines()[1:] if l]
        guard(0.10, a[2])
        d = call(
            "/keywords_data/google_ads/search_volume/live",
            [{"keywords": terms, "location_code": LOCATION, "language_code": LANGUAGE}],
        )
        # The cost is logged first: whatever goes wrong below, the money is counted.
        log(float(d.get("cost") or 0), f"search volume, {len(terms)} terms")
        save(d, a[2])
        for t in d.get("tasks") or []:
            print(t.get("status_code"), t.get("status_message"))
    elif a[0] == "serp-post":
        with open(a[1]) as f:
            terms = [l.strip() for l in f if l.strip()]
        guard(len(terms) * 0.012, a[2])
        body = [
            {"keyword": t, "location_code": LOCATION, "language_code": LANGUAGE,
             "depth": DEPTH}
            for t in terms
        ]
        d = call("/serp/google/organic/task_post", body)
        log(float(d.get("cost") or 0), f"Google results depth {DEPTH}, {len(terms)} terms")
        save(d, a[2])
        tasks = d.get("tasks") or []
        bad = [t for t in tasks if t.get("status_code") != 20100]
        print(f"posted {len(tasks)}, not accepted {len(bad)}")
    elif a[0] == "serp-get":
        with open(a[1]) as f:
            posted = json.load(f)
        os.makedirs(a[2], exist_ok=True)
        done = cost = 0
        for t in posted["tasks"]:
            out = os.path.join(a[2], t["id"] + ".json")
            if os.path.exists(out):
                done += 1
                continue
            try:
                d = call(f"/serp/google/organic/task_get/regular/{t['id']}")
            except OSError as e:  # network fault or HTTP error: try this one next time
                print(f"{t['id']}: {e}")
                continue
            cost += float(d.get("cost") or 0)
            got = d.get("tasks") or [{}]
            if got[0].get("status_code") == 20000 and got[0].get("result"):
                save(d, out)
                done += 1
        print(f"collected {done} of {len(posted['tasks'])}")
        if cost:
            log(cost, "collecting Google results")


if __name__ == "__main__":
    main(sys.argv[1:])
