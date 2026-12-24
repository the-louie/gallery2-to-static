#!/usr/bin/env python3
"""Build the position table from saved DataForSEO answers. No network, no cost.

  positions.py VOLUME.json RAWDIR OUT.tsv [SITE]

One row per term: searches a month, our best position among the organic results
(empty when not in the first 100), our page, the three sites on top, and which
special blocks Google shows (AI overview, images, ...).
"""
import glob
import json
import os
import sys

SITE = "lanbilder.se"


def same_site(domain, site):
    """True for the site itself and its subdomains, not for look-alikes."""
    domain = (domain or "").lower().rstrip(".")
    return domain == site or domain.endswith("." + site)


def volumes(path):
    with open(path) as f:
        d = json.load(f)
    out = {}
    for t in d.get("tasks") or []:
        for r in t.get("result") or []:
            out[r["keyword"]] = r.get("search_volume") or 0
    return out


def row(result, site):
    """One saved result set -> the table row as a dict."""
    organic = [i for i in result.get("items") or [] if i.get("type") == "organic"]
    organic.sort(key=lambda i: i.get("rank_group") or 0)
    ours = [i for i in organic if same_site(i.get("domain"), site)]
    return {
        "term": result.get("keyword", ""),
        "position": ours[0]["rank_group"] if ours else "",
        "page": ours[0].get("url", "") if ours else "",
        "top3": ", ".join((i.get("domain") or "").removeprefix("www.") for i in organic[:3]),
        "blocks": ",".join(
            sorted(t for t in result.get("item_types") or [] if t != "organic")
        ),
        "results": len(organic),
    }


def build(volume_path, rawdir, site=SITE):
    vol = volumes(volume_path)
    rows = []
    for path in sorted(glob.glob(os.path.join(rawdir, "*.json"))):
        with open(path) as f:
            d = json.load(f)
        for t in d.get("tasks") or []:
            for result in t.get("result") or []:
                r = row(result, site)
                r["volume"] = vol.get(r["term"], 0)
                rows.append(r)
    # Most searched first; the same order every run.
    rows.sort(key=lambda r: (-r["volume"], r["term"]))
    return rows


COLUMNS = ["term", "volume", "position", "page", "top3", "blocks", "results"]


def main(a):
    if len(a) not in (3, 4):
        sys.exit(__doc__)
    rows = build(a[0], a[1], a[3] if len(a) == 4 else SITE)
    with open(a[2], "w") as f:
        f.write("\t".join(COLUMNS) + "\n")
        for r in rows:
            f.write("\t".join(str(r[c]) for c in COLUMNS) + "\n")
    found = sum(1 for r in rows if r["position"] != "")
    print(f"{len(rows)} terms, {site_name(a)} found for {found}")


def site_name(a):
    return a[3] if len(a) == 4 else SITE


if __name__ == "__main__":
    main(sys.argv[1:])
