#!/usr/bin/env python3
"""Retry missing assets with encoded URLs + closest snapshot."""
from __future__ import annotations

import gzip
import json
import re
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
IMAGES = ROOT / "images"
RAW = ROOT / "raw"
UA = "Mozilla/5.0 (compatible; lab-tk-archive/1.0)"
PAUSE = 1.7
BASE_TS = "20250306054632"


def http_get(url: str) -> tuple[int, bytes]:
    time.sleep(PAUSE)
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Encoding": "identity"})
    try:
        with urllib.request.urlopen(req, timeout=90) as r:
            data = r.read()
            if data[:2] == b"\x1f\x8b":
                data = gzip.decompress(data)
            return r.status, data
    except urllib.error.HTTPError as e:
        return e.code, b""
    except Exception as e:  # noqa: BLE001
        print("err", e)
        return 0, b""


def closest(url: str):
    q = urllib.parse.quote(url, safe="")
    api = f"https://archive.org/wayback/available?url={q}&timestamp=20250306"
    code, data = http_get(api)
    if code != 200:
        return None
    try:
        j = json.loads(data.decode())
        return j.get("archived_snapshots", {}).get("closest")
    except Exception:  # noqa: BLE001
        return None


def encode_url(url: str) -> str:
    p = urllib.parse.urlsplit(url)
    path = urllib.parse.unquote(p.path)
    enc = "/".join(urllib.parse.quote(x) if x else "" for x in path.split("/"))
    return f"{p.scheme}://{p.netloc}{enc}"


def main() -> None:
    assets = json.loads((ROOT / "data" / "assets.json").read_text())
    missing = [a for a in assets if not a.get("bytes")]
    print("missing", len(missing))

    html_blob = "\n".join(p.read_text("utf-8", "replace") for p in RAW.glob("*.html"))
    found = set(re.findall(r"https?://lab-tk\.ru/wp-content/uploads/[^\"'\s<>]+", html_blob))
    found |= {"https://lab-tk.ru" + m for m in re.findall(r"/wp-content/uploads/[^\"'\s<>]+", html_blob)}
    norm = {encode_url(re.sub(r"^https?://web\.archive\.org/web/\d+(?:im_|id_)?/", "", u)) for u in found}
    print("urls in html", len(norm))

    retry_urls: set[str] = set()
    for a in missing:
        name = a["file"]
        retry_urls.add(encode_url(a["original_url"]))
        for u in norm:
            bn = Path(urllib.parse.unquote(urllib.parse.urlparse(u).path)).name
            if bn == name:
                retry_urls.add(u)
            if "аккредитации" in name and "аккредитации" in bn:
                retry_urls.add(u)
            if name.startswith("-") and bn.endswith(name.lstrip("-")):
                retry_urls.add(u)

    print("retry", len(retry_urls))
    results = []
    for i, url in enumerate(sorted(retry_urls), 1):
        name = Path(urllib.parse.unquote(urllib.parse.urlparse(url).path)).name
        dest = IMAGES / name
        if dest.exists() and dest.stat().st_size > 0:
            print("skip exists", name)
            continue
        print(f"{i}/{len(retry_urls)}", name)
        arch = f"https://web.archive.org/web/{BASE_TS}im_/{url}"
        code, data = http_get(arch)
        ts = BASE_TS
        if code != 200 or not data:
            snap = closest(url)
            if snap and snap.get("available"):
                m = re.search(r"/web/(\d{14})", snap.get("url", ""))
                if m:
                    ts = m.group(1)
                arch = f"https://web.archive.org/web/{ts}im_/{url}"
                code, data = http_get(arch)
        if code == 200 and data:
            dest.write_bytes(data)
            print("  OK", len(data), "ts", ts)
            results.append(
                {
                    "file": name,
                    "original_url": url,
                    "archive_url": arch,
                    "timestamp": ts,
                    "bytes": len(data),
                    "status": 200,
                }
            )
        else:
            print("  FAIL", code)
            results.append(
                {
                    "file": name,
                    "original_url": url,
                    "archive_url": arch,
                    "timestamp": ts,
                    "bytes": 0,
                    "status": code,
                }
            )

    by_file = {a["file"]: a for a in assets}
    for r in results:
        prev = by_file.get(r["file"], {})
        by_file[r["file"]] = {**prev, **r, "used_on": prev.get("used_on", [])}
    (ROOT / "data" / "assets.json").write_text(
        json.dumps(list(by_file.values()), ensure_ascii=False, indent=2), encoding="utf-8"
    )
    ok = sum(1 for a in by_file.values() if a.get("bytes"))
    print("TOTAL ok", ok, "of", len(by_file), "disk", len(list(IMAGES.iterdir())))


if __name__ == "__main__":
    main()
