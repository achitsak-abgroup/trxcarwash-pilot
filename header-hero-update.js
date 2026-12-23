/* T-REX — Header & Hero only. Load once, after existing scripts.
   Does not replace index.html, css/styles.css, or js/main.js. */
(() => {
  'use strict';
  const script = document.currentScript;
  if (!script || !script.src) return;
  const root = new URL('../', script.src);
  const asset = (path) => new URL(path, root).href;
  const install = () => {
    const nav = document.querySelector('#nav.nav');
    const hero = document.querySelector('main > .hero') || document.querySelector('.hero');
    const logo = nav?.querySelector('.nav__logo img');
    const cta = nav?.querySelector('.nav__cta');
    const photo = hero?.querySelector('.hero__card img');
    if (!(nav && hero && logo && cta && photo)) {
      console.warn('T-REX Header/Hero update: existing header or hero markup not found.');
      return;
    }
    if (document.getElementById('trex-header-hero-update')) return;

    const style = document.createElement('style');
    style.id = 'trex-header-hero-update';
    style.textContent = `
/* Only Header + Hero; keep original CI, navigation behaviour and 80px header. */
#nav.trex-header-v2 .nav__inner {
  height: 80px;
  gap: clamp(12px, 2vw, 24px);
}
#nav.trex-header-v2 .nav__logo { flex: 0 0 auto; }
#nav.trex-header-v2 .nav__logo img {
  width: clamp(125px, 12vw, 160px);
  height: auto;
  max-width: 100%;
  object-fit: contain;
}
#nav.trex-header-v2 .nav__menu { gap: clamp(12px, 1.7vw, 28px); }
#nav.trex-header-v2 .nav__menu a { font-size: clamp(14px, 1.1vw, 15px); white-space: nowrap; }
#nav.trex-header-v2 .nav__cta {
  flex: 0 0 auto; margin-left: 0; font-size: 14px; padding: 13px 20px;
}
.hero.trex-hero-v2 {
  padding-block: clamp(56px, 5vw, 86px) clamp(64px, 6vw, 110px);
}
.hero.trex-hero-v2 .hero__inner {
  grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr);
  gap: clamp(24px, 4vw, 56px); align-items: center;
}
.hero.trex-hero-v2 .hero__copy,
.hero.trex-hero-v2 .hero__visual { min-width: 0; }
.hero.trex-hero-v2 .hero__title { font-size: clamp(36px, 4.35vw, 62px); }
.hero.trex-hero-v2 .hero__kicker { letter-spacing: clamp(2px, .35vw, 5px); }
.hero.trex-hero-v2 .hero__price-big { font-size: clamp(56px, 6vw, 82px); }
.hero.trex-hero-v2 .hero__price-tag { gap: 10px 14px; margin-block: 24px 18px; }
.hero.trex-hero-v2 .hero__lead { font-size: clamp(15px, 1.3vw, 17px); }
.hero.trex-hero-v2 .hero__cta { gap: 12px; margin-bottom: 32px; }
.hero.trex-hero-v2 .hero__cta .btn { padding: 15px 24px; }
.hero.trex-hero-v2 .hero__stats { display: flex; flex-wrap: wrap; gap: clamp(13px, 2vw, 28px); }
.hero.trex-hero-v2 .hero__stats li { padding-right: clamp(13px, 2vw, 28px); }
.hero.trex-hero-v2 .hero__stats li:last-child { padding-right: 0; }
.hero.trex-hero-v2 .hero__stats strong { font-size: clamp(26px, 2.6vw, 34px); }
.hero.trex-hero-v2 .hero__visual { width: 100%; max-width: none; margin: 0; order: 0; }
.hero.trex-hero-v2 .hero__card {
  padding: clamp(9px, 1.15vw, 16px);
  border-radius: clamp(20px, 2.6vw, 34px);
}
.hero.trex-hero-v2 .hero__card img {
  display: block; width: 100%; height: auto;
  aspect-ratio: 4 / 3; object-fit: contain;
  border-radius: clamp(12px, 1.8vw, 22px);
}
.hero.trex-hero-v2 .hero__badge {
  right: -5px; top: -12px; padding: 10px 14px;
  transform: rotate(4deg);
}
.hero.trex-hero-v2 .hero__badge strong { font-size: clamp(17px, 2vw, 22px); }
/* Use existing hamburger menu logic at the width where the desktop links
   would begin to crowd. Preserve menu top offset for existing sections. */
@media (max-width: 940px) {
  #nav.trex-header-v2 .nav__menu {
    display: none; position: absolute; top: 80px; left: 0; right: 0;
    background: var(--paper, #fff); border-bottom: 1px solid var(--line, #eee);
    flex-direction: column; gap: 0; padding: 12px 24px 20px;
    box-shadow: 0 16px 30px rgba(0,0,0,.08);
  }
  #nav.trex-header-v2.nav--open .nav__menu { display: flex; }
  #nav.trex-header-v2 .nav__menu a { padding: 12px 0; border-bottom: 1px solid var(--line, #eee); }
  #nav.trex-header-v2 .nav__menu a:last-child { border-bottom: 0; }
  #nav.trex-header-v2 .nav__menu a::after { display: none; }
  #nav.trex-header-v2 .nav__cta { display: inline-flex; margin-left: auto; }
  #nav.trex-header-v2 .nav__toggle { display: inline-flex; flex: 0 0 40px; }
}
@media (max-width: 940px) {
  .hero.trex-hero-v2 .hero__inner {
    grid-template-columns: minmax(0, 1fr);
    gap: clamp(25px, 4vw, 40px);
    max-width: 650px;
  }
  .hero.trex-hero-v2 .hero__visual { order: -1; max-width: 620px; margin-inline: auto; }
  .hero.trex-hero-v2 .hero__title { font-size: clamp(33px, 6vw, 53px); }
  .hero.trex-hero-v2 .hero__price-big { font-size: clamp(52px, 9vw, 76px); }
}
@media (max-width: 520px) {
  #nav.trex-header-v2 .nav__inner { gap: 8px; }
  #nav.trex-header-v2 .nav__logo img { width: clamp(108px, 27vw, 135px); }
  #nav.trex-header-v2 .nav__cta { font-size: 12px; padding: 9px 12px; }
  #nav.trex-header-v2 .nav__toggle { flex-basis: 36px; width: 36px; }
  .hero.trex-hero-v2 { padding-top: 32px; padding-bottom: 55px; }
  .hero.trex-hero-v2 .hero__title { font-size: clamp(29px, 7.7vw, 38px); margin: 19px 0 15px; }
  .hero.trex-hero-v2 .hero__kicker { font-size: 10px; letter-spacing: 2px; }
  .hero.trex-hero-v2 .hero__price-tag { margin-block: 20px 14px; }
  .hero.trex-hero-v2 .hero__cta { margin-bottom: 27px; gap: 9px; }
  .hero.trex-hero-v2 .hero__cta .btn { font-size: 14px; padding: 13px 15px; }
  .hero.trex-hero-v2 .hero__badge { top: -8px; right: -4px; padding: 7px 10px; }
  .hero.trex-hero-v2 .hero__badge .hand { font-size: 12px; }
  .hero.trex-hero-v2 .hero__badge small { font-size: 9px; letter-spacing: .5px; }
  .hero.trex-hero-v2 .hero__stats span { font-size: 11px; }
}
@media (max-width: 350px) {
  #nav.trex-header-v2 .nav__logo img { width: 100px; }
  #nav.trex-header-v2 .nav__cta { padding-inline: 8px; font-size: 11px; }
}
    `;
    document.head.append(style);
    nav.classList.add('trex-header-v2');
    hero.classList.add('trex-hero-v2');

    // Retain the original anchor target, navigation text, and menu behaviour.
    cta.textContent = 'ปรึกษาการลงทุน';
    cta.setAttribute('aria-label', 'ปรึกษาการลงทุนกับ T-REX');

    // Preload assets and switch only after successfully loading. If an upload
    // path is incorrect, the original image remains rather than a broken image.
    function swap(img, path, width, height, alt) {
      const url = asset(path);
      const probe = new Image();
      probe.onload = () => {
        img.removeAttribute('srcset');
        img.removeAttribute('sizes');
        img.width = width;
        img.height = height;
        img.alt = alt;
        img.src = url;
      };
      probe.onerror = () => console.warn('T-REX Header/Hero update: missing image', path);
      probe.src = url;
    }
    swap(logo, 'images/logo-trex-nav.webp', 600, 209, 'T-REX 24HR Car Wash');
    swap(photo, 'images/trex-hero-family.webp', 1448, 1086, 'ภาพจำลองครอบครัวใช้บริการเครื่องล้างรถอัตโนมัติ T-REX TX535');
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', install, { once: true });
  } else {
    install();
  }
})();
