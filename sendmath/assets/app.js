/* SendMath — calculator logic (vanilla, no dependencies) */
(function () {
  "use strict";
  var D = window.SENDMATH;
  if (!D) return;

  var PLAN_LABEL = {
    lite: "Lite", pro: "Pro", creator: "Creator", startup: "Startup", webinar: "Webinar",
    unlimited: "Unlimited", launch: "Launch", scale: "Scale", starter: "Starter",
    marketer: "Marketer", comfort: "Comfort", power: "Power", plus: "Plus"
  };

  var usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
  var usd2 = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 });
  var num = new Intl.NumberFormat("en-US");

  function planKeys(p) {
    return Object.keys(p.price_tiers[0]).filter(function (k) { return k !== "subs"; });
  }

  /* Step pricing: you pay the bucket your list size falls into. */
  function priceAt(p, key, subs) {
    var t = p.price_tiers;
    for (var i = 0; i < t.length; i++) {
      if (subs <= t[i].subs) return { value: t[i][key], ceiling: t[i].subs };
    }
    var last = t[t.length - 1];
    return { value: last[key], ceiling: last.subs, beyond: true };
  }

  function clamp(n, lo, hi, fallback) {
    n = parseInt(n, 10);
    if (isNaN(n)) return fallback;
    return Math.min(hi, Math.max(lo, n));
  }

  /* ---------------- Calculator 01: platform cost ---------------- */
  var sizeInput = document.getElementById("listSize");
  var sizeRange = document.getElementById("listSizeRange");
  var bars = document.getElementById("costBars");
  var cheapName = document.getElementById("cheapestName");
  var cheapPrice = document.getElementById("cheapestPrice");
  var cheapNote = document.getElementById("cheapestNote");

  function mode() {
    var el = document.querySelector('input[name="planMode"]:checked');
    return el ? el.value : "entry";
  }

  function renderCost() {
    if (!sizeInput || !bars) return;
    var subs = clamp(sizeInput.value, 250, 25000, 1000);
    var high = mode() === "higher";

    var rows = D.programs.map(function (p) {
      var keys = planKeys(p);
      var key = high && keys[1] ? keys[1] : keys[0];
      var got = priceAt(p, key, subs);
      return { p: p, key: key, price: got.value, ceiling: got.ceiling, beyond: !!got.beyond };
    }).sort(function (a, b) { return a.price - b.price || a.p.name.localeCompare(b.p.name); });

    var max = Math.max.apply(null, rows.map(function (r) { return r.price; })) || 1;

    bars.innerHTML = rows.map(function (r, i) {
      var pct = Math.max(2, Math.round((r.price / max) * 100));
      var planName = PLAN_LABEL[r.key] || r.key;
      var cap = r.beyond ? "25,000+ (last published tier)" : "up to " + num.format(r.ceiling) + " subscribers";
      return '<li' + (i === 0 ? ' class="is-first"' : '') + '>' +
        '<span class="bname">' + r.p.name + '</span>' +
        '<span class="btrack"><span class="bfill" style="width:' + pct + '%"></span></span>' +
        '<span class="bval">' + (r.price === 0 ? "Free" : usd.format(r.price) + "/mo") + '</span>' +
        '<span class="bplan">' + planName + ' &middot; ' + cap + '</span>' +
        '</li>';
    }).join("");

    var c = rows[0];
    var unit = document.querySelector(".calc-big .unit");
    cheapName.textContent = c.p.name;
    cheapPrice.textContent = c.price === 0 ? "Free" : usd.format(c.price);
    if (unit) unit.style.display = c.price === 0 ? "none" : "";
    cheapNote.textContent = c.price === 0
      ? "No paid plan needed at " + num.format(subs) + " subscribers. The paid tiers start above this list size."
      : (PLAN_LABEL[c.key] || c.key) + " plan at " + num.format(subs) + " subscribers, billed monthly. " +
        usd.format(c.price * 12) + " a year.";
  }

  if (sizeInput && sizeRange) {
    sizeInput.addEventListener("input", function () {
      sizeRange.value = clamp(sizeInput.value, 250, 25000, 1000);
      renderCost();
    });
    sizeRange.addEventListener("input", function () {
      sizeInput.value = sizeRange.value;
      renderCost();
    });
    Array.prototype.forEach.call(document.querySelectorAll('input[name="planMode"]'), function (r) {
      r.addEventListener("change", renderCost);
    });
    renderCost();
  }

  /* ---------------- Calculator 02: what you keep ---------------- */
  var priceIn = document.getElementById("payPrice");
  var readersIn = document.getElementById("payReaders");
  var planListIn = document.getElementById("listForPlan");
  var tbody = document.getElementById("takehomeBody");
  var thNote = document.getElementById("takehomeNote");

  var STRIPE = { pct: 0.029, fixed: 0.30, recurring: 0.007 };

  function cardFees(revenue, charges) {
    return revenue * (STRIPE.pct + STRIPE.recurring) + STRIPE.fixed * charges;
  }

  function byId(id) {
    for (var i = 0; i < D.programs.length; i++) if (D.programs[i].id === id) return D.programs[i];
    return null;
  }

  function renderTakeHome() {
    if (!tbody) return;
    var price = Math.min(200, Math.max(1, parseFloat(priceIn.value) || 8));
    var readers = clamp(readersIn.value, 1, 20000, 100);
    var listSize = clamp(planListIn.value, 250, 25000, 1000);
    var revenue = price * readers;

    var bee = byId("beehiiv");
    var kit = byId("kit");
    var beeKeys = bee ? planKeys(bee) : [];
    var kitKeys = kit ? planKeys(kit) : [];
    var beePlan = bee ? priceAt(bee, beeKeys[0], listSize).value : 0;
    var kitPlan = kit ? priceAt(kit, kitKeys[0], listSize).value : 0;

    var rows = [
      {
        name: "Substack",
        plan: 0,
        cut: revenue * 0.10,
        card: cardFees(revenue, readers),
        note: "10% of each transaction"
      },
      {
        name: "beehiiv (Lite)",
        plan: beePlan,
        cut: 0,
        card: cardFees(revenue, readers),
        note: "0% platform cut, plan billed monthly"
      },
      {
        name: "Kit (Creator)",
        plan: kitPlan,
        cut: revenue * 0.035 + 0.30 * readers,
        card: 0,
        note: "3.5% + 30¢ per sale, card fees included"
      }
    ].map(function (r) {
      r.keep = revenue - r.plan - r.cut - r.card;
      return r;
    });

    tbody.innerHTML = rows.map(function (r) {
      return "<tr>" +
        "<td>" + r.name + "</td>" +
        "<td>" + (r.plan ? usd.format(r.plan) : "—") + "</td>" +
        "<td>" + (r.cut ? usd.format(r.cut) : "$0") + "</td>" +
        "<td>" + (r.card ? usd.format(r.card) : "included") + "</td>" +
        "<td><strong>" + usd.format(r.keep) + "</strong></td>" +
        "</tr>";
    }).join("");

    var best = rows.slice().sort(function (a, b) { return b.keep - a.keep; })[0];
    var delta = rows[1].keep - rows[0].keep;
    var breakEven = beePlan / 0.10;
    thNote.textContent =
      "You keep " + usd.format(best.keep) + " of " + usd.format(revenue) + " a month on " + best.name + ". " +
      "beehiiv overtakes Substack once 10% of monthly subscription revenue passes the beehiiv plan price, " +
      "which at these prices is " + usd.format(breakEven) + " of revenue a month.";
  }

  if (tbody) {
    [priceIn, readersIn, planListIn].forEach(function (el) {
      el.addEventListener("input", renderTakeHome);
    });
    renderTakeHome();
  }
})();
