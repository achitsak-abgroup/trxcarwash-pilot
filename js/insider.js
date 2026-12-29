// =============================================================
// T-REX Car Wash — Insider page
// Paywall logic: show modal to unlock secret sections,
// submit the signup form to AB Gateway, persist unlock via localStorage.
// =============================================================

(function () {
  const STORAGE_KEY = 'trx_insider_unlocked';
  const secretZone = document.getElementById('secretZone');
  const modal = document.getElementById('paywallModal');
  const openBtn = document.getElementById('paywallOpenBtn');
  const reopenBtn = document.getElementById('paywallReopenBtn');
  const form = document.getElementById('paywallForm');
  const sentinel = document.getElementById('paywallSentinel');
  if (!secretZone || !modal || !form) return;

  // ---- Unlock state ----
  function isUnlocked() {
    try { return localStorage.getItem(STORAGE_KEY) === '1'; }
    catch (e) { return false; }
  }
  function setUnlocked() {
    try { localStorage.setItem(STORAGE_KEY, '1'); } catch (e) {}
  }
  function revealSecret() {
    secretZone.hidden = false;
    const trigger = document.getElementById('paywallTrigger');
    if (trigger) trigger.hidden = true;
    if (reopenBtn) reopenBtn.hidden = true;
  }

  // ---- Modal open / minimize / restore ----
  let autoTriggered = false;
  let autoTimer = null;
  let focusTimer = null;
  let observer = null;

  function cancelAutoTimer() {
    if (autoTimer !== null) {
      clearTimeout(autoTimer);
      autoTimer = null;
    }
  }
  let moving = false;
  let motionId = 0;
  let animations = [];
  const box = modal.querySelector('.paywall__box');
  const backdrop = modal.querySelector('.paywall__backdrop');
  function stopMotion() {
    motionId++;
    animations.forEach(function (a) { a.cancel(); });
    animations = [];
    moving = false;
    modal.classList.remove('paywall--moving');
    if (reopenBtn) reopenBtn.classList.remove('paywall__reopen--moving');
  }
  function canAnimate() {
    return box && backdrop && reopenBtn && typeof box.animate === 'function' &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  function animateFold(opening, done) {
    moving = true;
    const id = ++motionId;
    modal.classList.add('paywall--moving');
    if (opening) box.style.animation = 'none';
    reopenBtn.classList.add('paywall__reopen--moving');
    reopenBtn.hidden = false;
    const d = reopenBtn.getBoundingClientRect(), b = box.getBoundingClientRect();
    const x = d.left + d.width/2 - b.left - b.width/2;
    const y = d.top + d.height/2 - b.top - b.height/2;
    const opt = {duration:550,easing:'cubic-bezier(.35,0,.2,1)',direction:opening?'reverse':'normal',fill:'both'};
    const finish = function () {
      if (id !== motionId) return;
      done();
      stopMotion();
      if (!opening && !reopenBtn.hidden) {
        reopenBtn.animate([{boxShadow:'0 0 0 0 rgba(255,255,255,.7)'},{boxShadow:'0 0 0 14px rgba(255,255,255,0)',transform:'scale(1.04)'},{transform:'scale(1)'}],{duration:550});
      }
    };
    try {
      animations = [
        box.animate([{transform:'none',opacity:1},{transform:'translate('+x*.65+'px,'+y*.82+'px) scale(.56)',opacity:1,offset:.61},{transform:'translate('+x+'px,'+y+'px) scale('+d.width/b.width+','+d.height/b.height+')',opacity:0}],opt),
        backdrop.animate([{opacity:1},{opacity:0}],opt),
        reopenBtn.animate([{opacity:0,transform:'scale(.8)'},{opacity:0,offset:.68},{opacity:1,transform:'scale(1)'}],opt)
      ];
      Promise.all(animations.map(function(a){return a.finished;})).then(finish,finish);
    } catch (_) { finish(); }
  }
  function openModal() {
    if (isUnlocked() || !modal.hidden || moving) return;
    const restoring = reopenBtn && !reopenBtn.hidden;
    autoTriggered = true;
    cancelAutoTimer();
    if (observer) observer.disconnect();
    modal.hidden = false;
    document.body.classList.add('paywall-open');
    const finish = function () {
      if (reopenBtn) {
        reopenBtn.hidden = true;
        reopenBtn.setAttribute('aria-expanded','true');
      }
      const firstInput = form.querySelector('input[name="name"]');
      if (firstInput) focusTimer = setTimeout(function(){
        if (!modal.hidden) firstInput.focus({preventScroll:true});
      },100);
    };
    if (restoring && canAnimate()) animateFold(true,finish);
    else finish();
  }
  function closeModal(minimize) {
    if (moving && minimize) return;
    clearTimeout(focusTimer);
    cancelAutoTimer();
    autoTriggered = true;
    if (observer) observer.disconnect();
    const finish = function () {
      modal.hidden = true;
      document.body.classList.remove('paywall-open');
      if (reopenBtn) {
        reopenBtn.setAttribute('aria-expanded','false');
        reopenBtn.hidden = !minimize || isUnlocked();
        if (!reopenBtn.hidden) reopenBtn.focus({preventScroll:true});
      }
    };
    if (minimize && reopenBtn && !isUnlocked()) {
      const label = reopenBtn.querySelector('strong');
      if (label) label.textContent = ['name','phone','location','email'].some(function(n){
        const input = form.querySelector('[name="'+n+'"]');
        return input && input.value.trim();
      }) ? 'กลับไปกรอกต่อ' : 'เปิดแบบฟอร์ม';
    }
    if (minimize && !isUnlocked() && !modal.hidden && canAnimate()) animateFold(false,finish);
    else { stopMotion(); finish(); }
  }

  // If already unlocked, reveal and skip paywall wiring entirely.
  if (isUnlocked()) {
    revealSecret();
    return;
  }

  if (openBtn) openBtn.addEventListener('click', openModal);
  if (reopenBtn) reopenBtn.addEventListener('click', openModal);
  modal.querySelectorAll('[data-paywall-close]').forEach(function (el) {
    el.addEventListener('click', function () { closeModal(true); });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !modal.hidden) closeModal(true);
  });

  // Wait one second after the sentinel becomes visible; cancel if the visitor
  // scrolls away. Manual opening is immediate and cancels any pending trigger.
  if (sentinel && 'IntersectionObserver' in window) {
    observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) {
          cancelAutoTimer();
          return;
        }
        if (!autoTriggered && !isUnlocked() && autoTimer === null) {
          autoTimer = setTimeout(function () {
            autoTimer = null;
            if (!autoTriggered && !isUnlocked()) openModal();
          }, 1000);
        }
      });
    }, { threshold: 0.5 });
    observer.observe(sentinel);
  }

  // ---- "ยังไม่มีทำเล" checkbox toggles the location field ----
  const noLocCheckbox = document.getElementById('paywallNoLoc');
  const locInput = document.getElementById('paywallLoc');
  const locLabel = document.querySelector('.paywall__loc-label');
  const NO_LOC_PLACEHOLDER = 'ยังไม่มีทำเล · ขอให้ทีมช่วยจัดหา';
  if (noLocCheckbox && locInput) {
    noLocCheckbox.addEventListener('change', function () {
      if (noLocCheckbox.checked) {
        locInput.value = NO_LOC_PLACEHOLDER;
        locInput.disabled = true;
        locInput.required = false;
        if (locLabel) locLabel.classList.add('paywall__loc--disabled');
      } else {
        if (locInput.value === NO_LOC_PLACEHOLDER) locInput.value = '';
        locInput.disabled = false;
        locInput.required = true;
        if (locLabel) locLabel.classList.remove('paywall__loc--disabled');
      }
    });
  }

  // ---- Form submission (same pattern as main.js contact form) ----
  const cfg = (window.TRX_CONFIG || {});
  const btn = form.querySelector('button[type="submit"]');
  const btnLabel = btn && btn.querySelector('.btn__label');
  const okMsg = form.querySelector('.paywall__thanks');
  const errMsg = form.querySelector('.paywall__error');

  // Label keys must satisfy Gateway LeadFieldMapper regexes (see main.js).
  const FIELD_LABELS = {
    name: 'ชื่อ-นามสกุล',
    email: 'E-mail',
    phone: 'โทรศัพท์',
    location: 'Location (Google Maps)'
  };

  function buildPayload() {
    const data = new FormData(form);
    const fields = {};
    Object.keys(FIELD_LABELS).forEach(function (k) {
      let v = (data.get(k) || '').toString().trim();
      // When the "no location" checkbox is on, the input is disabled and
      // FormData skips it, so inject the placeholder so Gateway still sees
      // a value for the location column.
      if (k === 'location' && !v && noLocCheckbox && noLocCheckbox.checked) {
        v = NO_LOC_PLACEHOLDER;
      }
      if (v) fields[FIELD_LABELS[k]] = v;
    });
    return {
      site: cfg.SITE || location.hostname.replace(/^www\./, ''),
      page: location.pathname || '/',
      form: form.dataset.formId || 'insider-signup',
      fields: fields,
      hp: (data.get('hp') || '').toString(),
      submittedAt: new Date().toISOString()
    };
  }

  function show(el) { if (el) el.hidden = false; }
  function hide(el) { if (el) el.hidden = true; }

  // Optimistic unlock: reveal content instantly, submit lead in background.
  // Rationale: never let a flaky network block the user from what they came for.
  function actuallySubmit() {
    const payload = buildPayload();
    const endpoint = cfg.LEADS_ENDPOINT;

    // 1. Unlock + reveal RIGHT AWAY — no network wait.
    setUnlocked();
    closeModal(false);
    revealSecret();
    const firstSecret = document.getElementById('feasibility');
    if (firstSecret) firstSecret.scrollIntoView({ behavior: 'smooth', block: 'start' });

    // 2. Fire lead submission in background (fire-and-forget).
    //    Use sendBeacon when available so it survives page unload.
    if (endpoint) {
      try {
        const body = JSON.stringify(payload);
        if (navigator.sendBeacon) {
          const blob = new Blob([body], { type: 'application/json' });
          navigator.sendBeacon(endpoint, blob);
        } else {
          fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: body,
            keepalive: true
          }).catch(function () { /* silent — user already got content */ });
        }
      } catch (_) { /* never block UX on telemetry */ }
    }
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    hide(okMsg); hide(errMsg);
    if (!form.reportValidity()) return;
    actuallySubmit();
  });
})();

/* =============================================================
   >>> DEV-ONLY TEST BAR <<<
   เปิดเฉพาะ localhost + achitsak-abgroup pilot repo
   *** ตัดบล็อกนี้ออกทั้งก้อนก่อน PR ไปเว็บจริง ***
   ค้นหา marker: DEV-TEST-BAR-REMOVE-BEFORE-PROD
   (ทั้งใน insider.js และ insider.css)
   ============================================================= */
(function devTestBar() { // DEV-TEST-BAR-REMOVE-BEFORE-PROD
  const h = location.hostname;
  const isDev = h === '127.0.0.1' || h === 'localhost' || h === '' ||
                h.indexOf('achitsak-abgroup.github.io') !== -1;
  if (!isDev) return;

  const bar = document.createElement('div');
  bar.className = 'dev-bar';
  bar.setAttribute('role', 'toolbar');
  bar.setAttribute('aria-label', 'Dev test controls');
  bar.innerHTML =
    '<span class="dev-bar__tag">DEV</span>' +
    '<span class="dev-bar__hint">สำหรับทีมทดสอบ (ไม่ขึ้นบนเว็บจริง)</span>' +
    '<button type="button" class="dev-bar__btn" data-dev="reset">ล้างสถานะ + รีโหลด</button>' +
    '<button type="button" class="dev-bar__btn" data-dev="unlock">ปลดล็อกข้ามฟอร์ม</button>' +
    '<button type="button" class="dev-bar__btn" data-dev="autofill">กรอก paywall อัตโนมัติ</button>' +
    '<button type="button" class="dev-bar__close" aria-label="ซ่อนแถบนี้">×</button>';
  document.body.appendChild(bar);

  bar.querySelector('[data-dev="reset"]').addEventListener('click', function () {
    try { localStorage.removeItem('trx_insider_unlocked'); } catch (e) {}
    location.reload();
  });

  bar.querySelector('[data-dev="unlock"]').addEventListener('click', function () {
    try { localStorage.setItem('trx_insider_unlocked', '1'); } catch (e) {}
    location.reload();
  });

  bar.querySelector('[data-dev="autofill"]').addEventListener('click', function () {
    const form = document.getElementById('paywallForm');
    if (!form) { alert('ยังไม่มี paywall form (อาจปลดล็อกไปแล้ว · กด "ล้างสถานะ" ก่อน)'); return; }
    const modal = document.getElementById('paywallModal');
    if (modal && modal.hidden) {
      const opener = document.getElementById('paywallOpenBtn');
      if (opener) opener.click();
      if (modal.hidden) {
        modal.hidden = false;
        document.body.classList.add('paywall-open');
      }
    }
    const nameEl = form.querySelector('[name="name"]');
    const phoneEl = form.querySelector('[name="phone"]');
    const locEl = form.querySelector('[name="location"]');
    const emailEl = form.querySelector('[name="email"]');
    if (nameEl) nameEl.value = 'ทดสอบ ระบบ (DEV)';
    if (phoneEl) phoneEl.value = '0812345678';
    if (locEl) locEl.value = 'ปั๊ม PTT ทดสอบ · ถนนทดสอบ กม. 10';
    if (emailEl) emailEl.value = 'dev-test@trxcarwash.local';
  });

  bar.querySelector('.dev-bar__close').addEventListener('click', function () {
    bar.remove();
  });
})(); // DEV-TEST-BAR-REMOVE-BEFORE-PROD

/* =============================================================
   Download Catalog · print → save as PDF
   ============================================================= */
(function () {
  const btn = document.getElementById('downloadCatalogBtn');
  if (!btn) return;
  btn.addEventListener('click', function () {
    // Reveal secret zone for the print, if unlocked, so catalog is complete.
    // (If not unlocked, it stays hidden and user gets the free portion only.)
    window.print();
  });
})();

/* =============================================================
   Feasibility detailed calculator (secret #1)
   Inputs: รถ/วัน (wd/we) + ปัจจัยฤดูกาล + ราคา + ต้นทุนคงที่
   Fixed assumptions: เปิด 24 ชม. 365 วัน · ต้นทุนผันแปร ฿18/คัน · ลงทุน ฿1.69M
   ============================================================= */
(function () {
  const wdIn = document.getElementById('feasWdIn');
  if (!wdIn) return;

  const weIn = document.getElementById('feasWeIn');
  const seasonIn = document.getElementById('feasSeasonIn');
  const priceIn = document.getElementById('feasPriceIn');
  const fixedIn = document.getElementById('feasFixedIn');

  const INVESTMENT = 1690000;
  const VAR_PER_CAR = 18;
  const SVG_NS = 'http://www.w3.org/2000/svg';

  const CHART_W = 400, CHART_ZERO = 140, CHART_TOP = 20, CHART_BOTTOM = 170;
  const BARS_W = 400, BARS_H = 140, BARS_PAD = 8;

  const fmt = n => '฿' + Math.round(n).toLocaleString();
  const fmtM = n => '฿' + (n / 1_000_000).toFixed(2) + 'M';

  function render() {
    const wd = +wdIn.value;
    const we = +weIn.value;
    const seasonPct = +seasonIn.value;
    const season = seasonPct / 100;
    const price = +priceIn.value;
    const fixed = +fixedIn.value;

    // Weekly total (5 weekdays + 2 weekend)
    const weekTotal = wd * 5 + we * 2;
    const annualCars = weekTotal * 52;
    const monthlyAvgCars = annualCars / 12;

    const monthlyRevenue = monthlyAvgCars * price;
    const monthlyVariable = monthlyAvgCars * VAR_PER_CAR;
    const monthlyOpex = fixed + monthlyVariable;
    const monthlyEbitda = monthlyRevenue - monthlyOpex;
    const annualEbitda = monthlyEbitda * 12;

    const payback = annualEbitda > 0 ? INVESTMENT / annualEbitda : Infinity;
    const total10 = annualEbitda * 10 - INVESTMENT;
    const irr = INVESTMENT > 0 ? (annualEbitda / INVESTMENT) * 100 : 0;

    // Text updates
    document.getElementById('feasWd').textContent = wd;
    document.getElementById('feasWe').textContent = we;
    document.getElementById('feasSeason').textContent = seasonPct;
    document.getElementById('feasPrice').textContent = price;
    document.getElementById('feasPrice2').textContent = price;
    document.getElementById('feasFixed').textContent = fixed.toLocaleString();
    document.getElementById('feasFixed2').textContent = fixed.toLocaleString();
    document.getElementById('feasVarMonth').textContent = Math.round(monthlyVariable).toLocaleString();
    document.getElementById('feasCarsMonth').textContent = Math.round(monthlyAvgCars).toLocaleString();

    document.getElementById('feasRevenue').textContent = fmt(monthlyRevenue);
    document.getElementById('feasOpex').textContent = fmt(monthlyOpex);
    document.getElementById('feasEbitda').textContent = fmt(Math.max(0, monthlyEbitda));
    document.getElementById('feasPayback').textContent = isFinite(payback) && payback > 0
      ? '~' + payback.toFixed(1).replace(/\.0$/, '') + ' ปี'
      : '—';
    document.getElementById('feasTotal10').textContent = fmtM(total10);
    document.getElementById('feasIrr').textContent = '~' + Math.round(Math.max(0, irr)) + '%';

    // Slider fill visual
    [wdIn, weIn, seasonIn, priceIn, fixedIn].forEach(el => {
      const pct = ((el.value - el.min) / (el.max - el.min)) * 100;
      el.style.setProperty('--v', pct + '%');
    });

    renderWeekBars(wd, we);
    renderYearBars(monthlyAvgCars, season);
    renderCashFlow(monthlyEbitda);
  }

  function makeEl(tag, attrs) {
    const el = document.createElementNS(SVG_NS, tag);
    Object.keys(attrs).forEach(k => el.setAttribute(k, attrs[k]));
    return el;
  }

  // 7 bars: Mon-Sun
  function renderWeekBars(wd, we) {
    const svg = document.getElementById('feasBarsWeek');
    if (!svg) return;
    svg.innerHTML = '';
    const values = [wd, wd, wd, wd, wd, we, we];
    const max = Math.max(...values) * 1.15;
    const barW = (BARS_W - BARS_PAD * 8) / 7;

    values.forEach((v, i) => {
      const x = BARS_PAD + i * (barW + BARS_PAD);
      const h = max > 0 ? (v / max) * (BARS_H - 30) : 0;
      const y = BARS_H - h - 20;
      const isWeekend = i >= 5;

      svg.appendChild(makeEl('rect', {
        x, y, width: barW, height: h, rx: 4,
        fill: isWeekend ? '#F64919' : '#FEE7DF'
      }));
      const label = makeEl('text', {
        x: x + barW / 2, y: y - 4,
        'text-anchor': 'middle',
        'font-size': 10, 'font-weight': 700,
        fill: isWeekend ? '#D73C10' : '#1C1A1A'
      });
      label.textContent = v;
      svg.appendChild(label);
    });
  }

  // 12 bars: Jan-Dec with seasonal cosine wave (peak at March = hot/dry season)
  function renderYearBars(monthlyAvg, seasonSwing) {
    const svg = document.getElementById('feasBarsYear');
    if (!svg) return;
    svg.innerHTML = '';
    const months = [];
    for (let m = 0; m < 12; m++) {
      const phase = (m - 2) / 12 * 2 * Math.PI;
      months.push(monthlyAvg * (1 + seasonSwing * Math.cos(phase)));
    }
    const max = Math.max(...months, monthlyAvg) * 1.15;
    const barW = (BARS_W - BARS_PAD * 13) / 12;

    months.forEach((v, i) => {
      const x = BARS_PAD + i * (barW + BARS_PAD);
      const h = max > 0 ? (v / max) * (BARS_H - 20) : 0;
      const y = BARS_H - h - 10;
      const diff = v - monthlyAvg;
      const fill = Math.abs(diff) < monthlyAvg * 0.02
        ? '#FEE7DF' : diff > 0 ? '#F64919' : '#D4CCC6';
      svg.appendChild(makeEl('rect', { x, y, width: barW, height: h, rx: 3, fill }));
    });

    // Dashed average line
    const avgY = BARS_H - 10 - (monthlyAvg / max) * (BARS_H - 20);
    svg.appendChild(makeEl('line', {
      x1: 0, y1: avgY, x2: BARS_W, y2: avgY,
      stroke: '#1C1A1A', 'stroke-width': 1,
      'stroke-dasharray': '3 3', opacity: 0.4
    }));
    const avgLabel = makeEl('text', {
      x: BARS_W - 4, y: avgY - 3,
      'text-anchor': 'end', 'font-size': 9, fill: '#7A7370'
    });
    avgLabel.textContent = 'เฉลี่ย';
    svg.appendChild(avgLabel);
  }

  // Cumulative cash flow 10 years
  function renderCashFlow(monthlyEbitda) {
    const months = 120;
    const dataPts = [-INVESTMENT];
    let cum = -INVESTMENT;
    for (let m = 1; m <= months; m++) {
      cum += monthlyEbitda;
      dataPts.push(cum);
    }
    const maxAbs = Math.max(...dataPts.map(Math.abs), 1);
    const upRange = CHART_ZERO - CHART_TOP;
    const downRange = CHART_BOTTOM - CHART_ZERO;

    const pts = dataPts.map((v, i) => {
      const x = (i / months) * CHART_W;
      const y = CHART_ZERO - (v >= 0 ? v / maxAbs * upRange : v / maxAbs * downRange);
      return x.toFixed(1) + ',' + y.toFixed(1);
    }).join(' ');

    const line = document.getElementById('feasChartLine');
    const fill = document.getElementById('feasChartFill');
    const dot = document.getElementById('feasChartPayback');
    const label = document.getElementById('feasChartPaybackLabel');
    if (line) line.setAttribute('points', pts);
    if (fill) fill.setAttribute('points', '0,' + CHART_ZERO + ' ' + pts + ' ' + CHART_W + ',' + CHART_ZERO);

    const paybackYr = monthlyEbitda > 0 ? INVESTMENT / (monthlyEbitda * 12) : Infinity;
    if (isFinite(paybackYr) && paybackYr <= 10 && dot && label) {
      const pbMonth = paybackYr * 12;
      const pbX = (pbMonth / months) * CHART_W;
      dot.setAttribute('cx', pbX);
      dot.setAttribute('cy', CHART_ZERO);
      dot.style.display = '';
      label.setAttribute('x', pbX);
      label.setAttribute('y', CHART_ZERO);
      label.textContent = 'คืนทุน ~' + paybackYr.toFixed(1).replace(/\.0$/, '') + ' ปี';
      label.style.display = '';
    } else if (dot && label) {
      dot.style.display = 'none';
      label.style.display = 'none';
    }
  }

  [wdIn, weIn, seasonIn, priceIn, fixedIn].forEach(el => {
    el.addEventListener('input', render);
  });
  render();
})();

/* =============================================================
   Traffic Estimator form (secret #2)
   Submits to the same AB Gateway endpoint as the contact form.
   ============================================================= */
(function () {
  const form = document.getElementById('trafficForm');
  if (!form) return;

  const cfg = (window.TRX_CONFIG || {});
  const btn = form.querySelector('button[type="submit"]');
  const okMsg = form.querySelector('.traffic__thanks');
  const errMsg = form.querySelector('.traffic__error');

  const show = el => { if (el) el.hidden = false; };
  const hide = el => { if (el) el.hidden = true; };

  async function submitTraffic() {
    const data = new FormData(form);
    const fields = {};
    const contact = (data.get('contact') || '').toString().trim();
    const mapsUrl = (data.get('mapsUrl') || '').toString().trim();
    const lat = (data.get('lat') || '').toString().trim();
    const lng = (data.get('lng') || '').toString().trim();
    const placeType = (data.get('placeType') || '').toString().trim();
    const details = (data.get('details') || '').toString().trim();

    // Split contact into name + phone (best-effort)
    const phoneMatch = contact.match(/[\d\-\s()]{7,}/);
    const phone = phoneMatch ? phoneMatch[0].trim() : contact;
    const name = phoneMatch ? contact.replace(phoneMatch[0], '').trim() : contact;

    if (name) fields['ชื่อ-นามสกุล'] = name;
    if (phone) fields['โทรศัพท์'] = phone;

    // Pack location: prefer URL, else coord pair
    let loc = mapsUrl;
    if (!loc && (lat || lng)) loc = 'lat=' + lat + ', lng=' + lng;
    if (loc) fields['Location (Google Maps)'] = loc;
    if (placeType) fields['ประเภททำเล'] = placeType;
    if (details) fields['ข้อความ'] = details;

    const payload = {
      site: cfg.SITE || window.location.hostname.replace(/^www\./, ''),
      page: window.location.pathname || '/',
      form: 'traffic-estimator',
      fields: fields,
      submittedAt: new Date().toISOString()
    };

    if (btn) btn.disabled = true;
    try {
      if (cfg.LEADS_ENDPOINT) {
        const res = await fetch(cfg.LEADS_ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        if (!res.ok) throw new Error('HTTP ' + res.status);
      }
      show(okMsg);
      form.reset();
    } catch (err) {
      show(errMsg);
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    hide(okMsg); hide(errMsg);
    if (!form.reportValidity()) return;
    submitTraffic();
  });
})();
