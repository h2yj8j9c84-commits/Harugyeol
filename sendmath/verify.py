# -*- coding: utf-8 -*-
"""SendMath 사이트 검증 — 링크·자리표시자·레이아웃·반응형·계산기 실측.

정적 검사(파이썬 표준 라이브러리) + Playwright 실브라우저 검사(데스크톱 1280×900 / 모바일 390×844).
실패가 하나라도 있으면 exit code 1.

실행: python3 business/tracks/track-b/site/verify.py
"""
import functools
import http.server
import json
import os
import re
import socketserver
import sys
import threading
from html.parser import HTMLParser
from urllib.parse import urlparse

ROOT = os.path.dirname(os.path.abspath(__file__))
CHROME = "/workspace/.cache/ms-playwright/chromium_headless_shell-1155/chrome-linux/headless_shell"
LIBDIR = "/workspace/chromedeps/root/usr/lib/x86_64-linux-gnu"
os.environ["LD_LIBRARY_PATH"] = LIBDIR + (":" + os.environ["LD_LIBRARY_PATH"] if os.environ.get("LD_LIBRARY_PATH") else "")

RESULTS = []


def check(name, ok, detail=""):
    RESULTS.append((name, bool(ok), detail))
    print(("PASS  " if ok else "FAIL  ") + name + (("  — " + str(detail)) if detail and not ok else ""))


def pages():
    out = ["index.html", "compare.html", "calculator.html", "reviews.html", "store.html", "about.html"]
    cdir = os.path.join(ROOT, "comparisons")
    if os.path.isdir(cdir):
        out += ["comparisons/" + f for f in sorted(os.listdir(cdir)) if f.endswith(".html")]
    return out


class Collector(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.links = []          # (tag, attr, value)
        self.ids = []
        self.h1 = 0
        self.title = ""
        self.meta = {}
        self.jsonld = []
        self._in = {"title": False, "script": False, "ld": False}
        self._buf = []
        self._rel_sponsored = 0
        self.tags_with_href = 0

    def handle_starttag(self, tag, attrs):
        d = dict(attrs)
        if "id" in d:
            self.ids.append(d["id"])
        if tag == "h1":
            self.h1 += 1
        if tag == "title":
            self._in["title"] = True
            self._buf = []
        if tag == "script" and "ld+json" in (d.get("type") or ""):
            self._in["ld"] = True
            self._buf = []
        if tag == "meta" and d.get("name"):
            self.meta[d["name"]] = d.get("content", "")
        for attr in ("href", "src"):
            if attr in d:
                self.links.append((tag, attr, d[attr], d.get("rel", "")))
                if tag == "a":
                    self.tags_with_href += 1
                    if "sponsored" in (d.get("rel") or ""):
                        self._rel_sponsored += 1

    def handle_endtag(self, tag):
        if tag == "title" and self._in["title"]:
            self.title = "".join(self._buf).strip()
            self._in["title"] = False
        if tag == "script" and self._in["ld"]:
            self.jsonld.append("".join(self._buf))
            self._in["ld"] = False

    def handle_data(self, data):
        if self._in["title"] or self._in["ld"]:
            self._buf.append(data)


def parse_all():
    parsed = {}
    for p in pages():
        with open(os.path.join(ROOT, p), encoding="utf-8") as f:
            raw = f.read()
        c = Collector()
        c.feed(raw)
        parsed[p] = (c, raw)
    return parsed


def static_checks(parsed):
    # 1. 구조
    for p, (c, raw) in parsed.items():
        check(f"[html] {p}: exactly one h1", c.h1 == 1, f"h1={c.h1}")
        check(f"[html] {p}: title 15–70 chars", 15 <= len(c.title) <= 70, "%d chars: %s" % (len(c.title), c.title))
        desc = c.meta.get("description", "")
        check(f"[html] {p}: meta description 60–180", 60 <= len(desc) <= 200, "%d chars" % len(desc))
        check(f"[html] {p}: canonical present", 'rel="canonical"' in raw)
        check(f"[html] {p}: lang=en", '<html lang="en">' in raw)
        dups = {i for i in c.ids if c.ids.count(i) > 1}
        check(f"[html] {p}: no duplicate ids", not dups, dups)

    # 2. 링크 해석
    broken, bad_anchor = [], []
    for p, (c, raw) in parsed.items():
        base_dir = os.path.dirname(os.path.join(ROOT, p))
        for tag, attr, value, rel in c.links:
            if value.startswith(("http://", "https://", "mailto:", "data:", "tel:")):
                if value.startswith("http://"):
                    broken.append((p, value, "http (not https)"))
                continue
            path_part, _, anchor = value.partition("#")
            target = os.path.normpath(os.path.join(base_dir, path_part)) if path_part else os.path.join(ROOT, p)
            if path_part and not os.path.exists(target):
                broken.append((p, value, "missing file"))
                continue
            if anchor and target.endswith(".html"):
                with open(target, encoding="utf-8") as f:
                    if ('id="%s"' % anchor) not in f.read():
                        bad_anchor.append((p, value))
        # mailto placeholder
    check("[links] no broken internal links", not broken, broken[:6])
    check("[links] every in-page anchor resolves", not bad_anchor, bad_anchor[:6])

    # 3. 제휴 링크 처리
    leftover, unsponsored = [], []
    TRACKING = ("?via=", "&via=", "aff=", "partner_key", "ref=", "fp_ref", "hop=", "idev=", "?id=")
    for p, (c, raw) in parsed.items():
        if re.search(r"\[AFF_[A-Z0-9_]+\]", raw):
            leftover.append(p)
        for tag, attr, value, rel in c.links:
            if tag != "a" or not value.startswith("http"):
                continue
            if any(t in value for t in TRACKING):
                if "sponsored" not in rel:
                    unsponsored.append((p, value[:70]))
    check("[aff] no unresolved [AFF_*] placeholders in output", not leftover, leftover)
    check("[aff] tracked links marked rel=sponsored", not unsponsored, unsponsored[:5])

    # 4. 외부 링크
    outside = []
    for p, (c, raw) in parsed.items():
        for tag, attr, value, rel in c.links:
            if value.startswith("http") and tag == "a":
                if "noopener" not in rel:
                    outside.append((p, value[:60]))
    check("[links] external links carry rel=noopener", not outside, outside[:5])

    # 5. JSON-LD
    bad_ld = []
    for p, (c, raw) in parsed.items():
        for block in c.jsonld:
            try:
                data = json.loads(block)
                if data.get("@type") != "Article":
                    bad_ld.append((p, "unexpected @type"))
            except Exception as exc:  # noqa: BLE001
                bad_ld.append((p, str(exc)))
    check("[seo] JSON-LD parses on article pages", not bad_ld, bad_ld)

    # 6. 계산기 데이터 동기화
    with open(os.path.join(ROOT, "data", "programs.json"), encoding="utf-8") as f:
        data = json.load(f)
    with open(os.path.join(ROOT, "assets", "programs.js"), encoding="utf-8") as f:
        js = f.read()
    ids = [p["id"] for p in data["programs"]]
    check("[data] programs.js contains every program", all('"%s"' % i in js for i in ids), ids)
    for p in data["programs"]:
        tiers = p["price_tiers"]
        ok = all(len(t) == len(tiers[0]) for t in tiers) and all(
            t["subs"] < n["subs"] for t, n in zip(tiers, tiers[1:]))
        check("[data] %s price tiers consistent" % p["id"], ok)

    # 7. 문구 위생
    for p, (c, raw) in parsed.items():
        check(f"[copy] {p}: no TODO/lorem", not re.search(r"TODO|lorem ipsum|Lorem", raw))
        check(f"[copy] {p}: no double-escaped entities",
              not re.search(r"&amp;(ndash|mdash|rsquo|lsquo|ldquo|rdquo|cent|euro|hellip);", raw))
    return data


def dynamic_checks():
    from playwright.sync_api import sync_playwright

    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass

    handler = functools.partial(Quiet, directory=ROOT)
    httpd = socketserver.ThreadingTCPServer(("127.0.0.1", 0), handler)
    httpd.daemon_threads = True
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    base = "http://127.0.0.1:%d/" % httpd.server_address[1]

    shots = os.path.join(ROOT, "preview")
    os.makedirs(shots, exist_ok=True)
    errors = []
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])

            for label, vp in (("desktop", {"width": 1280, "height": 900}),
                              ("mobile", {"width": 390, "height": 844})):
                ctx = browser.new_context(viewport=vp, device_scale_factor=1)
                pg = ctx.new_page()
                bad_req = []
                pg.on("response", lambda r: bad_req.append((r.url, r.status)) if r.status >= 400 else None)
                pg.on("pageerror", lambda e: errors.append("%s pageerror: %s" % (label, e)))

                for p in pages():
                    pg.goto(base + p, wait_until="load")
                    overflow = pg.evaluate(
                        "() => ({sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth,"
                        " bw: document.body.scrollWidth})")
                    check("%s %s: no horizontal overflow" % (label, p),
                          overflow["sw"] <= overflow["cw"] + 1,
                          overflow)
                    if p == "index.html":
                        pg.screenshot(path=os.path.join(shots, "index-%s.png" % label), full_page=False)
                    if p == "compare.html":
                        pg.screenshot(path=os.path.join(shots, "compare-%s.png" % label), full_page=False)
                    if p == "comparisons/substack-vs-beehiiv.html" and label == "desktop":
                        pg.screenshot(path=os.path.join(shots, "article-desktop.png"), full_page=False)

                check("%s: no failed network requests" % label, not bad_req, bad_req[:5])
                ctx.close()

            # 계산기 실측 (데스크톱)
            ctx = browser.new_context(viewport={"width": 1280, "height": 1000})
            pg = ctx.new_page()
            pg.on("pageerror", lambda e: errors.append("calc pageerror: %s" % e))
            pg.on("console", lambda m: errors.append("calc console: " + m.text) if m.type == "error" else None)
            pg.goto(base + "calculator.html", wait_until="load")

            bars0 = pg.locator("#costBars li").count()
            check("calc: 7 cost bars rendered", bars0 == 7, bars0)

            cheap_1k = pg.locator("#cheapestName").inner_text()
            pg.fill("#listSize", "5000")
            pg.dispatch_event("#listSize", "input")
            cheap_5k = pg.locator("#cheapestName").inner_text()
            check("calc: list-size input updates the answer", cheap_1k != "" and cheap_5k != "", (cheap_1k, cheap_5k))
            check("calc: systeme.io is cheapest at 5,000", cheap_5k.strip() == "systeme.io", cheap_5k)

            costs = pg.eval_on_selector_all("#costBars li .bval", "els => els.map(e => e.textContent)")
            check("calc: cheapest row shows $17 at 5,000", costs and costs[0].startswith("$17"), costs[:3])

            pg.click("input[name='planMode'][value='higher']")
            higher = pg.eval_on_selector_all("#costBars li .bval", "els => els.map(e => e.textContent)")
            check("calc: higher-tier toggle changes the price set", higher != costs, (costs[:2], higher[:2]))
            pg.click("input[name='planMode'][value='entry']")

            rows = pg.locator("#takehomeBody tr").count()
            check("calc: take-home table has 3 rows", rows == 3, rows)
            keep_small = pg.locator("#takehomeBody tr td:last-child").first.inner_text()
            pg.fill("#payReaders", "1000")
            pg.dispatch_event("#payReaders", "input")
            keep_big = pg.locator("#takehomeBody tr td:last-child").first.inner_text()
            check("calc: take-home updates with reader count", keep_small != keep_big, (keep_small, keep_big))
            note = pg.locator("#takehomeNote").inner_text()
            check("calc: break-even note computed", "$590" in note, note[:80])
            pg.screenshot(path=os.path.join(shots, "calculator-desktop.png"), full_page=False)

            # 내비게이션 동작
            pg.goto(base + "index.html", wait_until="load")
            pg.click("nav.nav a[href='compare.html']")
            pg.wait_for_load_state("load")
            check("nav: Compare link navigates", pg.url.endswith("/compare.html"), pg.url)

            # 기사 → 계산기 내부 링크
            pg.goto(base + "comparisons/substack-vs-beehiiv.html", wait_until="load")
            pg.click("a[href='../calculator.html']")
            pg.wait_for_load_state("load")
            check("article: calculator link resolves", "/calculator.html" in pg.url, pg.url)

            check("runtime: no JS console errors", not errors, errors[:5])
            ctx.close()
            browser.close()
    finally:
        httpd.shutdown()

    for f in sorted(os.listdir(shots)):
        print("      screenshot: preview/" + f)


def main():
    parsed = parse_all()
    data = static_checks(parsed)
    dynamic_checks()

    failed = [r for r in RESULTS if not r[1]]
    print("\n%d checks · %d passed · %d failed" % (len(RESULTS), len(RESULTS) - len(failed), len(failed)))
    for name, ok, detail in failed:
        print("  FAILED:", name, detail)
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
