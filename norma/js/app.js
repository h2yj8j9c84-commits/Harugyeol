/* ============================================================
   NORMA — 병의원 규제 대장 (MVP)
   Vanilla JS · localStorage 영속 · 단일 페이지
   ============================================================ */
(function () {
  'use strict';

  var KEY = 'norma.state.v1';
  var CHANNELS = ['네이버 플레이스', '블로그', '인스타그램', '유튜브', '홈페이지'];
  var PLAN = {
    core: { name: 'Core', price: 390000, tag: '1개 지점', desc: '광고 심의 대장 + 비급여 가격 변동 기록' },
    growth: { name: 'Growth', price: 590000, tag: '1~2개 지점 · 주력', desc: '+ 후기 동의·삭제 증빙 · 행정 기한 · 대행사 연동' },
    multi: { name: 'Multi', price: 990000, tag: '2~3개 지점', desc: '+ 다지점 통합 · 제휴 행정사 · 1클릭 감사 방어 리포트' },
    agency: { name: 'Agency', price: 1990000, tag: '대행사 · 행정사', desc: '화이트라벨 20곳 클라이언트 관리' }
  };
  var ROUTE_TITLE = {
    dashboard: ['대시보드', '오늘의 리스크'],
    ads: ['M1 광고 심의', '광고 심의 대장'],
    prices: ['M2 비급여', '비급여 가격 변동 기록'],
    reviews: ['M3 후기 동의', '후기 동의·삭제 증빙'],
    deadlines: ['M4 행정 기한', '행정 기한 캘린더'],
    report: ['감사 방어', '1클릭 소명 리포트'],
    plans: ['요금제', '요금제와 플랜 관리'],
    clients: ['대행사', '클라이언트 포트폴리오']
  };

  /* ---------------- state ---------------- */
  function seedCopy() { return JSON.parse(JSON.stringify(window.NORMA_SEED)); }
  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) { var s = JSON.parse(raw); if (s && s.hospitals && s.ads) return s; }
    } catch (e) { /* ignore */ }
    var s0 = seedCopy();
    try { localStorage.setItem(KEY, JSON.stringify(s0)); } catch (e) { /* ignore */ }
    return s0;
  }
  var S = load();
  var UI = { route: 'dashboard', q: '', channel: '전체', status: '전체' };

  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ignore */ } }
  function uid(p) { return p + '-' + Math.random().toString(36).slice(2, 8); }

  /* ---------------- utils ---------------- */
  function $(s, r) { return (r || document).querySelector(s); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function isoOf(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function todayISO() { var t = new Date(); t.setHours(12, 0, 0, 0); return isoOf(t); }
  function parseISO(iso) { var p = String(iso || '').split('-'); return new Date(+p[0], (+p[1] || 1) - 1, +p[2] || 1); }
  function daysUntil(iso) { if (!iso) return null; return Math.round((parseISO(iso) - parseISO(todayISO())) / 86400000); }
  function addDays(iso, n) { var d = parseISO(iso); d.setDate(d.getDate() + n); return isoOf(d); }
  function fmtDate(iso) { if (!iso) return '—'; return String(iso).replace(/-/g, '.'); }
  function fmtShort(iso) { if (!iso) return '—'; return String(iso).slice(5).replace('-', '.'); }
  function won(n) { return Number(n || 0).toLocaleString('ko-KR'); }
  function ddayLabel(n) {
    if (n == null) return '—';
    if (n === 0) return 'D-DAY';
    return n > 0 ? 'D-' + n : 'D+' + Math.abs(n);
  }
  function ddayClass(n) { if (n == null) return 'ok'; if (n < 0) return 'bad'; if (n <= 14) return 'warn'; return 'ok'; }
  function nowHM() {
    var d = new Date();
    return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  }
  function todayLong() {
    var d = new Date();
    var w = ['일', '월', '화', '수', '목', '금', '토'][d.getDay()];
    return d.getFullYear() + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + String(d.getDate()).padStart(2, '0') + ' (' + w + ')';
  }

  var ICON = {
    dashboard: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/></svg>',
    ads: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 9v6a1 1 0 0 0 1 1h2l4 4V4L7 8H5a1 1 0 0 0-1 1Z"/><path d="M16 8.5a5 5 0 0 1 0 7"/></svg>',
    prices: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0l-7.2-7.2A2 2 0 0 1 3 12V4a1 1 0 0 1 1-1h8a2 2 0 0 1 1.4.6l7.2 7.2a2 2 0 0 1 0 2.6Z"/><circle cx="7.5" cy="7.5" r="1.4"/></svg>',
    reviews: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M21 12a8 8 0 0 1-8 8H8l-4 3v-4.5A8 8 0 0 1 13 4a8 8 0 0 1 8 8Z"/></svg>',
    deadlines: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18"/></svg>',
    report: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z"/><path d="M14 3v5h5M9 13h6M9 17h4"/></svg>',
    plans: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19"/></svg>',
    clients: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 21V6a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v15"/><path d="M15 10h3a2 2 0 0 1 2 2v9M8 8h3M8 12h3M8 16h3M3 21h18"/></svg>',
    search: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    plus: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M12 5v14M5 12h14"/></svg>',
    check: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="m5 13 4 4L19 7"/></svg>',
    alert: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9 2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/></svg>',
    x: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18M6 6l12 12"/></svg>',
    print: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="7" rx="1"/></svg>',
    shield: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M12 3 4 6v6c0 5 3.4 8.3 8 9 4.6-.7 8-4 8-9V6Z"/><path d="m9 12 2 2 4-4"/></svg>'
  };

  /* ---------------- selectors ---------------- */
  function hospital(id) { id = id || S.activeHospitalId; for (var i = 0; i < S.hospitals.length; i++) if (S.hospitals[i].id === id) return S.hospitals[i]; return S.hospitals[0]; }
  function hid() { return hospital().id; }
  function adsOf(id) { id = id || hid(); return S.ads.filter(function (a) { return a.hospitalId === id; }); }
  function pricesOf(id) { id = id || hid(); return S.prices.filter(function (p) { return p.hospitalId === id; }); }
  function reviewsOf(id) { id = id || hid(); return S.reviews.filter(function (r) { return r.hospitalId === id; }); }
  function deadlinesOf(id) { id = id || hid(); return S.deadlines.filter(function (d) { return d.hospitalId === id; }); }
  function adById(id) { for (var i = 0; i < S.ads.length; i++) if (S.ads[i].id === id) return S.ads[i]; return null; }

  function dispStatus(ad) {
    if (ad.status !== '승인') return ad.status;
    var n = daysUntil(ad.validTo);
    if (n == null) return '승인';
    if (n < 0) return '만료';
    if (n <= 90) return '만료임박';
    return '승인';
  }
  function priceDue(p) { return p.changedAt ? addDays(p.changedAt, 10) : ''; }
  function priceState(p) {
    if (!p.changedAt) return '변동 없음';
    if (p.reportedAt) return '보고 완료';
    var n = daysUntil(priceDue(p));
    if (n < 0) return '기한 초과';
    return '보고 대기';
  }

  /* ---------------- risk & score ---------------- */
  function scoreOf(id) {
    var s = 100;
    adsOf(id).forEach(function (a) {
      var st = dispStatus(a);
      if (st === '만료') s -= 12;
      else if (st === '만료임박') s -= 5;
      else if (st === '보완') s -= 6;
      else if (st === '심의중') s -= 2;
    });
    pricesOf(id).forEach(function (p) {
      if (p.changedAt && !p.reportedAt) s -= (daysUntil(priceDue(p)) < 0 ? 10 : 4);
    });
    reviewsOf(id).forEach(function (r) { if (!r.deletedAt && !r.consentAt) s -= 6; });
    deadlinesOf(id).forEach(function (d) {
      if (d.doneAt) return;
      var n = daysUntil(d.due);
      if (n < 0) s -= 8; else if (n <= 14) s -= 3;
    });
    return Math.max(0, Math.min(100, s));
  }
  function scoreLabel(s) { return s >= 85 ? '양호' : s >= 70 ? '주의' : '위험'; }

  function riskList(id) {
    var out = [];
    adsOf(id).forEach(function (a) {
      var st = dispStatus(a), n = daysUntil(a.validTo);
      if (st === '만료') out.push({ sev: 'high', t: '심의필이 만료된 광고가 게시 중', m: [a.title, a.channel, '심의필 ' + (a.reviewNo || '없음')], n: n, route: 'ads', label: '대장 열기' });
      else if (st === '만료임박') out.push({ sev: 'mid', t: '심의필 만료 임박 — 재심의 준비', m: [a.title, a.channel, a.reviewNo], n: n, route: 'ads', label: '재심의' });
      else if (st === '보완') out.push({ sev: 'mid', t: '보완 요청 미처리 — 게시 보류', m: [a.title, a.channel, a.resultNote], n: daysUntil(a.submittedAt), route: 'ads', label: '처리' });
      else if (st === '심의중' && daysUntil(a.submittedAt) < -10) out.push({ sev: 'low', t: '심의 접수 후 10일 경과 — 위원회 문의', m: [a.title, a.channel, '접수 ' + fmtDate(a.submittedAt)], n: daysUntil(a.submittedAt), route: 'ads', label: '확인' });
    });
    pricesOf(id).forEach(function (p) {
      if (p.changedAt && !p.reportedAt && daysUntil(priceDue(p)) <= 10) {
        out.push({ sev: daysUntil(priceDue(p)) < 0 ? 'high' : 'mid', t: '비급여 가격 변경 — 10일 내 보고', m: [p.item, won(p.prevPrice) + ' → ' + won(p.price) + '원'], n: daysUntil(priceDue(p)), route: 'prices', label: '보고' });
      }
    });
    reviewsOf(id).forEach(function (r) {
      if (!r.deletedAt && !r.consentAt) out.push({ sev: 'high', t: '동의 증빙 없는 후기가 게시됨', m: [r.patient, r.channel, fmtDate(r.postedAt) + ' 게시'], n: daysUntil(r.postedAt), route: 'reviews', label: '조치' });
    });
    deadlinesOf(id).forEach(function (d) {
      if (d.doneAt) return;
      var n = daysUntil(d.due);
      if (n <= 14) out.push({ sev: n < 0 ? 'high' : 'mid', t: d.title, m: [d.kind, d.owner], n: n, route: 'deadlines', label: '확인' });
    });
    var rank = { high: 0, mid: 1, low: 2 };
    out.sort(function (a, b) { return rank[a.sev] - rank[b.sev] || (a.n || 0) - (b.n || 0); });
    return out;
  }

  function badgeCounts(id) {
    var r = riskList(id);
    return {
      ads: adsOf(id).filter(function (a) { var s = dispStatus(a); return s === '보완' || s === '만료' || s === '만료임박'; }).length,
      prices: pricesOf(id).filter(function (p) { return p.changedAt && !p.reportedAt; }).length,
      reviews: reviewsOf(id).filter(function (r) { return !r.deletedAt && !r.consentAt; }).length,
      deadlines: deadlinesOf(id).filter(function (d) { return !d.doneAt && daysUntil(d.due) <= 14; }).length,
      total: r.length
    };
  }

  /* ---------------- mock review (모의 검수) ---------------- */
  var RULES = [
    { re: /\d+\s*%\s*(할인|DC|dc|할인권)/, risk: '높음', clause: '의료법 §56②13 — 비급여 진료비용의 할인·면제 내용 광고 금지', alt: '가격 안내 문구로 대체 (예: "비급여 항목별 비용은 홈페이지 고지 참조")' },
    { re: /(최고|최상|최강|1위|국내\s*유일|유일한|최초의)/, risk: '높음', clause: '의료법 §56②3 — 비교·최상급 표현 금지', alt: '"풍부한 시술 경험" 등 확인 가능한 사실 표현' },
    { re: /(부작용\s*(이|가)?\s*(없|無)|100\s*%|무조건|완치|보장합니다|보장됩니다)/, risk: '높음', clause: '의료법 §56②1·2 — 치료효과 오인·보장 표현 금지', alt: '"개인에 따라 차이가 있을 수 있습니다" 병기' },
    { re: /(전후|비포\s*앤\s*애프터|before|after)/i, risk: '중간', clause: '치과의료광고심의 기준 — 전후 사진은 심의 대상', alt: '전후 사진에는 심의필 번호를 함께 표시' },
    { re: /(특가|파격|반값|떨이|재발\s*없는|통증\s*없는)/, risk: '중간', clause: '비급여 할인 또는 효과 보장으로 해석될 수 있음', alt: '진료 항목·과정 안내로 표현 변경' },
    { re: /(체험단|체험\s*후기|후기\s*이벤트|지인\s*추천)/, risk: '중간', clause: '의료법 §56②2 — 치료경험담, 대가성 표시 및 동의 필요', alt: '대가성 문구 병기 + 후기 동의 증빙 등록' }
  ];
  function inspect(text) {
    var findings = [], hits = [];
    RULES.forEach(function (rule) {
      var m = String(text || '').match(new RegExp(rule.re.source, rule.re.flags ? rule.re.flags : ''));
      if (m) {
        findings.push({ quote: m[0], risk: rule.risk, clause: rule.clause, alt: rule.alt });
        hits.push(m[0]);
      }
    });
    var score = 100 - findings.reduce(function (a, f) { return a + (f.risk === '높음' ? 30 : 15); }, 0);
    return { score: Math.max(0, score), findings: findings, hits: hits };
  }
  function highlight(text, hits) {
    var out = esc(text);
    hits.forEach(function (h) {
      if (!h) return;
      var safe = esc(h).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      out = out.replace(new RegExp(safe, 'g'), '<mark class="hit">$&</mark>');
    });
    return out;
  }

  /* ---------------- shell ---------------- */
  function navItem(route, label, icon, count) {
    var active = UI.route === route ? ' active' : '';
    var badge = count ? '<span class="nav-badge">' + count + '</span>' : '';
    return '<button class="nav-item' + active + '" data-act="nav:' + route + '">' + ICON[icon] + '<span>' + label + '</span>' + badge + '</button>';
  }
  function sidebar() {
    var h = hospital(), b = badgeCounts(), p = PLAN[h.plan] || PLAN.growth;
    var items = navItem('dashboard', '대시보드', 'dashboard', 0) +
      '<div class="nav-sec">규제 대장</div>' +
      navItem('ads', '광고 심의', 'ads', b.ads) +
      navItem('prices', '비급여 가격', 'prices', b.prices) +
      navItem('reviews', '후기 동의', 'reviews', b.reviews) +
      navItem('deadlines', '행정 기한', 'deadlines', b.deadlines) +
      '<div class="nav-sec">대응·관리</div>' +
      navItem('report', '소명 리포트', 'report', 0) +
      (S.role === 'agency' ? navItem('clients', '클라이언트', 'clients', 0) : '') +
      navItem('plans', '요금제', 'plans', 0);

    return '<aside class="sidebar">' +
      '<div class="brand"><div class="brand-mark">N</div><div><div class="brand-name">NORMA</div><div class="brand-sub">COMPLIANCE LEDGER</div></div></div>' +
      '<div class="org"><div class="org-label">' + (S.role === 'agency' ? '관리 중인 클라이언트' : '현재 병원') + '</div>' +
      '<div class="org-name">' + esc(h.name) + '</div>' +
      '<div class="org-meta">' + esc(h.branch) + ' · ' + esc(h.director) + ' 원장</div></div>' +
      '<nav class="nav">' + items + '</nav>' +
      '<div class="side-foot"><div class="plan-card"><div class="plan-card-top"><span class="plan-kicker">SUBSCRIBED</span></div>' +
      '<div class="plan-name">' + p.name + ' 플랜</div>' +
      '<div class="plan-price">월 ' + won(p.price) + '원 · VAT 별도</div></div>' +
      '<button class="plan-link" data-act="nav:plans">플랜 변경 · 데모 초기화 →</button></div>' +
      '</aside>';
  }

  function topbar() {
    var rt = ROUTE_TITLE[UI.route] || ['', ''];
    var p = PLAN[hospital().plan] || PLAN.growth;
    return '<header class="topbar">' +
      '<div><div class="crumb">' + esc(rt[0]) + '</div><h1>' + esc(rt[1]) + '</h1></div>' +
      '<div class="topbar-right">' +
      '<span class="today">' + todayLong() + '</span>' +
      '<div class="seg">' +
      '<button data-act="role:owner" aria-pressed="' + (S.role === 'owner') + '">원장님 뷰</button>' +
      '<button data-act="role:agency" aria-pressed="' + (S.role === 'agency') + '">대행사 뷰</button>' +
      '</div>' +
      '<span class="plan-pill"><i></i>' + p.name + ' · ' + (p.price / 10000) + '만</span>' +
      '</div></header>';
  }

  function tabbar() {
    var items = [['dashboard', '대시보드', 'dashboard'], ['ads', '심의', 'ads'], ['prices', '비급여', 'prices'], ['reviews', '후기', 'reviews'], ['report', '리포트', 'report']];
    return '<nav class="tabbar">' + items.map(function (it) {
      return '<button data-act="nav:' + it[0] + '" class="' + (UI.route === it[0] ? 'active' : '') + '">' + ICON[it[2]] + '<span>' + it[1] + '</span></button>';
    }).join('') + '</nav>';
  }

  function render(content) {
    document.getElementById('app').innerHTML = '<div class="shell">' + sidebar() +
      '<div class="main">' + topbar() + '<div class="content">' + content + '</div></div></div>' + tabbar();
  }

  function go(route) {
    UI.route = route;
    if (route === 'clients' && S.role !== 'agency') S.role = 'agency';
    save();
    render(view());
    window.scrollTo(0, 0);
  }

  /* ---------------- dashboard ---------------- */
  function view() {
    switch (UI.route) {
      case 'ads': return viewAds();
      case 'prices': return viewPrices();
      case 'reviews': return viewReviews();
      case 'deadlines': return viewDeadlines();
      case 'report': return viewReport();
      case 'plans': return viewPlans();
      case 'clients': return viewClients();
      default: return viewDashboard();
    }
  }

  function scoreTone(sc) { return sc >= 85 ? 'ok' : sc >= 70 ? 'warn' : 'bad'; }
  function arcPath(cx, cy, r, p) {
    var a0 = -Math.PI / 2;
    var a1 = a0 + 2 * Math.PI * Math.max(0.0001, (p - 0.2) / 100);
    var x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0);
    var x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
    var large = p > 50 ? 1 : 0;
    return 'M' + x0.toFixed(2) + ' ' + y0.toFixed(2) + ' A' + r + ' ' + r + ' 0 ' + large + ' 1 ' + x1.toFixed(2) + ' ' + y1.toFixed(2);
  }
  function donut(sc) {
    var p = Math.max(0, Math.min(100, sc));
    var val = p >= 99.5
      ? '<circle class="donut-val" cx="50" cy="50" r="43" fill="none" stroke-width="8"></circle>'
      : (p > 0.5 ? '<path class="donut-val" d="' + arcPath(50, 50, 43, p) + '" fill="none" stroke-width="8" stroke-linecap="round"></path>' : '');
    return '<div class="donut tone-' + scoreTone(sc) + '">' +
      '<svg class="donut-svg" viewBox="0 0 100 100" width="106" height="106" aria-hidden="true" focusable="false">' +
      '<circle class="donut-track" cx="50" cy="50" r="43" fill="none" stroke-width="8"></circle>' +
      val +
      '</svg>' +
      '<div class="donut-mid"><span class="gauge-num">' + sc + '</span><span class="donut-of">100점 만점</span></div>' +
      '</div>';
  }

  function viewDashboard() {
    var h = hospital(), risks = riskList(), sc = scoreOf();
    var b = badgeCounts();
    var sev = { high: 0, mid: 0, low: 0 };
    risks.forEach(function (r) { if (sev[r.sev] != null) sev[r.sev] += 1; });
    var week = deadlinesOf().filter(function (d) { return !d.doneAt && daysUntil(d.due) <= 7; }).length;
    var expiring = adsOf().filter(function (a) { var s = dispStatus(a); return s === '만료' || s === '만료임박'; }).length;
    var noConsent = reviewsOf().filter(function (r) { return !r.deletedAt && !r.consentAt; }).length;

    var upcoming = []
      .concat(adsOf().map(function (a) { return { due: a.validTo, t: '심의필 만료 · ' + a.title, s: a.channel, route: 'ads' }; }))
      .concat(pricesOf().filter(function (p) { return p.changedAt && !p.reportedAt; }).map(function (p) { return { due: priceDue(p), t: '비급여 보고 기한 · ' + p.item, s: '변경 ' + fmtDate(p.changedAt), route: 'prices' }; }))
      .concat(deadlinesOf().filter(function (d) { return !d.doneAt; }).map(function (d) { return { due: d.due, t: d.title, s: d.kind + ' · ' + d.owner, route: 'deadlines' }; }))
      .filter(function (x) { return x.due; })
      .sort(function (a, b2) { return parseISO(a.due) - parseISO(b2.due); })
      .slice(0, 6);

    var queue = adsOf().filter(function (a) { return a.status === '심의중'; }).slice(0, 3);
    var logs = S.logs.slice().sort(function (a, b2) { return b2.at.localeCompare(a.at); }).slice(0, 5);

    var html = '';
    if (S.role === 'agency') {
      html += '<div class="banner">' + ICON.clients + '<span>대행사 뷰 — <b>' + esc(h.name) + '</b>의 대장을 보고 있습니다. 클라이언트 20곳을 한 화면에서 관리합니다.</span><button class="btn btn-sm right" data-act="nav:clients">클라이언트 목록</button></div>';
    }

    var toneChip = scoreTone(sc) === 'ok' ? 'chip-ok' : scoreTone(sc) === 'warn' ? 'chip-warn' : 'chip-bad';

    html += '<div class="kpis summary">' +
      '<div class="kpi kpi-score">' +
      '<div class="score-head"><span class="k-label">법적 안전 점수</span>' +
      '<span class="chip ' + toneChip + '"><i></i>' + scoreLabel(sc) + '</span></div>' +
      '<div class="score-body">' + donut(sc) +
      '<div class="score-side"><div class="sev-list">' +
      '<div class="sev-line"><span class="dot high"></span><span class="sev-name">위험</span><b>' + sev.high + '</b></div>' +
      '<div class="sev-line"><span class="dot mid"></span><span class="sev-name">주의</span><b>' + sev.mid + '</b></div>' +
      '<div class="sev-line"><span class="dot low"></span><span class="sev-name">관찰</span><b>' + sev.low + '</b></div>' +
      '</div><div class="score-note">동의·만료·보고·기한 합산 · 위험 요인 <b>' + b.total + '건</b></div></div></div>' +
      '</div>'
      +
      '<div class="kpi' + (week > 0 ? ' alert' : '') + '">' +
      '<div class="k-head"><span class="k-label">이번 주 마감</span><span class="k-tag">D-7 이내</span></div>' +
      '<div class="k-value">' + week + '<small>건</small></div>' +
      '<div class="k-foot">미이행 시 과태료</div><div class="k-bar"><span style="width:' + Math.min(100, week * 25) + '%"></span></div></div>' +

      '<div class="kpi">' +
      '<div class="k-head"><span class="k-label">만료 임박 심의필</span><span class="k-tag">D-90</span></div>' +
      '<div class="k-value">' + expiring + '<small>건</small></div>' +
      '<div class="k-foot">만료 후 게시는 위법</div><div class="k-bar"><span style="width:' + Math.min(100, expiring * 20) + '%;background:#B7791A"></span></div></div>' +

      '<div class="kpi' + (noConsent > 0 ? ' alert' : '') + '">' +
      '<div class="k-head"><span class="k-label">동의 없는 후기</span><span class="k-tag">게시 중</span></div>' +
      '<div class="k-value">' + noConsent + '<small>건</small></div>' +
      '<div class="k-foot">민원 시 즉시 삭제 대상</div><div class="k-bar"><span style="width:' + Math.min(100, noConsent * 30) + '%;background:#C0392B"></span></div></div>' +
      '</div>';

    html += '<div class="grid-main">' +
      '<section class="card"><div class="card-head"><h2>오늘의 리스크</h2><span class="sub">우선순위 순</span>' +
      '<div class="right"><button class="btn btn-sm" data-act="gen-report">' + ICON.shield + '소명 리포트</button></div></div>' +
      (risks.length ? risks.slice(0, 6).map(function (r) {
        return '<div class="risk-row"><span class="risk-sev sev-' + r.sev + '"></span>' +
          '<div><div class="risk-title">' + esc(r.t) + '</div><div class="risk-meta">' + r.m.filter(Boolean).map(function (x) { return '<span class="mi">' + esc(x) + '</span>'; }).join('') + '</div></div>' +
          '<span class="dday ' + ddayClass(r.n) + '">' + (r.n == null ? '' : ddayLabel(r.n)) + '</span>' +
          '<div class="row-act"><button class="btn btn-sm" data-act="nav:' + r.route + '">' + esc(r.label) + '</button></div></div>';
      }).join('') : '<div class="empty">위험 요인이 없습니다. 오늘 대장은 깨끗합니다.</div>') +
      '<div class="card-foot"><button class="btn btn-ghost btn-sm" data-act="nav:ads">대장 전체 보기 →</button></div></section>' +

      '<section class="card"><div class="card-head"><h2>다가오는 마감</h2><span class="sub">D-Day 순</span></div>' +
      '<ul class="tl">' + upcoming.map(function (u) {
        var n = daysUntil(u.due);
        return '<li class="' + (n < 0 ? 'hot' : n <= 14 ? 'warm' : '') + '"><div class="tl-date">' + (n == null ? '' : ddayLabel(n)) + '</div>' +
          '<div class="tl-body"><b>' + esc(u.t) + '</b><span>' + esc(u.s) + ' · ' + fmtDate(u.due) + '</span></div></li>';
      }).join('') + '</ul></section>' +
      '</div>';

    html += '<div class="grid-main">' +
      '<section class="card"><div class="card-head"><h2>원장님 결재 대기</h2><span class="sub">심의 접수 전 승인 ' + queue.length + '건</span>' +
      '<div class="right"><span class="chip chip-mute">원장님 뷰</span></div></div>' +
      (queue.length ? queue.map(function (a) {
        return '<div class="risk-row" style="grid-template-columns:6px minmax(0,1fr) auto;cursor:default">' +
          '<span class="risk-sev" style="background:#2C5C86"></span>' +
          '<div><div class="risk-title">' + esc(a.title) + '</div><div class="risk-meta"><span>' + esc(a.channel) + '</span><span>·</span><span>접수 ' + fmtDate(a.submittedAt) + '</span><span>·</span><span>' + esc(a.agency) + '</span></div></div>' +
          '<div class="row-actions" style="justify-content:flex-end">' +
          '<button class="btn btn-sm btn-primary" data-act="approve:' + a.id + '">' + ICON.check + '승인</button>' +
          '<button class="btn btn-sm" data-act="hold:' + a.id + '">보완</button>' +
          '<button class="btn btn-sm" data-act="open-ad:' + a.id + '">열기</button></div></div>';
      }).join('') : '<div class="empty">결재 대기 중인 광고가 없습니다.</div>') +
      '<div class="card-foot"><span class="hint">승인하면 심의필 번호·유효기간이 대장에 기록되고 만료 D-Day가 자동 계산됩니다.</span></div>' +
      '</section>' +
      '<section class="card"><div class="card-head"><h2>최근 기록</h2><span class="sub">모든 변경은 이력으로 남습니다</span></div>' +
      '<ul class="tl">' + logs.map(function (l) {
        var hh = new Date(l.at), hx = hospital(l.hospitalId);
        return '<li><div class="tl-date">' + fmtShort(l.at.slice(0, 10)) + '</div><div class="tl-body"><b>' + esc(l.action) + '</b><span>' + esc(l.actor) + ' · ' + esc(hx ? hx.name : '') + ' · ' + String(hh.getHours()).padStart(2, '0') + ':' + String(hh.getMinutes()).padStart(2, '0') + '</span></div></li>';
      }).join('') + '</ul></section>' +
      '</div>';

    return '<div class="view">' + html + '</div>';
  }

  /* ---------------- M1 ledger ---------------- */
  function filteredAds() {
    var q = UI.q.trim().toLowerCase();
    return adsOf().filter(function (a) {
      var st = dispStatus(a);
      if (UI.channel !== '전체' && a.channel !== UI.channel) return false;
      if (UI.status !== '전체' && st !== UI.status) return false;
      if (!q) return true;
      return (a.title + ' ' + a.channel + ' ' + a.reviewNo + ' ' + a.agency + ' ' + a.url).toLowerCase().indexOf(q) >= 0;
    });
  }
  function statusChip(st) {
    var map = { '승인': 'chip-ok', '만료임박': 'chip-warn', '만료': 'chip-bad', '보완': 'chip-bad', '심의중': 'chip-info' };
    return '<span class="chip ' + (map[st] || 'chip-mute') + '"><i></i>' + st + '</span>';
  }
  function ledgerRows() {
    var rows = filteredAds();
    if (!rows.length) return '<tr><td colspan="6"><div class="empty">조건에 맞는 광고가 없습니다. 검색어나 필터를 바꿔 보세요.</div></td></tr>';
    return rows.map(function (a) {
      var st = dispStatus(a), n = daysUntil(a.validTo);
      return '<tr data-act="open-ad:' + a.id + '">' +
        '<td data-label="광고"><div class="t-title">' + esc(a.title) + '</div><div class="t-sub">' + esc(a.channel) + ' · ' + esc(a.agency) + '</div></td>' +
        '<td data-label="상태">' + statusChip(st) + '</td>' +
        '<td data-label="심의필"><span class="mono">' + esc(a.reviewNo || '미발급') + '</span></td>' +
        '<td data-label="유효기간"><span class="mono">' + fmtDate(a.validTo) + '</span><div class="t-sub ' + (n <= 30 ? 'dday ' + ddayClass(n) : '') + '">' + (a.status === '심의중' ? '접수 ' + fmtDate(a.submittedAt) : ddayLabel(n)) + '</div></td>' +
        '<td data-label="게시 URL"><span class="t-url">' + esc(a.url || '—') + '</span></td>' +
        '<td data-label=""><div class="row-actions">' +
        '<button class="btn btn-sm" data-act="inspect:' + a.id + '">모의 검수</button>' +
        '<button class="btn btn-sm btn-ghost" data-act="open-ad:' + a.id + '">상세</button></div></td></tr>';
    }).join('');
  }
  function viewAds() {
    var all = adsOf();
    var pending = all.filter(function (a) { return a.status === '심의중'; }).length;
    var ok = all.filter(function (a) { return dispStatus(a) === '승인'; }).length;
    var html = '';
    if (S.role === 'agency') html += '<div class="banner">' + ICON.clients + '<span><b>' + esc(hospital().name) + '</b> 대장 · 대행사 뷰</span><button class="btn btn-sm right" data-act="nav:clients">클라이언트 목록</button></div>';
    html += '<div class="kpis k3">' +
      '<div class="kpi"><div class="k-label">전체 광고</div><div class="k-value">' + all.length + '<small>건</small></div><div class="k-foot">3년 유효 심의 이력 보관</div></div>' +
      '<div class="kpi"><div class="k-label">심의 진행 중</div><div class="k-value">' + pending + '<small>건</small></div><div class="k-foot">위원회 회의 대기</div></div>' +
      '<div class="kpi"><div class="k-label">유효 심의필</div><div class="k-value">' + ok + '<small>건</small></div><div class="k-foot">게시 가능 상태</div></div>' +
      '</div>';

    html += '<section class="card" style="margin-top:16px">' +
      '<div class="card-head"><h2>광고 심의 대장</h2><span class="sub">매체 · 심의필 · 유효기간 · 게시 URL</span>' +
      '<div class="right"><button class="btn btn-primary" data-act="new-ad">' + ICON.plus + '새 광고 등록</button></div></div>' +
      '<div class="toolbar">' +
      '<div class="grow">' + ICON.search + '<input class="input" data-search="1" placeholder="광고명·심의필·대행사·URL 검색" value="' + esc(UI.q) + '"></div>' +
      '<select class="select" data-filter="channel" aria-label="매체 필터"><option>전체</option>' + CHANNELS.map(function (c) { return '<option' + (UI.channel === c ? ' selected' : '') + '>' + c + '</option>'; }).join('') + '</select>' +
      '<select class="select" data-filter="status" aria-label="상태 필터">' + ['전체', '심의중', '승인', '만료임박', '보완', '만료'].map(function (c) { return '<option' + (UI.status === c ? ' selected' : '') + '>' + c + '</option>'; }).join('') + '</select>' +
      '</div>' +
      '<div class="table-wrap"><table class="tbl"><thead><tr><th>광고</th><th>상태</th><th>심의필 번호</th><th>유효기간</th><th>게시 URL</th><th></th></tr></thead><tbody id="ledger-rows">' + ledgerRows() + '</tbody></table></div>' +
      '<div class="card-foot"><span class="hint" id="ledger-count">총 ' + filteredAds().length + '건</span> <span class="hint" style="float:right">행을 누르면 상세 · 모의 검수 · 상태 변경</span></div>' +
      '</section>';
    return '<div class="view">' + html + '</div>';
  }
  function refreshLedger() {
    var body = document.getElementById('ledger-rows');
    if (body) body.innerHTML = ledgerRows();
    var c = document.getElementById('ledger-count');
    if (c) c.textContent = '총 ' + filteredAds().length + '건';
  }

  /* ---------------- ad drawer & modal ---------------- */
  function drawerRoot() {
    var el = document.getElementById('drawer-root');
    if (!el) {
      el = document.createElement('div');
      el.id = 'drawer-root';
      document.body.appendChild(el);
    }
    return el;
  }
  function closeDrawer() {
    var r = drawerRoot();
    r.innerHTML = '';
  }
  function openAdDrawer(id, mode) {
    var a = adById(id);
    if (!a) return;
    var n = daysUntil(a.validTo), st = dispStatus(a);
    var ins = inspect(a.copy);
    var showFind = mode === 'inspect';
    var body = '<div class="drawer-back open" data-act="close-drawer"></div><aside class="drawer open" role="dialog" aria-label="광고 상세">' +
      '<div class="drawer-head"><div><div class="eyebrow">' + esc(a.channel) + ' · ' + esc(a.id) + '</div>' +
      '<h3 style="font-size:17px;margin-top:4px">' + esc(a.title) + '</h3>' +
      '<div style="margin-top:8px;display:flex;gap:6px;align-items:center">' + statusChip(st) +
      '<span class="hint">' + (a.status === '심의중' ? '접수 ' + fmtDate(a.submittedAt) : '유효기간 ' + ddayLabel(n)) + '</span></div></div>' +
      '<button class="x-btn" data-act="close-drawer" aria-label="닫기">' + ICON.x + '</button></div>' +
      '<div class="drawer-body">' +
      '<dl class="dl">' +
      '<dt>심의필 번호</dt><dd class="mono">' + esc(a.reviewNo || '미발급') + '</dd>' +
      '<dt>유효기간</dt><dd class="mono">' + fmtDate(a.validFrom) + ' ~ ' + fmtDate(a.validTo) + '</dd>' +
      '<dt>담당 대행사</dt><dd>' + esc(a.agency) + '</dd>' +
      '<dt>게시 URL</dt><dd style="font-size:11.5px">' + (a.url ? '<a href="' + esc(a.url) + '" target="_blank" rel="noopener">' + esc(a.url) + '</a>' : '—') + '</dd>' +
      '<dt>접수일</dt><dd class="mono">' + fmtDate(a.submittedAt) + '</dd>' +
      '<dt>결과 메모</dt><dd style="font-weight:400">' + esc(a.resultNote || '—') + '</dd>' +
      '</dl>' +
      '<div style="margin-top:18px"><div class="eyebrow">등록 문안</div>' +
      '<div class="copy-box" style="margin-top:8px">' + (showFind ? highlight(a.copy, ins.hits) : esc(a.copy)) + '</div></div>';

    if (showFind) {
      body += '<div style="margin-top:18px"><div class="score-box ' + (ins.score < 70 ? 'low' : '') + '">' +
        '<div class="score-num">' + ins.score + '</div><div><div style="font-weight:700;font-size:12.5px">모의 검수 결과 · 지적 ' + ins.findings.length + '건</div>' +
        '<div class="hint">판정은 참고 자료입니다. 최종 적법 판단은 심의기구·법원의 몫이며, 승인은 원장님이 합니다.</div></div></div>' +
        (ins.findings.length ? '<div class="findings">' + ins.findings.map(function (f) {
          return '<div class="finding"><div class="finding-top"><span class="chip ' + (f.risk === '높음' ? 'chip-bad' : 'chip-warn') + '">' + f.risk + '</span>' +
            '<span class="finding-quote">“' + esc(f.quote) + '”</span></div>' +
            '<div class="finding-clause">근거 · ' + esc(f.clause) + '</div>' +
            '<div class="finding-alt">대안 · ' + esc(f.alt) + '</div></div>';
        }).join('') + '</div>' : '<div class="empty">지적된 표현이 없습니다.</div>') + '</div>';
    }

    body += '</div><div class="drawer-foot">' +
      (showFind && ins.findings.length ? '<button class="btn btn-danger" data-act="clean:' + a.id + '">지적 표현 삭제 후 저장</button>' : '') +
      (showFind ? '' : '<button class="btn" data-act="inspect:' + a.id + '">' + ICON.shield + '모의 검수</button>') +
      '<button class="btn" data-act="edit-ad:' + a.id + '">수정</button>' +
      '<button class="btn btn-primary" data-act="quick-status:' + a.id + '">상태 변경</button>' +
      '</div></aside>';
    drawerRoot().innerHTML = body;
  }

  function openModal(html) { document.getElementById('modal-root').innerHTML = html; document.body.style.overflow = 'hidden'; }
  function closeModal() { document.getElementById('modal-root').innerHTML = ''; document.body.style.overflow = ''; }

  function adFormHTML(a) {
    var isNew = !a;
    var x = a || { title: '', channel: '네이버 플레이스', status: '심의중', reviewNo: '', validFrom: todayISO(), validTo: addDays(todayISO(), 1095), agency: '메디언스', url: '', copy: '', resultNote: '' };
    return '<div class="modal-back" data-act="close-modal"><div class="modal" data-stop="1" role="dialog" aria-label="광고 등록">' +
      '<form id="ad-form" data-id="' + (isNew ? '' : x.id) + '">' +
      '<div class="modal-head"><div><h3>' + (isNew ? '새 광고 등록' : '광고 수정') + '</h3><p>심의 대상 매체와 심의필 정보를 등록하면 만료 D-Day가 자동으로 계산됩니다.</p></div>' +
      '<button type="button" class="x-btn" data-act="close-modal">' + ICON.x + '</button></div>' +
      '<div class="modal-body"><div class="form-grid">' +
      '<div class="field full"><label for="f-title">광고명 *</label><input class="input" id="f-title" name="title" required value="' + esc(x.title) + '" placeholder="예: 임플란트 봄 시즌 안내"></div>' +
      '<div class="field"><label for="f-channel">매체</label><select class="select" id="f-channel" name="channel">' + CHANNELS.map(function (c) { return '<option' + (x.channel === c ? ' selected' : '') + '>' + c + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label for="f-status">상태</label><select class="select" id="f-status" name="status">' + ['심의중', '승인', '보완'].map(function (c) { return '<option' + (x.status === c ? ' selected' : '') + '>' + c + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label for="f-reviewNo">심의필 번호</label><input class="input" id="f-reviewNo" name="reviewNo" value="' + esc(x.reviewNo) + '" placeholder="제2026-0000호"></div>' +
      '<div class="field"><label for="f-agency">담당 대행사</label><input class="input" id="f-agency" name="agency" value="' + esc(x.agency) + '"></div>' +
      '<div class="field"><label for="f-from">유효기간 시작</label><input class="input" type="date" id="f-from" name="validFrom" value="' + esc(x.validFrom) + '"></div>' +
      '<div class="field"><label for="f-to">유효기간 만료</label><input class="input" type="date" id="f-to" name="validTo" value="' + esc(x.validTo) + '"></div>' +
      '<div class="field full"><label for="f-url">게시 URL</label><input class="input" id="f-url" name="url" value="' + esc(x.url) + '" placeholder="https://"></div>' +
      '<div class="field full"><label for="f-copy">광고 문안</label><textarea class="input" id="f-copy" name="copy" rows="4" placeholder="게시할 문안을 붙여 넣으면 모의 검수로 금지 표현을 확인할 수 있습니다.">' + esc(x.copy) + '</textarea>' +
      '<span class="hint">검수는 참고 자료입니다. 심의 판정은 심의기구가, 최종 승인은 원장님이 합니다.</span></div>' +
      '</div></div>' +
      '<div class="modal-foot"><button type="button" class="btn" data-act="close-modal">취소</button>' +
      '<button type="submit" class="btn btn-primary">' + (isNew ? '등록' : '저장') + '</button></div>' +
      '</form></div></div>';
  }

  /* ---------------- M2 prices ---------------- */
  function viewPrices() {
    var rows = pricesOf();
    var unreported = rows.filter(function (p) { return p.changedAt && !p.reportedAt; });
    var nextDue = unreported.slice().sort(function (a, b) { return parseISO(priceDue(a)) - parseISO(priceDue(b)); })[0];
    var html = '<div class="kpis k3">' +
      '<div class="kpi' + (unreported.length ? ' alert' : '') + '"><div class="k-label">보고 대기</div><div class="k-value">' + unreported.length + '<small>건</small></div><div class="k-foot">변경 후 10일 내 심평원 보고</div></div>' +
      '<div class="kpi"><div class="k-label">다음 보고 기한</div><div class="k-value" style="font-size:30px;letter-spacing:-.03em">' + (nextDue ? ddayLabel(daysUntil(priceDue(nextDue))) : '—') + '</div><div class="k-foot">' + (nextDue ? esc(nextDue.item) : '예정된 보고 없음') + '</div></div>' +
      '<div class="kpi"><div class="k-label">등록 항목</div><div class="k-value">' + rows.length + '<small>개</small></div><div class="k-foot">비급여 진료비용 고지 대상</div></div>' +
      '</div>';

    html += '<section class="card" style="margin-top:16px">' +
      '<div class="card-head"><h2>비급여 가격 변동 기록</h2><span class="sub">변경 이력 · 보고 기한 · 공개 대비</span>' +
      '<div class="right"><button class="btn btn-primary" data-act="new-price">' + ICON.plus + '가격 변경 등록</button></div></div>' +
      '<div class="table-wrap"><table class="tbl"><thead><tr><th>항목</th><th>현재가</th><th>변경 전</th><th>변경일</th><th>보고 기한</th><th>상태</th><th></th></tr></thead><tbody>' +
      rows.map(function (p) {
        var st = priceState(p), due = priceDue(p), n = p.changedAt ? daysUntil(due) : null;
        var chip = st === '보고 완료' ? 'chip-ok' : st === '기한 초과' ? 'chip-bad' : st === '보고 대기' ? 'chip-warn' : 'chip-mute';
        return '<tr>' +
          '<td data-label="항목"><div class="t-title">' + esc(p.item) + '</div><div class="t-sub">' + esc(p.note || '') + '</div></td>' +
          '<td data-label="현재가" class="mono">' + won(p.price) + '원</td>' +
          '<td data-label="변경 전" class="mono">' + (p.prevPrice && p.prevPrice !== p.price ? won(p.prevPrice) + '원' : '—') + '</td>' +
          '<td data-label="변경일" class="mono">' + (p.changedAt ? fmtDate(p.changedAt) : '—') + '</td>' +
          '<td data-label="보고 기한"><span class="mono">' + (due ? fmtDate(due) : '—') + '</span>' +
          (n != null && !p.reportedAt ? '<div class="t-sub dday ' + ddayClass(n) + '">' + ddayLabel(n) + '</div>' : '') + '</td>' +
          '<td data-label="상태"><span class="chip ' + chip + '"><i></i>' + st + '</span></td>' +
          '<td data-label="">' + (p.changedAt && !p.reportedAt ? '<button class="btn btn-sm btn-primary" data-act="report-price:' + p.id + '">' + ICON.check + '보고 완료</button>' : '<span class="hint">—</span>') + '</td>' +
          '</tr>';
      }).join('') + '</tbody></table></div>' +
      '<div class="card-foot"><span class="hint">가격을 바꾼 날부터 10일 이내 보고 의무 · 매년 8월 마지막 수요일 공개 · 미보고 기관은 명단 공개</span></div>' +
      '</section>' +
      '<section class="card" style="margin-top:16px"><div class="card-head"><h2>광고에 쓰면 위법이 되는 가격</h2><span class="sub">의료법 §56②13</span></div>' +
      '<div class="card-pad"><p class="hint" style="font-size:12.5px;line-height:1.7">비급여 진료비용을 <b>할인·면제</b>하는 내용은 광고할 수 없습니다. 아래 항목에 할인 문구를 붙이면 심의에서 반려됩니다. 노르마는 가격표와 광고 문안을 같은 객체로 묶어 관리합니다.</p>' +
      '<div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap">' +
      rows.filter(function (p) { return p.price > 0 && p.item.indexOf('급여') < 0; }).slice(0, 6).map(function (p) { return '<span class="chip chip-mute">' + esc(p.item) + ' · 할인 광고 금지</span>'; }).join('') +
      '</div></div></section>';
    return '<div class="view">' + html + '</div>';
  }

  /* ---------------- M3 reviews ---------------- */
  function viewReviews() {
    var rows = reviewsOf();
    var missing = rows.filter(function (r) { return !r.deletedAt && !r.consentAt; });
    var deleted = rows.filter(function (r) { return r.deletedAt; });
    var html = '<div class="kpis k3">' +
      '<div class="kpi' + (missing.length ? ' alert' : '') + '"><div class="k-label">동의 증빙 없음</div><div class="k-value">' + missing.length + '<small>건</small></div><div class="k-foot">게시 중 · 민원 시 삭제 대상</div></div>' +
      '<div class="kpi"><div class="k-label">동의 완료</div><div class="k-value">' + rows.filter(function (r) { return !!r.consentAt; }).length + '<small>건</small></div><div class="k-foot">게시물 1:1 매핑</div></div>' +
      '<div class="kpi"><div class="k-label">삭제 요청 기록</div><div class="k-value">' + deleted.length + '<small>건</small></div><div class="k-foot">요청 시각 보관</div></div>' +
      '</div>';

    html += '<section class="card" style="margin-top:16px">' +
      '<div class="card-head"><h2>환자 후기 동의 · 삭제 증빙</h2><span class="sub">진료정보는 저장하지 않습니다 — 동의 사실·연락처·URL만</span>' +
      '<div class="right"><button class="btn btn-primary" data-act="new-review">' + ICON.plus + '후기 등록</button></div></div>' +
      '<div class="table-wrap"><table class="tbl"><thead><tr><th>환자</th><th>채널</th><th>게시일</th><th>동의</th><th>동의일</th><th>삭제 요청</th><th></th></tr></thead><tbody>' +
      rows.map(function (r) {
        var st = r.deletedAt ? 'deleted' : r.consentAt ? 'ok' : 'missing';
        return '<tr>' +
          '<td data-label="환자"><div class="t-title">' + esc(r.patient) + '</div><div class="t-sub"><a href="' + esc(r.url) + '" target="_blank" rel="noopener">게시물 보기</a></div></td>' +
          '<td data-label="채널">' + esc(r.channel) + '</td>' +
          '<td data-label="게시일" class="mono">' + fmtDate(r.postedAt) + '</td>' +
          '<td data-label="동의">' + (r.consentAt ? '<span class="chip chip-ok"><i></i>완료</span>' : '<span class="chip chip-bad"><i></i>없음</span>') + '</td>' +
          '<td data-label="동의일" class="mono">' + fmtDate(r.consentAt) + '<div class="t-sub">' + esc(r.method || '') + '</div></td>' +
          '<td data-label="삭제 요청" class="mono">' + (r.deletedAt ? fmtDate(r.deletedAt) : '—') + '</td>' +
          '<td data-label="">' + (st === 'missing'
            ? '<div class="row-actions"><button class="btn btn-sm btn-primary" data-act="consent:' + r.id + '">동의 등록</button><button class="btn btn-sm" data-act="request-del:' + r.id + '">삭제 요청</button></div>'
            : st === 'ok' ? '<button class="btn btn-sm" data-act="request-del:' + r.id + '">삭제 요청 기록</button>' : '<span class="hint">삭제 완료</span>') + '</td>' +
          '</tr>';
      }).join('') + '</tbody></table></div>' +
      '<div class="card-foot"><span class="hint">후기·체험단은 게시 건별로 서면·전자 동의가 필요합니다(의료법 §56②2, 개인정보보호법).</span></div>' +
      '</section>';
    return '<div class="view">' + html + '</div>';
  }

  /* ---------------- M4 deadlines ---------------- */
  function viewDeadlines() {
    var rows = deadlinesOf().slice().sort(function (a, b) { return parseISO(a.due) - parseISO(b.due); });
    var html = '<section class="card">' +
      '<div class="card-head"><h2>행정 기한 캘린더</h2><span class="sub">개설·장비·교육·인증 · 담당자별 알림</span>' +
      '<div class="right"><button class="btn btn-primary" data-act="new-deadline">' + ICON.plus + '기한 등록</button></div></div>' +
      '<div class="table-wrap"><table class="tbl"><thead><tr><th>기한</th><th>구분</th><th>담당</th><th>D-Day</th><th></th></tr></thead><tbody>' +
      rows.map(function (d) {
        var n = daysUntil(d.due);
        return '<tr>' +
          '<td data-label="기한"><div class="t-title">' + esc(d.title) + '</div><div class="t-sub">' + fmtDate(d.due) + '</div></td>' +
          '<td data-label="구분"><span class="chip chip-mute">' + esc(d.kind) + '</span></td>' +
          '<td data-label="담당">' + esc(d.owner) + '</td>' +
          '<td data-label="D-Day"><span class="dday ' + (d.doneAt ? 'ok' : ddayClass(n)) + '">' + (d.doneAt ? '완료' : ddayLabel(n)) + '</span></td>' +
          '<td data-label="">' + (d.doneAt ? '<span class="hint">' + fmtDate(d.doneAt) + ' 완료</span>' : '<button class="btn btn-sm" data-act="done-deadline:' + d.id + '">' + ICON.check + '완료 처리</button>') + '</td>' +
          '</tr>';
      }).join('') + '</tbody></table></div>' +
      '<div class="card-foot"><span class="hint">기한을 놓치면 과태료·진료비 환수·업무정지로 이어집니다. 제휴 행정사와 같은 화면을 봅니다.</span></div>' +
      '</section>';
    return '<div class="view">' + html + '</div>';
  }

  /* ---------------- report ---------------- */
  function viewReport() {
    var html = '<div class="split">' +
      '<section class="card"><div class="card-head"><h2>소명 리포트 생성</h2><span class="sub">보건소·자율심의기구 요청 시 3분</span></div>' +
      '<div class="card-pad"><div class="form-grid">' +
      '<div class="field"><label for="r-from">기간 시작</label><input class="input" type="date" id="r-from" value="' + addDays(todayISO(), -365) + '"></div>' +
      '<div class="field"><label for="r-to">기간 종료</label><input class="input" type="date" id="r-to" value="' + todayISO() + '"></div>' +
      '<div class="field full"><label for="r-ch">매체</label><select class="select" id="r-ch"><option>전체</option>' + CHANNELS.map(function (c) { return '<option>' + c + '</option>'; }).join('') + '</select></div>' +
      '<div class="field full"><label>포함 항목</label>' +
      '<div style="display:flex;flex-direction:column;gap:8px;margin-top:2px">' +
      ['광고 심의 이력과 게시 증빙', '비급여 가격 변동과 보고', '환자 후기 동의·삭제 요청', '행정 기한 이행'].map(function (t, i) {
        return '<label style="display:flex;gap:8px;align-items:center;font-size:12.5px;font-weight:500"><input type="checkbox" checked data-sec="' + i + '" style="width:16px;height:16px;accent-color:#0E7C5F">' + t + '</label>';
      }).join('') + '</div></div>' +
      '</div>' +
      '<div style="margin-top:18px;display:flex;gap:8px"><button class="btn btn-primary" data-act="gen-report">' + ICON.report + '리포트 생성</button>' +
      '<button class="btn" data-act="print-last">인쇄 / PDF</button></div>' +
      '<p class="hint" style="margin-top:12px">생성된 리포트는 인쇄용 A4 문서로 바로 출력하거나 PDF로 저장할 수 있습니다.</p>' +
      '</div></section>' +

      '<aside class="card card-pad"><div class="eyebrow">WHY IT MATTERS</div>' +
      '<h3 style="font-size:15px;margin-top:8px">적발된 뒤에는 변명이 아니라 기록이 필요합니다</h3>' +
      '<p class="hint" style="margin-top:8px;line-height:1.7">2026-11-12 개정 의료법은 자율심의기구의 모니터링을 의무화하고(§57의3), 위반 시 <b>중지·위반사실 공표·정정광고</b>를 명할 수 있게 했습니다(§63②). 소명 요청이 오면 필요한 것은 심의필·게시 이력·동의 증빙의 연속성입니다.</p>' +
      '<div class="mini-stat"><span>심의 이력</span><b>' + adsOf().length + '건</b></div>' +
      '<div class="mini-stat"><span>가격 변동</span><b>' + pricesOf().filter(function (p) { return p.changedAt; }).length + '건</b></div>' +
      '<div class="mini-stat"><span>후기 동의</span><b>' + reviewsOf().filter(function (r) { return r.consentAt; }).length + '건</b></div>' +
      '<div class="mini-stat"><span>행정 기한</span><b>' + deadlinesOf().length + '건</b></div>' +
      '<p class="hint" style="margin-top:14px">대행사를 교체해도 이 기록은 병원에 남습니다. 대행사 계정은 병원이 발급하고 회수합니다.</p>' +
      '</aside></div>';
    return '<div class="view">' + html + '</div>';
  }

  function reportHTML() {
    var h = hospital();
    var from = ($('#r-from') || {}).value || addDays(todayISO(), -365);
    var to = ($('#r-to') || {}).value || todayISO();
    var ch = ($('#r-ch') || {}).value || '전체';
    var secs = [0, 1, 2, 3].map(function (i) { var el = document.querySelector('[data-sec="' + i + '"]'); return el ? el.checked : true; });
    var inRange = function (iso) { return iso && parseISO(iso) >= parseISO(from) && parseISO(iso) <= parseISO(to); };

    var ads = adsOf().filter(function (a) { return ch === '전체' || a.channel === ch; });
    var pr = pricesOf().filter(function (p) { return p.changedAt && inRange(p.changedAt); });
    var rv = reviewsOf().filter(function (r) { return inRange(r.postedAt); });
    var dl = deadlinesOf();

    var no = 'NRM-' + todayISO().replace(/-/g, '') + '-' + String(1000 + (adsOf().length * 7 + new Date().getHours())).slice(-4);

    var html = '<div class="sheet" id="report-sheet">' +
      '<div class="sheet-head"><div><div class="sheet-title">의료광고·비급여 기록 소명 자료</div>' +
      '<div class="sheet-sub">노르마 NORMA · 규제 대장 자동 추출 · 출력용</div></div>' +
      '<div class="sheet-meta">문서번호 ' + no + '<br>발급일 ' + fmtDate(todayISO()) + ' ' + nowHM() + '<br>발급 병원 ' + esc(h.name) + '<br>요청 사유 보건소 / 자율심의기구 소명 요청</div></div>' +

      '<p style="margin-top:14px;font-size:10.5px;line-height:1.7">본 자료는 ' + esc(h.name) + '의 의료광고 사전심의 이력과 게시 증빙, 비급여 진료비용 변동 및 보고 내역, 환자 후기 동의 내역을 대장에서 추출한 것입니다. 대상 기간은 ' + fmtDate(from) + ' ~ ' + fmtDate(to) + ' 이며, 매체는 ' + ch + '입니다.</p>' +

      '<div class="sheet-sum">' +
      '<div><span>심의 광고</span><b>' + ads.length + '건</b></div>' +
      '<div><span>게시 URL</span><b>' + ads.filter(function (a) { return !!a.url; }).length + '건</b></div>' +
      '<div><span>비급여 변동</span><b>' + pr.length + '건</b></div>' +
      '<div><span>후기 동의</span><b>' + rv.filter(function (r) { return !!r.consentAt; }).length + '건</b></div>' +
      '</div>';

    if (secs[0] || secs[1]) {
      html += '<h4>1. 광고 심의 및 게시 증빙</h4><table><thead><tr><th>광고명</th><th>매체</th><th>심의필 번호</th><th>유효기간</th><th>상태</th><th>게시 URL</th></tr></thead><tbody>' +
        ads.map(function (a) {
          return '<tr><td>' + esc(a.title) + '</td><td>' + esc(a.channel) + '</td><td>' + esc(a.reviewNo || '미발급') + '</td><td>' + fmtDate(a.validFrom) + ' ~ ' + fmtDate(a.validTo) + '</td><td>' + dispStatus(a) + '</td><td style="word-break:break-all">' + esc(a.url || '—') + '</td></tr>';
        }).join('') + '</tbody></table>';
    }
    if (secs[1]) {
      html += '<h4>2. 비급여 진료비용 변동 및 보고</h4><table><thead><tr><th>항목</th><th>변경 전</th><th>변경 후</th><th>변경일</th><th>보고 기한</th><th>보고일</th></tr></thead><tbody>' +
        (pr.length ? pr.map(function (p) {
          return '<tr><td>' + esc(p.item) + '</td><td class="num">' + won(p.prevPrice) + '</td><td class="num">' + won(p.price) + '</td><td>' + fmtDate(p.changedAt) + '</td><td>' + fmtDate(priceDue(p)) + '</td><td>' + (p.reportedAt ? fmtDate(p.reportedAt) : '미보고') + '</td></tr>';
        }).join('') : '<tr><td colspan="6">해당 기간의 가격 변동 없음</td></tr>') + '</tbody></table>';
    }
    if (secs[2]) {
      html += '<h4>3. 환자 후기 동의 및 삭제 요청</h4><table><thead><tr><th>환자</th><th>채널</th><th>게시일</th><th>동의</th><th>동의 방법</th><th>삭제 요청</th></tr></thead><tbody>' +
        (rv.length ? rv.map(function (r) {
          return '<tr><td>' + esc(r.patient) + '</td><td>' + esc(r.channel) + '</td><td>' + fmtDate(r.postedAt) + '</td><td>' + (r.consentAt ? '동의 ' + fmtDate(r.consentAt) : '없음') + '</td><td>' + esc(r.method || '—') + '</td><td>' + (r.deletedAt ? fmtDate(r.deletedAt) : '—') + '</td></tr>';
        }).join('') : '<tr><td colspan="6">해당 기간의 후기 없음</td></tr>') + '</tbody></table>';
    }
    if (secs[3]) {
      html += '<h4>4. 행정 기한 이행</h4><table><thead><tr><th>기한 항목</th><th>구분</th><th>담당</th><th>기한</th><th>이행</th></tr></thead><tbody>' +
        dl.map(function (d) {
          return '<tr><td>' + esc(d.title) + '</td><td>' + esc(d.kind) + '</td><td>' + esc(d.owner) + '</td><td>' + fmtDate(d.due) + '</td><td>' + (d.doneAt ? fmtDate(d.doneAt) + ' 완료' : '진행') + '</td></tr>';
        }).join('') + '</tbody></table>';
    }

    html += '<p class="sheet-note">※ 본 자료는 병원이 보관 중인 기록의 추출본이며, 심의의 적법성에 대한 최종 판단은 의료광고심의위원회 및 관계 기관의 권한입니다. 노르마는 기록의 보관·추출을 지원하며, 접수 명의는 병원입니다.<br>' +
      '※ 환자 진료정보(진단명·처방·차트)는 저장하지 않으며, 후기 동의 사실과 게시물 URL만 보관합니다.</p>' +
      '<div class="sheet-sign"><div>작성자<span>' + esc(h.name) + ' 실장</span></div><div>확인자 (개설자)<span>' + esc(h.director) + ' 원장</span></div></div>' +
      '</div>';
    return html;
  }

  /* ---------------- plans ---------------- */
  function viewPlans() {
    var cur = hospital().plan;
    var order = ['core', 'growth', 'multi', 'agency'];
    var feats = [
      ['광고 심의 대장 (M1)', [1, 1, 1, 1]],
      ['비급여 가격 변동 기록 (M2)', [1, 1, 1, 1]],
      ['만료 D-180/90/30 알림', [1, 1, 1, 1]],
      ['환자 후기 동의·삭제 증빙 (M3)', [0, 1, 1, 1]],
      ['행정 기한 캘린더 (M4)', [0, 1, 1, 1]],
      ['마케팅 대행사 계정 연동', [0, 1, 1, 1]],
      ['다지점 통합 대시보드', [0, 0, 1, 1]],
      ['제휴 행정사 연계', [0, 0, 1, 1]],
      ['1클릭 감사 방어 리포트', [0, 0, 1, 1]],
      ['화이트라벨 (파트너 로고)', [0, 0, 0, 1]],
      ['클라이언트 관리', ['—', '—', '3지점', '20곳']]
    ];
    var list = {
      core: ['검수 무제한', '광고 심의 대장', '비급여 가격 변동 기록', '채널 2개 모니터링', '월간 리포트'],
      growth: ['Core 전부', '후기 동의·삭제 증빙', '행정 기한 캘린더', '대행사 계정 연동(2석)', '심의 접수 지원 3건/월'],
      multi: ['Growth 전부', '다지점(2~3) 통합', '제휴 행정사 연계', '1클릭 감사 방어 리포트', '본사 승인 · 팀 5석'],
      agency: ['클라이언트 20곳', '화이트라벨 리포트', '일괄 심의 현황', '클라이언트 초대·회수', '파트너 정산']
    };

    var html = '<div class="plans">' + order.map(function (k) {
      var p = PLAN[k], isCur = k === cur;
      return '<div class="plan' + (k === 'growth' ? ' hot' : '') + (isCur ? ' current' : '') + '">' +
        (isCur ? '<span class="plan-badge chip chip-ok"><i></i>현재 플랜</span>' : k === 'growth' ? '<span class="plan-badge chip chip-info">주력</span>' : '') +
        '<div class="plan-tag">' + esc(p.tag) + '</div>' +
        '<div class="plan-name">' + p.name + '</div>' +
        '<div class="plan-price">' + (p.price / 10000) + '만<small>원 / 월</small></div>' +
        '<div class="plan-desc">' + esc(p.desc) + '</div>' +
        '<ul>' + list[k].map(function (t) { return '<li>' + ICON.check + '<span>' + esc(t) + '</span></li>'; }).join('') + '</ul>' +
        (k === 'agency'
          ? '<button class="btn" data-act="plan:agency">도입 문의</button>'
          : '<button class="btn ' + (isCur ? '' : 'btn-primary') + '" data-act="plan:' + k + '"' + (isCur ? ' disabled' : '') + '>' + (isCur ? '사용 중' : '이 플랜으로 변경') + '</button>') +
        '</div>';
    }).join('') + '</div>';

    html += '<section class="card compare" style="margin-top:20px"><div class="card-head"><h2>플랜별 포함 범위</h2><span class="sub">VAT 별도 · 약정 없음</span></div>' +
      '<div class="table-wrap"><table class="tbl"><thead><tr><th>기능</th><th>Core 39만</th><th>Growth 59만</th><th>Multi 99만</th><th>Agency 199만</th></tr></thead><tbody>' +
      feats.map(function (f) {
        return '<tr><td data-label="기능">' + f[0] + '</td>' + f[1].map(function (v, i) {
          var label = ['Core', 'Growth', 'Multi', 'Agency'][i];
          return '<td data-label="' + label + '">' + (v === 1 ? '<span class="yes">포함</span>' : v === 0 ? '<span class="no">—</span>' : '<span>' + v + '</span>') + '</td>';
        }).join('') + '</tr>';
      }).join('') + '</tbody></table></div>' +
      '<div class="card-foot" style="display:flex;gap:10px;align-items:center"><span class="hint">39만 원은 병원이 이미 쓰는 검수·심의 대행비(HACC 정기검수 27만 + 대행 2건 12만)와 같은 값입니다.</span>' +
      '<button class="btn btn-sm btn-danger" style="margin-left:auto" data-act="reset-demo">데모 데이터 초기화</button></div></section>';
    return '<div class="view">' + html + '</div>';
  }

  /* ---------------- agency portfolio ---------------- */
  function viewClients() {
    var html = '<div class="banner">' + ICON.clients + '<span>메디언스 · 파트너 워크스페이스 — 클라이언트 6곳을 한 화면에서 관리합니다. (Agency 플랜은 20곳까지)</span></div>';
    html += '<div class="clients">' + S.hospitals.map(function (h) {
      var sc = scoreOf(h.id), b = badgeCounts(h.id);
      return '<button class="client" data-act="client:' + h.id + '">' +
        '<div class="client-top"><div class="avatar">' + esc(h.name.slice(0, 1)) + '</div>' +
        '<div><div class="client-name">' + esc(h.name) + '</div><div class="client-meta">' + esc(h.branch) + ' · ' + esc(h.director) + ' 원장 · ' + (PLAN[h.plan] || PLAN.core).name + '</div></div>' +
        '<span class="chip ' + (sc >= 85 ? 'chip-ok' : sc >= 70 ? 'chip-warn' : 'chip-bad') + '" style="margin-left:auto"><i></i>' + sc + '점</span></div>' +
        '<div class="client-stats">' +
        '<div><span>진행 심의</span><b>' + adsOf(h.id).filter(function (a) { return a.status === '심의중'; }).length + '</b></div>' +
        '<div><span>만료 임박</span><b>' + adsOf(h.id).filter(function (a) { var s = dispStatus(a); return s === '만료임박' || s === '만료'; }).length + '</b></div>' +
        '<div><span>미보고</span><b>' + b.prices + '</b></div>' +
        '</div></button>';
    }).join('') + '</div>';
    return '<div class="view">' + html + '</div>';
  }

  /* ---------------- actions ---------------- */
  function toast(msg) {
    var t = document.getElementById('toast');
    t.innerHTML = ICON.check + '<span>' + esc(msg) + '</span>';
    t.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.classList.remove('show'); }, 2600);
  }
  function log(action) {
    S.logs.unshift({ id: uid('lg'), at: new Date().toISOString(), hospitalId: hid(), actor: S.role === 'agency' ? '메디언스' : '원장님', action: action });
    if (S.logs.length > 60) S.logs.length = 60;
  }

  function setAdStatus(id, status, note) {
    var a = adById(id);
    if (!a) return;
    a.status = status;
    a.updatedAt = todayISO();
    if (note) a.resultNote = note;
    if (status === '승인' && !a.validFrom) a.validFrom = todayISO();
    log('광고 「' + a.title + '」 상태 변경 → ' + status);
    save(); closeDrawer(); render(view());
    toast('「' + a.title + '」 ' + status + ' 처리했습니다');
  }

  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-act]');
    if (!t) return;
    // 배경(backdrop) 클릭으로만 닫는다 — 모달 내부 클릭은 무시
    if (t.classList.contains('modal-back') && e.target.closest('[data-stop]')) return;
    var parts = t.dataset.act.split(':');
    var act = parts[0], p1 = parts[1];

    if (act === 'nav') { go(p1); return; }
    if (act === 'role') {
      S.role = p1; save();
      go(p1 === 'agency' ? 'clients' : 'dashboard');
      return;
    }
    if (act === 'open-ad') { openAdDrawer(p1); return; }
    if (act === 'inspect') { openAdDrawer(p1, 'inspect'); return; }
    if (act === 'close-drawer') { closeDrawer(); return; }
    if (act === 'new-ad') { openModal(adFormHTML(null)); return; }
    if (act === 'edit-ad') {
      var a = adById(p1); closeDrawer(); openModal(adFormHTML(a)); return;
    }
    if (act === 'del-ad') {
      var ad = adById(p1);
      if (ad && window.confirm('「' + ad.title + '」을(를) 대장에서 삭제할까요? 이력도 함께 사라집니다.')) {
        S.ads = S.ads.filter(function (x) { return x.id !== p1; });
        log('광고 「' + ad.title + '」 삭제'); save(); closeDrawer(); render(view()); toast('삭제했습니다');
      }
      return;
    }
    if (act === 'quick-status') {
      var cur = adById(p1);
      if (!cur) return;
      var next = cur.status === '심의중' ? '승인' : cur.status === '승인' ? '보완' : '심의중';
      setAdStatus(p1, next);
      return;
    }
    if (act === 'approve') { setAdStatus(p1, '승인', '원장 승인 — ' + fmtDate(todayISO())); return; }
    if (act === 'hold') { setAdStatus(p1, '보완', '원장 보완 요청 — ' + fmtDate(todayISO())); return; }
    if (act === 'clean') {
      var ad2 = adById(p1);
      if (!ad2) return;
      var res = inspect(ad2.copy);
      var cleaned = ad2.copy;
      res.findings.forEach(function (f) {
        cleaned = cleaned.split(f.quote).join('');
      });
      ad2.copy = cleaned.replace(/\s{2,}/g, ' ').replace(/^[·,\s]+|[·,\s]+$/g, '').trim();
      ad2.updatedAt = todayISO();
      log('광고 「' + ad2.title + '」 지적 표현 ' + res.findings.length + '건 삭제');
      save(); openAdDrawer(p1); toast('지적 표현을 지우고 저장했습니다');
      return;
    }
    if (act === 'new-price') { openModal(priceFormHTML()); return; }
    if (act === 'report-price') {
      var pr = S.prices.filter(function (x) { return x.id === p1; })[0];
      if (!pr) return;
      pr.reportedAt = todayISO();
      log('비급여 「' + pr.item + '」 보고 완료 기록');
      save(); render(view()); toast('보고 완료로 기록했습니다');
      return;
    }
    if (act === 'new-review') { openModal(reviewFormHTML()); return; }
    if (act === 'consent') {
      var rv = S.reviews.filter(function (x) { return x.id === p1; })[0];
      if (!rv) return;
      rv.consentAt = todayISO(); rv.method = '서면 동의서';
      log('후기 「' + rv.patient + '」 동의 증빙 등록');
      save(); render(view()); toast('동의 증빙을 등록했습니다');
      return;
    }
    if (act === 'request-del') {
      var rv2 = S.reviews.filter(function (x) { return x.id === p1; })[0];
      if (!rv2) return;
      rv2.deletedAt = todayISO();
      log('후기 「' + rv2.patient + '」 삭제 요청 기록');
      save(); render(view()); toast('삭제 요청 시각을 기록했습니다');
      return;
    }
    if (act === 'new-deadline') { openModal(deadlineFormHTML()); return; }
    if (act === 'done-deadline') {
      var dl = S.deadlines.filter(function (x) { return x.id === p1; })[0];
      if (!dl) return;
      dl.doneAt = todayISO();
      log('행정 기한 「' + dl.title + '」 완료 처리');
      save(); render(view()); toast('완료 처리했습니다');
      return;
    }
    if (act === 'gen-report') {
      openModal('<div class="modal-back" data-act="close-modal"><div class="modal wide" data-stop="1" role="dialog" aria-label="소명 리포트">' +
        '<div class="modal-head"><div><h3>소명 리포트</h3><p>선택한 기간·매체의 심의·가격·동의·기한 기록을 한 문서로 추출했습니다.</p></div>' +
        '<button class="x-btn" data-act="close-modal">' + ICON.x + '</button></div>' +
        '<div class="modal-body" id="report-body">' + reportHTML() + '</div>' +
        '<div class="modal-foot no-print"><button class="btn" data-act="close-modal">닫기</button>' +
        '<button class="btn" data-act="refresh-report">조건 다시 적용</button>' +
        '<button class="btn btn-primary" data-act="print-report">' + ICON.print + '인쇄 / PDF 저장</button></div></div></div>');
      return;
    }
    if (act === 'refresh-report') {
      var rb = document.getElementById('report-body');
      if (rb) rb.innerHTML = reportHTML();
      toast('선택한 조건으로 다시 만들었습니다');
      return;
    }
    if (act === 'print-report' || act === 'print-last') {
      if (act === 'print-last' && !document.getElementById('report-sheet')) {
        openModal('<div class="modal-back" data-act="close-modal"><div class="modal wide" data-stop="1"><div class="modal-head"><div><h3>소명 리포트</h3><p>선택한 기간·매체로 생성했습니다.</p></div><button class="x-btn" data-act="close-modal">' + ICON.x + '</button></div><div class="modal-body" id="report-body">' + reportHTML() + '</div><div class="modal-foot no-print"><button class="btn" data-act="close-modal">닫기</button><button class="btn btn-primary" data-act="print-report">' + ICON.print + '인쇄 / PDF 저장</button></div></div></div>');
        return;
      }
      window.print();
      return;
    }
    if (act === 'close-modal') { closeModal(); return; }
    if (act === 'plan') {
      if (p1 === 'agency') { toast('Agency 플랜은 상담 후 개설됩니다 (파트너십 문의)'); return; }
      var h = hospital();
      h.plan = p1; save(); render(view()); toast(PLAN[p1].name + ' 플랜으로 변경했습니다');
      return;
    }
    if (act === 'client') {
      S.activeHospitalId = p1; S.role = 'agency'; save();
      UI.route = 'ads'; render(view()); toast(hospital(p1).name + ' 대장을 열었습니다');
      return;
    }
    if (act === 'reset-demo') {
      if (window.confirm('데모 데이터를 처음 상태로 되돌릴까요? 직접 등록한 내용은 사라집니다.')) {
        localStorage.removeItem(KEY);
        S = load(); UI.route = 'dashboard'; render(view()); toast('데모 데이터를 초기화했습니다');
      }
      return;
    }
  });

  /* forms */
  document.addEventListener('submit', function (e) {
    var f = e.target;
    if (f.id !== 'ad-form' && f.id !== 'price-form' && f.id !== 'review-form' && f.id !== 'deadline-form') return;
    e.preventDefault();
    var fd = new FormData(f);
    if (f.id === 'ad-form') {
      var id = f.dataset.id;
      var obj = {
        title: (fd.get('title') || '').trim(), channel: fd.get('channel'), status: fd.get('status'),
        reviewNo: (fd.get('reviewNo') || '').trim(), validFrom: fd.get('validFrom'), validTo: fd.get('validTo'),
        agency: (fd.get('agency') || '').trim(), url: (fd.get('url') || '').trim(), copy: (fd.get('copy') || '').trim(),
        updatedAt: todayISO()
      };
      if (!obj.title) return;
      if (id) {
        var a = adById(id);
        Object.keys(obj).forEach(function (k) { a[k] = obj[k]; });
        if (a.status === '승인' && !a.resultNote) a.resultNote = '승인 — ' + fmtDate(todayISO());
        log('광고 「' + a.title + '」 수정');
        toast('수정했습니다');
      } else {
        obj.id = uid('ad'); obj.hospitalId = hid(); obj.submittedAt = todayISO();
        obj.resultNote = obj.status === '승인' ? '승인 — ' + fmtDate(todayISO()) : '접수 — ' + fmtDate(todayISO());
        S.ads.unshift(obj);
        log('광고 「' + obj.title + '」 등록');
        toast('광고를 등록했습니다 — 만료 D-Day가 자동 계산됩니다');
      }
      save(); closeModal(); render(view());
      return;
    }
    if (f.id === 'price-form') {
      var item = (fd.get('item') || '').trim();
      var price = Number(String(fd.get('price') || '').replace(/[^0-9]/g, ''));
      if (!item || !price) return;
      var exist = pricesOf().filter(function (p) { return p.item === item; })[0];
      if (exist) {
        exist.prevPrice = exist.price; exist.price = price; exist.changedAt = fd.get('changedAt') || todayISO();
        exist.reportedAt = ''; exist.note = (fd.get('note') || '').trim();
      } else {
        S.prices.unshift({ id: uid('pr'), hospitalId: hid(), item: item, price: price, prevPrice: price, changedAt: fd.get('changedAt') || todayISO(), reportedAt: '', note: (fd.get('note') || '').trim() });
      }
      log('비급여 「' + item + '」 가격 변경 기록');
      save(); closeModal(); render(view()); toast('가격 변경을 기록했습니다 — 보고 기한 D-10');
      return;
    }
    if (f.id === 'review-form') {
      var r = {
        id: uid('rv'), hospitalId: hid(), patient: (fd.get('patient') || '').trim() || '익명',
        channel: fd.get('channel'), postedAt: fd.get('postedAt') || todayISO(),
        consentAt: fd.get('consent') === 'yes' ? (fd.get('postedAt') || todayISO()) : '',
        method: fd.get('consent') === 'yes' ? '서면 동의서' : '', url: (fd.get('url') || '').trim(), deletedAt: ''
      };
      S.reviews.unshift(r);
      log('후기 「' + r.patient + '」 등록');
      save(); closeModal(); render(view()); toast('후기를 등록했습니다');
      return;
    }
    if (f.id === 'deadline-form') {
      S.deadlines.unshift({
        id: uid('dl'), hospitalId: hid(), title: (fd.get('title') || '').trim(),
        due: fd.get('due') || todayISO(), owner: (fd.get('owner') || '').trim() || '원무팀',
        kind: fd.get('kind'), doneAt: ''
      });
      log('행정 기한 등록');
      save(); closeModal(); render(view()); toast('기한을 등록했습니다');
      return;
    }
  });

  function priceFormHTML() {
    return '<div class="modal-back" data-act="close-modal"><div class="modal" data-stop="1" role="dialog">' +
      '<form id="price-form"><div class="modal-head"><div><h3>비급여 가격 변경 등록</h3><p>변경일을 저장하면 10일 보고 기한이 자동으로 계산됩니다.</p></div>' +
      '<button type="button" class="x-btn" data-act="close-modal">' + ICON.x + '</button></div>' +
      '<div class="modal-body"><div class="form-grid">' +
      '<div class="field full"><label for="p-item">항목</label><input class="input" id="p-item" name="item" required placeholder="예: 임플란트 (국산, 1치)" list="items"><datalist id="items">' + pricesOf().map(function (p) { return '<option value="' + esc(p.item) + '">'; }).join('') + '</datalist></div>' +
      '<div class="field"><label for="p-price">변경 후 가격 (원)</label><input class="input" id="p-price" name="price" required inputmode="numeric" placeholder="1150000"></div>' +
      '<div class="field"><label for="p-date">변경일</label><input class="input" type="date" id="p-date" name="changedAt" value="' + todayISO() + '"></div>' +
      '<div class="field full"><label for="p-note">사유</label><input class="input" id="p-note" name="note" placeholder="예: 재료 단가 인상 반영"></div>' +
      '</div><p class="hint" style="margin-top:12px">가격표는 매년 8월 마지막 수요일에 공개되며, 미보고 기관은 명단이 공개됩니다.</p></div>' +
      '<div class="modal-foot"><button type="button" class="btn" data-act="close-modal">취소</button><button type="submit" class="btn btn-primary">기록</button></div></form></div></div>';
  }
  function reviewFormHTML() {
    return '<div class="modal-back" data-act="close-modal"><div class="modal" data-stop="1" role="dialog">' +
      '<form id="review-form"><div class="modal-head"><div><h3>후기 등록</h3><p>진료정보는 저장하지 않습니다. 환자 이니셜과 동의 사실만 보관합니다.</p></div>' +
      '<button type="button" class="x-btn" data-act="close-modal">' + ICON.x + '</button></div>' +
      '<div class="modal-body"><div class="form-grid">' +
      '<div class="field"><label for="v-patient">환자 (이니셜)</label><input class="input" id="v-patient" name="patient" placeholder="예: 김**"></div>' +
      '<div class="field"><label for="v-channel">채널</label><select class="select" id="v-channel" name="channel">' + CHANNELS.map(function (c) { return '<option>' + c + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label for="v-date">게시일</label><input class="input" type="date" id="v-date" name="postedAt" value="' + todayISO() + '"></div>' +
      '<div class="field"><label for="v-consent">서면 동의</label><select class="select" id="v-consent" name="consent"><option value="no">없음</option><option value="yes">완료</option></select></div>' +
      '<div class="field full"><label for="v-url">게시 URL</label><input class="input" id="v-url" name="url" placeholder="https://"></div>' +
      '</div></div>' +
      '<div class="modal-foot"><button type="button" class="btn" data-act="close-modal">취소</button><button type="submit" class="btn btn-primary">등록</button></div></form></div></div>';
  }
  function deadlineFormHTML() {
    return '<div class="modal-back" data-act="close-modal"><div class="modal" data-stop="1" role="dialog">' +
      '<form id="deadline-form"><div class="modal-head"><div><h3>행정 기한 등록</h3><p>기한 14일 전부터 대시보드에 표시됩니다.</p></div>' +
      '<button type="button" class="x-btn" data-act="close-modal">' + ICON.x + '</button></div>' +
      '<div class="modal-body"><div class="form-grid">' +
      '<div class="field full"><label for="d-title">기한 항목</label><input class="input" id="d-title" name="title" required placeholder="예: 방사선발생장치 정기검사"></div>' +
      '<div class="field"><label for="d-kind">구분</label><select class="select" id="d-kind" name="kind">' + ['개설·변경', '장비 검사', '법정교육', '인증', '신고', '기록', '비급여'].map(function (k) { return '<option>' + k + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label for="d-due">기한</label><input class="input" type="date" id="d-due" name="due" value="' + addDays(todayISO(), 30) + '"></div>' +
      '<div class="field full"><label for="d-owner">담당</label><input class="input" id="d-owner" name="owner" placeholder="예: 김실장"></div>' +
      '</div></div>' +
      '<div class="modal-foot"><button type="button" class="btn" data-act="close-modal">취소</button><button type="submit" class="btn btn-primary">등록</button></div></form></div></div>';
  }

  /* filters */
  document.addEventListener('input', function (e) {
    if (e.target.dataset && e.target.dataset.search) {
      UI.q = e.target.value;
      refreshLedger();
    }
  });
  document.addEventListener('change', function (e) {
    var el = e.target;
    if (el.dataset && el.dataset.filter) {
      UI[el.dataset.filter] = el.value;
      refreshLedger();
    }
  });

  /* esc closes */
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { closeModal(); closeDrawer(); }
  });

  /* boot */
  render(view());
})();
