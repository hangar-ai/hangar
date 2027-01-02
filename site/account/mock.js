/* ═══════════════════════════════════════════════════════════════
   HangarAI account: a fake account server, for ?mock=1

   The same methods as assets/api.js, answering inside the page as
   docs/native/accounts-v2.md says the server does (GET /v1/portal/account
   and its siblings): the sign-in (the trip to GitHub skipped), the
   account, the history and its pages, renaming and signing out a
   computer, the sign-in of a computer without a browser, an old key
   typed once more, the checkout and the customer portal, and their
   refusals. Nothing leaves the browser.

   &as= picks the account: pro, max, monthly (a payment refused),
   refused (the same, days later), refused_free (with an earlier
   install's free plan),
   canceling, ended, lifetime, trial, trial_ended (its cloud data kept 29
   days more), trial_used (its sign-in had one already), free, none (never opened
   the app),
   suspended, down (the server cannot be reached). &ref= its referral
   program (active, new, starting, waiting, top); &slow=1 makes every
   call take a second; &signin=denied comes back from "GitHub" with
   access_denied; &keys=1 or &keys=0 forces the old-key field on or off.
   The code of a computer to connect is K7QD-M2XP (build-01, Linux) or
   M4CB-0K23 (MacBook de Léa, macOS), as ?connect=K7QD-M2XP; any other
   code is refused. An old key ending in TAKEN is another account's, any
   other well-formed one works once. Changes last until the page is
   reloaded; being signed in lasts the tab.
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var A = window.HangarAccount;
  var DAY = 86400000;
  var SIGNED_IN = 'hangar.mock.session';
  var CHALLENGE = 'hangar.mock.challenge';
  var SIGN_INS = 'hangar.mock.signins';

  var SCENARIOS = ['pro', 'max', 'enterprise', 'monthly', 'refused', 'refused_free', 'canceling', 'ended', 'lifetime', 'trial', 'trial_ended', 'trial_used', 'free', 'none', 'suspended', 'down'];
  var ENT_ROLES = ['owner', 'admin', 'billing', 'member'];
  var ENTERPRISE_PRODUCTS = ['enterprise_software_monthly', 'enterprise_software_yearly', 'enterprise_cloud_monthly', 'enterprise_cloud_yearly'];

  // The computers that ask to be connected, by their code.
  var CODES = {
    K7QDM2XP: { name: 'build-01', os: 'linux', from: { address: '203.0.113.24', here: false } },
    M4CB0K23: { name: 'MacBook de Léa', os: 'macos', from: { address: '198.51.100.7', here: true } }
  };

  function euro(cents) {
    return { amount: cents, currency: 'EUR' };
  }

  // The person's prices of 2026-11-19 for 3.0 (docs/native/portal.md,
  // "The offers"): Pro and Max, each by the month then by the year.
  function plan(product, tier, interval, cents) {
    var max = tier === 'max';
    return {
      product: product, tier: tier, interval: interval, price: euro(cents),
      credits_per_month: max ? 10000 : 3000, build_machines: max ? 5 : 3, cloud_priority: max
    };
  }
  var PLANS = [
    plan('pro_monthly', 'pro', 'month', 2000),
    plan('pro_yearly', 'pro', 'year', 19200),
    plan('max_monthly', 'max', 'month', 3900),
    plan('max_yearly', 'max', 'year', 37400)
  ];
  var PACKS = [
    { product: 'credits_1000', credits: 1000, price: euro(300) },
    { product: 'credits_5000', credits: 5000, price: euro(1000) }
  ];
  var PAYG_LIMITS = { presets: [500, 1000, 2500, 5000], min: 100, max: 50000 };
  // docs/native/credits-economics.md: a credit carries the same provider
  // cost everywhere, so dictation is 0.66 credit a minute.
  var DICTATION = 0.66;
  // The server's built-in rates, in its order (by feature id): Cloud
  // Builds, whose unit is the credit, is the first.
  var RATES = [
    { feature: 'cloud_build', credits_per_unit: 1, unit: 'credit' },
    { feature: 'data.gb_month', credits_per_unit: 14.841, unit: 'GB-month' },
    { feature: 'dictation', credits_per_unit: DICTATION, unit: 'minute' },
    { feature: 'hosted_node', credits_per_unit: 1, unit: 'credit' },
    { feature: 'image_best', credits_per_unit: 39.377, unit: 'image' },
    { feature: 'image_draft', credits_per_unit: 2.969, unit: 'megapixel' },
    { feature: 'image_edit', credits_per_unit: 39.377, unit: 'image' },
    { feature: 'image_standard', credits_per_unit: 11.873, unit: 'megapixel' },
    { feature: 'share_month', credits_per_unit: 0.788, unit: '50 MB for 30 days' }
  ];

  function milli(n) {
    return Math.round(n * 1000) / 1000;
  }

  // What dictation spent, in credits, with its minutes.
  function dictation(credits) {
    return { feature: 'dictation', units: milli(credits / DICTATION), credits: credits };
  }

  function startOfNextMonthUtc(now) {
    var d = new Date(now);
    return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1);
  }

  function payg(now, o) {
    return Object.assign({
      available: true, reason: null, setup: 'ready', enabled: false,
      limit: euro(1000), spent: euro(0), credits: 0,
      price: { amount: 300, currency: 'EUR', credits: 1000 },
      resets_at: startOfNextMonthUtc(now), limits: PAYG_LIMITS
    }, o || {});
  }

  /* ── the accounts &as= names ──────────────────────────────────
     GET /v1/portal/account, as accounts-v2.md says it: the plan, the
     subscription, the trial, one balance, the computers (signed in,
     signed out, and the ones that still run HangarAI 3.0). Dates are
     counted from now, so that a trial always has its nine days left. */

  function computer(id, name, os, hash, createdDaysAgo, seenHoursAgo, now, extra) {
    return Object.assign({
      id: id, name: name, os: os, machine: hash,
      created_at: now - createdDaysAgo * DAY,
      last_seen_at: now - seenHoursAgo * 3600000
    }, extra || {});
  }

  function build(as, now) {
    var billing = true;
    var claim = true;
    var plan = 'pro';
    var until;
    var subscription = { product: 'pro_yearly', status: 'active', renews_at: now + 165 * DAY, ends_at: null };
    var trial = { available: false, ends_at: null };
    var created = now - 200 * DAY;
    var credits = {
      allowance: { total: 3000, left: 2219.5, resets_at: now + 11 * DAY },
      purchased_left: 5000,
      spent_this_period: [dictation(780.5)],
      payg: payg(now)
    };
    var computers = [
      computer('dev_a1', 'Atelier', 'windows', '3f9a1c2e', 200, 2, now),
      computer('dev_a2', 'build-box', 'linux', '8b04d7e1', 41, 77, now),
      // HangarAI 3.0 on the account's plan, not signed in to it yet.
      computer('seat_3b1e07c4d9a2', 'MacBook Air', 'macos', undefined, 120, 30, now, { legacy: true }),
      // One that no device of the account ever named, nor said the system of.
      computer('seat_9d41a07be2c8', 'HangarAI 3.0', '', '51d0ab3f', 60, 140, now, { legacy: true })
    ];
    switch (as) {
      case 'max':
        plan = 'max';
        claim = false;
        subscription = { product: 'max_monthly', status: 'active', renews_at: now + 19 * DAY, ends_at: null };
        credits = { allowance: { total: 10000, left: 7342.5, resets_at: now + 19 * DAY }, purchased_left: 0,
          spent_this_period: [dictation(2657.5)], payg: payg(now) };
        computers = [
          computer('dev_m1', 'Atelier', 'windows', '3f9a1c2e', 90, 0.4, now),
          computer('dev_m2', 'MacBook Air', 'macos', 'c7e2019a', 70, 6, now),
          computer('dev_m3', 'build-01', 'linux', '51d0ab3f', 33, 20, now),
          computer('dev_m4', 'ci-runner', 'linux', '92ae6d10', 12, 160, now),
          computer('dev_m5', 'Bureau', 'windows', 'e4410b7c', 400, 24 * 40, now, { revoked_at: now - 38 * DAY })
        ];
        break;
      case 'enterprise':
        plan = 'enterprise';
        claim = false;
        subscription = null;
        credits = {
          allowance: { total: 45000, left: 34820, resets_at: now + 14 * DAY },
          purchased_left: 10000,
          spent_this_period: [
            { feature: 'cloud_build', units: 5046.8, credits: 5046.8 },
            { feature: 'hosted_node', units: 2824.4, credits: 2824.4 },
            dictation(1640.5),
            { feature: 'image_standard', units: milli(668.3 / 11.873), credits: 668.3 }
          ],
          payg: payg(now, { enabled: true, limit: euro(10000), spent: euro(0), credits: 0, limits: { presets: [2500, 5000, 10000, 25000], min: 500, max: 200000 } })
        };
        computers = [
          computer('dev_e1', 'MacBook Pro M4 Max', 'macos', '3f9a1c2e', 180, 0.3, now),
          computer('dev_e2', 'devbox-eu-01', 'linux', '8b04d7e1', 64, 5, now)
        ];
        break;
      case 'monthly':
        claim = false;
        subscription = { product: 'pro_monthly', status: 'past_due', renews_at: null, ends_at: null };
        credits = { allowance: { total: 3000, left: 40, resets_at: now + 3 * DAY }, purchased_left: 0,
          spent_this_period: [dictation(2960)],
          payg: payg(now, { available: false, reason: 'invoice_unpaid' }) };
        computers = [computers[0]];
        break;
      case 'refused':
      case 'refused_free':
        // Past the days the plan holds without its renewal: the
        // subscription is still there. An earlier install's Free plan
        // holds meanwhile.
        plan = as === 'refused' ? 'none' : 'free';
        claim = false;
        subscription = { product: 'pro_monthly', status: 'past_due', renews_at: now - 6 * DAY, ends_at: null };
        credits = { allowance: plan === 'free' ? { total: 30, left: 18, resets_at: startOfNextMonthUtc(now) } : null,
          purchased_left: 0, spent_this_period: [],
          payg: payg(now, { available: false, reason: 'invoice_unpaid' }) };
        computers = [computers[0]];
        break;
      case 'canceling':
        claim = false;
        until = now + 6 * DAY;
        subscription = { product: 'pro_monthly', status: 'canceling', renews_at: null, ends_at: until };
        credits = { allowance: { total: 3000, left: 0, resets_at: now + 6 * DAY }, purchased_left: 0,
          spent_this_period: [dictation(4400)],
          payg: payg(now, { enabled: true, limit: euro(2500), spent: euro(420), credits: 1400 }) };
        computers = computers.slice(0, 2);
        break;
      case 'ended':
        plan = 'none';
        subscription = { product: 'pro_monthly', status: 'ended', renews_at: null, ends_at: now - 12 * DAY };
        credits = { allowance: null, purchased_left: 4300, spent_this_period: [],
          payg: payg(now, { available: false, reason: 'ended' }) };
        computers = [computers[0]];
        break;
      case 'lifetime':
        plan = 'lifetime';
        claim = false;
        subscription = null;
        created = now - 260 * DAY;
        credits = { allowance: null, purchased_left: 3612, spent_this_period: [dictation(214)],
          payg: payg(now, { setup: 'checkout', limit: null }) };
        computers = [
          computer('dev_b1', 'Atelier', 'windows', '3f9a1c2e', 260, 1, now),
          computer('dev_b2', 'MacBook Air', 'macos', 'c7e2019a', 120, 30, now),
          computer('dev_b3', 'build-box', 'linux', '51d0ab3f', 12, 200, now)
        ];
        break;
      case 'trial':
        plan = 'trial';
        billing = false;
        subscription = null;
        until = now + 9 * DAY;
        trial = { available: false, ends_at: until };
        created = now - 5 * DAY;
        credits = { allowance: { total: 150, left: 96, resets_at: until }, purchased_left: 0,
          spent_this_period: [dictation(54)],
          payg: payg(now, { available: false, reason: 'first_purchase', limit: null }) };
        computers = [computer('dev_c1', 'Atelier', 'windows', '3f9a1c2e', 5, 0.2, now)];
        break;
      case 'trial_ended':
        plan = 'none';
        billing = false;
        subscription = null;
        trial = { available: false, ends_at: now - 1 * DAY, data_until: now + 29 * DAY };
        created = now - 15 * DAY;
        credits = { allowance: null, purchased_left: 0, spent_this_period: [],
          payg: payg(now, { available: false, reason: 'first_purchase', limit: null }) };
        computers = [computer('dev_c1', 'Atelier', 'windows', '3f9a1c2e', 15, 0.2, now)];
        break;
      case 'free':
        plan = 'free';
        billing = false;
        subscription = null;
        created = now - 2 * DAY;
        credits = { allowance: { total: 30, left: 18, resets_at: startOfNextMonthUtc(now) }, purchased_left: 0,
          spent_this_period: [dictation(12)],
          payg: payg(now, { available: false, reason: 'first_purchase', limit: null }) };
        computers = [
          computer('dev_d1', 'thinkpad', 'linux', '8b04d7e1', 2, 5, now),
          computer('dev_d2', 'Atelier', 'windows', '3f9a1c2e', 1, 26, now)
        ];
        break;
      case 'trial_used':
        // An account with nothing yet, whose sign-in had its trial with
        // another account: no trial to promise.
        plan = 'none';
        billing = false;
        subscription = null;
        trial = { available: false, ends_at: null };
        created = now - 1 * DAY;
        credits = { allowance: null, purchased_left: 0, spent_this_period: [],
          payg: payg(now, { available: false, reason: 'first_purchase', limit: null }) };
        computers = [];
        break;
      case 'none':
        // An account that never opened the app: nothing yet, its trial
        // still to start, no computer.
        plan = 'none';
        billing = false;
        subscription = null;
        trial = { available: true, ends_at: null };
        created = now - 1 * DAY;
        credits = { allowance: null, purchased_left: 0, spent_this_period: [],
          payg: payg(now, { available: false, reason: 'first_purchase', limit: null }) };
        computers = [];
        break;
      case 'suspended':
        plan = 'none';
        billing = false;
        subscription = null;
        break;
      default:
        break;
    }
    var out = {
      account: { id: 'acc_mock', display_name: 'Ada Lovelace', email: 'ada@example.org', providers: ['github'] },
      plan: plan,
      trial: trial,
      billing: { portal: billing },
      credits: credits,
      computers: computers,
      phones: as === 'free' || as === 'none' ? [] : [
        { id: 'ph_1', name: 'iPhone', os: 'ios', created_at: now - 12 * DAY, last_seen_at: now - 4 * 60000 },
        { id: 'ph_2', name: 'Pixel 8 (Chrome)', os: 'android', created_at: now - 60 * DAY, last_seen_at: now - 3 * DAY }
      ],
      plans: PLANS,
      packs: PACKS,
      rates: RATES,
      can_claim_key: claim
    };
    if (until) out.until = until;
    if (subscription) out.subscription = subscription;
    return { data: out, created: created };
  }

  // The account's ledger, newest first: a period's allowance at each
  // start, the packs, one spend per day of dictation.
  function ledger(data, created, now) {
    var entries = [];
    var seq = 0;
    function add(entry) {
      seq += 1;
      entry.id = 'led_' + seq;
      entries.push(entry);
    }
    var sub = data.subscription;
    var plan = data.plan;
    var ended = plan === 'none' && sub && sub.status === 'ended';
    var until = ended && sub.ends_at ? sub.ends_at : now;
    var span = Math.min(70, Math.floor((until - created) / DAY));
    var start = until - span * DAY;
    var seed = 5;

    if (plan === 'trial') add({ at: created, type: 'grant', source: 'trial', credits: 150 });
    if (plan === 'lifetime') add({ at: created, type: 'grant', source: 'lifetime', credits: 5000 });
    if (sub || plan === 'free') {
      var period = 30;
      var total = plan === 'free' ? 30 : sub && /^max_/.test(sub.product) ? 10000 : 3000;
      for (var p = Math.max(created, start - period * DAY); p <= until; p += period * DAY) {
        add({ at: p, type: 'grant', source: 'allowance', credits: total });
      }
    }
    if (plan !== 'trial' && plan !== 'free' && plan !== 'none' || ended) {
      if (span > 20) {
        add({ at: start + 18 * DAY + 3600000, type: 'grant', source: 'purchase', product: 'credits_5000', credits: 5000 });
        if (plan === 'lifetime') {
          add({ at: start + 44 * DAY, type: 'grant', source: 'purchase', product: 'credits_1000', credits: 1000 });
          add({ at: start + 46 * DAY, type: 'removal', source: 'refund', credits: -1000 });
        }
      }
    }
    if (plan === 'none' && !ended) return entries;
    for (var d = 0; d <= span; d++) {
      var at = start + d * DAY;
      if (at < created) continue;
      var minutes = (d * 7 + seed) % 11;
      if (plan === 'free') minutes = d % 4 === 0 ? 3 : 0;
      if (!minutes) continue;
      var day = new Date(at).toISOString().slice(0, 10);
      add({ at: at + 17 * 3600000, type: 'spend', feature: 'dictation', day: day, units: minutes * 3, credits: -milli(minutes * 3 * DICTATION) });
      // What pay as you go carried, on the days past the credits.
      var pg = data.credits && data.credits.payg;
      if (pg && pg.enabled && d > span - 3) {
        add({ at: at + 18 * 3600000, type: 'spend', feature: 'dictation', day: day, payg: true, units: 706.8, credits: -466.5 });
      }
    }
    entries.sort(function (a, b) { return b.at - a.at; });
    return entries;
  }


  /* ── the referral program ─────────────────────────────────────
     Made up month by month as the server would count it: each
     customer's payments bring 30 % of their net, held 30 days, then
     payable; on the 1st of each month what is payable goes out if it
     reaches 20 € and a payout profile is there. The statements and
     every figure of GET /v1/referral come out of that one story. */

  var REF_SCENARIOS = ['active', 'new', 'starting', 'waiting', 'top', 'error'];
  var HOLD = 30 * DAY;
  var MINIMUM = 2000;
  var PROGRAM = {
    rate: 30, hold_days: 30, bonus_credits: 1000, attribution_days: 60,
    payout_minimum: euro(MINIMUM),
    // credits-economics.md, "The referral program at 30 %": 30 % of
    // 15.28 €, 148.81 €, 30.03 €, 290.11 € (Stripe's fees).
    examples: [
      { product: 'pro_monthly', per: 'month', commission: euro(458) },
      { product: 'pro_yearly', per: 'year', commission: euro(4464) },
      { product: 'max_monthly', per: 'month', commission: euro(901) },
      { product: 'max_yearly', per: 'year', commission: euro(8703) }
    ]
  };
  var NET = { pro_monthly: 1528, pro_yearly: 14881, max_monthly: 3003, max_yearly: 29011 };
  var CUT = { pro_monthly: 458, pro_yearly: 4464, max_monthly: 901, max_yearly: 8703 };
  var CODE_RULE = /^[a-z0-9](?:[a-z0-9]|-(?!-)){1,18}[a-z0-9]$/;

  function utcMonthStart(ms, add) {
    var d = new Date(ms);
    return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + (add || 0), 1);
  }

  function monthKey(ms) {
    return new Date(ms).toISOString().slice(0, 7);
  }

  // A small seeded generator: the same account every load.
  function seeded(seed) {
    var x = seed;
    return function () {
      x = (x * 1103515245 + 12345) % 2147483648;
      return x / 2147483648;
    };
  }

  // shape: how many customers, over how many days, and the rest.
  var REF_SHAPES = {
    'new': { customers: 0, trials: 0, days: 0, profile: false, code: 'q7mk2x9p', visits: 0 },
    starting: { customers: 3, trials: 2, days: 40, profile: false, code: 'ada', visits: 41, mix: ['pro_monthly', 'max_monthly', 'pro_yearly'] },
    waiting: { customers: 9, trials: 3, days: 120, profile: false, code: 'ada', visits: 212 },
    active: { customers: 23, trials: 6, days: 420, profile: true, code: 'ada', visits: 1284, refund: true },
    top: { customers: 128, trials: 14, days: 640, profile: true, code: 'ada', visits: 9871, refund: true }
  };

  function referralOf(as, now) {
    var shape = REF_SHAPES[as] || REF_SHAPES.active;
    var rnd = seeded(as.length * 7919 + shape.customers * 31 + 1);
    var people = [];
    var events = [];
    var products = ['pro_monthly', 'pro_monthly', 'pro_yearly', 'max_monthly', 'pro_monthly', 'pro_yearly', 'max_yearly', 'pro_monthly'];
    var i;
    // Customers come faster as the link travels: more of them lately.
    for (i = 0; i < shape.customers; i++) {
      var f = Math.pow(rnd(), 0.62);
      var since = now - Math.round((1 - f) * shape.days * DAY) - 2 * DAY - Math.round(rnd() * DAY);
      var product = shape.mix ? shape.mix[i % shape.mix.length] : products[Math.floor(rnd() * products.length)];
      var ended = !shape.mix && rnd() < 0.09;
      people.push({ id: 'rf_' + (1000 + i * 37).toString(36).toUpperCase() + String.fromCharCode(65 + i % 26), product: product, since: since, ended: ended });
    }
    people.sort(function (a, b) { return a.since - b.since; });
    people.forEach(function (p, n) {
      var step = /_yearly$/.test(p.product) ? 365 * DAY : 30.44 * DAY;
      var stop = p.ended ? Math.min(now, p.since + (2 + n % 4) * step) : now;
      var count = 0;
      for (var at = p.since; at <= stop; at += step) {
        events.push({ at: at, referral: p.id, product: p.product, kind: 'payment', net: NET[p.product], commission: CUT[p.product] });
        count += 1;
      }
      p.payments = count;
      p.endedAt = p.ended ? stop : null;
    });
    // One customer asked for their money back: the commission is cancelled.
    if (shape.refund && events.length > 8) {
      var r = events[Math.floor(events.length * 0.55)];
      events.push({ at: r.at + 9 * DAY, referral: r.referral, product: r.product, kind: 'refund', net: -r.net, commission: -r.commission, of: r });
      r.cancelled = true;
    }
    events.sort(function (a, b) { return a.at - b.at; });

    // The payouts, on the 1st of each month.
    var payouts = [];
    var paidUpTo = 0;
    if (events.length && shape.profile) {
      for (var day = utcMonthStart(events[0].at, 1); day <= now; day = utcMonthStart(day, 1)) {
        var due = events.filter(function (e) { return !e.paidAt && !e.cancelled && e.kind === 'payment' && e.at + HOLD <= day; });
        var sum = due.reduce(function (t, e) { return t + e.commission; }, 0);
        if (sum >= MINIMUM) {
          due.forEach(function (e) { e.paidAt = day; });
          payouts.push({ at: day, amount: sum, reference: 'HGR-' + monthKey(day) + '-' + String(17 + payouts.length * 3).padStart(4, '0') });
          paidUpTo = day;
        }
      }
    }
    void paidUpTo;
    function statusOf(e) {
      if (e.kind === 'refund' || e.cancelled) return 'cancelled';
      if (e.paidAt) return 'paid';
      return e.at + HOLD <= now ? 'payable' : 'pending';
    }
    var earnings = { earned: 0, pending: 0, payable: 0, paid: 0 };
    var nextRelease = null;
    events.forEach(function (e) {
      var st = statusOf(e);
      if (st === 'cancelled') return;
      earnings[st] += e.commission;
      earnings.earned += e.commission;
      if (st === 'pending') {
        var at = e.at + HOLD;
        if (!nextRelease || at < nextRelease.at - DAY / 2) nextRelease = { at: at, amount: 0 };
        if (Math.abs(at - nextRelease.at) < DAY / 2) nextRelease.amount += e.commission;
      }
    });
    var monthly = 0;
    var referrals = people.map(function (p) {
      var earned = events.filter(function (e) { return e.referral === p.id && statusOf(e) !== 'cancelled'; })
        .reduce(function (t, e) { return t + e.commission; }, 0);
      var refunded = events.some(function (e) { return e.referral === p.id && e.kind === 'refund'; }) && earned === 0;
      var status = refunded ? 'refunded' : p.ended ? 'ended' : 'active';
      var per = status !== 'active' ? null : /_yearly$/.test(p.product) ? Math.round(CUT[p.product] / 12) : CUT[p.product];
      if (per) monthly += per;
      return { id: p.id, product: p.product, status: status, since: p.since, monthly: per === null ? null : euro(per), earned: euro(earned) };
    });
    for (i = 0; i < shape.trials; i++) {
      referrals.push({ id: 'rf_T' + (i * 911 + 4321).toString(36).toUpperCase(), product: null, status: 'trial',
        since: now - Math.round((0.3 + rnd() * 12) * DAY), monthly: null, earned: euro(0) });
    }
    referrals.sort(function (a, b) { return b.since - a.since; });

    // The last twelve weeks, Monday to Sunday UTC.
    var d = new Date(now);
    var monday = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - ((d.getUTCDay() + 6) % 7) * DAY;
    var weeks = [];
    for (var w = 11; w >= 0; w--) {
      var start = monday - w * 7 * DAY;
      var end = start + 7 * DAY;
      var customers = people.filter(function (p) { return p.since >= start && p.since < end; }).length;
      var trials = referrals.filter(function (x) { return x.status === 'trial' && x.since >= start && x.since < end; }).length + customers;
      var visits = shape.visits ? Math.round(trials * 9 + customers * 3 + rnd() * shape.visits / 60 + (11 - w) * shape.visits / 900) : 0;
      weeks.push({ start: new Date(start).toISOString().slice(0, 10), visits: visits, trials: trials, customers: customers });
    }
    var paying = people.length;
    var milestones = [1, 10, 50, 100].map(function (n) {
      return { customers: n, reached_at: paying >= n ? people[n - 1].since : null };
    });
    var nextDate = utcMonthStart(now, 1);
    var state = earnings.payable <= 0 ? 'none' : earnings.payable < MINIMUM ? 'below_minimum' : shape.profile ? 'scheduled' : 'needs_profile';

    // The statements, one per month with anything in it.
    var months = {};
    events.forEach(function (e) {
      var k = monthKey(e.at);
      (months[k] = months[k] || { lines: [], payout: null }).lines.push(e);
    });
    payouts.forEach(function (p) {
      var k = monthKey(p.at);
      (months[k] = months[k] || { lines: [], payout: null }).payout = p;
    });
    var statements = Object.keys(months).sort().reverse().slice(0, 36).map(function (k) {
      var m = months[k];
      var earned = m.lines.filter(function (e) { return e.kind === 'payment'; }).reduce(function (t, e) { return t + e.commission; }, 0);
      var cancelled = -m.lines.filter(function (e) { return e.kind === 'refund'; }).reduce(function (t, e) { return t + e.commission; }, 0);
      return {
        summary: {
          id: 'st_' + k.replace('-', '_'), month: k, commissions: m.lines.filter(function (e) { return e.kind === 'payment'; }).length,
          earned: euro(earned), cancelled: euro(cancelled),
          payout: m.payout ? { amount: m.payout.amount, currency: 'EUR', paid_at: m.payout.at, method: 'iban', reference: m.payout.reference } : null
        },
        lines: m.lines.map(function (e) {
          return { at: e.at, referral: e.referral, product: e.product, kind: e.kind, net: euro(e.net), commission: euro(e.commission), status: statusOf(e) };
        })
      };
    });

    return {
      data: {
        code: shape.code,
        link: 'https://hangarai.dev/r/' + shape.code,
        code_rules: { min: 3, max: 20 },
        program: PROGRAM,
        stats: { visits: shape.visits, trials: shape.customers + shape.trials + Math.round(shape.customers * 1.9), customers: paying },
        weeks: weeks,
        earnings: {
          earned: euro(earnings.earned), pending: euro(earnings.pending), payable: euro(earnings.payable), paid: euro(earnings.paid),
          monthly: euro(monthly),
          next_release: nextRelease ? { at: nextRelease.at, amount: euro(nextRelease.amount) } : null
        },
        next_payout: { date: new Date(nextDate).toISOString().slice(0, 10), amount: euro(earnings.payable), state: state },
        referrals: referrals.slice(0, 100),
        referrals_more: Math.max(0, referrals.length - 100),
        milestones: milestones,
        payout_profile: shape.profile
          ? { legal_name: 'Ada Lovelace', country: 'FR', method: 'iban', account: 'FR76 •••• •••• •••• •••• •••0 189', terms: '2026-11-19', updated_at: now - 190 * DAY }
          : null,
        referred_by: as === 'new' ? { code: 'lena', name: 'Léna' } : null
      },
      statements: statements
    };
  }

  // ISO 13616: the country's length and the check digits (mod 97).
  var IBAN_LENGTHS = {
    AD: 24, AE: 23, AT: 20, BE: 16, BG: 22, CH: 21, CY: 28, CZ: 24, DE: 22, DK: 18, EE: 20, ES: 24, FI: 18, FR: 27,
    GB: 22, GI: 23, GR: 27, HR: 21, HU: 28, IE: 22, IS: 26, IT: 27, LI: 21, LT: 20, LU: 20, LV: 21, MC: 27, MT: 31,
    NL: 18, NO: 15, PL: 28, PT: 25, RO: 24, SE: 24, SI: 19, SK: 24, SM: 27, VA: 22
  };

  function ibanOk(iban) {
    if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(iban)) return false;
    if (IBAN_LENGTHS[iban.slice(0, 2)] && IBAN_LENGTHS[iban.slice(0, 2)] !== iban.length) return false;
    var moved = iban.slice(4) + iban.slice(0, 4);
    var rest = 0;
    for (var i = 0; i < moved.length; i++) {
      var c = moved.charCodeAt(i);
      var v = c >= 65 ? String(c - 55) : moved[i];
      for (var j = 0; j < v.length; j++) rest = (rest * 10 + (+v[j])) % 97;
    }
    return rest === 1;
  }

  function maskAccount(body) {
    if (body.method === 'paypal') {
      var at = body.paypal_email.indexOf('@');
      return body.paypal_email[0] + '•••' + body.paypal_email.slice(at);
    }
    var iban = body.iban;
    var masked = iban.slice(0, 4) + iban.slice(4, -4).replace(/./g, '•') + iban.slice(-4);
    return masked.replace(/(.{4})/g, '$1 ').trim();
  }

  function buildEnterprise(now, myRole) {
    var role = ENT_ROLES.indexOf(myRole) >= 0 ? myRole : 'owner';
    var nextAuditId = 1040;
    var acmePolicy = {
      zero_cloud: false,
      allow_cloud_builds: true,
      allow_hosted_nodes: true,
      allow_dictation: true,
      allow_images: true,
      allow_share_links: false,
      allow_mobile_relay: true,
      allow_stats_sync: true,
      allowed_agents: ['claude', 'codex', 'opencode'],
      max_worker_permission: 'unrestricted',
      require_worktree: true,
      min_app_version: '3.1.0',
      policy_version: 4
    };
    var acmeSso = {
      id: 'sso_acme', kind: 'oidc', issuer: 'https://acme.okta.com/oauth2/default',
      client_id: '0oa8k2p4x9AcmeProd7', scopes: 'openid email profile',
      enabled: true, enforced: true, jit_provisioning: true, jit_assign_seat: false,
      updated_at: now - 12 * DAY
    };
    var secPolicy = {
      zero_cloud: true,
      allow_cloud_builds: false,
      allow_hosted_nodes: false,
      allow_dictation: false,
      allow_images: false,
      allow_share_links: false,
      allow_mobile_relay: false,
      allow_stats_sync: false,
      allowed_agents: ['claude'],
      max_worker_permission: 'ask_only',
      require_worktree: true,
      min_app_version: '3.1.0',
      policy_version: 7
    };
    var secSso = {
      id: 'sso_sec', kind: 'oidc', issuer: 'https://login.microsoftonline.com/72f988bf-86f1-41af-91ab-2d7cd011db47/v2.0',
      client_id: 'b42e109f-sec-lab-app', scopes: 'openid email profile',
      enabled: true, enforced: true, jit_provisioning: false, jit_assign_seat: false,
      updated_at: now - 25 * DAY
    };

    var acmeMembers = [
      { account_id: 'acc_mock', display_name: 'Ada Lovelace', email: 'ada@acme.dev', role: role, seat_assigned: true, status: 'active', monthly_credit_cap: null, effective_credit_cap: 2500, device_count: 2, last_seen_at: now - 18 * 60000, joined_at: now - 210 * DAY },
      { account_id: 'acc_m2', display_name: 'Clara Bernard', email: 'clara@acme.dev', role: role === 'owner' ? 'admin' : 'owner', seat_assigned: true, status: 'active', monthly_credit_cap: 5000, effective_credit_cap: 5000, device_count: 2, last_seen_at: now - 2 * 3600000, joined_at: now - 200 * DAY },
      { account_id: 'acc_m3', display_name: 'Lucas Moreau', email: 'lucas@acme.dev', role: 'admin', seat_assigned: true, status: 'active', monthly_credit_cap: null, effective_credit_cap: 2500, device_count: 3, last_seen_at: now - 4 * 3600000, joined_at: now - 185 * DAY },
      { account_id: 'acc_m4', display_name: 'Sofia Lindqvist', email: 'sofia@acme.dev', role: 'billing', seat_assigned: false, status: 'active', monthly_credit_cap: null, effective_credit_cap: 2500, device_count: 1, last_seen_at: now - 1 * DAY, joined_at: now - 170 * DAY },
      { account_id: 'acc_m5', display_name: 'Kenji Takahashi', email: 'kenji@acme.dev', role: 'member', seat_assigned: true, status: 'active', monthly_credit_cap: 4000, effective_credit_cap: 4000, device_count: 2, last_seen_at: now - 45 * 60000, joined_at: now - 160 * DAY },
      { account_id: 'acc_m6', display_name: 'Nadia Benali', email: 'nadia@acme.dev', role: 'member', seat_assigned: true, status: 'active', monthly_credit_cap: null, effective_credit_cap: 2500, device_count: 1, last_seen_at: now - 6 * 3600000, joined_at: now - 145 * DAY },
      { account_id: 'acc_m7', display_name: 'Tomás Herrera', email: 'tomas@acme.dev', role: 'member', seat_assigned: true, status: 'active', monthly_credit_cap: 1500, effective_credit_cap: 1500, device_count: 2, last_seen_at: now - 2 * DAY, joined_at: now - 130 * DAY },
      { account_id: 'acc_m8', display_name: 'Hannah O’Connor', email: 'hannah@acme.dev', role: 'member', seat_assigned: true, status: 'active', monthly_credit_cap: null, effective_credit_cap: 2500, device_count: 1, last_seen_at: now - 3 * DAY, joined_at: now - 118 * DAY },
      { account_id: 'acc_m9', display_name: 'Mateo Rossi', email: 'mateo@acme.dev', role: 'member', seat_assigned: true, status: 'active', monthly_credit_cap: null, effective_credit_cap: 2500, device_count: 1, last_seen_at: now - 5 * DAY, joined_at: now - 95 * DAY },
      { account_id: 'acc_m10', display_name: 'Priya Nair', email: 'priya@acme.dev', role: 'member', seat_assigned: true, status: 'active', monthly_credit_cap: 3000, effective_credit_cap: 3000, device_count: 2, last_seen_at: now - 8 * 3600000, joined_at: now - 84 * DAY },
      { account_id: 'acc_m11', display_name: 'Jonas Weber', email: 'jonas@acme.dev', role: 'member', seat_assigned: true, status: 'active', monthly_credit_cap: null, effective_credit_cap: 2500, device_count: 1, last_seen_at: now - 19 * DAY, joined_at: now - 78 * DAY },
      { account_id: 'acc_m12', display_name: 'Amélie Laurent', email: 'amelie@acme.dev', role: 'member', seat_assigned: true, status: 'active', monthly_credit_cap: null, effective_credit_cap: 2500, device_count: 1, last_seen_at: now - 37 * DAY, joined_at: now - 72 * DAY },
      { account_id: 'acc_m13', display_name: 'Devon Brooks', email: 'devon@acme.dev', role: 'member', seat_assigned: true, status: 'active', monthly_credit_cap: null, effective_credit_cap: 2500, device_count: 2, last_seen_at: now - 12 * 3600000, joined_at: now - 40 * DAY },
      { account_id: 'acc_m14', display_name: 'Élodie Garnier', email: 'elodie@acme.dev', role: 'admin', seat_assigned: false, status: 'active', monthly_credit_cap: null, effective_credit_cap: 2500, device_count: 1, last_seen_at: now - 4 * DAY, joined_at: now - 28 * DAY }
    ];

    var acmeDevices = {
      acc_mock: [
        { id: 'dev_e1', name: 'MacBook Pro M4 Max', os: 'macos', created_at: now - 180 * DAY, last_seen_at: now - 18 * 60000, revoked_at: null, auth_method: 'sso' },
        { id: 'dev_e2', name: 'devbox-eu-01', os: 'linux', created_at: now - 64 * DAY, last_seen_at: now - 5 * 3600000, revoked_at: null, auth_method: 'sso' }
      ],
      acc_m2: [
        { id: 'dev_c1', name: 'Clara MacBook Air', os: 'macos', created_at: now - 190 * DAY, last_seen_at: now - 2 * 3600000, revoked_at: null, auth_method: 'sso' },
        { id: 'dev_c2', name: 'workstation-paris', os: 'linux', created_at: now - 90 * DAY, last_seen_at: now - 20 * 3600000, revoked_at: null, auth_method: 'sso' }
      ],
      acc_m3: [
        { id: 'dev_l1', name: 'ThinkPad X1 Carbon', os: 'linux', created_at: now - 150 * DAY, last_seen_at: now - 4 * 3600000, revoked_at: null, auth_method: 'sso' },
        { id: 'dev_l2', name: 'Windows Dev Rig', os: 'windows', created_at: now - 60 * DAY, last_seen_at: now - 3 * DAY, revoked_at: null, auth_method: 'sso' },
        { id: 'dev_l3', name: 'Old Laptop', os: 'macos', created_at: now - 320 * DAY, last_seen_at: now - 45 * DAY, revoked_at: now - 40 * DAY, auth_method: 'sso' }
      ]
    };

    var acmeOrg = {
      id: 'org_acme',
      slug: 'acme',
      name: 'Acme Engineering',
      status: 'active',
      billing_mode: 'stripe',
      credits_mode: 'pooled',
      seat_limit: 15,
      seats_used: 12,
      member_count: acmeMembers.length,
      billing_email: 'finance@acme.dev',
      po_number: 'PO-2026-ACME-09',
      default_member_credit_cap: 2500,
      monthly_allowance_override: null,
      my_role: role,
      my_seat_assigned: true,
      policy: acmePolicy,
      sso: acmeSso,
      payg: payg(now, { enabled: true, limit: euro(10000), spent: euro(0), credits: 0, limits: { presets: [2500, 5000, 10000, 25000], min: 500, max: 200000 } }),
      created_at: now - 210 * DAY,
      updated_at: now - 2 * DAY
    };

    var secOrg = {
      id: 'org_acmesec',
      slug: 'acme-sec',
      name: 'Acme Security Lab',
      status: 'active',
      billing_mode: 'invoice',
      credits_mode: 'software_only',
      seat_limit: 25,
      seats_used: 18,
      member_count: 19,
      billing_email: 'sec-procurement@acme.dev',
      po_number: 'ENT-CONTRACT-2026-041',
      valid_until: now + 280 * DAY,
      default_member_credit_cap: null,
      monthly_allowance_override: null,
      my_role: role,
      my_seat_assigned: false,
      policy: secPolicy,
      sso: secSso,
      created_at: now - 120 * DAY,
      updated_at: now - 5 * DAY
    };

    var store = {
      org_acme: {
        org: acmeOrg,
        members: acmeMembers,
        devices: acmeDevices,
        invites: [
          { id: 'inv_1', org_id: 'org_acme', email: 'alex.chen@acme.dev', role: 'member', seat_assigned: true, require_approval: false, max_uses: 1, uses: 0, created_by: 'acc_mock', created_at: now - 2 * DAY, expires_at: now + 5 * DAY, revoked_at: null },
          { id: 'inv_2', org_id: 'org_acme', email: null, role: 'member', seat_assigned: true, require_approval: true, max_uses: 10, uses: 3, created_by: 'acc_m2', created_at: now - 6 * DAY, expires_at: now + 24 * DAY, revoked_at: null }
        ],
        requests: [
          { id: 'req_1', org_id: 'org_acme', account_id: 'acc_req1', display_name: 'Chloé Mercier', email: 'chloe@acme.dev', invite_id: 'inv_2', requested_role: 'member', requested_seat: true, note: 'Joining Platform Infrastructure team', status: 'pending', decided_by: null, created_at: now - 5 * 3600000, decided_at: null },
          { id: 'req_2', org_id: 'org_acme', account_id: 'acc_req2', display_name: 'Samir Patel', email: 'samir@acme.dev', invite_id: 'inv_2', requested_role: 'member', requested_seat: true, note: 'Backend checkout migration', status: 'pending', decided_by: null, created_at: now - 28 * 3600000, decided_at: null }
        ],
        domains: [
          { id: 'dom_1', org_id: 'org_acme', domain: 'acme.dev', verification_token: 'hangar-verify=8f3a91c0d2e7b419', verified_at: now - 160 * DAY, auto_join: true, auto_join_role: 'member', auto_join_seat: true, auto_assign_seat: true, require_sso: true, created_at: now - 161 * DAY },
          { id: 'dom_2', org_id: 'org_acme', domain: 'acme-labs.io', verification_token: 'hangar-verify=4c1b7e50a92d11f8', verified_at: null, auto_join: false, auto_join_role: 'member', auto_join_seat: false, auto_assign_seat: false, require_sso: false, created_at: now - 1 * DAY }
        ],
        audit: [
          { id: 1038, org_id: 'org_acme', at: now - 2 * 3600000, actor_account_id: 'acc_mock', actor_label: 'Ada Lovelace <ada@acme.dev>', action: 'policy.updated', target_type: 'policy', target_id: 'org_acme', detail: 'policy_version=4 zero_cloud=false max_worker_permission=unrestricted require_worktree=true min_app_version=3.1.0' },
          { id: 1037, org_id: 'org_acme', at: now - 5 * 3600000, actor_account_id: 'acc_req1', actor_label: 'Chloé Mercier <chloe@acme.dev>', action: 'join_request.created', target_type: 'join_request', target_id: 'req_1', detail: 'requested_role=member requested_seat=true' },
          { id: 1036, org_id: 'org_acme', at: now - 1 * DAY, actor_account_id: 'acc_m2', actor_label: 'Clara Bernard <clara@acme.dev>', action: 'domain.added', target_type: 'domain', target_id: 'dom_2', detail: 'domain=acme-labs.io' },
          { id: 1035, org_id: 'org_acme', at: now - 2 * DAY, actor_account_id: 'acc_mock', actor_label: 'Ada Lovelace <ada@acme.dev>', action: 'invite.created', target_type: 'invite', target_id: 'inv_1', detail: 'email=alex.chen@acme.dev role=member seat_assigned=true' },
          { id: 1034, org_id: 'org_acme', at: now - 3 * DAY, actor_account_id: 'acc_m3', actor_label: 'Lucas Moreau <lucas@acme.dev>', action: 'member.device_revoked', target_type: 'device', target_id: 'dev_l3', detail: 'target_account=acc_m3 device=Old Laptop' },
          { id: 1033, org_id: 'org_acme', at: now - 6 * DAY, actor_account_id: 'acc_mock', actor_label: 'Ada Lovelace <ada@acme.dev>', action: 'seat.limit_changed', target_type: 'org', target_id: 'org_acme', detail: 'seat_limit 12 -> 15 (stripe prorated)' },
          { id: 1032, org_id: 'org_acme', at: now - 9 * DAY, actor_account_id: 'acc_m2', actor_label: 'Clara Bernard <clara@acme.dev>', action: 'member.seat_assigned', target_type: 'member', target_id: 'acc_m13', detail: 'seat_assigned=true' },
          { id: 1031, org_id: 'org_acme', at: now - 12 * DAY, actor_account_id: 'acc_mock', actor_label: 'Ada Lovelace <ada@acme.dev>', action: 'sso.updated', target_type: 'sso', target_id: 'sso_acme', detail: 'issuer=https://acme.okta.com/oauth2/default enabled=true enforced=true' },
          { id: 1030, org_id: 'org_acme', at: now - 18 * DAY, actor_account_id: 'acc_m2', actor_label: 'Clara Bernard <clara@acme.dev>', action: 'member.updated', target_type: 'member', target_id: 'acc_m5', detail: 'monthly_credit_cap=4000' },
          { id: 1029, org_id: 'org_acme', at: now - 24 * DAY, actor_account_id: 'acc_mock', actor_label: 'Ada Lovelace <ada@acme.dev>', action: 'org.updated', target_type: 'org', target_id: 'org_acme', detail: 'default_member_credit_cap=2500' }
        ],
        usage: {
          org_id: 'org_acme',
          credits_mode: 'pooled',
          seat_limit: 15,
          seats_assigned: 12,
          inactive_seats_14d: 2,
          inactive_seats_30d: 1,
          period_start: now - 16 * DAY,
          period_end: now + 14 * DAY,
          pool_allowance_total: 45000,
          pool_allowance_left: 34820,
          pool_purchased_left: 10000,
          total_credits_spent: 10180,
          by_feature: [
            { feature: 'cloud_build', units: 5046.8, credits: 5046.8 },
            { feature: 'hosted_node', units: 2824.4, credits: 2824.4 },
            { feature: 'dictation', units: 2485.6, credits: 1640.5 },
            { feature: 'image_standard', units: milli(668.3 / 11.873), credits: 668.3 }
          ],
          members: [
            { account_id: 'acc_m5', display_name: 'Kenji Takahashi', email: 'kenji@acme.dev', role: 'member', seat_assigned: true, last_seen_at: now - 45 * 60000, effective_credit_cap: 4000, credits_spent: 2640, by_feature: [], active_seconds: 176400, sessions: 64, input_tokens: 18400000, output_tokens: 2150000, cost_usd_micros: 142800000 },
            { account_id: 'acc_m2', display_name: 'Clara Bernard', email: 'clara@acme.dev', role: 'admin', seat_assigned: true, last_seen_at: now - 2 * 3600000, effective_credit_cap: 5000, credits_spent: 2180, by_feature: [], active_seconds: 151200, sessions: 52, input_tokens: 14900000, output_tokens: 1820000, cost_usd_micros: 118400000 },
            { account_id: 'acc_mock', display_name: 'Ada Lovelace', email: 'ada@acme.dev', role: role, seat_assigned: true, last_seen_at: now - 18 * 60000, effective_credit_cap: 2500, credits_spent: 1890, by_feature: [], active_seconds: 144000, sessions: 49, input_tokens: 13200000, output_tokens: 1640000, cost_usd_micros: 104200000 },
            { account_id: 'acc_m10', display_name: 'Priya Nair', email: 'priya@acme.dev', role: 'member', seat_assigned: true, last_seen_at: now - 8 * 3600000, effective_credit_cap: 3000, credits_spent: 1420, by_feature: [], active_seconds: 118800, sessions: 38, input_tokens: 9600000, output_tokens: 1290000, cost_usd_micros: 76500000 },
            { account_id: 'acc_m3', display_name: 'Lucas Moreau', email: 'lucas@acme.dev', role: 'admin', seat_assigned: true, last_seen_at: now - 4 * 3600000, effective_credit_cap: 2500, credits_spent: 1120, by_feature: [], active_seconds: 97200, sessions: 31, input_tokens: 8100000, output_tokens: 980000, cost_usd_micros: 61200000 },
            { account_id: 'acc_m6', display_name: 'Nadia Benali', email: 'nadia@acme.dev', role: 'member', seat_assigned: true, last_seen_at: now - 6 * 3600000, effective_credit_cap: 2500, credits_spent: 610, by_feature: [], active_seconds: 86400, sessions: 27, input_tokens: 6800000, output_tokens: 840000, cost_usd_micros: 52100000 },
            { account_id: 'acc_m13', display_name: 'Devon Brooks', email: 'devon@acme.dev', role: 'member', seat_assigned: true, last_seen_at: now - 12 * 3600000, effective_credit_cap: 2500, credits_spent: 320, by_feature: [], active_seconds: 64800, sessions: 19, input_tokens: 4900000, output_tokens: 610000, cost_usd_micros: 38900000 }
          ]
        }
      },
      org_acmesec: {
        org: secOrg,
        members: [
          { account_id: 'acc_mock', display_name: 'Ada Lovelace', email: 'ada@acme.dev', role: role, seat_assigned: false, status: 'active', monthly_credit_cap: null, effective_credit_cap: null, device_count: 2, last_seen_at: now - 18 * 60000, joined_at: now - 120 * DAY },
          { account_id: 'acc_s2', display_name: 'Marc Delacroix', email: 'marc@acme-sec.io', role: 'admin', seat_assigned: true, status: 'active', monthly_credit_cap: null, effective_credit_cap: null, device_count: 1, last_seen_at: now - 3 * 3600000, joined_at: now - 115 * DAY },
          { account_id: 'acc_s3', display_name: 'Elena Kovacs', email: 'elena@acme-sec.io', role: 'member', seat_assigned: true, status: 'active', monthly_credit_cap: null, effective_credit_cap: null, device_count: 1, last_seen_at: now - 1 * DAY, joined_at: now - 100 * DAY }
        ],
        devices: {
          acc_s2: [{ id: 'dev_s2', name: 'airgap-workstation-04', os: 'linux', created_at: now - 115 * DAY, last_seen_at: now - 3 * 3600000, revoked_at: null, auth_method: 'sso' }]
        },
        invites: [],
        requests: [],
        domains: [
          { id: 'dom_s1', org_id: 'org_acmesec', domain: 'acme-sec.io', verification_token: 'hangar-verify=99a01b22cc774011', verified_at: now - 110 * DAY, auto_join: true, auto_join_role: 'member', auto_join_seat: true, auto_assign_seat: true, require_sso: true, created_at: now - 111 * DAY }
        ],
        audit: [
          { id: 2012, org_id: 'org_acmesec', at: now - 5 * DAY, actor_account_id: 'acc_mock', actor_label: 'Ada Lovelace <ada@acme.dev>', action: 'policy.updated', target_type: 'policy', target_id: 'org_acmesec', detail: 'policy_version=7 zero_cloud=true max_worker_permission=ask_only require_worktree=true' },
          { id: 2011, org_id: 'org_acmesec', at: now - 120 * DAY, actor_account_id: null, actor_label: 'hangar_admin', action: 'org.created', target_type: 'org', target_id: 'org_acmesec', detail: 'billing_mode=invoice credits_mode=software_only seat_limit=25' }
        ],
        usage: {
          org_id: 'org_acmesec',
          credits_mode: 'software_only',
          seat_limit: 25,
          seats_assigned: 18,
          inactive_seats_14d: 1,
          inactive_seats_30d: 0,
          period_start: now - 16 * DAY,
          period_end: now + 14 * DAY,
          pool_allowance_total: 0,
          pool_allowance_left: 0,
          pool_purchased_left: 0,
          total_credits_spent: 0,
          by_feature: [],
          members: []
        }
      }
    };

    var inviteTokens = {
      hgi_demo_acme: {
        org_id: 'org_acme', org_slug: 'acme', org_name: 'Acme Engineering',
        role: 'member', seat_assigned: true, require_approval: false,
        email_restricted: false, expires_at: now + 7 * DAY
      }
    };

    function summaryOf(entry) {
      var o = entry.org;
      return {
        id: o.id, slug: o.slug, name: o.name, status: o.status,
        billing_mode: o.billing_mode, credits_mode: o.credits_mode,
        role: o.my_role, seat_assigned: o.my_seat_assigned,
        seat_limit: o.seat_limit, seats_used: o.seats_used
      };
    }

    function pushAudit(entry, action, targetType, targetId, detail) {
      nextAuditId += 1;
      entry.audit.unshift({
        id: nextAuditId,
        org_id: entry.org.id,
        at: Date.now(),
        actor_account_id: 'acc_mock',
        actor_label: 'Ada Lovelace <ada@acme.dev>',
        action: action,
        target_type: targetType || null,
        target_id: targetId || null,
        detail: detail || ''
      });
    }

    return { store: store, inviteTokens: inviteTokens, summaryOf: summaryOf, pushAudit: pushAudit, role: role };
  }

  // The ways &ways= names, `google,apple,github` or fewer: all three
  // unless told.
  function waysOf(raw) {
    var asked = String(raw || 'google,apple,github').split(',');
    var list = ['google', 'apple', 'github'].filter(function (p) { return asked.indexOf(p) >= 0; });
    return list.length ? list : ['github'];
  }

  function create(options) {
    options = options || {};
    var ways = waysOf(options.ways);
    var as = SCENARIOS.indexOf(options.as) >= 0 ? options.as : 'pro';
    var now = Date.now();
    var built = build(as, now);
    var data = built.data;
    if (options.autoSignIn) {
      try { if (sessionStorage.getItem(SIGNED_IN) !== '0') sessionStorage.setItem(SIGNED_IN, '1'); } catch (e) {}
    }
    var entRole = ENT_ROLES.indexOf(options.role) >= 0 ? options.role : 'owner';
    var ent = buildEnterprise(now, entRole);
    if (as === 'enterprise') {
      data.account = { id: 'acc_mock', display_name: 'Ada Lovelace', email: 'ada@acme.dev', providers: ['github'] };
      data.organizations = Object.keys(ent.store).map(function (k) { return ent.summaryOf(ent.store[k]); });
      data.active_org = {
        org_id: 'org_acme', org_slug: 'acme', org_name: 'Acme Engineering',
        role: entRole, credits_mode: 'pooled', policy: ent.store.org_acme.org.policy,
        sso_enforced: true, sso_verified: true
      };
    } else if (as === 'pro' || as === 'max') {
      data.organizations = [];
    }
    data.sign_ins = [{ provider: 'github', email: data.account.email, added_at: built.created }];
    if (as === 'enterprise') data.sign_ins.push({ provider: 'oidc:org_acme', organization: 'Acme Engineering', email: data.account.email, added_at: built.created });
    try {
      // What a page before this one added, or removed.
      var keptWays = JSON.parse(sessionStorage.getItem(SIGN_INS) || 'null');
      if (keptWays) data.sign_ins = keptWays;
    } catch (e) { /* as made */ }

    function keepWays() {
      try { sessionStorage.setItem(SIGN_INS, JSON.stringify(data.sign_ins)); } catch (e) { /* this page only */ }
    }

    // The provider is skipped: the page comes back at once.
    function comeBack(state, answer) {
      var url = new URL(location.href);
      // The server's way back holds its answer and nothing of the address left.
      ['code', 'state', 'error', 'added', 'buy', 'seats', 'quantity', 'org_name', 'org_id', 'from'].forEach(function (k) { url.searchParams.delete(k); });
      url.hash = '';
      Object.keys(answer).forEach(function (k) { url.searchParams.set(k, answer[k]); });
      url.searchParams.set('state', state);
      return url.toString();
    }

    if (options.keys === '1') data.can_claim_key = true;
    if (options.keys === '0') data.can_claim_key = false;
    var entries = null;
    // The code of a computer already connected, and the ones refused here.
    var connected = {};
    var refAs = REF_SCENARIOS.indexOf(options.ref) >= 0 ? options.ref
      : ['trial', 'free', 'none', 'suspended'].indexOf(as) >= 0 ? 'new' : 'active';
    var referral = null;

    function ref() {
      return referral || (referral = referralOf(refAs, now));
    }

    function wait(value, error) {
      var ms = options.slow ? 1000 : 260 + Math.round(Math.random() * 220);
      return new Promise(function (resolve, reject) {
        setTimeout(function () {
          if (as === 'down') return reject(new A.ApiError(0, 'network'));
          if (error) return reject(error);
          resolve(value === undefined ? null : JSON.parse(JSON.stringify(value)));
        }, ms);
      });
    }

    function refuse(status, code) {
      return wait(null, new A.ApiError(status, code));
    }

    function signedIn() {
      try { return sessionStorage.getItem(SIGNED_IN) === '1'; } catch (e) { return false; }
    }

    // Every call of a signed-in session: a suspended account is refused
    // all of them.
    function gate() {
      if (!signedIn()) return refuse(401, 'unauthorized');
      if (as === 'suspended') return refuse(403, 'account_suspended');
      return null;
    }

    function find(id) {
      for (var i = 0; i < data.computers.length; i++) if (data.computers[i].id === id) return data.computers[i];
      return null;
    }

    // A code as the person types it: capitals and digits, with or without
    // the hyphen.
    function clean(code) {
      return String(code || '').toUpperCase().replace(/[\s-]/g, '');
    }

    function fakeUrl(kind, product) {
      return 'https://' + (kind === 'portal' ? 'billing' : 'checkout') + '.stripe.com/mock/' + kind + (product ? '/' + product : '');
    }

    function entEntry(orgId) {
      return ent.store[orgId] || null;
    }

    function renderMockCsv(rows) {
      function esc(v) {
        var s = String(v === null || v === undefined ? '' : v);
        return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
      }
      var lines = ['id,at,actor_account_id,actor_label,action,target_type,target_id,detail'];
      rows.forEach(function (e) {
        lines.push([e.id, e.at, esc(e.actor_account_id), esc(e.actor_label), esc(e.action), esc(e.target_type), esc(e.target_id), esc(e.detail)].join(','));
      });
      return lines.join('\r\n') + '\r\n';
    }

    function filterAudit(entry, q) {
      q = q || {};
      return entry.audit.filter(function (e) {
        if (q.before_id && e.id >= Number(q.before_id)) return false;
        if (q.action && e.action !== q.action) return false;
        if (q.since && e.at < Number(q.since)) return false;
        if (q.until && e.at > Number(q.until)) return false;
        return true;
      });
    }

    return {
      mock: true,
      scenario: as,
      scenarios: SCENARIOS,
      entRole: entRole,
      entRoles: as === 'enterprise' ? ENT_ROLES : null,
      refScenario: refAs,
      refScenarios: REF_SCENARIOS,

      ssoMockUrl: function (state, challenge) {
        return this.signIns.startUrl('sso', state, challenge);
      },

      // What account/signin.js calls (portal.md, "The ways to sign in").
      signIns: {
        ways: function () { return wait({ ways: ways }); },
        startUrl: function (provider, state, challenge) {
          try { sessionStorage.setItem(CHALLENGE, challenge); } catch (e) { /* the exchange then fails, as it should */ }
          return comeBack(state, options.signin === 'denied' ? { error: 'access_denied' } : { code: 'mock_' + A.random(12) });
        },
        add: function (provider, state) {
          var refused = gate();
          if (refused) return refused;
          var ends = { denied: 'access_denied', taken: 'taken', already: 'already' }[options.signin];
          return wait({ url: comeBack(state, ends ? { error: ends } : { added: 'mock_' + provider }) });
        },
        finish: function (ticket) {
          var refused = gate();
          if (refused) return refused;
          var provider = String(ticket).replace(/^mock_/, '');
          if (ways.indexOf(provider) < 0) return refuse(400, 'invalid_code');
          data.sign_ins.push({
            provider: provider, added_at: Date.now(),
            email: provider === 'apple' ? 'k7qd2m4xpb@privaterelay.appleid.com' : 'ada@example.org'
          });
          keepWays();
          return wait({ sign_ins: data.sign_ins });
        },
        remove: function (provider) {
          var refused = gate();
          if (refused) return refused;
          if (data.sign_ins.length < 2) return refuse(409, 'wrong_state');
          data.sign_ins = data.sign_ins.filter(function (way) { return way.provider !== provider; });
          keepWays();
          return wait({ sign_ins: data.sign_ins });
        },
        deleteAccount: function () {
          var refused = gate();
          if (refused) return refused;
          // The owner of an organization hands it over first.
          if (as === 'enterprise') return refuse(409, 'wrong_state');
          try { sessionStorage.setItem(SIGNED_IN, '0'); sessionStorage.removeItem(SIGN_INS); } catch (e) { /* nothing kept */ }
          return wait(null);
        }
      },

      session: function (code, verifier) {
        var challenge = null;
        try { challenge = sessionStorage.getItem(CHALLENGE); sessionStorage.removeItem(CHALLENGE); } catch (e) { /* none */ }
        if (!/^mock_/.test(code) || !challenge) return refuse(400, 'invalid_code');
        return A.challengeOf(verifier).then(function (computed) {
          if (computed !== challenge) return refuse(400, 'invalid_code');
          try { sessionStorage.setItem(SIGNED_IN, '1'); } catch (e) { /* the session lasts this page */ }
          return wait({ account: data.account, expires_at: now + 30 * DAY });
        });
      },

      signOut: function () {
        try { sessionStorage.setItem(SIGNED_IN, '0'); } catch (e) { /* nothing kept */ }
        return wait(null);
      },

      account: function () {
        return gate() || wait(data);
      },

      history: function (before, limit) {
        var refused = gate();
        if (refused) return refused;
        var all = entries || (entries = ledger(data, built.created, now));
        var from = before ? parseInt(before.slice(2), 10) || 0 : 0;
        var n = Math.min(Math.max(limit || 30, 1), 100);
        return wait({ entries: all.slice(from, from + n), next: from + n < all.length ? 'c_' + (from + n) : null });
      },

      // A name of 1 to 100 characters, on one line; a computer of
      // HangarAI 3.0 takes its own when it signs in.
      renameComputer: function (id, name) {
        var refused = gate();
        if (refused) return refused;
        var c = find(id);
        if (!c) return refuse(404, 'not_found');
        var text = String(name || '').trim();
        if (c.legacy || !text || text.length > 100 || /[\r\n]/.test(text)) return refuse(400, 'bad_request');
        c.name = text;
        return wait(c);
      },

      // A signed-in computer is kept, signed out; a computer of
      // HangarAI 3.0 just goes from the list.
      signOutComputer: function (id) {
        var refused = gate();
        if (refused) return refused;
        var c = find(id);
        if (!c || c.revoked_at) return refuse(404, 'not_found');
        if (c.legacy) data.computers = data.computers.filter(function (x) { return x !== c; });
        else c.revoked_at = Date.now();
        return wait(null);
      },

      // The computer that asks with this code.
      asking: function (code) {
        var refused = gate();
        if (refused) return refused;
        var key = clean(code);
        var who = CODES[key];
        if (!who || connected[key]) return refuse(400, 'invalid_code');
        return wait({ name: who.name, os: who.os, from: who.from });
      },

      signOutPhone: function (id) {
        var refused = gate();
        if (refused) return refused;
        data.phones = data.phones.filter(function (x) { return x.id !== id; });
        return wait(null);
      },

      phoneCode: function () { return wait({ code: 'mock' }); },

      connect: function (code) {
        var refused = gate();
        if (refused) return refused;
        var key = clean(code);
        var who = CODES[key];
        if (!who || connected[key]) return refuse(400, 'invalid_code');
        connected[key] = true;
        data.computers.unshift(computer('dev_n' + Object.keys(connected).length, who.name, who.os, 'a1b2c3d4', 0, 0, Date.now()));
        return wait({ name: who.name, os: who.os });
      },

      // Any well-formed key works once but one ending in TAKEN, which is
      // another account's. The plan it holds becomes the account's.
      claimKey: function (key) {
        var refused = gate();
        if (refused) return refused;
        var text = clean(key);
        if (!/^HANGAR[0-9A-Z]{25}$/.test(text)) return refuse(400, 'invalid_key');
        if (/TAKEN$/.test(text)) return refuse(409, 'claimed_elsewhere');
        data.plan = 'pro';
        data.subscription = { product: 'pro_monthly', status: 'active', renews_at: now + 20 * DAY, ends_at: null };
        data.billing = { portal: true };
        data.trial = { available: false, ends_at: null };
        data.credits = { allowance: { total: 3000, left: 3000, resets_at: now + 20 * DAY }, purchased_left: data.credits.purchased_left,
          spent_this_period: [], payg: payg(now) };
        delete data.until;
        data.can_claim_key = false;
        entries = null;
        return wait({ account: data });
      },

      setPayg: function (body) {
        var refused = gate();
        if (refused) return refused;
        var p = data.credits.payg;
        if (!p || !p.available) return refuse(409, 'payg_unavailable');
        if (body.enabled && p.setup === 'checkout' && !p.enabled) return refuse(409, 'payg_checkout_needed');
        if (body.limit) {
          var a = body.limit.amount;
          if (!(a >= p.limits.min && a <= p.limits.max) || a !== Math.round(a)) return refuse(400, 'bad_request');
          p.limit = { amount: a, currency: 'EUR' };
        }
        p.enabled = !!body.enabled;
        return wait({ payg: p });
      },

      checkout: function (body) {
        var refused = gate();
        if (refused) return refused;
        body = A.withReferral(body);
        var product = body && body.product;
        var tail = body && body.referral_code ? '?referral_code=' + body.referral_code : '';
        var validProducts = A.PRODUCTS.concat(ENTERPRISE_PRODUCTS);
        if (validProducts.indexOf(product) < 0 && product !== 'payg') return refuse(400, 'invalid_product');
        if (ENTERPRISE_PRODUCTS.indexOf(product) >= 0) {
          var qp = [];
          if (body.quantity) qp.push('quantity=' + encodeURIComponent(body.quantity));
          if (body.org_name) qp.push('org_name=' + encodeURIComponent(body.org_name));
          if (body.org_id) qp.push('org_id=' + encodeURIComponent(body.org_id));
          return wait({ url: fakeUrl('checkout', product) + (qp.length ? '?' + qp.join('&') : '') });
        }
        if (product === 'payg') return wait({ url: fakeUrl('checkout', 'payg') + tail });
        // A plan on a live subscription: Pro to Max is changed in the
        // customer portal, never by a second checkout.
        if (/^(pro|max)_/.test(product) && (data.plan === 'pro' || data.plan === 'max' || data.plan === 'lifetime')) {
          return refuse(409, 'already_subscribed');
        }
        return wait({ url: fakeUrl('checkout', product) + tail });
      },

      billingPortal: function () {
        var refused = gate();
        if (refused) return refused;
        if (!data.billing.portal) return refuse(404, 'no_customer');
        return wait({ url: fakeUrl('portal') });
      },

      /* the referral program ------------------------------------- */

      // &ref=error: the account answers, the referral routes don't.
      referral: function () {
        if (!signedIn()) return refuse(401, 'unauthorized');
        if (refAs === 'error') return refuse(503, 'unavailable');
        return wait(ref().data);
      },

      // `taken` is another account's, `admin` a reserved word.
      setReferralCode: function (code) {
        if (!signedIn()) return refuse(401, 'unauthorized');
        var clean = String(code || '');
        if (!CODE_RULE.test(clean)) return refuse(400, 'code_invalid');
        if (/^(admin|support|hangar|hangarai|polar|root)$/.test(clean)) return refuse(400, 'code_forbidden');
        if (clean === 'taken') return refuse(409, 'code_taken');
        ref().data.code = clean;
        ref().data.link = 'https://hangarai.dev/r/' + clean;
        return wait(ref().data);
      },

      setPayoutProfile: function (body) {
        if (!signedIn()) return refuse(401, 'unauthorized');
        body = body || {};
        var name = String(body.legal_name || '').trim();
        if (name.length < 2 || name.length > 140 || !/^[A-Z]{2}$/.test(body.country || '')) return refuse(400, 'bad_request');
        if (body.terms !== '2026-11-19') return refuse(400, 'terms_needed');
        if (body.method === 'iban') {
          if (!ibanOk(String(body.iban || ''))) return refuse(400, 'iban_invalid');
          if (body.bic && !/^[A-Z0-9]{8}([A-Z0-9]{3})?$/.test(body.bic)) return refuse(400, 'bad_request');
        } else if (body.method === 'paypal') {
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(body.paypal_email || ''))) return refuse(400, 'paypal_invalid');
        } else {
          return refuse(400, 'bad_request');
        }
        var profile = { legal_name: name, country: body.country, method: body.method, account: maskAccount(body), terms: body.terms, updated_at: Date.now() };
        var r = ref().data;
        r.payout_profile = profile;
        if (r.next_payout.state === 'needs_profile') r.next_payout.state = 'scheduled';
        return wait({ payout_profile: profile });
      },

      statements: function () {
        if (!signedIn()) return refuse(401, 'unauthorized');
        if (refAs === 'error') return refuse(503, 'unavailable');
        return wait({ statements: ref().statements.map(function (s) { return s.summary; }) });
      },

      statement: function (id) {
        if (!signedIn()) return refuse(401, 'unauthorized');
        var found = ref().statements.filter(function (s) { return s.summary.id === id; })[0];
        if (!found) return refuse(404, 'not_found');
        var p = ref().data.payout_profile;
        return wait({ statement: found.summary, lines: found.lines, payee: p ? { legal_name: p.legal_name, country: p.country } : null });
      },

      // Public, for r/: any well-formed code but `nobody`.
      referralVisit: function (code) {
        var clean = String(code || '');
        if (!CODE_RULE.test(clean) || clean === 'nobody') return refuse(404, 'referral_unknown');
        var known = { ada: 'Ada', simon: 'Simon', lena: 'Léna' };
        var first = clean.split('-')[0];
        var name = known[clean] || (/^[a-z]+$/.test(first) && first.length > 2 ? first[0].toUpperCase() + first.slice(1) : null);
        return wait({ code: clean, name: name, bonus_credits: 1000, attribution_days: 60 });
      },

      /* Enterprise mock API -------------------------------------- */
      enterprise: {
        server: 'https://account.hangarai.dev',
        ssoDiscover: function (input) {
          var v = String(input || '').trim().toLowerCase();
          if (v === 'acme' || /@acme\.dev$/.test(v)) {
            return wait({ sso_available: true, enforced: true, org_slug: 'acme', org_name: 'Acme Engineering', start_url: '/v1/auth/sso/acme/start' });
          }
          if (v === 'acme-sec' || /@acme-sec\.io$/.test(v)) {
            return wait({ sso_available: true, enforced: true, org_slug: 'acme-sec', org_name: 'Acme Security Lab', start_url: '/v1/auth/sso/acme-sec/start' });
          }
          return wait({ sso_available: false, enforced: false, org_slug: null, org_name: null, start_url: null });
        },
        invitePreview: function (token) {
          var inv = ent.inviteTokens[token];
          if (!inv) return refuse(404, 'not_found');
          return wait(inv);
        },
        inviteAccept: function (token) {
          var refused = gate();
          if (refused) return refused;
          var inv = ent.inviteTokens[token];
          if (!inv) return refuse(404, 'not_found');
          if (inv.require_approval) {
            return wait({
              outcome: 'requested',
              request: {
                id: 'req_mock_' + Date.now(), org_id: inv.org_id, account_id: data.account.id,
                display_name: data.account.display_name, email: data.account.email,
                requested_role: inv.role, requested_seat: inv.seat_assigned, status: 'pending', created_at: Date.now()
              }
            });
          }
          var entry = entEntry(inv.org_id);
          return wait({ outcome: 'joined', organization: entry ? ent.summaryOf(entry) : { id: inv.org_id, slug: inv.org_slug, name: inv.org_name, status: 'active', billing_mode: 'stripe', credits_mode: 'pooled', role: inv.role, seat_assigned: inv.seat_assigned, seat_limit: 15, seats_used: 13 } });
        },
        listOrgs: function () {
          var refused = gate();
          if (refused) return refused;
          var keys = as === 'enterprise' ? Object.keys(ent.store) : Object.keys(ent.store).filter(function (k) { return ent.store[k].custom; });
          return wait({ organizations: keys.map(function (k) { return ent.summaryOf(ent.store[k]); }) });
        },
        createOrg: function (body) {
          var refused = gate();
          if (refused) return refused;
          var name = String((body && body.name) || '').trim();
          if (!name) return refuse(400, 'bad_request');
          var slug = String((body && body.slug) || name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'org').slice(0, 48);
          var id = 'org_' + Date.now().toString(36);
          var org = {
            id: id, slug: slug, name: name, status: 'active', billing_mode: 'stripe', credits_mode: 'software_only',
            seat_limit: 0, seats_used: 0, member_count: 1,
            billing_email: (body && body.billing_email) || data.account.email || null,
            po_number: (body && body.po_number) || null,
            default_member_credit_cap: null, monthly_allowance_override: null,
            my_role: 'owner', my_seat_assigned: false,
            policy: {
              zero_cloud: false, allow_cloud_builds: true, allow_hosted_nodes: true, allow_dictation: true,
              allow_images: true, allow_share_links: true, allow_mobile_relay: true, allow_stats_sync: true,
              allowed_agents: null, max_worker_permission: 'unrestricted', require_worktree: false,
              min_app_version: null, policy_version: 1
            },
            sso: null, created_at: Date.now(), updated_at: Date.now()
          };
          ent.store[id] = {
            custom: true,
            org: org,
            members: [{ account_id: data.account.id, display_name: data.account.display_name, email: data.account.email, role: 'owner', seat_assigned: false, status: 'active', monthly_credit_cap: null, effective_credit_cap: null, device_count: 1, last_seen_at: Date.now(), joined_at: Date.now() }],
            devices: {}, invites: [], requests: [], domains: [],
            audit: [{ id: 3001, org_id: id, at: Date.now(), actor_account_id: data.account.id, actor_label: data.account.display_name, action: 'org.created', target_type: 'org', target_id: id, detail: 'slug=' + slug }],
            usage: { org_id: id, credits_mode: 'software_only', seat_limit: 0, seats_used: 0, inactive_seats_14d: 0, inactive_seats_30d: 0, period_start: now - 15 * DAY, period_end: now + 15 * DAY, pool_allowance_total: 0, pool_allowance_left: 0, pool_purchased_left: 0, total_credits_spent: 0, by_feature: [], members: [] }
          };
          return wait(org);
        },
        getOrg: function (id) {
          var refused = gate();
          if (refused) return refused;
          var e = entEntry(id);
          return e ? wait(e.org) : refuse(404, 'not_found');
        },
        updateOrg: function (id, body) {
          var refused = gate();
          if (refused) return refused;
          var e = entEntry(id);
          if (!e) return refuse(404, 'not_found');
          if (body.name !== undefined) e.org.name = body.name;
          if (body.slug !== undefined) e.org.slug = body.slug;
          if (body.billing_email !== undefined) e.org.billing_email = body.billing_email;
          if (body.po_number !== undefined) e.org.po_number = body.po_number;
          if (body.default_member_credit_cap !== undefined) e.org.default_member_credit_cap = body.default_member_credit_cap;
          e.org.updated_at = Date.now();
          ent.pushAudit(e, 'org.updated', 'org', id, JSON.stringify(body));
          return wait(e.org);
        },
        deleteOrg: function (id) {
          var refused = gate();
          if (refused) return refused;
          if (!ent.store[id]) return refuse(404, 'not_found');
          delete ent.store[id];
          return wait(null);
        },
        transferOwnership: function (id, newOwnerId) {
          var refused = gate();
          if (refused) return refused;
          var e = entEntry(id);
          if (!e) return refuse(404, 'not_found');
          e.members.forEach(function (m) {
            if (m.account_id === data.account.id) m.role = 'admin';
            if (m.account_id === newOwnerId) m.role = 'owner';
          });
          e.org.my_role = 'admin';
          ent.pushAudit(e, 'org.ownership_transferred', 'member', newOwnerId, 'new_owner=' + newOwnerId);
          return wait(e.org);
        },
        listMembers: function (id) {
          var refused = gate();
          if (refused) return refused;
          var e = entEntry(id);
          if (!e) return refuse(404, 'not_found');
          return wait({ members: e.members, seat_limit: e.org.seat_limit, seats_used: e.org.seats_used });
        },
        updateMember: function (id, accId, body) {
          var refused = gate();
          if (refused) return refused;
          var e = entEntry(id);
          if (!e) return refuse(404, 'not_found');
          var m = e.members.filter(function (x) { return x.account_id === accId; })[0];
          if (!m) return refuse(404, 'not_found');
          if (body.seat_assigned === true && !m.seat_assigned && e.org.seats_used >= e.org.seat_limit) {
            return refuse(409, 'org_seats_full');
          }
          if (body.role !== undefined) m.role = body.role;
          if (body.seat_assigned !== undefined) {
            m.seat_assigned = !!body.seat_assigned;
            e.org.seats_used = e.members.filter(function (x) { return x.status === 'active' && x.seat_assigned; }).length;
          }
          if (body.status !== undefined) m.status = body.status;
          if (body.monthly_credit_cap !== undefined) {
            m.monthly_credit_cap = body.monthly_credit_cap;
            m.effective_credit_cap = body.monthly_credit_cap !== null ? body.monthly_credit_cap : e.org.default_member_credit_cap;
          }
          ent.pushAudit(e, body.seat_assigned !== undefined ? (body.seat_assigned ? 'member.seat_assigned' : 'member.seat_revoked') : 'member.updated', 'member', accId, JSON.stringify(body));
          return wait(m);
        },
        removeMember: function (id, accId) {
          var refused = gate();
          if (refused) return refused;
          var e = entEntry(id);
          if (!e) return refuse(404, 'not_found');
          e.members = e.members.filter(function (x) { return x.account_id !== accId; });
          e.org.seats_used = e.members.filter(function (x) { return x.status === 'active' && x.seat_assigned; }).length;
          e.org.member_count = e.members.length;
          ent.pushAudit(e, 'member.removed', 'member', accId, 'removed');
          return wait(null);
        },
        listMemberDevices: function (id, accId) {
          var refused = gate();
          if (refused) return refused;
          var e = entEntry(id);
          if (!e) return refuse(404, 'not_found');
          var devs = e.devices[accId] || [
            { id: 'dev_' + accId + '_1', name: 'Workstation', os: 'macos', created_at: now - 40 * DAY, last_seen_at: now - 3 * 3600000, revoked_at: null, auth_method: 'sso' }
          ];
          e.devices[accId] = devs;
          return wait({ devices: devs });
        },
        revokeMemberDevice: function (id, accId, devId) {
          var refused = gate();
          if (refused) return refused;
          var e = entEntry(id);
          if (!e) return refuse(404, 'not_found');
          var devs = e.devices[accId] || [];
          devs.forEach(function (d) { if (d.id === devId) d.revoked_at = Date.now(); });
          ent.pushAudit(e, 'member.device_revoked', 'device', devId, 'account=' + accId);
          return wait(null);
        },
        listInvites: function (id) {
          var refused = gate();
          if (refused) return refused;
          var e = entEntry(id);
          return e ? wait({ invites: e.invites }) : refuse(404, 'not_found');
        },
        createInvite: function (id, body) {
          var refused = gate();
          if (refused) return refused;
          var e = entEntry(id);
          if (!e) return refuse(404, 'not_found');
          var token = 'hgi_mock_' + A.random(10);
          var inv = {
            id: 'inv_' + Date.now().toString(36), org_id: id,
            email: (body && body.email) || null, role: (body && body.role) || 'member',
            seat_assigned: !!(body && body.seat_assigned), require_approval: !!(body && body.require_approval),
            max_uses: (body && body.max_uses) || (body && body.email ? 1 : null), uses: 0,
            created_by: data.account.id, created_at: Date.now(),
            expires_at: Date.now() + ((body && body.expires_in_days) || 7) * DAY, revoked_at: null
          };
          e.invites.unshift(inv);
          ent.inviteTokens[token] = {
            org_id: id, org_slug: e.org.slug, org_name: e.org.name,
            role: inv.role, seat_assigned: inv.seat_assigned, require_approval: inv.require_approval,
            email_restricted: !!inv.email, expires_at: inv.expires_at
          };
          ent.pushAudit(e, 'invite.created', 'invite', inv.id, (inv.email || 'reusable_link') + ' role=' + inv.role);
          return wait({ invite: inv, token: token });
        },
        revokeInvite: function (id, invId) {
          var refused = gate();
          if (refused) return refused;
          var e = entEntry(id);
          if (!e) return refuse(404, 'not_found');
          e.invites = e.invites.filter(function (x) { return x.id !== invId; });
          ent.pushAudit(e, 'invite.revoked', 'invite', invId, 'revoked');
          return wait(null);
        },
        listRequests: function (id) {
          var refused = gate();
          if (refused) return refused;
          var e = entEntry(id);
          return e ? wait({ requests: e.requests }) : refuse(404, 'not_found');
        },
        approveRequest: function (id, reqId, body) {
          var refused = gate();
          if (refused) return refused;
          var e = entEntry(id);
          if (!e) return refuse(404, 'not_found');
          var req = e.requests.filter(function (r) { return r.id === reqId; })[0];
          if (!req) return refuse(404, 'not_found');
          var wantSeat = (body && body.seat_assigned !== undefined) ? body.seat_assigned : req.requested_seat;
          if (wantSeat && e.org.seats_used >= e.org.seat_limit) return refuse(409, 'org_seats_full');
          req.status = 'approved';
          e.members.push({
            account_id: req.account_id, display_name: req.display_name, email: req.email,
            role: (body && body.role) || req.requested_role, seat_assigned: !!wantSeat, status: 'active',
            monthly_credit_cap: null, effective_credit_cap: e.org.default_member_credit_cap,
            device_count: 0, last_seen_at: Date.now(), joined_at: Date.now()
          });
          e.org.seats_used = e.members.filter(function (x) { return x.status === 'active' && x.seat_assigned; }).length;
          e.org.member_count = e.members.length;
          ent.pushAudit(e, 'join_request.approved', 'join_request', reqId, req.display_name);
          return wait(req);
        },
        declineRequest: function (id, reqId) {
          var refused = gate();
          if (refused) return refused;
          var e = entEntry(id);
          if (!e) return refuse(404, 'not_found');
          e.requests.forEach(function (r) { if (r.id === reqId) r.status = 'declined'; });
          ent.pushAudit(e, 'join_request.declined', 'join_request', reqId, 'declined');
          return wait(null);
        },
        getPolicy: function (id) {
          var refused = gate();
          if (refused) return refused;
          var e = entEntry(id);
          return e ? wait(e.org.policy) : refuse(404, 'not_found');
        },
        putPolicy: function (id, body) {
          var refused = gate();
          if (refused) return refused;
          var e = entEntry(id);
          if (!e) return refuse(404, 'not_found');
          if (body.min_app_version && !/^\d+\.\d+\.\d+([+-].+)?$/.test(body.min_app_version)) {
            return refuse(400, 'bad_request');
          }
          e.org.policy = Object.assign({}, body, { policy_version: (e.org.policy.policy_version || 1) + 1 });
          ent.pushAudit(e, 'policy.updated', 'policy', id, 'policy_version=' + e.org.policy.policy_version + ' zero_cloud=' + e.org.policy.zero_cloud);
          return wait(e.org.policy);
        },
        listDomains: function (id) {
          var refused = gate();
          if (refused) return refused;
          var e = entEntry(id);
          return e ? wait({ domains: e.domains }) : refuse(404, 'not_found');
        },
        addDomain: function (id, domain) {
          var refused = gate();
          if (refused) return refused;
          var e = entEntry(id);
          if (!e) return refuse(404, 'not_found');
          if (/^(gmail|outlook|yahoo|icloud|hotmail|protonmail|proton|live)\./.test(domain) || domain.indexOf('.') < 1) {
            return refuse(400, 'bad_request');
          }
          var dom = {
            id: 'dom_' + Date.now().toString(36), org_id: id, domain: domain,
            verification_token: 'hangar-verify=' + A.random(12).toLowerCase(),
            verified_at: null, auto_join: false, auto_join_role: 'member',
            auto_join_seat: false, auto_assign_seat: false, require_sso: false, created_at: Date.now()
          };
          e.domains.unshift(dom);
          ent.pushAudit(e, 'domain.added', 'domain', dom.id, 'domain=' + domain);
          return wait(dom);
        },
        verifyDomain: function (id, domId) {
          var refused = gate();
          if (refused) return refused;
          var e = entEntry(id);
          if (!e) return refuse(404, 'not_found');
          var d = e.domains.filter(function (x) { return x.id === domId; })[0];
          if (!d) return refuse(404, 'not_found');
          d.verified_at = Date.now();
          ent.pushAudit(e, 'domain.verified', 'domain', domId, 'domain=' + d.domain);
          return wait(d);
        },
        updateDomain: function (id, domId, body) {
          var refused = gate();
          if (refused) return refused;
          var e = entEntry(id);
          if (!e) return refuse(404, 'not_found');
          var d = e.domains.filter(function (x) { return x.id === domId; })[0];
          if (!d) return refuse(404, 'not_found');
          Object.assign(d, body);
          ent.pushAudit(e, 'domain.updated', 'domain', domId, JSON.stringify(body));
          return wait(d);
        },
        deleteDomain: function (id, domId) {
          var refused = gate();
          if (refused) return refused;
          var e = entEntry(id);
          if (!e) return refuse(404, 'not_found');
          e.domains = e.domains.filter(function (x) { return x.id !== domId; });
          ent.pushAudit(e, 'domain.deleted', 'domain', domId, 'deleted');
          return wait(null);
        },
        getSso: function (id) {
          var refused = gate();
          if (refused) return refused;
          var e = entEntry(id);
          if (!e) return refuse(404, 'not_found');
          return wait(e.org.sso);
        },
        putSso: function (id, body) {
          var refused = gate();
          if (refused) return refused;
          var e = entEntry(id);
          if (!e) return refuse(404, 'not_found');
          var issuer = body.issuer || body.issuer_url || '';
          if (!/^https:\/\//.test(issuer)) return refuse(400, 'bad_request');
          if (body.enabled && !e.domains.some(function (d) { return d.verified_at; })) return refuse(409, 'wrong_state');
          if (e.org.sso && !body.client_secret && (e.org.sso.issuer !== issuer || e.org.sso.client_id !== body.client_id)) return refuse(400, 'bad_request');
          e.org.sso = {
            id: (e.org.sso && e.org.sso.id) || 'sso_' + Date.now().toString(36),
            kind: 'oidc', issuer: issuer, client_id: body.client_id, scopes: body.scopes || 'openid email profile',
            enabled: !!body.enabled, enforced: !!body.enforced,
            jit_provisioning: !!body.jit_provisioning, jit_assign_seat: !!body.jit_assign_seat,
            updated_at: Date.now()
          };
          ent.pushAudit(e, 'sso.updated', 'sso', e.org.sso.id, 'issuer=' + issuer + ' enabled=' + e.org.sso.enabled);
          return wait(e.org.sso);
        },
        deleteSso: function (id) {
          var refused = gate();
          if (refused) return refused;
          var e = entEntry(id);
          if (!e) return refuse(404, 'not_found');
          e.org.sso = null;
          ent.pushAudit(e, 'sso.deleted', 'sso', id, 'deleted');
          return wait(null);
        },
        testSso: function (id, body) {
          var refused = gate();
          if (refused) return refused;
          var issuer = (body && (body.issuer || body.issuer_url)) || 'https://acme.okta.com/oauth2/default';
          if (!/^https:\/\//.test(issuer)) return refuse(400, 'bad_request');
          return wait({
            ok: true,
            issuer: issuer,
            authorization_endpoint: issuer.replace(/\/$/, '') + '/v1/authorize',
            token_endpoint: issuer.replace(/\/$/, '') + '/v1/token',
            jwks_uri: issuer.replace(/\/$/, '') + '/v1/keys',
            key_count: 2
          });
        },
        updateBillingSeats: function (id, quantity) {
          var refused = gate();
          if (refused) return refused;
          var e = entEntry(id);
          if (!e) return refuse(404, 'not_found');
          if (e.org.billing_mode === 'invoice') return refuse(400, 'bad_request');
          if (quantity < e.org.seats_used || quantity < 3) return refuse(400, 'bad_request');
          var prev = e.org.seat_limit;
          e.org.seat_limit = quantity;
          e.usage.seat_limit = quantity;
          if (e.org.credits_mode === 'pooled') {
            e.usage.pool_allowance_total = quantity * 3000;
            e.usage.pool_allowance_left = Math.max(0, quantity * 3000 - e.usage.total_credits_spent);
          }
          ent.pushAudit(e, 'seat.limit_changed', 'org', id, 'seat_limit ' + prev + ' -> ' + quantity);
          return wait(e.org);
        },
        updateBillingMode: function (id, mode) {
          var refused = gate();
          if (refused) return refused;
          var e = entEntry(id);
          if (!e) return refuse(404, 'not_found');
          if (e.org.billing_mode === 'invoice') return refuse(400, 'bad_request');
          e.org.credits_mode = mode;
          e.usage.credits_mode = mode;
          if (mode === 'pooled') {
            e.usage.pool_allowance_total = e.org.seat_limit * 3000;
            e.usage.pool_allowance_left = Math.max(0, e.usage.pool_allowance_total - e.usage.total_credits_spent);
          } else {
            e.usage.pool_allowance_total = 0;
            e.usage.pool_allowance_left = 0;
          }
          ent.pushAudit(e, 'billing.mode_changed', 'org', id, 'credits_mode=' + mode);
          return wait(e.org);
        },
        orgBillingPortal: function (orgId) {
          var refused = gate();
          if (refused) return refused;
          return wait({ url: fakeUrl('portal', orgId) });
        },
        orgCheckout: function (body) {
          var refused = gate();
          if (refused) return refused;
          return wait({ url: fakeUrl('checkout', (body && body.product) || 'enterprise') + '?org_id=' + encodeURIComponent((body && body.org_id) || '') });
        },
        setOrgPayg: function (orgId, body) {
          var refused = gate();
          if (refused) return refused;
          var e = entEntry(orgId);
          if (!e) return refuse(404, 'not_found');
          if (!e.org.payg) e.org.payg = payg(now, { enabled: false, limit: euro(5000) });
          e.org.payg.enabled = !!body.enabled;
          if (body.limit) e.org.payg.limit = body.limit;
          return wait({ payg: e.org.payg });
        },
        getUsage: function (id) {
          var refused = gate();
          if (refused) return refused;
          var e = entEntry(id);
          return e ? wait(e.usage) : refuse(404, 'not_found');
        },
        listAudit: function (id, params) {
          var refused = gate();
          if (refused) return refused;
          var e = entEntry(id);
          if (!e) return refuse(404, 'not_found');
          var rows = filterAudit(e, params);
          var lim = Math.min(200, Math.max(1, (params && params.limit) || 50));
          var page = rows.slice(0, lim);
          return wait({ entries: page, next_before_id: rows.length > lim ? page[page.length - 1].id : null });
        },
        exportAudit: function (id, params) {
          var refused = gate();
          if (refused) return refused;
          var e = entEntry(id);
          if (!e) return refuse(404, 'not_found');
          var rows = filterAudit(e, params);
          var fmt = (params && params.format) === 'csv' ? 'csv' : 'json';
          var content = fmt === 'csv' ? renderMockCsv(rows) : JSON.stringify(rows, null, 2);
          var mime = fmt === 'csv' ? 'text/csv;charset=utf-8' : 'application/json;charset=utf-8';
          return new Promise(function (resolve) {
            setTimeout(function () {
              resolve({ blob: new Blob([content], { type: mime }), filename: 'audit-' + e.org.slug + '.' + fmt });
            }, 180);
          });
        }
      }
    };
  }

  window.HangarMock = { create: create, SCENARIOS: SCENARIOS };
})();
