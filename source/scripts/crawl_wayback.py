#!/usr/bin/env python3
"""Crawl lab-tk.ru from Wayback Machine into source/ (polite, faithful)."""
from __future__ import annotations

import gzip
import json
import re
import time
import urllib.error
import urllib.parse
import urllib.request
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "raw"
PAGES = ROOT / "pages"
IMAGES = ROOT / "images"
DATA = ROOT / "data"
BASE_TS = "20250306054632"
UA = "Mozilla/5.0 (compatible; lab-tk-archive/1.0; +https://github.com/EgorChet/lab-tk)"
PAUSE = 1.6

SEED_PAGES = [
    "https://lab-tk.ru/",
    "https://lab-tk.ru/about/",
    "https://lab-tk.ru/contacts/",
    "https://lab-tk.ru/services/",
    "https://lab-tk.ru/news/",
    "https://lab-tk.ru/news1/",
    "https://lab-tk.ru/news2/",
    "https://lab-tk.ru/news3/",
    "https://lab-tk.ru/licenzii-akkreditaciya/",
    "https://lab-tk.ru/ispitaniya-produkcii/",
    "https://lab-tk.ru/issledovanie-pischevih-produktov/",
    "https://lab-tk.ru/ispitaniya-produkcii-obschepita/",
    "https://lab-tk.ru/ispitaniya-bad/",
    "https://lab-tk.ru/ispitaniya-parfyumerno-kosmeticheskoi-produkcii/",
    "https://lab-tk.ru/ispitaniya-zerna/",
    "https://lab-tk.ru/ekspertiza-kormov-kombikormov-kormovih-dobavok/",
    "https://lab-tk.ru/ispitanie-na-gmo/",
    "https://lab-tk.ru/obosnovanie-srokov-godnosti/",
    "https://lab-tk.ru/otbor-obrazcov-prob-produkcii/",
    "https://lab-tk.ru/proizvodstvennii-kontrol/",
    "https://lab-tk.ru/slichitelnie-ispitaniya/",
]

ASSET_EXTS = {".jpg", ".jpeg", ".png", ".webp", ".gif", ".svg", ".ico", ".pdf", ".doc", ".docx", ".xls", ".xlsx"}


def slug_from_url(url: str) -> str:
    p = urllib.parse.urlparse(url)
    path = p.path.strip("/")
    if not path:
        return "home"
    return re.sub(r"[^a-zA-Z0-9._-]+", "-", path).strip("-")[:120] or "page"


def maybe_gunzip(data: bytes) -> bytes:
    if data[:2] == b"\x1f\x8b":
        return gzip.decompress(data)
    return data


def http_get(url: str, retries: int = 4) -> tuple[int, bytes, str]:
    last_err = ""
    for i in range(retries):
        time.sleep(PAUSE if i == 0 else PAUSE * (i + 1))
        req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Encoding": "identity"})
        try:
            with urllib.request.urlopen(req, timeout=90) as resp:
                data = maybe_gunzip(resp.read())
                return resp.status, data, resp.geturl()
        except urllib.error.HTTPError as e:
            last_err = f"HTTP {e.code}"
            body = e.read() if hasattr(e, "read") else b""
            if e.code in (429, 500, 502, 503, 504):
                continue
            return e.code, maybe_gunzip(body) if body else b"", url
        except Exception as e:  # noqa: BLE001
            last_err = str(e)
            continue
    return 0, b"", last_err


def closest_snapshot(url: str, timestamp: str = "20250306") -> dict | None:
    api = f"https://archive.org/wayback/available?url={urllib.parse.quote(url, safe='')}&timestamp={timestamp}"
    code, data, _ = http_get(api)
    if code != 200:
        return None
    try:
        j = json.loads(data.decode("utf-8", "replace"))
        snap = j.get("archived_snapshots", {}).get("closest")
        if snap and snap.get("available"):
            return snap
    except Exception:  # noqa: BLE001
        return None
    return None


def archive_id_url(original: str, ts: str = BASE_TS) -> str:
    return f"https://web.archive.org/web/{ts}id_/{original}"


def archive_im_url(original: str, ts: str = BASE_TS) -> str:
    return f"https://web.archive.org/web/{ts}im_/{original}"


class TextExtractor(HTMLParser):
    SKIP = {"script", "style", "noscript", "svg", "iframe"}

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.parts: list[str] = []
        self.skip = 0
        self.href: str | None = None
        self.in_a = 0
        self.pending_heading: str | None = None
        self.images: list[dict] = []
        self.forms: list[dict] = []
        self.current_form: dict | None = None
        self.meta: dict[str, str] = {}
        self.title = ""
        self.lang = ""
        self.h1s: list[str] = []
        self._capture_title = False
        self._buf = ""

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag in self.SKIP:
            self.skip += 1
            return
        if self.skip:
            return
        if tag == "html" and attrs.get("lang"):
            self.lang = attrs["lang"]
        if tag == "meta":
            name = (attrs.get("name") or attrs.get("property") or "").lower()
            content = attrs.get("content") or ""
            if name and content:
                self.meta[name] = content
            if attrs.get("charset"):
                self.meta["charset"] = attrs["charset"]
        if tag == "link" and attrs.get("rel") == "canonical":
            self.meta["canonical"] = attrs.get("href") or ""
        if tag == "title":
            self._capture_title = True
            self._buf = ""
        if tag in {"h1", "h2", "h3", "h4"}:
            self.pending_heading = tag
            self._buf = ""
        if tag in {"p", "li", "td", "th", "button", "label", "figcaption", "dt", "dd"}:
            if self._buf.strip():
                self._flush_inline()
            self._buf = ""
        if tag == "br":
            self._buf += "\n"
        if tag == "a":
            self.in_a += 1
            self.href = attrs.get("href")
        if tag == "img":
            src = attrs.get("src") or attrs.get("data-src") or attrs.get("data-lazy-src") or ""
            src = re.sub(r"^https?://web\.archive\.org/web/\d+im_/", "", src)
            src = re.sub(r"^//", "https://", src)
            self.images.append(
                {
                    "src": src,
                    "alt": attrs.get("alt") or "",
                    "title": attrs.get("title") or "",
                    "width": attrs.get("width") or "",
                    "height": attrs.get("height") or "",
                }
            )
            alt = attrs.get("alt") or ""
            if alt:
                self._buf += f" [IMG: {alt}] "
        if tag == "form":
            self.current_form = {
                "action": attrs.get("action") or "",
                "method": (attrs.get("method") or "get").lower(),
                "fields": [],
            }
        if tag in {"input", "textarea", "select"} and self.current_form is not None:
            ftype = attrs.get("type") or tag
            if ftype.lower() in {"hidden", "submit", "button"} and "name" not in attrs:
                if ftype.lower() == "submit":
                    self.current_form["fields"].append(
                        {"type": "submit", "name": attrs.get("name") or "", "label": attrs.get("value") or "Submit"}
                    )
                return
            if ftype.lower() == "hidden":
                # skip tokens/keys
                name = (attrs.get("name") or "").lower()
                if any(x in name for x in ("token", "nonce", "captcha", "recaptcha", "honeypot", "wpa_")):
                    return
                return
            self.current_form["fields"].append(
                {
                    "type": ftype,
                    "name": attrs.get("name") or "",
                    "label": attrs.get("placeholder") or attrs.get("aria-label") or attrs.get("value") or "",
                    "required": "required" in attrs,
                }
            )

    def handle_endtag(self, tag):
        if tag in self.SKIP and self.skip:
            self.skip -= 1
            return
        if self.skip:
            return
        if tag == "title" and self._capture_title:
            self.title = self._buf.strip()
            self._capture_title = False
            self._buf = ""
        if tag in {"h1", "h2", "h3", "h4"} and self.pending_heading == tag:
            text = re.sub(r"\s+", " ", self._buf).strip()
            if text:
                level = {"h1": "#", "h2": "##", "h3": "###", "h4": "####"}[tag]
                self.parts.append(f"\n{level} {text}\n")
                if tag == "h1":
                    self.h1s.append(text)
            self.pending_heading = None
            self._buf = ""
        if tag in {"p", "li", "td", "th", "button", "label", "figcaption", "dt", "dd"}:
            text = re.sub(r"[ \t]+", " ", self._buf).strip()
            if text:
                if tag == "li":
                    self.parts.append(f"- {text}")
                elif tag in {"td", "th"}:
                    self.parts.append(f"| {text} ")
                else:
                    self.parts.append(text)
            self._buf = ""
        if tag == "a" and self.in_a:
            self.in_a -= 1
            if self.in_a == 0:
                self.href = None
        if tag == "form" and self.current_form is not None:
            self.forms.append(self.current_form)
            self.current_form = None
        if tag == "tr":
            self.parts.append("|\n")

    def handle_data(self, data):
        if self.skip:
            return
        if self._capture_title or self.pending_heading or True:
            t = data
            if self.in_a and self.href and t.strip():
                # keep link with target inline
                self._buf += t
                # mark link after text chunk ends is hard; append marker
            else:
                self._buf += t

    def _flush_inline(self):
        text = re.sub(r"\s+", " ", self._buf).strip()
        if text:
            self.parts.append(text)
        self._buf = ""

    def close(self):
        super().close()
        if self._buf.strip() and not self.pending_heading and not self._capture_title:
            self.parts.append(re.sub(r"\s+", " ", self._buf).strip())


def normalize_asset_url(src: str) -> str | None:
    if not src or src.startswith("data:"):
        return None
    src = src.strip()
    src = re.sub(r"^https?://web\.archive\.org/web/\d+(?:im_|id_|js_|cs_)?/", "", src)
    if src.startswith("//"):
        src = "https:" + src
    if src.startswith("/"):
        src = "https://lab-tk.ru" + src
    if "lab-tk.ru" not in src:
        return None
    path = urllib.parse.urlparse(src).path.lower()
    if not any(path.endswith(ext) for ext in ASSET_EXTS):
        # allow uploads without ext? skip
        if "/wp-content/uploads/" not in path:
            return None
    # strip query
    p = urllib.parse.urlsplit(src)
    return urllib.parse.urlunsplit((p.scheme, p.netloc, p.path, "", ""))


def extract_links(html: str) -> set[str]:
    links = set()
    for m in re.finditer(r'''href=["']([^"']+)["']''', html, re.I):
        href = m.group(1)
        href = re.sub(r"^https?://web\.archive\.org/web/\d+(?:id_)?/", "", href)
        if href.startswith("//"):
            href = "https:" + href
        if href.startswith("/"):
            href = "https://lab-tk.ru" + href
        if not href.startswith("https://lab-tk.ru"):
            continue
        if any(x in href for x in ("/wp-", "xmlrpc", "feed", "wp-json", "#", "mailto:", "tel:", "?replytocom")):
            continue
        # normalize
        u = urllib.parse.urlsplit(href)
        path = u.path if u.path.endswith("/") or "." in path.split("/")[-1] else u.path + "/"
        if re.search(r"\.(css|js|jpg|jpeg|png|webp|gif|svg|ico|woff2?|ttf|eot|map|xml)$", path, re.I):
            continue
        links.add(urllib.parse.urlunsplit(("https", "lab-tk.ru", path, "", "")))
    return links


def rewrite_links_in_text(parts: list[str], html: str) -> str:
    # Enrich with explicit link lines from anchors
    anchors = re.findall(
        r'''<a[^>]+href=["']([^"']+)["'][^>]*>(.*?)</a>''',
        html,
        re.I | re.S,
    )
    link_lines = []
    seen = set()
    for href, inner in anchors:
        text = re.sub(r"<[^>]+>", "", inner)
        text = re.sub(r"\s+", " ", text).strip()
        href = re.sub(r"^https?://web\.archive\.org/web/\d+(?:id_)?/", "", href)
        if href.startswith("/"):
            href = "https://lab-tk.ru" + href
        if not text or len(text) > 200:
            continue
        key = (text, href)
        if key in seen:
            continue
        seen.add(key)
        if href.startswith("http") or href.startswith("mailto:") or href.startswith("tel:"):
            link_lines.append(f"- [{text}]({href})")
    body = "\n\n".join(p for p in parts if p and p.strip())
    # de-dupe consecutive whitespace-ish
    body = re.sub(r"\n{3,}", "\n\n", body)
    if link_lines:
        body += "\n\n## Ссылки на странице (извлечённые)\n\n" + "\n".join(link_lines[:200])
    return body


def fetch_page(url: str) -> dict:
    ts = BASE_TS
    arch = archive_id_url(url, ts)
    code, data, final = http_get(arch)
    used_ts = ts
    if code != 200 or not data or len(data) < 200:
        snap = closest_snapshot(url)
        if snap:
            # extract ts from snapshot url
            m = re.search(r"/web/(\d{14})", snap.get("url", ""))
            if m:
                used_ts = m.group(1)
            arch = archive_id_url(url, used_ts)
            code, data, final = http_get(arch)
        else:
            return {
                "original_url": url,
                "archive_url": arch,
                "timestamp": used_ts,
                "status": code or "missing",
                "ok": False,
                "error": "not available",
            }
    html = data.decode("utf-8", "replace")
    slug = slug_from_url(url)
    (RAW / f"{slug}.html").write_text(html, encoding="utf-8")
    parser = TextExtractor()
    try:
        parser.feed(html)
        parser.close()
    except Exception as e:  # noqa: BLE001
        return {
            "original_url": url,
            "archive_url": arch,
            "timestamp": used_ts,
            "status": code,
            "ok": False,
            "error": f"parse: {e}",
        }

    md_lines = [
        f"# Source page: {slug}",
        "",
        f"- original_url: {url}",
        f"- archive_url: {arch}",
        f"- archive_timestamp: {used_ts}",
        f"- http_status: {code}",
        f"- lang: {parser.lang or 'unknown'}",
        f"- title: {parser.title or '[MISSING IN ARCHIVE]'}",
        f"- meta_description: {parser.meta.get('description', '[MISSING IN ARCHIVE]')}",
        f"- meta_keywords: {parser.meta.get('keywords', '[MISSING IN ARCHIVE]')}",
        f"- canonical: {parser.meta.get('canonical', '[MISSING IN ARCHIVE]')}",
        f"- h1: {parser.h1s[0] if parser.h1s else '[MISSING IN ARCHIVE]'}",
    ]
    for k, v in sorted(parser.meta.items()):
        if k.startswith("og:") or k.startswith("twitter:"):
            md_lines.append(f"- {k}: {v}")
    md_lines += ["", "---", "", "## Visible text (verbatim order)", ""]
    body = rewrite_links_in_text(parser.parts, html)
    if not body.strip():
        body = "[MISSING IN ARCHIVE]"
    md_lines.append(body)

    md_lines += ["", "## Forms", ""]
    if parser.forms:
        for i, form in enumerate(parser.forms, 1):
            md_lines.append(f"### Form {i}")
            md_lines.append(f"- action: {form.get('action') or '(none)'}")
            md_lines.append(f"- method: {form.get('method')}")
            for f in form.get("fields") or []:
                req = " required" if f.get("required") else ""
                md_lines.append(
                    f"- field: type=`{f.get('type')}` name=`{f.get('name')}` label=`{f.get('label')}`{req}"
                )
            md_lines.append("")
    else:
        md_lines.append("(no forms detected)")

    md_lines += ["", "## Images on page", ""]
    if parser.images:
        for im in parser.images:
            md_lines.append(
                f"- file_candidate: `{im.get('src')}` | alt: `{im.get('alt')}` | title: `{im.get('title')}`"
            )
    else:
        md_lines.append("(no images detected)")

    (PAGES / f"{slug}.md").write_text("\n".join(md_lines) + "\n", encoding="utf-8")

    assets = set()
    for im in parser.images:
        n = normalize_asset_url(im.get("src") or "")
        if n:
            assets.add(n)
    # also collect from srcset and css urls lightly
    for m in re.finditer(r"https?://lab-tk\.ru/wp-content/uploads/[^\"'\s)]+", html):
        n = normalize_asset_url(m.group(0))
        if n:
            assets.add(n)
    for m in re.finditer(r"/wp-content/uploads/[^\"'\s)]+", html):
        n = normalize_asset_url("https://lab-tk.ru" + m.group(0))
        if n:
            assets.add(n)

    return {
        "original_url": url,
        "archive_url": arch,
        "timestamp": used_ts,
        "status": code,
        "ok": True,
        "slug": slug,
        "title": parser.title,
        "h1": parser.h1s,
        "meta": {k: v for k, v in parser.meta.items() if not any(x in k.lower() for x in ("yandex", "google-site", "verification"))},
        "forms": parser.forms,
        "images": parser.images,
        "assets": sorted(assets),
        "internal_links": sorted(extract_links(html)),
    }


def download_asset(url: str, used_on: set[str], inventory: list[dict]) -> None:
    name = Path(urllib.parse.urlparse(url).path).name
    if not name:
        return
    # decode percent encoding for Cyrillic filenames
    name = urllib.parse.unquote(name)
    # sanitize path traversal
    name = name.replace("/", "_").replace("\\", "_")
    dest = IMAGES / name
    if dest.exists() and dest.stat().st_size > 0:
        inventory.append(
            {
                "file": name,
                "original_url": url,
                "bytes": dest.stat().st_size,
                "used_on": sorted(used_on),
                "status": "already",
            }
        )
        return
    ts = BASE_TS
    arch = archive_im_url(url, ts)
    code, data, _ = http_get(arch)
    if code != 200 or not data:
        snap = closest_snapshot(url)
        if snap:
            m = re.search(r"/web/(\d{14})", snap.get("url", ""))
            if m:
                ts = m.group(1)
            arch = archive_im_url(url, ts)
            code, data, _ = http_get(arch)
    if code == 200 and data:
        dest.write_bytes(data)
        inventory.append(
            {
                "file": name,
                "original_url": url,
                "archive_url": arch,
                "timestamp": ts,
                "bytes": len(data),
                "used_on": sorted(used_on),
                "status": code,
            }
        )
    else:
        inventory.append(
            {
                "file": name,
                "original_url": url,
                "archive_url": arch,
                "bytes": 0,
                "used_on": sorted(used_on),
                "status": code or "missing",
            }
        )


def main() -> None:
    for d in (RAW, PAGES, IMAGES, DATA):
        d.mkdir(parents=True, exist_ok=True)

    # discover from sitemaps if present
    pages = set(SEED_PAGES)
    for sm in (RAW / "page-sitemap.xml", RAW / "post-sitemap.xml"):
        if sm.exists():
            for m in re.finditer(r"<loc>(https://lab-tk\.ru[^<]+)</loc>", sm.read_text("utf-8", "replace")):
                loc = m.group(1)
                if "/wp-content/" in loc:
                    continue
                pages.add(loc if loc.endswith("/") or Path(urllib.parse.urlparse(loc).path).suffix else loc)

    inventory_pages: list[dict] = []
    asset_usage: dict[str, set[str]] = {}
    queue = sorted(pages)
    seen = set()

    while queue:
        url = queue.pop(0)
        if url in seen:
            continue
        seen.add(url)
        print(f"PAGE {url}", flush=True)
        info = fetch_page(url)
        inventory_pages.append({k: v for k, v in info.items() if k not in ("images", "forms", "meta") or True})
        # slim copy for json
        if info.get("ok"):
            for a in info.get("assets") or []:
                asset_usage.setdefault(a, set()).add(info["slug"])
            for link in info.get("internal_links") or []:
                if link not in seen and "lab-tk.ru" in link:
                    # only html-ish
                    path = urllib.parse.urlparse(link).path
                    if "/wp-content/" in path:
                        continue
                    if link not in pages:
                        queue.append(link)
                        pages.add(link)

    # known favicons / logos from home
    for extra in [
        "https://lab-tk.ru/wp-content/uploads/2022/09/cropped-logo-new-32x32.png",
        "https://lab-tk.ru/wp-content/uploads/2022/09/cropped-logo-new-180x180.png",
        "https://lab-tk.ru/wp-content/uploads/2022/09/cropped-logo-new-192x192.png",
        "https://lab-tk.ru/wp-content/uploads/2022/11/Заявка.doc",
    ]:
        asset_usage.setdefault(extra, set()).add("site-wide")

    asset_inventory: list[dict] = []
    for i, (url, used) in enumerate(sorted(asset_usage.items()), 1):
        print(f"ASSET {i}/{len(asset_usage)} {url}", flush=True)
        download_asset(url, used, asset_inventory)

    (DATA / "pages.json").write_text(
        json.dumps(inventory_pages, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    (DATA / "assets.json").write_text(
        json.dumps(asset_inventory, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    print("DONE pages", len(inventory_pages), "assets", len(asset_inventory))


if __name__ == "__main__":
    main()
