// T-REX Car Wash — small UI helpers

(function () {
  const nav = document.getElementById('nav');
  const toggle = nav && nav.querySelector('.nav__toggle');
  const menu = nav && nav.querySelector('.nav__menu');

  if (toggle && menu) {
    toggle.addEventListener('click', function () {
      const open = nav.classList.toggle('nav--open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    menu.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () {
        nav.classList.remove('nav--open');
        toggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // close FAQ siblings when one is opened (accordion feel)
  document.querySelectorAll('.faq__item').forEach(function (item) {
    item.addEventListener('toggle', function () {
      if (!item.open) return;
      document.querySelectorAll('.faq__item').forEach(function (o) {
        if (o !== item) o.open = false;
      });
    });
  });

  // highlight current section link
  const links = document.querySelectorAll('.nav__menu a[href^="#"]');
  const sections = Array.from(links).map(function (a) {
    const id = a.getAttribute('href').slice(1);
    return { link: a, el: document.getElementById(id) };
  }).filter(function (x) { return x.el; });

  function onScroll() {
    const y = window.scrollY + 120;
    let active = sections[0];
    for (const s of sections) {
      if (s.el.offsetTop <= y) active = s;
    }
    sections.forEach(function (s) {
      s.link.style.color = (s === active) ? 'var(--orange)' : '';
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Hide nav on scroll down, show on scroll up
  var lastNavY = window.scrollY;
  function onNavScroll() {
    var y = window.scrollY;
    var dy = y - lastNavY;
    if (Math.abs(dy) < 6) return;        // ignore tiny jitter
    if (y < 80) {
      nav.classList.remove('nav--hidden'); // always show near top
    } else if (dy > 0) {
      nav.classList.add('nav--hidden');    // scrolling down -> hide
    } else {
      nav.classList.remove('nav--hidden'); // scrolling up -> show
    }
    lastNavY = y;
  }
  window.addEventListener('scroll', onNavScroll, { passive: true });

  // ---- Contact form: POST to AB Gateway Web Service lead intake ----
  // API spec: see docs/web-service-api.md in ABBlueLane/AB_Gateway
  const form = document.getElementById('leadForm');
  if (form) {
    const cfg = (window.TRX_CONFIG || {});
    const btn = form.querySelector('button[type="submit"]');
    const btnLabel = btn && btn.querySelector('.btn__label');
    const okMsg = form.querySelector('.cta__thanks');
    const errMsg = form.querySelector('.cta__error');

    // Label keys in the payload. Must satisfy Gateway LeadFieldMapper regexes:
    //   name → /ชื่อ|name/i   · phone → /โทร|phone|tel/i   · email → /mail/i   · line_id → /line/i
    // The HTML <label> text users see is unrelated — only these strings matter for column mapping.
    const FIELD_LABELS = {
      name: 'ชื่อ-นามสกุล',
      email: 'E-mail',
      phone: 'โทรศัพท์',
      location: 'Location (Google Maps)',
      topic: 'เรื่องที่สนใจ',
      message: 'ข้อความ'
    };

    function buildPayload() {
      const data = new FormData(form);
      const fields = {};
      Object.keys(FIELD_LABELS).forEach(function (k) {
        const v = (data.get(k) || '').toString().trim();
        if (v) fields[FIELD_LABELS[k]] = v;
      });
      // reCAPTCHA token lives outside FormData — read from the global when present
      const recaptchaToken =
        (typeof grecaptcha !== 'undefined' && grecaptcha.getResponse)
          ? grecaptcha.getResponse() : '';
      return {
        site: cfg.SITE || location.hostname.replace(/^www\./, ''),
        page: location.pathname || '/',
        form: form.dataset.formId || 'contact-form',
        fields: fields,
        hp: (data.get('hp') || '').toString(),
        recaptchaToken: recaptchaToken,
        submittedAt: new Date().toISOString()
      };
    }

    function buildMailto(payload) {
      const to = cfg.FALLBACK_EMAIL || '';
      const subject = 'สอบถาม T-REX Car Wash — ' + (payload.fields['เรื่องที่สนใจ'] || '');
      const lines = Object.entries(payload.fields).map(function (kv) {
        return kv[0] + ': ' + kv[1];
      });
      const body = lines.join('\n');
      return 'mailto:' + encodeURIComponent(to) +
             '?subject=' + encodeURIComponent(subject) +
             '&body=' + encodeURIComponent(body);
    }

    function show(el) { if (el) el.hidden = false; }
    function hide(el) { if (el) el.hidden = true; }

    const captchaErr = form.querySelector('.cta__captcha-err');

    async function actuallySubmit() {
      const payload = buildPayload();
      const endpoint = cfg.LEADS_ENDPOINT;

      // If endpoint isn't configured yet, go straight to mailto fallback
      // so the site still works before the Gateway integration is wired.
      if (!endpoint) {
        window.location.href = buildMailto(payload);
        return;
      }

      if (btn) btn.disabled = true;
      if (btnLabel) btnLabel.textContent = 'กำลังส่ง...';

      try {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        if (res.ok) {
          show(okMsg);
          form.reset();
          if (typeof grecaptcha !== 'undefined' && grecaptcha.reset) grecaptcha.reset();
        } else {
          throw new Error('HTTP ' + res.status);
        }
      } catch (err) {
        show(errMsg);
        // Give the user ~1.5s to read, then open their mail client
        setTimeout(function () { window.location.href = buildMailto(payload); }, 1500);
      } finally {
        if (btn) btn.disabled = false;
        if (btnLabel) btnLabel.textContent = 'ส่งข้อความ';
      }
    }

    // Google calls this after an invisible reCAPTCHA passes. It's attached on
    // window so the Google script (which loaded before main.js) can find it.
    window.trxOnRecaptchaOk = function () {
      hide(captchaErr);
      actuallySubmit();
    };

    // Google Maps link is required except when the topic is "อื่นๆ"
    const topicEl = document.getElementById('leadTopic');
    const locEl = document.getElementById('leadLocation');
    const locLabel = document.getElementById('leadLocationLabel');
    function syncLocationRequired() {
      if (!topicEl || !locEl) return;
      const optional = topicEl.value === 'อื่นๆ';
      locEl.required = !optional;
      if (locLabel) locLabel.classList.toggle('cta__req', !optional);
      if (locLabel) locLabel.firstChild && (
        locLabel.textContent = optional
          ? 'ลิงก์ Google Maps ของที่ตั้ง (ไม่บังคับ)'
          : 'ลิงก์ Google Maps ของที่ตั้ง'
      );
    }
    if (topicEl) {
      topicEl.addEventListener('change', syncLocationRequired);
      syncLocationRequired();
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      hide(okMsg); hide(errMsg); hide(captchaErr);

      if (!form.reportValidity()) return;

      // Trigger invisible reCAPTCHA; the data-callback fires actuallySubmit.
      // If the script hasn't loaded (dev / offline), submit without a token
      // so the form still works — gateway-side verify will no-op.
      if (typeof grecaptcha !== 'undefined' && grecaptcha.execute) {
        try { grecaptcha.execute(); }
        catch (err) { show(captchaErr); }
      } else {
        actuallySubmit();
      }
    });
  }
})();

/* ---- Why T-REX: pinned horizontal scroll ---- */
(function () {
  const track = document.querySelector('[data-why-track]');
  const row   = document.querySelector('[data-why-row]');
  const fill  = document.querySelector('[data-why-progress]');
  const stepNum  = document.querySelector('[data-why-step-num]');
  const stepName = document.querySelector('[data-why-step-name]');
  if (!track || !row) return;

  // Only phones fall back to native horizontal swipe. iPad and anything
  // wider keeps the pinned pattern — touch scroll drives the transform
  // via the plain 'scroll' event the same way mouse wheel does.
  const mql = window.matchMedia('(max-width: 640px)');
  if (mql.matches) return;

  const names = ['AB Group Ecosystem','Scan-Pay-Wash','TP+ Wallet','T-REX Point','T-REX Eye'];
  const nums  = ['01','02','03','04','05'];

  function run() {
    const rect = track.getBoundingClientRect();
    const vh = window.innerHeight || document.documentElement.clientHeight;
    const total = track.offsetHeight - vh;
    const scrolled = Math.max(0, Math.min(total, -rect.top));
    const progress = total > 0 ? scrolled / total : 0;

    // clientWidth excludes the vertical scrollbar, so the last card stops
    // at the content edge instead of behind the scrollbar gutter.
    // scrollWidth skips padding-right when flex children overflow (Chrome
    // behaviour), so add it back — otherwise the last card hugs the viewport
    // edge instead of matching the gutter on the left.
    const stageW = document.documentElement.clientWidth || window.innerWidth;
    const padR = parseFloat(getComputedStyle(row).paddingRight) || 0;
    const maxTranslate = Math.max(0, row.scrollWidth + padR - stageW);
    row.style.transform = 'translate3d(' + (-maxTranslate * progress) + 'px, 0, 0)';

    if (fill) fill.style.width = (progress * 100) + '%';
    const idx = Math.min(4, Math.round(progress * 4));
    if (stepNum)  stepNum.textContent  = nums[idx];
    if (stepName) stepName.textContent = names[idx];
  }
  const onScroll = function () { requestAnimationFrame(run); };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  run();
})();

/* ---- ROI calculator ---- */
(function(){
  const carsIn = document.getElementById('roiCars');
  const priceIn = document.getElementById('roiPrice');
  if (!carsIn || !priceIn) return;

  const INVESTMENT = 1790000;   // 1.69M station + 100K marketing (promo)
  const OPEX = 32500;           // monthly operating expenses (incl. TSI 3,500)
  const DAYS = 30;

  function fmt(n){ return '฿' + Math.round(n).toLocaleString(); }
  function yrs(n){
    if (!isFinite(n) || n <= 0) return '—';
    const y = n / 12;
    return '~' + y.toFixed(1).replace(/\.0$/, '') + ' ปี';
  }

  const CARS_DEFAULT = carsIn.value;
  const PRICE_DEFAULT = priceIn.value;
  const cph = n => (n / 24).toFixed(1).replace(/\.0$/, '');

  function render(){
    const cars = +carsIn.value;
    const price = +priceIn.value;
    const revenue = cars * price * DAYS;
    const ebitda = Math.max(0, revenue - OPEX);
    const payback = ebitda > 0 ? INVESTMENT / ebitda : Infinity;

    document.getElementById('roiCarsOut').textContent = cars;
    document.getElementById('roiPriceOut').textContent = price;
    document.getElementById('roiCars2').textContent = cars;
    document.getElementById('roiPrice2').textContent = price;
    document.getElementById('roiRevenue').textContent = fmt(revenue);
    document.getElementById('roiEbitda').textContent = fmt(ebitda);
    document.getElementById('roiPayback').textContent = yrs(payback);
    const cphEl = document.getElementById('roiCarsPerHour');
    if (cphEl) cphEl.textContent = cph(cars);

    // paint slider fill
    [carsIn, priceIn].forEach(el => {
      const pct = ((el.value - el.min) / (el.max - el.min)) * 100;
      el.style.setProperty('--v', pct + '%');
    });
  }
  carsIn.addEventListener('input', render);
  priceIn.addEventListener('input', render);

  const resetBtn = document.getElementById('roiReset');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      carsIn.value = CARS_DEFAULT;
      priceIn.value = PRICE_DEFAULT;
      render();
    });
  }
  render();
})();
