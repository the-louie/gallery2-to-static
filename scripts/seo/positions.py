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
COLUMNS = ["term", "volume", "position", "page", "top3", "blocks", "results"]


def cell(value):
    """A value as one table cell: tabs and line breaks would split the row."""
    return " ".join(str(value).split())


def same_site(domain, site):
    """True for the site itself and its subdomains, not for look-alikes."""
    domain = str(domain or "").lower().rstrip(".")
    site = str(site or "").lower()
    if not domain or not site:
        return False
    return domain == site or domain.endswith("." + site)


def load(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def dicts(value):
    """The dicts in a list; anything else (null, a number, text) gives none."""
    return [v for v in value if isinstance(v, dict)] if isinstance(value, list) else []


def number(value):
    """A whole number as saved by the API; true and false are not numbers here."""
    return isinstance(value, int) and not isinstance(value, bool)


def results(answer):
    """The result sets of one saved answer that name their term."""
    tasks = dicts(answer.get("tasks")) if isinstance(answer, dict) else []
    return [
        r for t in tasks for r in dicts(t.get("result")) if isinstance(r.get("keyword"), str)
    ]


def volumes(path):
    """Term -> searches a month; a missing or unreadable figure counts as 0."""
    out = {}
    for r in results(load(path)):
        v = r.get("search_volume")
        out[r["keyword"]] = v if number(v) else 0
    return out


def row(result, site):
    """One saved result set -> the table row as a dict."""
    # Only organic results with a real rank count: an AI overview that names us is
    # not a ranking, and an item without a rank cannot be placed.
    organic = [
        i
        for i in dicts(result.get("items"))
        if i.get("type") == "organic" and number(i.get("rank_group"))
    ]
    organic.sort(key=lambda i: i["rank_group"])
    ours = [i for i in organic if same_site(i.get("domain"), site)]
    types = result.get("item_types")
    types = [t for t in types if isinstance(t, str)] if isinstance(types, list) else []
    return {
        "term": cell(result.get("keyword") or ""),
        "position": ours[0]["rank_group"] if ours else "",
        "page": (ours[0].get("url") or "") if ours else "",
        "top3": ", ".join(
            str(i.get("domain") or "").lower().removeprefix("www.") for i in organic[:3]
        ),
        "blocks": ",".join(sorted(t for t in types if t != "organic")),
        "results": len(organic),
    }


def raw_files(rawdir):
    # escape(): a folder name with [ or * in it is a name, not a pattern
    return sorted(glob.glob(os.path.join(glob.escape(rawdir), "*.json")))


def build(volume_path, rawdir, site=SITE):
    vol = volumes(volume_path)
    rows = {}
    for path in raw_files(rawdir):
        for result in results(load(path)):
            r = row(result, site)
            r["volume"] = vol.get(result["keyword"], 0)
            # A term saved twice gives one row: the answer with the most results.
            if r["term"] not in rows or r["results"] > rows[r["term"]]["results"]:
                rows[r["term"]] = r
    # Most searched first; the same order every run.
    return sorted(rows.values(), key=lambda r: (-r["volume"], r["term"]))


def main(a):
    if len(a) not in (3, 4):
        sys.exit(__doc__)
    volume_path, rawdir, out = a[:3]
    site = a[3] if len(a) == 4 else SITE
    if not os.path.isdir(rawdir):
        sys.exit(f"no folder {rawdir}")
    real = os.path.realpath(out)
    # The same file under another name (symlink, hard link) is still an input, and a
    # new .json in RAWDIR would be read as an answer on the next run.
    same = os.path.exists(out) and any(
        os.path.exists(p) and os.path.samefile(out, p) for p in [volume_path] + raw_files(rawdir)
    )
    if same or (os.path.dirname(real) == os.path.realpath(rawdir) and real.endswith(".json")):
        sys.exit(f"refused: {out} is one of the inputs")
    try:
        rows = build(volume_path, rawdir, site)
        with open(out, "w", encoding="utf-8") as f:
            f.write("\t".join(COLUMNS) + "\n")
            for r in rows:
                f.write("\t".join(cell(r[c]) for c in COLUMNS) + "\n")
    except (OSError, ValueError) as e:  # missing file, unwritable folder, broken JSON
        sys.exit(f"stopped: {e}")
    found = sum(1 for r in rows if r["position"] != "")
    print(f"{len(rows)} terms, {site} found for {found}")


if __name__ == "__main__":
    main(sys.argv[1:])
