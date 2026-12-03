# -*- coding: utf-8 -*-
"""SendMath 정적 사이트 빌더.

content/*.md  →  site/comparisons/*.html
data/programs.json + affiliates.json  →  index / compare / calculator / about

사용:
    python3 site/build.py                     # [AFF_x] 자리표시자 상태로 빌드
    python3 site/build.py --links site/affiliates.json   # 실제 제휴 링크로 치환
    python3 site/build.py --base https://example.com     # canonical/sitemap 기준 URL
"""
import argparse
import html
import json
import os
import re
import shutil
import sys
from datetime import date

ROOT = os.path.dirname(os.path.abspath(__file__))
TRACK = os.path.dirname(ROOT)
CONTENT = os.path.join(TRACK, "content")
DATA = os.path.join(ROOT, "data")

AFF_RE = re.compile(r"\[AFF_[A-Z0-9_]+\]")


# --------------------------------------------------------------------------- #
# 데이터
# --------------------------------------------------------------------------- #
def load_data():
    with open(os.path.join(DATA, "programs.json"), encoding="utf-8") as f:
        return json.load(f)


def load_affiliates(path):
    if not path:
        return {}
    with open(path, encoding="utf-8") as f:
        raw = json.load(f)
    out = {}
    for key, value in raw.items():
        if key.startswith("_"):
            continue
        if isinstance(value, str):
            out[key] = value.strip()
        elif isinstance(value, dict):
            out[key] = (value.get("url") or "").strip()
    return {k: v for k, v in out.items() if v}


# --------------------------------------------------------------------------- #
# 마크다운 (지원: h2~h4, 문단, 목록, 표, 인용문, 구분선, 강조, 링크, 코드)
# --------------------------------------------------------------------------- #
def _inline(text, aff_urls):
    text = html.escape(text, quote=False)
    # `code`
    text = re.sub(r"`([^`]+)`", r"<code>\1</code>", text)
    # **bold** / *italic*
    text = re.sub(r"\*\*([^*]+)\*\*", r"<strong>\1</strong>", text)
    text = re.sub(r"(?<!\*)\*([^*\n]+)\*(?!\*)", r"<em>\1</em>", text)

    def link(m):
        label, href = m.group(1), m.group(2)
        href_u = html.unescape(href)
        rel = ' target="_blank" rel="noopener"' if href_u.startswith("http") else ""
        if href_u in aff_urls:
            rel = ' target="_blank" rel="sponsored noopener" class="aff-link"'
        return '<a href="%s"%s>%s</a>' % (href_u, rel, label)

    text = re.sub(r"\[([^\]]+)\]\(([^)\s]+)\)", link, text)
    return text


def md(text, aff_urls):
    lines = text.replace("\r\n", "\n").split("\n")
    out, i = [], 0
    while i < len(lines):
        line = lines[i]

        if not line.strip():
            i += 1
            continue

        # ::: callout
        m = re.match(r"^:::\s*(\w+)\s*(.*)$", line.strip())
        if m:
            kind, title = m.group(1), m.group(2).strip()
            i += 1
            body = []
            while i < len(lines) and not lines[i].strip().startswith(":::"):
                body.append(lines[i])
                i += 1
            i += 1
            inner = md("\n".join(body), aff_urls)
            cls = "callout callout-" + kind
            head = '<p class="callout-kicker">%s</p>' % _inline(title, aff_urls) if title else ""
            out.append('<aside class="%s">%s%s</aside>' % (cls, head, inner))
            continue

        # heading
        m = re.match(r"^(#{1,4})\s+(.*)$", line)
        if m:
            level = len(m.group(1))
            body = m.group(2).strip()
            anchor = slugify(re.sub(r"[`*]", "", body))
            out.append('<h%d id="%s">%s</h%d>' % (level, anchor, _inline(body, aff_urls), level))
            i += 1
            continue

        # hr
        if re.match(r"^(-{3,}|\*{3,})\s*$", line):
            out.append("<hr>")
            i += 1
            continue

        # table
        if line.strip().startswith("|") and i + 1 < len(lines) and re.match(r"^\|[\s:|-]+\|?\s*$", lines[i + 1].strip()):
            header = [c.strip() for c in line.strip().strip("|").split("|")]
            aligns = []
            for spec in [c.strip() for c in lines[i + 1].strip().strip("|").split("|")]:
                if spec.startswith(":") and spec.endswith(":"):
                    aligns.append("center")
                elif spec.endswith(":"):
                    aligns.append("right")
                else:
                    aligns.append("left")
            i += 2
            rows = []
            while i < len(lines) and lines[i].strip().startswith("|"):
                rows.append([c.strip() for c in lines[i].strip().strip("|").split("|")])
                i += 1
            out.append('<p class="scroll-hint">Scroll the table sideways for all columns &rarr;</p>')
            out.append('<div class="table-wrap"><table>')
            out.append("<thead><tr>" + "".join(
                '<th style="text-align:%s">%s</th>' % (aligns[k] if k < len(aligns) else "left", _inline(h, aff_urls))
                for k, h in enumerate(header)) + "</tr></thead>")
            out.append("<tbody>")
            for row in rows:
                cells = []
                for k, cell in enumerate(row):
                    al = aligns[k] if k < len(aligns) else "left"
                    tag = "th" if cell.startswith("**") and k == 0 else "td"
                    cells.append('<%s style="text-align:%s">%s</%s>' % (tag, al, _inline(cell, aff_urls), tag))
                out.append("<tr>" + "".join(cells) + "</tr>")
            out.append("</tbody></table></div>")
            continue

        # blockquote
        if line.lstrip().startswith(">"):
            body = []
            while i < len(lines) and lines[i].lstrip().startswith(">"):
                body.append(lines[i].lstrip()[1:].lstrip())
                i += 1
            out.append("<blockquote>%s</blockquote>" % md("\n".join(body), aff_urls))
            continue

        # lists
        if re.match(r"^\s*([-*]|\d+\.)\s+", line):
            ordered = bool(re.match(r"^\s*\d+\.", line))
            tag = "ol" if ordered else "ul"
            items, i = parse_list(lines, i, aff_urls)
            out.append("<%s>%s</%s>" % (tag, items, tag))
            continue

        # paragraph
        para = []
        while i < len(lines) and lines[i].strip() and not re.match(
                r"^(#{1,4}\s|:::\s|\||>\s*|-\s|\*\s|\d+\.\s|-{3,}\s*$)", lines[i].strip()):
            para.append(lines[i].strip())
            i += 1
        if para:
            out.append("<p>%s</p>" % _inline(" ".join(para), aff_urls))
        else:
            i += 1
    return "\n".join(out)


def parse_list(lines, i, aff_urls):
    items, depth = [], None
    current = []
    while i < len(lines):
        line = lines[i]
        m = re.match(r"^(\s*)([-*]|\d+\.)\s+(.*)$", line)
        if not m:
            break
        indent = len(m.group(1))
        if depth is None:
            depth = indent
        if indent > depth:
            # 중첩 항목은 이전 항목 안에 문단으로 붙인다
            current.append(m.group(3).strip())
            i += 1
            continue
        if current:
            items.append("<li>%s</li>" % _inline(" ".join(current), aff_urls))
        current = [m.group(3).strip()]
        i += 1
    if current:
        items.append("<li>%s</li>" % _inline(" ".join(current), aff_urls))
    return "".join(items), i


def slugify(text):
    s = re.sub(r"[^\w\s-]", "", text.lower(), flags=re.UNICODE)
    return re.sub(r"[\s_]+", "-", s).strip("-")[:60] or "section"


def parse_front_matter(text):
    if not text.startswith("---"):
        return {}, text
    end = text.find("\n---", 3)
    if end == -1:
        return {}, text
    block = text[3:end].strip("\n")
    body = text[end + 4:].lstrip("\n")
    meta = {}
    for line in block.split("\n"):
        if ":" in line:
            k, v = line.split(":", 1)
            meta[k.strip()] = v.strip().strip('"')
    return meta, body


# --------------------------------------------------------------------------- #
# 공통 레이아웃
# --------------------------------------------------------------------------- #
NAV = [("compare.html", "Compare"), ("calculator.html", "Calculator"),
       ("reviews.html", "Reviews"), ("store.html", "Store"), ("about.html", "About")]


def page(path, title, desc, body, base, extra_head="", active=None, body_class=""):
    root = "../" * path.count("/")
    canonical = base + ("/" if path == "index.html" else "/" + path)
    nav = "".join(
        '<a href="%s%s"%s>%s</a>' % (root, href, ' class="is-active"' if href == active else "", label)
        for href, label in NAV)
    return f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{html.escape(title)}</title>
<meta name="description" content="{html.escape(desc)}">
<link rel="canonical" href="{canonical}">
<meta property="og:type" content="article">
<meta property="og:title" content="{html.escape(title)}">
<meta property="og:description" content="{html.escape(desc)}">
<meta property="og:url" content="{canonical}">
<meta name="twitter:card" content="summary_large_image">
<link rel="stylesheet" href="{root}assets/styles.css">
<link rel="icon" href="{root}assets/favicon.svg" type="image/svg+xml">
{extra_head}
</head>
<body class="{body_class}">
<a class="skip" href="#main">Skip to content</a>
<header class="topbar">
  <div class="wrap topbar-inner">
    <a class="wordmark" href="{root}index.html"><span class="mark">§</span> SendMath</a>
    <nav class="nav" aria-label="Main">{nav}</nav>
    <a class="nav-cta" href="{root}calculator.html">Run the numbers</a>
  </div>
</header>
<main id="main">
{body}
</main>
<footer class="foot">
  <div class="wrap foot-inner">
    <div class="foot-brand">
      <p class="wordmark sm"><span class="mark">§</span> SendMath</p>
      <p class="muted">Independent pricing math for creator email platforms. Prices read from each vendor's own pricing page on <strong>December 1, 2026</strong>.</p>
    </div>
    <div class="foot-links">
      <p class="foot-head">Site</p>
      <a href="{root}compare.html">Comparison table</a>
      <a href="{root}calculator.html">Cost calculator</a>
      <a href="{root}reviews.html">Reviews</a>
      <a href="{root}store.html">Store</a>
      <a href="{root}about.html">Methodology</a>
    </div>
    <div class="foot-links">
      <p class="foot-head">Disclosure</p>
      <p class="tiny">Some links are affiliate links. If you buy through one, we may earn a commission at no extra cost to you. It never changes a price in a table. <a href="{root}about.html#disclosure">Read the full disclosure</a>.</p>
    </div>
  </div>
  <div class="wrap foot-bottom">
    <p class="tiny">© 2026 SendMath. Not affiliated with any vendor mentioned. Prices and commissions change &mdash; verify on the vendor page before you pay.</p>
  </div>
</footer>
<script src="{root}assets/programs.js" defer></script>
<script src="{root}assets/app.js" defer></script>
</body>
</html>
"""


def human_date(iso):
    try:
        y, m, d = [int(x) for x in iso.split("-")]
        return "%s %d, %d" % (("January February March April May June July August September October November December".split()[m - 1]), d, y)
    except Exception:
        return iso


def visit(pid, links, label="Visit"):
    url, real = links[pid]
    rel = "sponsored noopener" if real else "noopener"
    return ('<a class="visit-link" href="%s" target="_blank" rel="%s">%s &nearr;</a>'
            % (html.escape(url), rel, label))


def money(v, decimals=0):
    if v is None:
        return "—"
    if decimals:
        return "${:,.{d}f}".format(v, d=decimals)
    return "${:,.0f}".format(v)


# --------------------------------------------------------------------------- #
# 계산기 컴포넌트 (홈·계산기 페이지 공용)
# --------------------------------------------------------------------------- #
def calculator_markup():
    return """
<section class="calc" id="calculator" aria-labelledby="calc-title">
  <div class="calc-head">
    <p class="kicker">Calculator 01</p>
    <h2 id="calc-title">What will the platform cost you?</h2>
    <p class="dek">Pick your list size. Entry tier, monthly billing, USD, prices read December 1, 2026.</p>
  </div>
  <div class="calc-controls">
    <label class="field" for="listSize">
      <span>Subscribers on your list</span>
      <input id="listSize" type="number" inputmode="numeric" min="250" max="25000" step="250" value="1000">
    </label>
    <input id="listSizeRange" class="range" type="range" min="250" max="25000" step="250" value="1000" aria-label="List size slider">
    <fieldset class="plan-pick">
      <legend>Compare</legend>
      <label><input type="radio" name="planMode" value="entry" checked> Entry plan</label>
      <label><input type="radio" name="planMode" value="higher"> Higher tier</label>
    </fieldset>
  </div>
  <div class="calc-out" aria-live="polite">
    <div class="calc-answer">
      <p class="calc-big"><span id="cheapestName">—</span> <span id="cheapestPrice">—</span><span class="unit">/mo</span></p>
      <p class="calc-sub" id="cheapestNote">—</p>
    </div>
    <ul class="bars" id="costBars"></ul>
  </div>
  <p class="calc-foot">Assumes monthly billing and the entry paid plan a creator would realistically buy at that list size. Annual billing is usually 10&ndash;20% cheaper. Prices change: check the vendor page.</p>
</section>

<section class="calc" id="takehome" aria-labelledby="takehome-title">
  <div class="calc-head">
    <p class="kicker">Calculator 02</p>
    <h2 id="takehome-title">Substack vs beehiiv vs Kit: what you keep</h2>
    <p class="dek">The 10% question. Enter a subscription price and a number of paying readers.</p>
  </div>
  <div class="calc-controls">
    <label class="field" for="payPrice">
      <span>Monthly price per paying reader ($)</span>
      <input id="payPrice" type="number" inputmode="decimal" min="1" max="200" step="1" value="8">
    </label>
    <label class="field" for="payReaders">
      <span>Paying readers</span>
      <input id="payReaders" type="number" inputmode="numeric" min="1" max="20000" step="10" value="100">
    </label>
    <label class="field" for="listForPlan">
      <span>Total list size (sets the plan)</span>
      <input id="listForPlan" type="number" inputmode="numeric" min="250" max="25000" step="250" value="1000">
    </label>
  </div>
  <div class="calc-out">
    <div class="table-wrap">
      <table class="takehome-table">
        <thead><tr><th>Platform</th><th>Plan cost</th><th>Platform cut</th><th>Card fees</th><th>You keep</th></tr></thead>
        <tbody id="takehomeBody"></tbody>
      </table>
    </div>
    <p class="calc-sub" id="takehomeNote" aria-live="polite">—</p>
  </div>
  <p class="calc-foot">Card fees use Stripe&rsquo;s US rate of 2.9% + $0.30 per charge, plus 0.7% recurring billing where the platform passes it through. Kit&rsquo;s 3.5% + $0.30 already includes processing. Illustration only, not tax or legal advice.</p>
</section>
"""


# --------------------------------------------------------------------------- #
# 페이지
# --------------------------------------------------------------------------- #
def build_index(data, aff_urls, base, links):
    progs = {p["id"]: p for p in data["programs"]}
    picks = [
        ("beehiiv", "If you charge for subscriptions",
         "0% platform cut on paid subscribers, an ad network on the same bill, and a 50% partner commission for 12 months."),
        ("kit", "If you are still at $0",
         "Free up to 10,000 subscribers with unlimited broadcasts. You only pay when you need automations or a bigger list."),
        ("systeme", "If you want the biggest cut",
         "60% lifetime recurring and no application. The lowest entry price of the three, and the most commission per dollar."),
    ]
    cards = "".join(
        f"""<article class="pick">
  <p class="pick-kicker">{label}</p>
  <h3><a href="compare.html#{pid}">{progs[pid]['name']}</a></h3>
  <p>{why}</p>
  <dl class="pick-stats">
    <div><dt>Commission</dt><dd>{progs[pid]['commission_label']}</dd></div>
    <div><dt>{progs[pid]['entry_plan']} plan</dt><dd>{money(progs[pid]['entry_price'])}/mo @ 1,000</dd></div>
    <div><dt>Payout</dt><dd>{html.escape(progs[pid]['payout'].split(':')[0])}</dd></div>
  </dl>
  <p class="pick-actions"><a class="pick-link" href="compare.html#{pid}">Full terms &rarr;</a> {visit(pid, links)}</p>
</article>"""
        for pid, label, why in picks)

    rows = ""
    for p in data["programs"]:
        rows += f"""<tr>
  <th scope="row"><a href="compare.html#{p['id']}">{p['name']}</a></th>
  <td>{p['commission_label']}</td>
  <td>{p['duration_label']}</td>
  <td class="num">{money(p['entry_price'])}</td>
  <td>{p['cookie']}</td>
  <td class="num">{money(p['commission_example'], 2)}</td>
  <td class="visit">{visit(p['id'], links)}</td>
</tr>"""

    reviews = reviews_list()
    review_cards = "".join(
        f"""<article class="post-card">
  <p class="pick-kicker">{r['kicker']}</p>
  <h3><a href="comparisons/{r['slug']}.html">{r['title']}</a></h3>
  <p>{r['dek']}</p>
  <p class="tiny muted">{r['read']} min read</p>
</article>"""
        for r in reviews)

    body = f"""
<section class="hero wrap">
  <p class="kicker">Independent · Prices verified December 1, 2026</p>
  <h1>What creator email platforms actually cost, in 2026.</h1>
  <p class="dek-lg">Seven email and newsletter platforms, compared on the numbers that decide it: the plan price at your list size, the platform&rsquo;s cut of your subscription revenue, and what it takes to leave.</p>
  <div class="hero-actions">
    <a class="btn" href="calculator.html">Run your numbers</a>
    <a class="btn ghost" href="compare.html">See all seven</a>
  </div>
  <p class="tiny muted">Substack&rsquo;s 10% is the benchmark. We have no affiliate relationship with Substack, so it never wins a table.</p>
  <aside class="hero-facts" aria-label="At a glance">
    <div><p class="fact-num">$0</p><p class="fact-label">cheapest plan for a 5,000 list (systeme.io, 5,000 contacts)</p></div>
    <div><p class="fact-num">60%</p><p class="fact-label">largest lifetime commission (systeme.io, no approval)</p></div>
    <div><p class="fact-num">$590</p><p class="fact-label">monthly revenue where Substack&rsquo;s 10% passes beehiiv&rsquo;s plan</p></div>
  </aside>
</section>

<section class="wrap section">
  <div class="section-head">
    <p class="kicker">The short answer</p>
    <h2>Three picks, three different jobs.</h2>
  </div>
  <div class="picks">{cards}</div>
</section>

<section class="wrap section" id="table">
  <div class="section-head">
    <p class="kicker">The numbers</p>
    <h2>Seven programs, one table.</h2>
    <p class="dek">Entry plan at 1,000 subscribers, monthly billing. &ldquo;Per referral&rdquo; is what one paying customer pays you each month on that plan.</p>
  </div>
  <p class="scroll-hint">Scroll the table sideways for all columns &rarr;</p>
  <div class="table-wrap">
    <table class="cmp">
      <thead><tr>
        <th scope="col">Platform</th><th scope="col">Commission</th><th scope="col">Window</th>
        <th scope="col" class="num">Entry plan</th><th scope="col">Cookie</th><th scope="col" class="num">Per referral / mo</th><th scope="col">&nbsp;</th>
      </tr></thead>
      <tbody>{rows}</tbody>
    </table>
  </div>
  <p class="tiny muted">Window = how long commissions keep coming. &ldquo;Lifetime&rdquo; means for as long as the customer pays.</p>
</section>

<div class="wrap">{calculator_markup()}</div>

<section class="wrap section">
  <div class="section-head">
    <p class="kicker">Reviews</p>
    <h2>The three decisions people actually face.</h2>
  </div>
  <div class="posts">{review_cards}</div>
</section>

<section class="wrap section band">
  <div class="band-inner">
    <div>
      <p class="kicker">Method</p>
      <h2>Every number has a link.</h2>
      <p class="dek">Prices come from each vendor&rsquo;s own pricing page, commissions from its affiliate page and terms, payout rules from its help centre. Where two vendor pages disagree, we say so instead of picking the nicer one.</p>
    </div>
    <a class="btn" href="about.html">How we work</a>
  </div>
</section>
"""
    return page("index.html", "SendMath — what creator email platforms actually cost (2026)",
                "Independent comparison of beehiiv, Kit, systeme.io, ClickFunnels, GetResponse, MailerLite and AWeber: plan prices, commission terms and the math behind a paid newsletter.",
                body, base, active=None, body_class="home")


def reviews_list():
    """content/*.md 프런트매터에서 목록을 만든다."""
    out = []
    for fn in sorted(os.listdir(CONTENT)):
        if not fn.endswith(".md"):
            continue
        with open(os.path.join(CONTENT, fn), encoding="utf-8") as f:
            meta, body = parse_front_matter(f.read())
        out.append({
            "slug": meta.get("slug", fn[:-3]),
            "title": meta.get("title", fn),
            "dek": meta.get("dek", ""),
            "kicker": meta.get("kicker", "Comparison"),
            "read": max(3, round(len(body.split()) / 220)),
        })
    return out


def build_compare(data, aff_urls, base, links):
    rows = ""
    for p in data["programs"]:
        rows += f"""<tr>
  <th scope="row"><a href="#{p['id']}">{p['name']}</a></th>
  <td>{p['commission_label']}<br><span class="tiny muted">{html.escape(p['network'])}</span></td>
  <td>{p['duration_label']}</td>
  <td>{p['cookie']}</td>
  <td class="num">{money(p['entry_price'])}<br><span class="tiny muted">{p['entry_plan']}</span></td>
  <td class="num">{money(p['commission_example'], 2)}</td>
  <td>{html.escape(p['approval'])}</td>
  <td class="visit">{visit(p['id'], links)}</td>
</tr>"""

    details = ""
    for p in data["programs"]:
        strengths = "".join(f"<li>{html.escape(s)}</li>" for s in p["strengths"])
        weaknesses = "".join(f"<li>{html.escape(s)}</li>" for s in p["weaknesses"])
        sources = "".join(
            f'<li><a href="{u}" target="_blank" rel="noopener">{u.replace("https://", "")}</a></li>' for u in p["sources"])
        details += f"""
<article class="prog" id="{p['id']}">
  <header class="prog-head">
    <div>
      <h2>{p['name']}</h2>
      <p class="dek">{html.escape(p['best_for'])}</p>
    </div>
    <p class="prog-rate">{p['commission_label']}</p>
  </header>
  <dl class="spec">
    <div><dt>Commission detail</dt><dd>{html.escape(p['commission_note'])}</dd></div>
    <div><dt>Window</dt><dd>{p['duration_label']}</dd></div>
    <div><dt>Cookie / attribution</dt><dd>{p['cookie']}</dd></div>
    <div><dt>Approval</dt><dd>{html.escape(p['approval'])} ({html.escape(p['approval_days'])})</dd></div>
    <div><dt>Payout</dt><dd>{html.escape(p['payout'])}</dd></div>
    <div><dt>Minimum</dt><dd>{html.escape(p['payout_min'])}</dd></div>
    <div><dt>Schedule</dt><dd>{html.escape(p['payout_schedule'])}</dd></div>
    <div><dt>Hold</dt><dd>{html.escape(p['hold'])}</dd></div>
    <div><dt>Entry plan</dt><dd>{p['entry_plan']} &mdash; {money(p['entry_price'])}/mo ({html.escape(p['entry_at'])})</dd></div>
    <div><dt>Take on sales</dt><dd>{html.escape(p['revenue_share'])}</dd></div>
  </dl>
  <div class="prog-cols">
    <div><p class="mini-head">Good</p><ul class="ticks">{strengths}</ul></div>
    <div><p class="mini-head">Watch out</p><ul class="crosses">{weaknesses}</ul></div>
  </div>
  <p class="tiny muted">Sources: </p>
  <ul class="sources">{sources}</ul>
  <p><a class="link-arrow" href="{p['apply_url']}" target="_blank" rel="noopener">Official affiliate page &rarr;</a></p>
</article>"""

    ref_rows = "".join(
        f"<tr><th scope=\"row\">{html.escape(r['name'])}</th><td>No affiliate program</td><td>{'10%' if r.get('take_rate') else '0%'} of subscription revenue</td><td>{html.escape(r['note'])}</td></tr>"
        for r in data["reference"])

    body = f"""
<section class="wrap page-head">
  <p class="kicker">Comparison · verified December 1, 2026</p>
  <h1>Seven recurring programs, side by side.</h1>
  <p class="dek-lg">Commission rates lie when the window is short and the plan is cheap. This table shows the rate, the window, the cookie and the entry price together, because that combination is what actually pays.</p>
</section>

<section class="wrap section">
  <p class="scroll-hint">Scroll the table sideways for all columns &rarr;</p>
  <div class="table-wrap">
    <table class="cmp wide">
      <thead><tr>
        <th scope="col">Platform</th><th scope="col">Commission</th><th scope="col">Window</th>
        <th scope="col">Cookie</th><th scope="col" class="num">Entry plan</th>
        <th scope="col" class="num">Per referral / mo</th><th scope="col">Approval</th><th scope="col">&nbsp;</th>
      </tr></thead>
      <tbody>{rows}</tbody>
    </table>
  </div>
  <p class="tiny muted">Per-referral figures assume the entry plan at 1,000 subscribers on monthly billing, and the base commission rate before tier bonuses.</p>
</section>

<section class="wrap section">
  <div class="section-head">
    <p class="kicker">Detail</p>
    <h2>What each program actually commits to.</h2>
  </div>
  {details}
</section>

<section class="wrap section">
  <div class="section-head">
    <p class="kicker">Reference</p>
    <h2>Two platforms with no affiliate program.</h2>
    <p class="dek">They stay in the comparisons because they are the benchmarks, not the offer.</p>
  </div>
  <p class="scroll-hint">Scroll the table sideways for all columns &rarr;</p>
  <div class="table-wrap">
    <table class="cmp">
      <thead><tr><th scope="col">Platform</th><th scope="col">Program</th><th scope="col">Take on revenue</th><th scope="col">Why it is here</th></tr></thead>
      <tbody>{ref_rows}</tbody>
    </table>
  </div>
</section>
"""
    return page("compare.html", "Recurring affiliate terms, seven programs (2026) — SendMath",
                "Commission rate, window, cookie, entry price and payout terms for seven creator email affiliate programs, read from each vendor's own pages on December 1, 2026.",
                body, base, active="compare.html")


def build_calculator(data, aff_urls, base):
    body = f"""
<section class="wrap page-head">
  <p class="kicker">Calculator · pinned to December 1, 2026 prices</p>
  <h1>Two calculators, one decision.</h1>
  <p class="dek-lg">First: what the platform costs at your list size. Second: what you keep once a platform takes its cut of subscription revenue. Both run on the same price data as the tables.</p>
</section>
<div class="wrap">{calculator_markup()}</div>
<section class="wrap section narrow">
  <h2>How to read the output</h2>
  <p>A $39 plan is not &ldquo;cheap&rdquo; if it charges 3.5% + 30&cent; on every sale and you sell a $5 newsletter. A $59 plan is not &ldquo;expensive&rdquo; if it takes 0% and you sell a $10 newsletter to 300 people. The second calculator is where that flips: at 300 readers paying $10, the 10% cut is $300 a month, which is more than any plan on this page.</p>
  <p>Two rules keep this honest. Compare total cost at <em>your</em> list size, not at the vendor&rsquo;s headline number. And compare the fee on <em>your</em> price per reader, because a fixed 30&cent; hurts a $5 subscription more than a 10% cut hurts a $30 one.</p>
  <h2>What the calculators do not include</h2>
  <ul>
    <li>Annual billing discounts (usually 10&ndash;20%). The tables use monthly billing, the worse case.</li>
    <li>International card fees, which Stripe adds on top.</li>
    <li>Migration, design or deliverability consulting costs.</li>
    <li>Taxes. Nothing here is tax advice.</li>
  </ul>
  <p class="tiny muted">Stripe&rsquo;s standard US rate is 2.9% + $0.30 per domestic card charge, with an extra 1.5% on international cards; recurring billing may add 0.7%. Kit&rsquo;s 3.5% + $0.30 is stated by Kit to include card processing. Substack takes 10% of each transaction plus Stripe fees.</p>
</section>
"""
    return page("calculator.html", "Email platform cost calculator (2026 prices) — SendMath",
                "Work out what beehiiv, Kit, systeme.io, ClickFunnels, GetResponse, MailerLite or AWeber costs at your list size, and what you keep after a platform's cut of subscription revenue.",
                body, base, active="calculator.html")


def build_reviews(aff_urls, base):
    reviews = reviews_list()
    cards = "".join(
        f"""<article class="post-card">
  <p class="pick-kicker">{r['kicker']}</p>
  <h3><a href="comparisons/{r['slug']}.html">{r['title']}</a></h3>
  <p>{r['dek']}</p>
  <p class="tiny muted">{r['read']} min read</p>
</article>"""
        for r in reviews)
    body = f"""
<section class="wrap page-head">
  <p class="kicker">Reviews</p>
  <h1>Three decisions, worked through with numbers.</h1>
  <p class="dek-lg">Every review here starts from a real choice a creator has to make, then prices both sides of it at three list sizes.</p>
</section>
<section class="wrap section"><div class="posts">{cards}</div></section>
"""
    return page("reviews.html", "Reviews — SendMath",
                "Number-first reviews of the creator email platforms we track.", body, base, active="reviews.html")


def build_about(data, aff_urls, base):
    body = f"""
<section class="wrap page-head narrow">
  <p class="kicker">Methodology</p>
  <h1>How this site makes money, and how it stays honest.</h1>
</section>
<section class="wrap section narrow prose">
  <h2 id="disclosure">Affiliate disclosure</h2>
  <p>Some links on this site are affiliate links. If you sign up for a platform through one, that platform may pay us a commission. You pay the same price either way, and no vendor has ever asked us to change one.</p>
  <p>Three rules follow from that:</p>
  <ol>
    <li><strong>The table is the same for everyone.</strong> Prices and commissions come from vendor pages, not from negotiations.</li>
    <li><strong>Programs with no affiliate program still get compared.</strong> Substack has no program here, and it wins the &ldquo;cheapest to start&rdquo; row anyway, because it does.</li>
    <li><strong>Where a vendor undercuts our own offer, we write that down.</strong> A cheaper competitor in a table is worth more than a recommendation you stop trusting.</li>
  </ol>
  <h2 id="prices">Where the numbers come from</h2>
  <p>Plan prices: each vendor&rsquo;s own pricing page, read on December 1, 2026, at the entry subscriber tier with monthly billing. Commission terms: each vendor&rsquo;s affiliate page plus its terms of service or help centre. Payout rules: the payment processor documentation (PartnerStack, Dub, Tipalti) where the vendor hands payouts to one.</p>
  <p>Where two official pages disagree, the disagreement is published rather than resolved. GetResponse is the example this month: its affiliate page and its help centre give different payout dates.</p>
  <h2 id="limits">What this site is not</h2>
  <p>It is not a deliverability test. Nobody here has sent mail through all seven platforms for a year, so we do not pretend to rank inbox placement. It is not legal, tax or financial advice. And it is not a promise about earnings: commissions depend on programs changing nothing, which none of them promise.</p>
  <h2>Contact</h2>
  <p>Corrections are welcome and get a dated note in the article. Write to <a href="mailto:hello@sendmath.example">hello@sendmath.example</a> with the page and the number you think is wrong.</p>
</section>
"""
    return page("about.html", "Methodology and affiliate disclosure — SendMath",
                "How SendMath sources prices, ranks programs, and handles affiliate links.",
                body, base, active="about.html")


STORE_PRODUCTS = [
    {
        "kicker": "Start with the free file",
        "name": "ATS Board Index 2026 — Free Sample",
        "price": "$0+",
        "price_note": "pay what you want",
        "contains": "preview_50.csv · verification report",
        "url": "https://mangunyson.gumroad.com/l/ats-board-index-sample",
        "pitch": "50 real boards cut from the 2,820, with every column the paid file has: API endpoint, live role count, remote share, salary-transparency share, roles posted in the last 30 days, top departments and locations, country, request status, check date.",
    },
    {
        "kicker": "The whole index",
        "name": "ATS Board Index 2026 — Full Index",
        "price": "$49",
        "price_note": "one-time",
        "contains": "CSV · JSON · XLSX · 99,240 roles · 4 scripts",
        "url": "https://mangunyson.gumroad.com/l/ats-board-index-2026",
        "pitch": "2,820 verified job-board endpoints and the 99,240 roles they carry, every row checked against a live call on 2026-12-01, with the tools to pull and re-verify the snapshot yourself.",
    },
    {
        "kicker": "Just the board list",
        "name": "ATS Board Index 2026 — Board List",
        "price": "$29",
        "price_note": "one-time",
        "contains": "CSV · JSON · XLSX · field dictionary",
        "url": "https://mangunyson.gumroad.com/l/ats-board-index-lite",
        "pitch": "The company-to-ATS-to-token map on its own — the expensive half of any job-board collector — without the role snapshot you may not need.",
    },
    {
        "kicker": "Stays current",
        "name": "ATS Board Index — Monthly Refresh",
        "price": "$12",
        "price_note": "per month, membership",
        "contains": "full index, every month",
        "url": "https://mangunyson.gumroad.com/l/ats-board-index-refresh",
        "pitch": "For teams that query the index in production: boards that close and endpoints that move get corrected every month instead of once a year.",
    },
]


def build_store(base):
    cards = "".join(
        f"""<article class="pick">
  <p class="pick-kicker">{p['kicker']}</p>
  <h3><a href="{p['url']}" target="_blank" rel="noopener">{p['name']}</a></h3>
  <p>{p['pitch']}</p>
  <dl class="pick-stats">
    <div><dt>Price</dt><dd>{p['price']} <span class="tiny">{p['price_note']}</span></dd></div>
    <div><dt>Files</dt><dd>{p['contains']}</dd></div>
  </dl>
  <p class="pick-actions"><a class="pick-link" href="{p['url']}" target="_blank" rel="noopener">View on Gumroad &rarr;</a></p>
</article>"""
        for p in STORE_PRODUCTS)
    body = f"""
<section class="wrap page-head">
  <p class="kicker">Store</p>
  <h1>Datasets we build and sell.</h1>
  <p class="dek-lg">The comparison tables cover email platforms. This is the other thing we make: hiring data, checked endpoint by endpoint and sold on Gumroad. Same rule as the tables &mdash; what the file holds is written on the box.</p>
</section>
<section class="wrap section">
  <div class="picks">{cards}</div>
  <p class="tiny muted">Our own products, not affiliate links. Sold through Gumroad in USD; Gumroad shows your local currency at checkout. The licence covers personal and internal team use, including client work &mdash; no reselling or redistributing the files as a dataset.</p>
</section>
"""
    return page("store.html", "Store — ATS Board Index 2026 datasets — SendMath",
                "The ATS Board Index 2026: 2,820 verified job-board endpoints and 99,240 live roles, with a free 50-board sample to judge the data first.",
                body, base, active="store.html")


def build_article(slug, meta, body_md, aff_urls, base):
    rendered = md(body_md, aff_urls)
    title = meta.get("title", slug)
    desc = meta.get("description", meta.get("dek", ""))
    kicker = meta.get("kicker", "Comparison")
    updated = meta.get("updated", "2026-12-01")
    pretty = human_date(updated)
    schema = {
        "@context": "https://schema.org",
        "@type": "Article",
        "headline": title,
        "description": desc,
        "datePublished": meta.get("published", updated),
        "dateModified": updated,
        "author": {"@type": "Organization", "name": "SendMath"},
        "publisher": {"@type": "Organization", "name": "SendMath"},
        "mainEntityOfPage": f"{base}/comparisons/{slug}.html",
    }
    extra = '<script type="application/ld+json">%s</script>' % json.dumps(schema, ensure_ascii=False)
    body = f"""
<article class="wrap article">
  <header class="article-head">
    <p class="kicker">{html.escape(kicker)} · updated {pretty}</p>
    <h1>{html.escape(title)}</h1>
    <p class="dek-lg">{html.escape(meta.get('dek', ''))}</p>
    <p class="byline">By SendMath · {max(3, round(len(body_md.split()) / 220))} min read · <a href="../about.html#disclosure">Affiliate disclosure</a></p>
  </header>
  <div class="prose">
{rendered}
  </div>
  <footer class="article-foot">
    <p class="kicker">Next</p>
    <p><a class="link-arrow" href="../calculator.html">Run your own numbers &rarr;</a></p>
    <p><a class="link-arrow" href="../compare.html">All seven programs, side by side &rarr;</a></p>
  </footer>
</article>
"""
    return page("comparisons/%s.html" % slug, title, desc, body, base, extra_head=extra, active="reviews.html")


# --------------------------------------------------------------------------- #
# 실행
# --------------------------------------------------------------------------- #
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--links", default=None)
    ap.add_argument("--base", default=None)
    args = ap.parse_args()

    data = load_data()
    base = (args.base or data["meta"]["site_url"]).rstrip("/")
    affiliates = load_affiliates(args.links or (os.path.join(ROOT, "affiliates.json") if os.path.exists(os.path.join(ROOT, "affiliates.json")) else None))

    # 자리표시자 → URL (없으면 공식 페이지로 폴백, class로 표시)
    token_url, pending, real = {}, [], set()
    for p in data["programs"]:
        tok = p["placeholder"]
        url = affiliates.get(tok) or affiliates.get(tok.strip("[]")) or ""
        if not url:
            url = p["official_url"]
            pending.append(tok)
        else:
            real.add(url)
        token_url[tok] = url
    aff_urls = real  # 실제 제휴 링크만 rel="sponsored" 로 표시
    links = {q["id"]: (token_url[q["placeholder"]], token_url[q["placeholder"]] in real)
             for q in data["programs"]}

    def resolve(text):
        for tok, url in token_url.items():
            text = text.replace(tok, url)
        return text

    os.makedirs(os.path.join(ROOT, "comparisons"), exist_ok=True)
    written = []

    for fn, html_text in (
        ("index.html", build_index(data, aff_urls, base, links)),
        ("compare.html", build_compare(data, aff_urls, base, links)),
        ("calculator.html", build_calculator(data, aff_urls, base)),
        ("reviews.html", build_reviews(aff_urls, base)),
        ("store.html", build_store(base)),
        ("about.html", build_about(data, aff_urls, base)),
    ):
        with open(os.path.join(ROOT, fn), "w", encoding="utf-8") as f:
            f.write(resolve(html_text))
        written.append(fn)

    for fn in sorted(os.listdir(CONTENT)):
        if not fn.endswith(".md"):
            continue
        with open(os.path.join(CONTENT, fn), encoding="utf-8") as f:
            meta, body_md = parse_front_matter(f.read())
        slug = meta.get("slug", fn[:-3])
        out = build_article(slug, meta, resolve(body_md), aff_urls, base)
        with open(os.path.join(ROOT, "comparisons", slug + ".html"), "w", encoding="utf-8") as f:
            f.write(out)
        written.append("comparisons/" + slug + ".html")

    # programs.js (계산기용)
    js = "window.SENDMATH = " + json.dumps({
        "programs": [{k: p[k] for k in ("id", "name", "entry_plan", "entry_price", "commission_rate",
                                        "commission_example", "duration_months", "price_tiers", "take_rate")
                      if k in p} for p in data["programs"]],
        "reference": data["reference"],
        "verified": data["meta"]["verified_on"],
    }, ensure_ascii=False) + ";\n"
    with open(os.path.join(ROOT, "assets", "programs.js"), "w", encoding="utf-8") as f:
        f.write(js)

    # robots + sitemap
    with open(os.path.join(ROOT, "robots.txt"), "w", encoding="utf-8") as f:
        f.write("User-agent: *\nAllow: /\nSitemap: %s/sitemap.xml\n" % base)
    locs = [base + "/"] + ["%s/%s" % (base, w) for w in written if w != "index.html"]
    urls = "".join("  <url><loc>%s</loc><lastmod>%s</lastmod></url>\n" % (loc, data["meta"]["verified_on"])
                   for loc in locs)
    with open(os.path.join(ROOT, "sitemap.xml"), "w", encoding="utf-8") as f:
        f.write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n%s</urlset>\n' % urls.replace("/index.html", "/"))

    print("built %d pages → %s" % (len(written), ROOT))
    if pending:
        print("pending affiliate links (%d): %s" % (len(pending), ", ".join(pending)))
    else:
        print("all affiliate links resolved")
    return 0


if __name__ == "__main__":
    sys.exit(main())
