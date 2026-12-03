/* ═══════════════════════════════════════════════════════════════
   HangarAI pricing: interactive Enterprise configurator

   Syncs with the page's Monthly / Yearly period switch (.pricing),
   switches between Software only (0 credits) and With team credit
   pool (3,000 credits/seat/mo), calculates live per-seat & total
   prices for 3 to 500+ seats, and updates the Start Enterprise link
   to ../buy/?product=enterprise_...&seats=N.
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var box = document.getElementById('ent-config');
  if (!box) return;

  var RATES = {
    software: {
      month: { perSeat: 1800, annualPerSeat: 17300, product: 'enterprise_software_monthly' },
      year: { perSeat: 1440, annualPerSeat: 17300, product: 'enterprise_software_yearly' },
      creditsPerSeat: 0
    },
    cloud: {
      month: { perSeat: 3200, annualPerSeat: 30700, product: 'enterprise_cloud_monthly' },
      year: { perSeat: 2560, annualPerSeat: 30700, product: 'enterprise_cloud_yearly' },
      creditsPerSeat: 3000
    }
  };

  var pricingBox = document.querySelector('.pricing');
  var modeBtns = box.querySelectorAll('[data-ent-mode]');
  var periodBtns = box.querySelectorAll('[data-ent-period]');
  var pagePeriodBtns = pricingBox ? pricingBox.querySelectorAll('[data-set-period]') : [];
  var presetBtns = box.querySelectorAll('[data-ent-seats]');
  var slider = document.getElementById('ent-seats-range');
  var number = document.getElementById('ent-seats-input');
  var perSeatEl = document.getElementById('ent-per-seat');
  var totalEl = document.getElementById('ent-total');
  var billedEl = document.getElementById('ent-billed-note');
  var poolEl = document.getElementById('ent-pool-note');
  var ctaEl = document.getElementById('ent-start-cta');
  var contactEl = document.getElementById('ent-contact-cta');

  var state = {
    mode: 'software',
    period: (pricingBox && pricingBox.dataset.period === 'month') ? 'month' : 'year',
    seats: 15
  };

  function lang() {
    return document.documentElement.dataset.lang === 'fr' ? 'fr' : 'en';
  }

  function nbsp(s) {
    return s.replace(/\u202f/g, '\u00a0');
  }

  function fmtMoney(cents, l) {
    var whole = Math.round(cents) % 100 === 0;
    return nbsp(new Intl.NumberFormat(l, {
      style: 'currency',
      currency: 'EUR',
      minimumFractionDigits: whole ? 0 : 2,
      maximumFractionDigits: whole ? 0 : 2
    }).format(Math.round(cents) / 100));
  }

  function fmtInt(n, l) {
    return nbsp(new Intl.NumberFormat(l, { maximumFractionDigits: 0 }).format(n));
  }

  function clampSeats(raw) {
    var n = parseInt(raw, 10);
    if (isNaN(n) || n < 3) return 3;
    if (n > 5000) return 5000;
    return n;
  }

  function setPeriod(p, syncPage) {
    state.period = p === 'month' ? 'month' : 'year';
    if (syncPage && pricingBox) {
      pricingBox.dataset.period = state.period;
      Array.prototype.forEach.call(pagePeriodBtns, function (b) {
        b.setAttribute('aria-pressed', String(b.dataset.setPeriod === state.period));
      });
    }
    render();
  }

  function render() {
    var l = lang();
    var r = RATES[state.mode];
    var tier = r[state.period];
    var seats = state.seats;
    var monthlyTotal = tier.perSeat * seats;
    var yearlyTotal = tier.annualPerSeat * seats;
    var poolCredits = r.creditsPerSeat * seats;

    box.dataset.mode = state.mode;
    box.dataset.period = state.period;

    Array.prototype.forEach.call(modeBtns, function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.entMode === state.mode));
    });
    Array.prototype.forEach.call(periodBtns, function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.entPeriod === state.period));
    });
    Array.prototype.forEach.call(presetBtns, function (b) {
      b.setAttribute('aria-pressed', String(Number(b.dataset.entSeats) === seats));
    });

    if (slider) slider.value = String(Math.min(500, seats));
    if (number && document.activeElement !== number) number.value = String(seats);

    if (perSeatEl) {
      perSeatEl.textContent = l === 'fr'
        ? fmtMoney(tier.perSeat, l) + '\u00a0/\u00a0siège\u00a0/\u00a0mois'
        : fmtMoney(tier.perSeat, l) + ' / seat / mo';
    }

    if (totalEl) {
      totalEl.textContent = l === 'fr'
        ? fmtMoney(monthlyTotal, l) + '\u00a0/\u00a0mois'
        : fmtMoney(monthlyTotal, l) + ' / mo';
    }

    if (billedEl) {
      if (state.period === 'year') {
        billedEl.textContent = l === 'fr'
          ? 'Facturé ' + fmtMoney(yearlyTotal, l) + ' par an (' + fmtInt(seats, l) + ' sièges · −20\u00a0%)'
          : 'Billed ' + fmtMoney(yearlyTotal, l) + ' yearly (' + fmtInt(seats, l) + ' seats · save 20%)';
      } else {
        billedEl.textContent = l === 'fr'
          ? 'Facturé chaque mois (' + fmtInt(seats, l) + ' sièges) · ou −20\u00a0% à l’année'
          : 'Billed monthly (' + fmtInt(seats, l) + ' seats) · or save 20% yearly';
      }
    }

    if (poolEl) {
      if (poolCredits > 0) {
        poolEl.textContent = l === 'fr'
          ? fmtInt(poolCredits, l) + ' crédits partagés chaque mois (' + fmtInt(r.creditsPerSeat, l) + ' par siège)'
          : fmtInt(poolCredits, l) + ' pooled credits every month (' + fmtInt(r.creditsPerSeat, l) + ' per seat)';
      } else {
        poolEl.textContent = l === 'fr'
          ? '0 crédit cloud · logiciel desktop local et gouvernance uniquement'
          : '0 cloud credits · desktop software and governance only';
      }
    }

    if (ctaEl) {
      ctaEl.setAttribute('href', '../buy/?product=' + encodeURIComponent(tier.product) + '&seats=' + seats);
    }

    if (contactEl) {
      var subj = 'HangarAI Enterprise Invoice Inquiry (' + seats + ' seats, ' + (state.mode === 'cloud' ? 'Pooled Cloud' : 'Software Only') + ')';
      contactEl.setAttribute('href', 'mailto:enterprise@hangarai.dev?subject=' + encodeURIComponent(subj));
    }
  }

  Array.prototype.forEach.call(modeBtns, function (b) {
    b.addEventListener('click', function () {
      state.mode = b.dataset.entMode === 'cloud' ? 'cloud' : 'software';
      render();
    });
  });

  Array.prototype.forEach.call(periodBtns, function (b) {
    b.addEventListener('click', function () {
      setPeriod(b.dataset.entPeriod, true);
    });
  });

  Array.prototype.forEach.call(pagePeriodBtns, function (b) {
    b.addEventListener('click', function () {
      setPeriod(b.dataset.setPeriod, false);
    });
  });

  Array.prototype.forEach.call(presetBtns, function (b) {
    b.addEventListener('click', function () {
      state.seats = clampSeats(b.dataset.entSeats);
      render();
    });
  });

  if (slider) {
    slider.addEventListener('input', function () {
      state.seats = clampSeats(slider.value);
      if (number) number.value = String(state.seats);
      render();
    });
  }

  if (number) {
    number.addEventListener('input', function () {
      var v = parseInt(number.value, 10);
      if (!isNaN(v) && v >= 3) {
        state.seats = clampSeats(v);
        render();
      }
    });
    number.addEventListener('blur', function () {
      state.seats = clampSeats(number.value);
      number.value = String(state.seats);
      render();
    });
  }

  if (window.HangarLang && typeof window.HangarLang.on === 'function') {
    window.HangarLang.on(render);
  }

  render();
})();
