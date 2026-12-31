/* Listener registry and generation counter. They let a page be swapped in place (soft navigation) so full screen survives page changes. */
if (!window.__reg) {
  window.__reg = []; window.__gen = 0;
  const addW = window.addEventListener.bind(window);
  [window, document].forEach(t => { const o = t.addEventListener; t.addEventListener = function (a, b, c) { window.__reg.push([t, a, b, c]); return o.call(this, a, b, c); }; });
  addW('popstate', () => { if (window.__soft) window.__soft(location.href, false); });
}
if (!window.__srcUrl && document.currentScript) window.__srcUrl = document.currentScript.src;
const GEN = ++window.__gen;
/* =========================================================
   EDIT THIS BLOCK FIRST: your name, links and pages.
   Every page reads from here, so you change things once.
   ========================================================= */
/* @stamp: site data (menu, social links) counts for the Last Updated time of every page */
const SITE = {
  name: 'Anandu P.',
  initials: 'AP',
  tagline: 'PhD scholar, CoEDMM, IIT Roorkee',
  email: 'anandupiiserk@gmail.com',
  cc: 'anandu_p@dm.iitr.ac.in',   /* every Email button writes to the personal address with the IIT Roorkee address in copy */
  /* Contact form. Leave endpoint empty to open the visitor's email app instead. Formspree: https://formspree.io/f/xxxxxxxx . Web3Forms: https://api.web3forms.com/submit and put the public access key in formKey. */
  formEndpoint: 'https://formspree.io/f/mdeeoqdz', formKey: '',
  /* Google Apps Script web app (OTP, appointments, newsletter). Keep in step with APPT_ENDPOINT in tools/build_pages.py. */
  endpoint: 'https://script.google.com/macros/s/AKfycbx4ftUvQ0G2ctvXvvkhwiodbX87pfrSjky8RF_oZxzTygKLmODBvLh-PF8OyzW5EcTk/exec',
  /* Gallery switch. false = the gallery page shows a short notice and no photo is fetched anywhere on the site (also stops the quiet background preload). */
  galleryOn: true,
  /* Quiet background download of all gallery photos while browsing other pages. Off to keep every page light; the gallery page itself still loads its photos. */
  galleryPreload: false,
  /* Photo watermark (small faint copyright text in the bottom-right corner of every gallery and workshop photo, also in the enlarged view). The profile picture on the About page never carries it. false = removed everywhere, the photo files are untouched. */
  watermark: true,
  watermarkText: '\u00a9 Anandu Prabhakaran',
  /* Lite mode (matches LITE and LIVE_PAGES in tools/build_pages.py): only some pages are live, so the menu lists just those. */
  lite: true,
  nav: [
    { id: 'home',         href: 'home.html',         label: 'Home',         desc: 'Overview and research focus.' },
    { id: 'about',        href: 'about.html',        label: 'About me',     desc: 'Position, education and research interests.' },
    { id: 'research',     href: 'research.html',     label: 'Research',     desc: 'PhD thesis, MSc thesis and internships.' },
    { id: 'publications', href: 'publications.html', label: 'Publications', desc: 'Journal articles and conference presentations.' },
    { id: 'workshops',    href: 'workshops.html',    label: 'Workshops',    desc: 'Workshops and lectures handled, by year.' },
    { id: 'gallery',      href: 'gallery.html',      label: 'Gallery',      desc: 'Conferences, workshops, fieldwork and journeys.' },
    { id: 'contact',      href: 'contact.html',      label: 'Contact',      desc: 'Email and profiles on other platforms.' }
  ],
  socials: [
    { label: 'LinkedIn', brand: '#0a66c2',       icon: 'linkedin',     url: 'https://www.linkedin.com/in/anandu-iitr/' },
    { label: 'Google Scholar', brand: '#4285f4', icon: 'scholar',      url: 'https://scholar.google.com/citations?user=0PK5HxYAAAAJ&hl=en' },
    { label: 'ResearchGate', brand: '#00bfae',   icon: 'researchgate', url: 'https://www.researchgate.net/profile/Anandu-Prabhakar' },
    { label: 'ORCID', brand: '#a6ce39',          icon: 'orcid',        url: 'https://orcid.org/0000-0001-6621-2522' },
    { label: 'X', brand: '#000000',              icon: 'x',            url: 'https://twitter.com/anandup10' },
    { label: 'Blogger', brand: '#ff5722',        icon: 'blogger',      url: 'https://www.blogger.com/profile/03363089627354540732' },
    { label: 'Email', brand: '#d9902a',          icon: 'mail',         url: 'mailto:anandupiiserk@gmail.com?cc=anandu_p@dm.iitr.ac.in' }
  ]
};
if (SITE.lite) SITE.nav = SITE.nav.filter(n => ['home', 'about', 'research', 'publications', 'workshops', 'contact', 'gallery'].includes(n.id));   /* keep in step with LIVE_PAGES in tools/build_pages.py */
/* @endstamp */


(function () {
'use strict';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
const $ = (s, r = document) => r.querySelector(s);
/* a different header photo on each page (Contact keeps an older photo until a new one is added) */
const AVATARS = { home: 'img/avatar.jpg', about: 'img/avatar-ncmrwf-2.jpg', research: 'img/avatar-research.jpg', publications: 'img/avatar-publications.jpg', workshops: 'img/avatar-workshops.jpg', gallery: 'img/avatar-gallery.jpg', contact: 'img/avatar.jpg' };
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const rand = (a, b) => a + Math.random() * (b - a);
const page = document.body.dataset.page || 'home';
const root = document.documentElement;
const LS = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
const LANGS = [{ c: 'en', n: 'English', s: 'EN' }, { c: 'ml', n: '\u0d2e\u0d32\u0d2f\u0d3e\u0d33\u0d02', s: 'ML' }, { c: 'fr', n: 'Fran\u00e7ais', s: 'FR' }, { c: 'de', n: 'Deutsch', s: 'DE' }, { c: 'ja', n: '\u65e5\u672c\u8a9e', s: 'JA' }, { c: 'pt', n: 'Portugu\u00eas', s: 'PT' }];
let LANG = 'en'; const DICT = window.I18N || {};
const norm = s => String(s).replace(/\s+/g, ' ').trim();
const KEEP = /^(Blogger|Anandu Prabhakaran|\S+@\S+|anandu|\.fire|LAT|LON|FWI|[a-z.]+\.(com|net|org)|Anandu P|Anandu P\.|PMRF|anandu\.fire|GitHub|LinkedIn|ORCID|ResearchGate|Google Scholar|X|WRF-SFIRE|CMIP6|CoEDMM, IIT Roorkee|IIT Roorkee|CEFE-CNRS|DOI|you@example\.com)$/;
const tr = s => { if (LANG === 'en') return s; const d = DICT[LANG]; const v = d && d[norm(s)]; return v === undefined ? s : v; };
const ss = { get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} }, del(k) { try { sessionStorage.removeItem(k); } catch (e) {} } };

/* ---------- Icons ---------- */
const svg = (inner, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${inner}</svg>`;
const txt = t => svg(`<text x="12" y="16" text-anchor="middle" font-size="10.5" font-weight="700" font-family="Arial, sans-serif" fill="currentColor" stroke="none">${t}</text>`);
const ICONS = {
  blogger: txt('B'),
  github: svg('<path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22"/>'),
  linkedin: svg('<path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/><rect x="2" y="9" width="4" height="12"/><circle cx="4" cy="4" r="2"/>'),
  scholar: txt('GS'), researchgate: txt('RG'), orcid: txt('iD'),
  x: svg('<path d="M4 4l16 16M20 4L4 20"/>'),
  mail: svg('<path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/>'),
  globe: svg('<circle cx="12" cy="12" r="9.5"/><path d="M2.5 12h19"/><path d="M12 2.5c2.8 2.7 4.2 5.9 4.2 9.5s-1.4 6.8-4.2 9.5c-2.8-2.7-4.2-5.9-4.2-9.5S9.2 5.2 12 2.5z"/>'),
  fsin: svg('<polyline points="4 9 4 4 9 4"/><polyline points="20 9 20 4 15 4"/><polyline points="4 15 4 20 9 20"/><polyline points="20 15 20 20 15 20"/>'),
  fsout: svg('<polyline points="9 4 9 9 4 9"/><polyline points="15 4 15 9 20 9"/><polyline points="9 20 9 15 4 15"/><polyline points="15 20 15 15 20 15"/>'),
  copy: svg('<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>'),
  share: svg('<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>'),
  link: svg('<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>'),
  chat: svg('<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>'),
  arrow: svg('<line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>'),
  up: svg('<line x1="7" y1="17" x2="17" y2="7"/><polyline points="8 7 17 7 17 16"/>'),
  expand: svg('<polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/>'),
  swap: svg('<polyline points="8 6 3 12 8 18"/><polyline points="16 6 21 12 16 18"/>'),
  db: svg('<g class="dbp"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></g>'),
  gear: svg('<g class="gear"><circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="6.5"/>' + [0,45,90,135,180,225,270,315].map(a => `<line x1="12" y1="2" x2="12" y2="4.8" transform="rotate(${a} 12 12)"/>`).join('') + '</g>'),
  check: svg('<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>'),
  bell: svg('<g class="bell"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></g>')
};

/* ---------- Pointer (real cursor, themed, shape-coded) ---------- */
function cursorSvg(theme, kind) {
  const dark = theme === 'dark';
  const a = dark ? '#e8a33d' : '#1b4f9c', b = dark ? '#86a9c2' : '#4a6382';
  const fill = kind === 'ptr' ? b : a;
  const ring = kind === 'ptr' ? `<circle cx="6" cy="4" r="6" fill="none" stroke="${b}" stroke-width="1.5"/>` : '';
  const d = 'M6 4 L6 25 L11.5 20 L15.5 29 L19 27.5 L15 18.5 L22.5 18.5 Z';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">${ring}<path d="${d}" fill="none" stroke="rgba(0,0,0,.55)" stroke-width="3.6" stroke-linejoin="round"/><path d="${d}" fill="${fill}" stroke="#ffffff" stroke-width="1.4" stroke-linejoin="round"/></svg>`;
}
(function injectCursors() {
  const u = (t, k) => `url("data:image/svg+xml,${encodeURIComponent(cursorSvg(t, k))}") 6 4`;
  const css = ['dark', 'light'].map(t =>
    `html[data-theme="${t}"], html[data-theme="${t}"] body { cursor: ${u(t, 'arrow')}, auto; }
html[data-theme="${t}"] :is(a, button, summary, label, select, [role="button"], [data-cursor], input[type="range"], .fig, .gi) { cursor: ${u(t, 'ptr')}, pointer; }
html[data-theme="${t}"] :is(input[type="text"], input[type="email"], textarea) { cursor: text; }`).join('\n');
  const st = document.createElement('style'); st.textContent = css; document.head.append(st);
})();

/* ---------- Theme (sun and moon) ---------- */
const SUN_MOON = `<svg class="sm" viewBox="0 0 24 24" aria-hidden="true"><mask id="sm-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><rect width="24" height="24" fill="#fff"/><circle class="cut" cx="30" cy="2" r="6.5" fill="#000"/></mask><g mask="url(#sm-mask)"><circle class="core" cx="12" cy="12" r="5" fill="currentColor"/></g><g class="rays" stroke="currentColor" stroke-width="2" stroke-linecap="round">${[0,45,90,135,180,225,270,315].map(a => `<line x1="12" y1="1.5" x2="12" y2="3.8" transform="rotate(${a} 12 12)"/>`).join('')}</g></svg>`;
function applyTheme(t, persist) {
  root.dataset.theme = t;
  if (persist) { try { localStorage.setItem('theme', t); } catch (e) {} }
  const m = $('meta[name="theme-color"]'); if (m) m.content = t === 'dark' ? '#0c0a09' : '#f4f7fa';
  const b = $('#theme'); if (b) { const l = tr(t === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'); b.setAttribute('aria-label', l); b.title = l; }
  dispatchEvent(new Event('themechange'));
}
/* keep every open tab (and the blurred page behind /admin) on the same theme */
addEventListener('storage', e => { if (e.key === 'theme' && (e.newValue === 'dark' || e.newValue === 'light') && e.newValue !== root.dataset.theme) applyTheme(e.newValue, false); });

/* ---------- Toast ---------- */
let toastEl, toastTimer;
function toast(msg, ms) { toastEl.textContent = tr(msg); toastEl.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => toastEl.classList.remove('show'), ms || 2200); }

/* ---------- Shared chrome ---------- */
/* @stamp: header and footer */
function socialsHTML(noMail) {
  return SITE.socials.filter(s => !(noMail && s.icon === 'mail')).map(s => `<a class="soc" href="${s.url}" target="${s.url.startsWith('mailto') ? '_self' : '_blank'}" rel="noopener noreferrer" aria-label="${s.label}" data-label="${s.label}" style="--bc:${s.brand}">${ICONS[s.icon]}</a>`).join('');
}
function buildChrome() {
  const idx = SITE.nav.findIndex(n => n.id === page);
  const skip = document.createElement('a'); skip.className = 'skip'; skip.href = '#main'; skip.textContent = 'Skip to content'; document.body.prepend(skip);
  const header = document.createElement('header');
  header.className = 'nav'; header.id = 'nav';
  header.innerHTML = `
    <div class="idw"><a class="avatar" href="https://anandu-prabhakaran.pages.dev/about" aria-label="About ${SITE.name}"><img src="${AVATARS[page] || 'img/avatar.jpg'}" width="40" height="40" alt="" decoding="async"></a>
    <a class="brand" href="home.html" aria-label="${SITE.name}, home"><span class="prompt" aria-hidden="true"><i>$</i><span class="slot"><span class="tx"></span><b class="caret"></b></span></span></a></div>
    <nav class="menu" id="menu" aria-label="Main">${SITE.nav.map((n, i) => `<a href="${n.href}" style="--i:${i}" ${n.id === page ? 'aria-current="page"' : ''}><span class="t"><span>${n.label}</span><span aria-hidden="true">${n.label}</span></span></a>`).join('')}</nav>
    <div class="tools">
      <div class="share-wrap lang-wrap">
        <button class="icon-btn lang-btn" id="lang-btn" data-dyn aria-expanded="false" aria-haspopup="true">${ICONS.globe}<span id="lang-code">EN</span></button>
        <div class="share-menu lang-menu" id="lang-menu" role="menu">
          <p>Language</p>
          ${LANGS.map(l => `<button class="it" role="menuitemradio" data-lang="${l.c}" lang="${l.c}" aria-checked="${l.c === 'en'}" data-i18n-skip><span>${l.n}</span><span class="code">${l.s}</span></button>`).join('')}
          <button class="it" id="voice-pick" type="button" data-i18n-skip><span id="vp-l">Voice</span><span class="code" id="vp-n"></span></button>
        </div>
      </div>
      <button class="icon-btn fs-btn" id="fs-btn" data-dyn aria-pressed="false"><span class="i-enter">${ICONS.fsin}</span><span class="i-exit">${ICONS.fsout}</span></button>
      <div class="share-wrap">
        <button class="icon-btn" id="share-btn" aria-label="Share this page" aria-expanded="false" aria-haspopup="true">${ICONS.share}</button>
        <div class="share-menu" id="share-menu" role="menu">
          <p>Share this page</p>
          <button class="it" data-share="native" role="menuitem" hidden>${ICONS.share}<span>Share via device</span></button>
          <button class="it" data-share="copy" role="menuitem">${ICONS.link}<span>Copy link</span></button>
          <a class="it" data-share="x" target="_blank" rel="noopener" role="menuitem">${ICONS.x}<span>Post on X</span></a>
          <a class="it" data-share="linkedin" target="_blank" rel="noopener" role="menuitem">${ICONS.linkedin}<span>Share on LinkedIn</span></a>
          <a class="it" data-share="whatsapp" target="_blank" rel="noopener" role="menuitem">${ICONS.chat}<span>Send on WhatsApp</span></a>
          <a class="it" data-share="mail" role="menuitem">${ICONS.mail}<span>Send by email</span></a>
        </div>
      </div>
      <button class="icon-btn voice-btn" id="voice-btn" data-dyn aria-pressed="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3.4"/><path d="M3.2 20c.4-3.6 2.9-5.6 5.8-5.6s5.4 2 5.8 5.6"/><path class="w1" d="M16.4 6.6c1 .8 1.5 1.8 1.5 3s-.5 2.2-1.5 3"/><path class="w2" d="M19 4.4c1.7 1.5 2.6 3.4 2.6 5.2s-.9 3.7-2.6 5.2"/></svg></button>
      <button class="icon-btn theme-toggle" id="theme" data-dyn aria-label="Switch theme">${SUN_MOON}</button>
      <button class="burger" id="burger" data-dyn aria-label="Open menu" aria-expanded="false"><i></i><i></i><i></i></button>
    </div>`;
  document.body.insertBefore(header, $('main'));
  const prog = document.createElement('div'); prog.id = 'progress'; document.body.append(prog);
  const main = $('main'); if (main) main.id = 'main';

  if (page !== 'home' && idx >= 0) {
    const prev = SITE.nav[idx - 1], next = SITE.nav[idx + 1];
    const pg = document.createElement('nav'); pg.className = 'pager'; pg.setAttribute('aria-label', 'Page navigation');
    pg.innerHTML = (prev ? `<a class="prev" href="${prev.href}" data-cursor="Back"><small>Previous</small><b><span aria-hidden="true">&larr;</span> ${prev.label}</b></a>` : '') +
                   (next ? `<a class="next" href="${next.href}" data-cursor="Next"><small>Next</small><b>${next.label} <span aria-hidden="true">&rarr;</span></b></a>` : '');
    document.body.append(pg);
  }
  /* "Last Updated" comes from this page's own <meta name="last-updated" content="DD-Month-YYYY|hh:mm:ss"> written at build time, in IST. */
  function updatedText() {
    const m = document.querySelector('meta[name="last-updated"]'), v = m && m.content.split('|');
    return v && v.length === 2 ? 'Last Updated : ' + v[0] + ' | Time : ' + v[1] + ' (IST)' : '';
  }
  const foot = document.createElement('footer');
  foot.innerHTML = `<div class="copy"><div class="cpwrap"><div class="cp">&copy; <span id="yr">${new Date().getFullYear()}</span> <span class="nt">Anandu Prabhakaran.</span> <span>All rights reserved.</span></div><div class="upd" data-i18n-skip>${updatedText()}</div></div><div class="socwrap"><div class="socials" aria-label="Social media">${socialsHTML(true)}</div><a class="btn ghost maillnk" href="mailto:${SITE.email}?cc=${SITE.cc}" aria-label="Email Anandu Prabhakaran">${ICONS.mail}<span>Email</span></a><a class="btn ghost admlnk" data-i18n-skip href="admin"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="10" width="16" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>Admin login</a></div></div><p class="ainote">This website was partially developed and is maintained with the help of Claude, an AI assistant made by Anthropic.</p>`;
  document.body.append(foot);
  document.body.insertAdjacentHTML('beforeend', `
    <button id="totop" aria-label="Back to top"><svg viewBox="0 0 50 50"><circle class="bg" cx="25" cy="25" r="22"/><circle class="fg" id="totop-fg" cx="25" cy="25" r="22"/></svg>&uarr;</button>
    <div class="pt" id="pt" aria-hidden="true" translate="no"><div class="ptl"><span class="pd">$</span><span class="ptt"></span><span class="ptc"></span></div></div>
    <div class="toast" id="toast" role="status" aria-live="polite"></div>`);
  toastEl = $('#toast');
}
/* @endstamp */
buildChrome();
/* terminal-style header: type the name slowly, hold, backspace slowly, retype, loop */
(function typedBrand() {
  const tx = document.querySelector('.brand .tx'); if (!tx) return;
  const caret = document.querySelector('.brand .caret');
  const full = () => (window.matchMedia('(max-width: 400px)').matches ? 'Anandu.P' : 'Anandu.Prabhakaran');
  const html = t => t.replace('.', '<em>.</em>');
  /* Lock the slot to the width of the full name in the font actually in use, so typing and deleting can never move the menu. */
  const slot = document.querySelector('.brand .slot');
  function lockSlot() {
    if (!slot) return;
    const m = document.createElement('span'); m.className = 'tx'; m.setAttribute('aria-hidden', 'true');
    m.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;left:-9999px;top:0';
    m.textContent = full(); slot.appendChild(m);
    const w = m.getBoundingClientRect().width; m.remove();
    const cw = caret ? caret.getBoundingClientRect().width + (parseFloat(getComputedStyle(caret).marginInlineStart) || 0) : 0;
    slot.style.width = Math.ceil(w + cw + 1) + 'px';
  }
  lockSlot(); addEventListener('resize', lockSlot); if (document.fonts && document.fonts.ready) document.fonts.ready.then(lockSlot);
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { tx.innerHTML = html(full()); return; }
  let n = 0, dir = 1;
  const TYPE = 170, DEL = 140, HOLD = 3200, EMPTY = 900;
  function tick() {
    const t = full(); if (n > t.length) n = t.length;
    tx.innerHTML = html(t.slice(0, n));
    const busy = (dir === 1 && n < t.length) || (dir === -1 && n > 0);
    caret.classList.toggle('busy', busy);
    let wait;
    if (dir === 1) { if (n < t.length) { n++; wait = TYPE; } else { dir = -1; wait = HOLD; } }
    else { if (n > 0) { n--; wait = DEL; } else { dir = 1; wait = EMPTY; } }
    setTimeout(tick, wait);
  }
  tick();
})();

/* Content protection: no browser right-click menu (a small shortcut menu replaces it, see ctxMenu), text selection, copy, cut, select all or print. Form fields keep normal behaviour. The copy-link and share buttons use the clipboard directly and are unaffected. */
(function protect() {
  const OWN = () => { try { return matchMedia('(min-width: 1025px) and (hover: hover) and (pointer: fine)').matches && sessionStorage.getItem('ownunlock') === '1'; } catch (e) { return false; } };   /* desktop only */
  const ownCls = () => document.documentElement.classList.toggle('own', OWN()); ownCls(); addEventListener('resize', ownCls);
  const field = t => OWN() || !!(t && t.closest && t.closest('input,textarea,select,[contenteditable="true"]'));
  document.addEventListener('selectstart', e => { if (!field(e.target)) e.preventDefault(); });
  ['copy', 'cut'].forEach(ev => document.addEventListener(ev, e => { if (!field(e.target)) e.preventDefault(); }));
  document.addEventListener('dragstart', e => { if (!field(e.target)) e.preventDefault(); });
  document.addEventListener('keydown', e => {
    if (OWN()) return;
    const k = (e.key || '').toLowerCase();
    /* F12, Ctrl/Cmd+Shift+I, J, C, Cmd+Option+I and Ctrl/Cmd+U (view source) */
    if (e.key === 'F12' || ((e.ctrlKey || e.metaKey) && e.shiftKey && 'ijc'.includes(k) && k.length === 1) || (e.metaKey && e.altKey && (k === 'i' || k === 'j' || k === 'c')) || ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && k === 'u')) { e.preventDefault(); e.stopPropagation(); toast(e.key === 'F12' ? 'Sorry, F12 is disabled here by Anandu!' : 'Sorry, this shortcut is disabled here by Anandu!', 4200); return; }
    if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
    if (k === 'p' || k === 's' || (k === 'a' && !field(e.target))) { e.preventDefault(); toast('Sorry, this shortcut is disabled here by Anandu!', 4200); return; }
    if (!field(e.target) && (k === 'c' || k === 'x')) e.preventDefault();
  }, true);

  /* Hidden owner unlock: press 1 then Enter. A hidden frame asks the site's Google script whether this browser is signed in as the owner;
     if so, copying, selecting, right-click and the blocked shortcuts work normally for the rest of this browser-tab session. */
  let one = 0, busy = false;
  document.addEventListener('keydown', e => {
    const t = e.target, n = t && t.tagName;
    if (n === 'INPUT' || n === 'TEXTAREA' || n === 'SELECT' || (t && t.isContentEditable)) return;
    if (!matchMedia('(min-width: 1025px) and (hover: hover) and (pointer: fine)').matches) return;   /* 1 + Enter works on the desktop version only */
    if (e.key === '1' && !e.ctrlKey && !e.metaKey && !e.altKey) { one = Date.now(); return; }
    if (e.key !== 'Enter' || Date.now() - one > 1500) { if (e.key !== 'Shift') one = 0; return; }
    one = 0; e.preventDefault();
    if (OWN()) { toast('Copy and right-click are already enabled and the viewer count is disabled for this session.', 3600); return; }
    if (busy) return; busy = true;
    const fr = document.createElement('iframe'); let done = false;
    fr.src = atob('aHR0cHM6Ly9zY3JpcHQuZ29vZ2xlLmNvbS9tYWNyb3Mvcy9BS2Z5Y2J4NGZ0VXZRMEcyY3R2WHZ2a2h3aW9kYlg4N3BmclNqa3k4UkZfb1p4elR5Z0tMbU9EQnZMaC1QRjhPeXpXNUVjVGsvZXhlYz9hY3Rpb249d2hvYW1p');
    fr.setAttribute('aria-hidden', 'true'); fr.tabIndex = -1; fr.style.cssText = 'position:absolute;width:1px;height:1px;border:0;opacity:0;pointer-events:none';
    const fin = ok => { if (done) return; done = true; busy = false; removeEventListener('message', onMsg); fr.remove();
      if (ok) { try { sessionStorage.setItem('ownunlock', '1'); } catch (x) { } try { window.__noview && window.__noview(); } catch (x) { } ownCls(); toast('Verified. Copy and right-click are enabled and the viewer count is disabled for this session.', 4200); }
      else toast('Sorry, you are not authorised to do this.', 3600); };
    const onMsg = m => { if (String(m.origin).indexOf('googleusercontent.com') < 0 || !m.data || m.data.t !== 'whoami') return; fin(m.data.owner === true); };
    addEventListener('message', onMsg);
    document.body.appendChild(fr);
    setTimeout(() => fin(false), 7000);
  }, true);
})();

/* ---------- Theme button, menu, share, nav indicator ---------- */
(function () {
  const btn = $('#theme');
  applyTheme(root.dataset.theme || 'light', false);   /* first-time visitors start in the light theme; the button choice is remembered */
  btn.addEventListener('click', () => {
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    const r = btn.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    if (document.startViewTransition && !reduce) {
      const t = document.startViewTransition(() => applyTheme(next, true));
      t.ready.then(() => {
        const rad = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
        root.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${rad}px at ${x}px ${y}px)`] }, { duration: 900, easing: 'cubic-bezier(.65,0,.35,1)', pseudoElement: '::view-transition-new(root)' });
      }).catch(() => {});
    } else { root.classList.add('theme-anim'); applyTheme(next, true); setTimeout(() => root.classList.remove('theme-anim'), 700); }
  });

  const burger = $('#burger');
  burger.addEventListener('click', () => {
    const open = document.body.classList.toggle('menu-open');
    burger.setAttribute('aria-expanded', open); burger.setAttribute('aria-label', tr(open ? 'Close menu' : 'Open menu'));
  });
  $$('#menu a').forEach(a => a.addEventListener('click', () => document.body.classList.remove('menu-open')));

  const menu = $('#menu'), ind = document.createElement('i'); ind.className = 'ind'; menu.append(ind);
  /* phone menu: text size and voice live here, the header keeps only language, share, theme and menu */
  const mt = document.createElement('div'); mt.className = 'mtools';
  mt.innerHTML = `<button type="button" id="m-lang" class="ml" aria-expanded="false" aria-controls="m-langs" data-i18n-skip>${ICONS.globe}<span class="mlt">Language</span><b class="mlc">EN</b></button><div class="mlist" id="m-langs" role="menu" hidden>${LANGS.map(l => `<button type="button" role="menuitemradio" data-lang="${l.c}" lang="${l.c}" aria-checked="${l.c === 'en'}" data-i18n-skip>${l.n}</button>`).join('')}<button type="button" id="m-voice" class="mvc" data-i18n-skip></button></div><button type="button" data-p="#fs-btn" class="mv mf" data-i18n-skip>Full screen</button>`;
  menu.append(mt);
  mt.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'm-lang') { const l = $('#m-langs'), o = l.hidden; l.hidden = !o; b.setAttribute('aria-expanded', o); return; }
    if (b.id === 'm-voice') { const v = $('#voice-pick'); if (v && !v.disabled) v.click(); return; }
    if (b.dataset.lang) { applyLang(b.dataset.lang); $('#m-langs').hidden = true; $('#m-lang').setAttribute('aria-expanded', 'false'); document.body.classList.remove('menu-open'); burger.setAttribute('aria-expanded', 'false'); burger.setAttribute('aria-label', tr('Open menu')); return; }
    if (!b.dataset.p) return;
    const o = $(b.dataset.p); if (o && !o.disabled) { o.click(); if (b.dataset.p !== '#sz-dec' && b.dataset.p !== '#sz-inc') document.body.classList.remove('menu-open'); } });
  const links = $$('a', menu), active = $('a[aria-current]', menu);
  /* the link under the sliding pill gets class pill, so its text turns white with the pill and every other link (the current page too) stays readable */
  const place = a => { links.forEach(x => x.classList.toggle('pill', x === a)); if (!a) { ind.style.opacity = 0; return; } ind.style.opacity = 1; ind.style.width = a.offsetWidth + 'px'; ind.style.transform = `translateX(${a.offsetLeft}px)`; };
  place(active);
  links.forEach(a => a.addEventListener('mouseenter', () => place(a)));
  menu.addEventListener('mouseleave', () => place($('a[aria-current]', menu)));
  menu.addEventListener('mousemove', e => menu.style.setProperty('--mx', (e.clientX - menu.getBoundingClientRect().left) + 'px'));
  addEventListener('resize', () => place($('a[aria-current]', menu)));
  addEventListener('load', () => place(active));

  const sbtn = $('#share-btn'), smenu = $('#share-menu');
  /* Shared links never end in .html: the page link is the extensionless path, the site link is the folder root. */
  const cleanPath = p => p.replace(/\/(index|home)?(\.html)?$/, '/home').replace(/\.html$/, '');
  const pageUrl = () => location.origin + cleanPath(location.pathname);
  const siteUrl = () => location.origin + location.pathname.replace(/[^/]*$/, '');
  let shareMode = 'page';
  const data = () => ({ title: document.title, text: `${SITE.name}: ${document.title}`, url: shareMode === 'site' ? siteUrl() : pageUrl() });
  const refreshShare = () => {
    const d = data(), U = encodeURIComponent(d.url), T = encodeURIComponent(d.text);
    $('[data-share="x"]').href = `https://twitter.com/intent/tweet?text=${T}&url=${U}`;
    $('[data-share="linkedin"]').href = `https://www.linkedin.com/sharing/share-offsite/?url=${U}`;
    $('[data-share="whatsapp"]').href = `https://wa.me/?text=${T}%20${U}`;
    $('[data-share="mail"]').href = `mailto:?subject=${T}&body=${U}`;
  };
  const setOpen = o => { if (o) { shareMode = 'page'; refreshShare(); } smenu.classList.toggle('open', o); sbtn.setAttribute('aria-expanded', o); };
  if (navigator.share) $('[data-share="native"]').hidden = false;
  refreshShare();
  async function copyLink() {
    try { await navigator.clipboard.writeText(data().url); }
    catch (e) { const t = document.createElement('textarea'); t.value = data().url; document.body.append(t); t.select(); try { document.execCommand('copy'); } catch (_) {} t.remove(); }
    toast('Link copied to clipboard');
  }
  async function nativeShare() { try { await navigator.share(data()); } catch (e) { /* cancelled */ } }
  sbtn.addEventListener('click', e => { e.stopPropagation(); setOpen(!smenu.classList.contains('open')); });
  document.addEventListener('click', e => { if (!e.target.closest('.share-wrap')) setOpen(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { setOpen(false); document.body.classList.remove('menu-open'); } });
  smenu.addEventListener('click', e => {
    const it = e.target.closest('[data-share]'); if (!it) return;
    if (it.dataset.share === 'copy') copyLink(); else if (it.dataset.share === 'native') nativeShare();
    setOpen(false);
  });
  const fsh = $('#foot-share'); if (fsh) fsh.addEventListener('click', () => { shareMode = 'site'; navigator.share ? nativeShare() : copyLink(); });
  const cf = $('#cf-send') && $('#cform');
  if (cf) {
    const stat = $('#cf-stat'), btn = $('#cf-send'), t0 = Date.now();
    const say = (m, bad) => { stat.textContent = tr(m); stat.classList.toggle('bad', !!bad); };
    cf.addEventListener('submit', async e => {
      e.preventDefault();
      const name = $('#cf-name').value.trim(), email = $('#cf-email').value.trim(), message = $('#cf-msg').value.trim();
      if (!name || !email || !message) { say('Please fill in all fields.', true); return; }
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { say('Enter a valid email address.', true); return; }
      if ($('#cf-web').value || Date.now() - t0 < 2500) { say('Thank you. Your message has been sent.'); cf.reset(); return; }
      const subject = `Website message from ${name}`;
      const GEP = ($('#appt') && $('#appt').dataset.endpoint) || '';
      if (GEP) {   /* messages go through the same Google script as appointments, which also sends the acknowledgement */
        const vt = window.__otp && window.__otp.cf ? window.__otp.cf.token() : '';
        if (!vt) { say('Please verify your email with the OTP first.', true); return; }
        btn.disabled = true; say('');
        const lab = btn.textContent.trim(); btn.innerHTML = '<span class="apl"></span>'; const al = btn.firstChild; al.textContent = tr('Sending...');
        btn.classList.remove('done'); void btn.offsetWidth; btn.classList.add('sending'); let ok = false;
        const reset = () => { btn.classList.remove('sending', 'done'); btn.innerHTML = ''; btn.textContent = lab; btn.disabled = false; };
        try {
          const r = await (await fetch(GEP, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ kind: 'message', name, email, message, website: '', vtoken: vt }) })).json();
          if (r.error === 'unverified' && window.__otp && window.__otp.cf) window.__otp.cf.reset('Verification expired. Send a new OTP.');
          if (!r.ok) throw new Error(r.error || 'failed');
          ok = true; btn.classList.remove('sending'); btn.classList.add('done'); al.innerHTML = '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>' + tr('Sent'); setTimeout(reset, 5000);
          say('Your message has been forwarded to Anandu. A copy of what you sent has been emailed to you, and he will get back to you soon. Thank you!'); cf.reset();
        } catch (err) { say('Something went wrong. Please email me directly.', true); }
        if (!ok) reset();
        return;
      }
      if (!SITE.formEndpoint) {
        say('Opening your email app.'); location.href = `mailto:${SITE.email}?cc=${SITE.cc}&subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message + '\n\n' + name + '\n' + email)}`; return;
      }
      btn.disabled = true; say('Sending...');
      try {
        const body = { name, email, message, subject }; if (SITE.formKey) { body.access_key = SITE.formKey; body.from_name = name; }
        const r = await fetch(SITE.formEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(body) });
        if (!r.ok) throw new Error('status ' + r.status);
        say('Thank you. Your message has been sent.'); cf.reset();
      } catch (err) { say('Something went wrong. Please email me directly.', true); }
      btn.disabled = false;
    });
  }
  $$('[data-copy-email]').forEach(b => b.addEventListener('click', async () => { try { await navigator.clipboard.writeText(SITE.email); toast('Email address copied'); } catch (_) { toast(SITE.email); } }));
  /* Copy buttons next to the emails and the postal address; Share address opens the device share sheet or a small menu. */
  const copyText = async (text, msg) => {
    try { await navigator.clipboard.writeText(text); }
    catch (e) { const t = document.createElement('textarea'); t.value = text; document.body.append(t); t.select(); try { document.execCommand('copy'); } catch (_) {} t.remove(); }
    toast(msg || 'Copied');
  };
  $$('.cpy').forEach(b => { b.innerHTML = ICONS.copy; const l = tr('Copy'); b.setAttribute('aria-label', l); b.title = l; });
  $$('.bi[data-ic]').forEach(el => { el.innerHTML = ICONS[el.dataset.ic] || ''; });
  $$('[data-copy]').forEach(b => b.addEventListener('click', () => copyText(b.dataset.copy, b.dataset.msg)));
  /* Workshops page: an address ending in a workshop ID (for example ...#W_2026_01) scrolls to that workshop and highlights it. The IDs are not printed on the page and there is no copy button. */
  const wkHash = () => { const el = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1))); if (el && el.classList.contains('wk')) { setTimeout(() => el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' }), 600); el.classList.add('wk-hit'); setTimeout(() => el.classList.remove('wk-hit'), 3200); } };
  wkHash(); addEventListener('hashchange', wkHash);
  $$('[data-share-addr]').forEach(b => {
    const wrap = b.parentElement, text = b.dataset.text, url = b.dataset.url;
    /* The device share sheet gets the address and the link as separate fields; the copied text already ends with the link, so it is left out here to avoid a double link. */
    const shareText = text.split('\n\nSource:')[0];
    const pop = document.createElement('div'); pop.className = 'share-menu pop'; pop.setAttribute('role', 'menu');
    const T = encodeURIComponent(text), U = encodeURIComponent(url);
    pop.innerHTML = `<p>Share postal address</p>
      ${navigator.share ? `<button class="it" data-a="native" role="menuitem">${ICONS.share}<span>Share via device</span></button>` : ''}
      <a class="it" href="https://wa.me/?text=${T}" target="_blank" rel="noopener" role="menuitem">${ICONS.chat}<span>Send on WhatsApp</span></a>
      <a class="it" href="mailto:?subject=${encodeURIComponent('Postal address: Anandu Prabhakaran')}&body=${T}" role="menuitem">${ICONS.mail}<span>Send by email</span></a>
      <button class="it" data-a="link" role="menuitem">${ICONS.link}<span>Copy link</span></button>`;
    wrap.appendChild(pop);
    const open = o => { pop.classList.toggle('open', o); b.setAttribute('aria-expanded', o); };
    b.addEventListener('click', async e => {
      e.stopPropagation();
      if (navigator.share) { try { await navigator.share({ title: 'Postal address', text: shareText, url }); return; } catch (err) { if (err && err.name === 'AbortError') return; } }
      open(!pop.classList.contains('open'));
    });
    pop.addEventListener('click', async e => {
      const it = e.target.closest('.it'); if (!it) return;
      if (it.dataset.a === 'native') { try { await navigator.share({ title: 'Postal address', text: shareText, url }); } catch (err) {} }
      else if (it.dataset.a === 'link') copyText(url, 'Link copied to clipboard');
      open(false);
    });
    document.addEventListener('click', e => { if (!e.target.closest('.apwrap')) open(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') open(false); });
  });
  $$('[data-share-page]').forEach(b => b.addEventListener('click', () => { shareMode = 'site'; navigator.share ? nativeShare() : copyLink(); }));
})();

/* ---------- Data-driven bits ---------- */
$$('[data-socials]').forEach(el => { el.classList.add('socials'); el.innerHTML = socialsHTML(); });
$$('[data-email]').forEach(a => { a.href = 'mailto:' + SITE.email + '?cc=' + SITE.cc; if (a.dataset.text !== undefined) a.textContent = SITE.email; });
$$('[data-rows]').forEach(el => {
  el.classList.add('rows');
  el.innerHTML = SITE.nav.filter(n => n.id !== 'home').map((n, i) =>
    `<a class="row reveal" data-cursor="Open" href="${n.href}"><span class="rn">${String(i + 1).padStart(2, '0')}</span><h3>${n.label}</h3><p>${n.desc}</p><span class="go">${ICONS.arrow}</span></a>`).join('');
});
$$('[data-social-rows]').forEach(el => {
  el.classList.add('lrows');
  el.innerHTML = SITE.socials.map(s => {
    let host = s.url; try { host = s.url.startsWith('mailto:') ? s.url.replace('mailto:', '').split('?')[0] : new URL(s.url).hostname.replace('www.', ''); } catch (e) {}
    return `<a class="lrow reveal" href="${s.url}" target="${s.url.startsWith('mailto') ? '_self' : '_blank'}" rel="noopener noreferrer">${ICONS[s.icon]}<b>${s.label}</b><span class="h">${host}</span><span class="arr">${ICONS.up}</span></a>`;
  }).join('');
});
$$('.ticker .track').forEach(t => {
  const items = t.dataset.items.split('|');
  t.innerHTML = [...items, ...items, ...items, ...items].map(s => `<span class="t">${s}</span><i class="d"></i>`).join('');
});
$$('[data-icon]').forEach(el => { el.innerHTML = ICONS[el.dataset.icon] || ''; });
$$('[data-expand]').forEach(el => { el.innerHTML = ICONS.expand; });
$$('[data-swap]').forEach(el => { el.innerHTML = ICONS.swap; });

/* ---------- Split text, reveal ---------- */
function renderSplit(el, text) {
  const cjk = /^(zh|ja)$/.test(LANG);
  let words = text.trim().split(/\s+/);
  if (cjk && words.length < 3) { try { words = [...new Intl.Segmenter(LANG, { granularity: 'word' }).segment(text.trim())].map(x => x.segment).filter(x => x.trim()); } catch (e) { words = text.trim().match(/.{1,3}/g) || words; } }
  const n0 = +el.dataset.n0 || words.length;
  const hl = el.dataset.hl ? Math.round(+el.dataset.hl / n0 * words.length) : -1;
  el.setAttribute('aria-label', text.trim());
  el.innerHTML = words.map((w, i) => `<span class="w" aria-hidden="true"><span style="--i:${i}" class="${hl >= 0 && i >= hl ? 'em' : ''}">${w}</span></span>`).join(cjk ? '' : ' ');
}
$$('[data-split]').forEach(el => { el.dataset.src = norm(el.textContent); el.dataset.n0 = el.dataset.src.split(' ').length; renderSplit(el, el.dataset.src); });
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visible', 'in'); io.unobserve(e.target); } }), { threshold: 0.15 });
$$('.reveal, .fig, .t-item, .rule, .eyebrow:not(.fade), [data-split]:not(.hero-split)').forEach((el, i) => {
  if (el.classList.contains('reveal')) el.style.transitionDelay = ((i % 4) * 80) + 'ms';
  io.observe(el);
});
const onIO = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('on'); onIO.unobserve(e.target); } }), { threshold: 0.3 });
$$('.fcard, .brow, .rose, .chart-card').forEach(el => onIO.observe(el));

/* ---------- Pointer ring and label ---------- */
if (!reduce && finePointer) {
  document.body.insertAdjacentHTML('beforeend', '<div id="cur-ring"><i></i></div><div id="cur-label"><span></span></div>');
  const ring = $('#cur-ring'), label = $('#cur-label'), lspan = $('span', label);
  let mx = -200, my = -200, rx = -200, ry = -200;
  const INTERACTIVE = 'a, button, summary, label, select, [role="button"], [data-cursor], input[type="range"], .fig, .gi';
  addEventListener('mousemove', e => { mx = e.clientX; my = e.clientY; label.style.transform = `translate(${mx}px,${my}px)`; });
  addEventListener('mousedown', () => ring.classList.add('down')); addEventListener('mouseup', () => ring.classList.remove('down'));
  document.addEventListener('mouseover', e => {
    const t = e.target.closest(INTERACTIVE), l = e.target.closest('[data-cursor]');
    ring.classList.toggle('big', !!t); label.classList.toggle('on', !!l); if (l) lspan.textContent = tr(l.dataset.cursor);
  });
  document.addEventListener('mouseleave', () => [ring, label].forEach(x => x.classList.add('cur-hide')));
  document.addEventListener('mouseenter', () => [ring, label].forEach(x => x.classList.remove('cur-hide')));
  (function loop(now) { if (GEN !== window.__gen) return; const dt = Math.min(64, now - (loop.p || now)) || 8; loop.p = now; const k = 1 - Math.pow(.82, dt / 16.667); rx += (mx - rx) * k; ry += (my - ry) * k; ring.style.transform = `translate3d(${rx}px,${ry}px,0)`; requestAnimationFrame(loop); })(performance.now());
}

/* ---------- Quiet gallery preload ----------
   On every page except the gallery, once the page has finished loading and the browser is idle, the gallery photos are fetched
   into the browser cache, two at a time. Nothing is shown. Skipped on data saver and slow connections. */
(function galleryPreload() {
  if (!SITE.galleryOn || !SITE.galleryPreload || $('#gallery') || window.__gpre) return; window.__gpre = true;
  const c = navigator.connection; if (c && (c.saveData || /(^|-)2g$/.test(c.effectiveType || ''))) return;
  const EX = ['JPG', 'jpg', 'jpeg', 'JPEG', 'png', 'PNG', 'webp', 'WEBP'];
  const load = src => new Promise(r => { const im = new Image(); im.decoding = 'async'; im.onload = () => r(true); im.onerror = () => r(false); im.src = src; });
  async function runFast() {
    let man = null; try { const r = await fetch('gallery/manifest.json', { cache: 'no-cache' }); if (r.ok) man = await r.json(); } catch (e) { return false; }
    if (!man) return false;
    const q = Object.keys(man).sort(); const w = async () => { while (q.length) { const k = q.shift(); await load('gallery/t/' + k + '.webp' + (man[k] && man[k].v ? '?v=' + man[k].v : '')); } };
    await Promise.all([w(), w(), w()]); return true;
  }
  async function run() {
    if (await runFast()) return;
    let text = ''; try { const r = await fetch('gallery/captions.txt'); if (r.ok) text = await r.text(); } catch (e) { return; }
    const bases = new Map();
    text.split(/\r?\n/).forEach(l => { l = l.trim(); if (!l || l[0] === '#') return; const id = l.split(/[|\t]/)[0].trim(), m = id.match(/^([A-Za-z]+_\d+)(?:_(\d{1,2}))?/); if (m) bases.set(m[1], (bases.get(m[1]) || false) || !!m[2]); });
    let ext = null; try { ext = sessionStorage.getItem('gal-ext'); } catch (e) { /* ignore */ }
    const find = async name => { for (const x of (ext ? [ext] : EX)) { if (await load('gallery/' + name + '.' + x)) { ext = x; try { sessionStorage.setItem('gal-ext', x); } catch (e) { /* ignore */ } return true; } } return false; };
    const queue = [...bases.keys()];
    const quick = find;
    const worker = async () => {
      while (queue.length) {
        const b = queue.shift();
        if (!bases.get(b) && await find(b)) continue;
        for (let k = 1; k <= 20; k++) if (!await (k === 1 ? find : quick)(b + '_' + String(k).padStart(2, '0'))) break;
      }
    };
    await Promise.all([worker(), worker()]);
  }
  const start = () => { const go = () => run(); (window.requestIdleCallback ? requestIdleCallback(go, { timeout: 1500 }) : setTimeout(go, 1000)); };
  if (document.readyState === 'complete') setTimeout(start, 600); else addEventListener('load', () => setTimeout(start, 600));
})();

/* ---------- Page transition and boot ---------- */
const pt = $('#pt');
/* Address bar shows clean paths (/about, not /about.html). GitHub Pages serves both. Skipped on localhost, where a plain file server needs the .html. */
const PRETTY = /^https?:$/.test(location.protocol) && !/^(localhost|127\.|\[::1\])/.test(location.hostname);
const normPath = p => p.replace(/\/(index|home)?(\.html)?$/, '/home').replace(/\.html$/, '');
const prettyUrl = h => { const u = new URL(h, location.href); return PRETTY ? normPath(u.pathname) + u.search + u.hash : u.pathname + u.search + u.hash; };
const realUrl = h => { const u = new URL(h, location.href); let p = u.pathname; if (p.endsWith('/')) p += 'index.html'; else if (!/\.[a-z0-9]+$/i.test(p.split('/').pop())) p += '.html'; return u.origin + p + u.search; };
if (PRETTY && (/\.html$/.test(location.pathname) || location.pathname.endsWith('/'))) { try { history.replaceState(null, '', prettyUrl(location.href)); } catch (e) { /* ignore */ } }
/* Transition screen: "$Anandu." stays, the name of the page being opened is typed after the dot. */
const pageName = u => { const p = normPath(u.pathname).split('/').pop() || 'home'; return p.charAt(0).toUpperCase() + p.slice(1); };
const ptText = t => { const el = pt.querySelector('.ptt'); if (el) el.innerHTML = 'Anandu<em>.</em>' + t; };
const ptBusyCaret = on => { const c = pt.querySelector('.ptc'); if (c) c.classList.toggle('busy', on); };
async function ptType(name) {
  ptBusyCaret(true); ptText('');
  await new Promise(r => setTimeout(r, 190));
  for (let i = 1; i <= name.length; i++) { ptText(name.slice(0, i)); await new Promise(r => setTimeout(r, 75)); }
  ptBusyCaret(false); await new Promise(r => setTimeout(r, 220));
}
let navBusy = false;
document.addEventListener('click', e => {
  const a = e.target.closest('a[href]');
  if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const href = a.getAttribute('href');
  if (a.target || a.hasAttribute('download') || /^(#|mailto:|tel:|https?:|javascript:)/i.test(href)) return;
  const url = new URL(a.href, location.href);
  if (normPath(url.pathname) === normPath(location.pathname)) return;
  if (fsOn()) { e.preventDefault(); softNav(a.href, true, pageName(url)); return; }
  if (reduce) return;
  e.preventDefault();
  if (navBusy) return; navBusy = true;
  const name = pageName(url); ss.set('pt', '1'); ss.set('ptn', name); pt.className = 'pt entering';
  ptType(name).then(() => { location.href = a.href; });
});
addEventListener('pageshow', e => { if (e.persisted) { navBusy = false; pt.className = 'pt'; document.body.classList.remove('menu-open'); } });
/* In full screen a normal page load would exit full screen, so the next page is fetched and swapped into the same document instead. */
let softBusy = false;
async function softNav(href, push, name) {
  if (softBusy) return; softBusy = true;
  try {
    if (!reduce) { pt.className = 'pt entering'; if (name) ss.set('ptn', name); }
    const [res, srcText] = await Promise.all([
      fetch(realUrl(href), { credentials: 'same-origin' }),
      window.__srcText ? Promise.resolve(window.__srcText) : fetch(window.__srcUrl).then(r => r.text()),
      (reduce ? Promise.resolve() : (name ? ptType(name) : new Promise(r => setTimeout(r, 200))))
    ]);
    if (!res.ok) throw new Error('bad status');
    window.__srcText = srcText;
    const doc = new DOMParser().parseFromString(await res.text(), 'text/html');
    doc.querySelectorAll('script').forEach(n => n.remove());
    try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch (e) {}
    window.__reg.forEach(([t, a, b, c]) => t.removeEventListener(a, b, c)); window.__reg.length = 0;
    if (push) history.pushState(null, '', PRETTY ? prettyUrl(href) : href);
    document.title = doc.title;
    const md = $('meta[name="description"]'), nd = doc.querySelector('meta[name="description"]'); if (md && nd) md.content = nd.content;
    document.body.className = doc.body.className; document.body.dataset.page = doc.body.dataset.page;
    document.body.innerHTML = doc.body.innerHTML;
    window.scrollTo(0, 0);
    if (!reduce) ss.set('pt', '1');
    softBusy = false;
    new Function(window.__srcText)();
  } catch (err) { softBusy = false; location.href = href; }
}
window.__soft = (h, push) => softNav(h, push);
function ready() {
  document.body.classList.add('ready');
  /* First-time visitors only: a wave around the theme button for 5 seconds. Pressing the button stops it at once. */
  const b = $('#theme');
  if (b && !reduce && !window.__hinted && !LS.get('thint')) {
    window.__hinted = true; LS.set('thint', '1');
    b.classList.add('hint');
    const off = () => b.classList.remove('hint');
    b.addEventListener('click', off, { once: true }); setTimeout(off, 5000);
  }
}
(function boot() {
  const flag = ss.get('pt'); ss.del('pt');
  const ptn = ss.get('ptn'); ss.del('ptn');
  if (flag && !reduce) {
    pt.className = 'pt cover'; if (ptn) ptText(ptn); ptBusyCaret(false);
    void pt.offsetWidth;
    setTimeout(() => { pt.className = 'pt leaving'; setTimeout(() => { pt.className = 'pt'; }, 500); }, ptn ? 380 : 0);
  }
  const loader = $('#loader');
  if (!loader) { setTimeout(ready, flag && !reduce ? 120 : 80); return; }
  const first = !ss.get('v'); ss.set('v', '1');
  const unlock = () => root.classList.remove('locked');
  if (reduce || !first) { loader.remove(); unlock(); setTimeout(ready, flag && !reduce ? 120 : 100); return; }
  const pct = $('#l-pct'), bar = $('#l-bar'), out = $('#term-out'), now0 = performance.now(), t0 = now0 - Math.min(now0, 450), dur = 1500; /* the clock counts from up to 450 ms before this point, so slow script start-up does not stretch the boot */
  const lines = ['anandu@iitroorkee:~$ ./anandu.forest.fire --boot', '[ ok ] mounting mesoscale circulation', '[ ok ] mounting terrain and station data', '[ ok ] loading WRF-Fire', '[ ok ] coupling fire and atmosphere'];
  let wel = null;
  const total = lines.join('\n').length, esc = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  (function step(t) {
    const k = clamp((t - t0) / dur), n = Math.floor(clamp(k / .85) * total);
    let left = n; const html = [];
    lines.forEach((l, i) => { if (left <= 0) return; const seg = l.slice(0, left); left -= l.length + 1; html.push('<div class="' + (i === 0 ? 'cmd' : 'ln') + '">' + esc(seg).replace('[ ok ]', '<b>[ ok ]</b>') + (left < 0 && left > -(l.length + 1) && k < .9 ? '<span class="cur"></span>' : '') + '</div>'); });
    out.innerHTML = html.join('');
    const e = clamp(k / .85), f = Math.round(e * 20);
    bar.textContent = '[' + '#'.repeat(f) + ' '.repeat(20 - f) + ']'; pct.textContent = String(Math.round(e * 100)).padStart(3, '0') + '%';
    if (e >= 1 && !wel) { wel = document.createElement('div'); wel.className = 'welcome'; wel.setAttribute('data-i18n-skip', ''); wel.textContent = 'Welcome to my website'; bar.parentNode.appendChild(wel); }
    if (k < 1) requestAnimationFrame(step);
    else setTimeout(() => { loader.classList.add('done'); setTimeout(() => { unlock(); ready(); }, 250); setTimeout(() => loader.remove(), 800); }, 280);
  })(t0);
})();

/* ---------- Counters, bars ---------- */
(function () {
  const els = $$('[data-count]'); if (!els.length) return;
  const o = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const el = e.target, target = +el.dataset.count, suf = el.dataset.suffix || '';
    if (reduce) { el.textContent = target + suf; o.unobserve(el); return; }
    const t0 = performance.now(), dur = 1700;
    (function step(t) { const k = clamp((t - t0) / dur); el.textContent = Math.round(target * (1 - Math.pow(1 - k, 3))) + suf; if (k < 1) requestAnimationFrame(step); })(t0);
    o.unobserve(el);
  }), { threshold: .5 });
  els.forEach(el => o.observe(el));
})();

/* ---------- Contour field engine (cartographic motif) ---------- */
function makeNoise(seed) {
  const perm = [...Array(256).keys()]; let s = seed >>> 0;
  const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  for (let i = 255; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [perm[i], perm[j]] = [perm[j], perm[i]]; }
  const p = new Uint8Array(512); for (let i = 0; i < 512; i++) p[i] = perm[i & 255];
  const fade = t => t * t * t * (t * (t * 6 - 15) + 10), lerp = (a, b, t) => a + t * (b - a);
  const grad = (h, x, y) => { switch (h & 7) { case 0: return x + y; case 1: return -x + y; case 2: return x - y; case 3: return -x - y; case 4: return x; case 5: return -x; case 6: return y; default: return -y; } };
  const noise = (x, y) => { const X = Math.floor(x) & 255, Y = Math.floor(y) & 255; x -= Math.floor(x); y -= Math.floor(y); const u = fade(x), v = fade(y), a = p[X] + Y, b = p[X + 1] + Y; return lerp(lerp(grad(p[a], x, y), grad(p[b], x - 1, y), u), lerp(grad(p[a + 1], x, y - 1), grad(p[b + 1], x - 1, y - 1), u), v); };
  return (x, y) => { let f = 0, a = 1, fr = 1, n = 0; for (let i = 0; i < 4; i++) { f += a * noise(x * fr, y * fr); n += a; a *= .5; fr *= 2; } return f / n; };
}
const EDGES = [[], [[3, 2]], [[2, 1]], [[3, 1]], [[0, 1]], [[3, 0], [2, 1]], [[0, 2]], [[0, 3]], [[0, 3]], [[0, 2]], [[0, 1], [2, 3]], [[0, 1]], [[3, 1]], [[1, 2]], [[3, 2]], []];
function contours(canvas, o) {
  o = Object.assign({ cell: 16, levels: 16, speed: 1, hot: false, interactive: false, seed: 7, scale: 2.2 }, o);
  const ctx = canvas.getContext && canvas.getContext('2d');
  const api = { visible: false, mouse: { x: 0, y: 0, on: false }, frame() {}, resize() {}, colors() {} };
  if (!ctx) return api;
  const noise = makeNoise(o.seed);
  let W = 0, H = 0, cols = 0, rows = 0, base, val, hot, col = {}, bump = 0;
  api.colors = () => { const cs = getComputedStyle(root); col = { line: cs.getPropertyValue('--cline').trim() || 'rgba(150,160,170,.2)', a: cs.getPropertyValue('--a').trim() || '#56b4e9', b: cs.getPropertyValue('--b').trim() || '#e69f00' }; };
  api.resize = () => {
    const dpr = Math.min(devicePixelRatio || 1, 1.5); W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = Math.max(1, W * dpr); canvas.height = Math.max(1, H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cols = Math.ceil(W / o.cell) + 2; rows = Math.ceil(H / o.cell) + 2;
    base = new Float32Array(cols * rows); val = new Float32Array(cols * rows); hot = new Float32Array(cols * rows);
    const m = Math.max(W, H, 1);
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) base[j * cols + i] = noise(i * o.cell / m * o.scale, j * o.cell / m * o.scale) + (i / cols - .5) * .22;
  };
  /* Marching squares gives short straight pieces. They are joined into continuous lines and drawn as smooth curves
     (quadratic through the midpoints), so the contours bend gently instead of showing corners. */
  let N = 0, ex, ey, n1, n2, seen, touched;
  function alloc() { N = cols * rows * 2; ex = new Float32Array(N); ey = new Float32Array(N); n1 = new Int32Array(N).fill(-2); n2 = new Int32Array(N); seen = new Uint8Array(N); touched = new Int32Array(N); }
  function trace(f, lvl) {
    const c = o.cell; if (!ex || ex.length !== cols * rows * 2) alloc();
    let nt = 0;
    const H = (i, j) => j * cols + i, V = (i, j) => cols * rows + j * cols + i;
    const touch = id => { if (n1[id] === -2) { n1[id] = -1; n2[id] = -1; seen[id] = 0; touched[nt++] = id; } };
    const link = (a, b) => { if (n1[a] < 0) n1[a] = b; else n2[a] = b; if (n1[b] < 0) n1[b] = a; else n2[b] = a; };
    for (let j = 0; j < rows - 1; j++) for (let i = 0; i < cols - 1; i++) {
      const tl = f[j * cols + i], tr = f[j * cols + i + 1], br = f[(j + 1) * cols + i + 1], bl = f[(j + 1) * cols + i];
      const mn = Math.min(tl, tr, br, bl), mx = Math.max(tl, tr, br, bl); if (lvl < mn || lvl > mx) continue;
      const k = (tl > lvl ? 8 : 0) | (tr > lvl ? 4 : 0) | (br > lvl ? 2 : 0) | (bl > lvl ? 1 : 0), segs = EDGES[k]; if (!segs.length) continue;
      const eid = e => {
        let id;
        if (e === 0) { id = H(i, j); ex[id] = (i + (lvl - tl) / (tr - tl)) * c; ey[id] = j * c; }
        else if (e === 1) { id = V(i + 1, j); ex[id] = (i + 1) * c; ey[id] = (j + (lvl - tr) / (br - tr)) * c; }
        else if (e === 2) { id = H(i, j + 1); ex[id] = (i + (lvl - bl) / (br - bl)) * c; ey[id] = (j + 1) * c; }
        else { id = V(i, j); ex[id] = i * c; ey[id] = (j + (lvl - tl) / (bl - tl)) * c; }
        touch(id); return id;
      };
      for (const sg of segs) link(eid(sg[0]), eid(sg[1]));
    }
    const mid = (a, b) => [(ex[a] + ex[b]) / 2, (ey[a] + ey[b]) / 2];
    const walk = (start, closed) => {
      const chain = []; let prev = -1, cur = start;
      while (cur >= 0 && !seen[cur]) { seen[cur] = 1; chain.push(cur); const nx = n1[cur] !== prev && n1[cur] >= 0 ? n1[cur] : n2[cur]; prev = cur; cur = (nx >= 0 && !seen[nx]) ? nx : -1; }
      const m = chain.length; if (m < 2) return;
      if (closed && m > 2) {
        const p0 = mid(chain[m - 1], chain[0]); ctx.moveTo(p0[0], p0[1]);
        for (let q = 0; q < m; q++) { const a = chain[q], b = chain[(q + 1) % m], mp = mid(a, b); ctx.quadraticCurveTo(ex[a], ey[a], mp[0], mp[1]); }
      } else {
        ctx.moveTo(ex[chain[0]], ey[chain[0]]);
        for (let q = 1; q < m - 1; q++) { const a = chain[q], b = chain[q + 1], mp = mid(a, b); ctx.quadraticCurveTo(ex[a], ey[a], mp[0], mp[1]); }
        ctx.lineTo(ex[chain[m - 1]], ey[chain[m - 1]]);
      }
    };
    for (let t = 0; t < nt; t++) { const id = touched[t]; if (!seen[id] && (n1[id] < 0 || n2[id] < 0)) walk(id, false); }
    for (let t = 0; t < nt; t++) { const id = touched[t]; if (!seen[id]) walk(id, true); }
    for (let t = 0; t < nt; t++) n1[touched[t]] = -2;
  }
  api.frame = t => {
    if (!W || !col.line) return;
    const m = api.mouse, c = o.cell, tt = t * .001 * o.speed;
    bump += ((o.interactive && m.on ? 1 : 0) - bump) * .06;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const idx = j * cols + i; let v = base[idx] + .045 * Math.sin(i * .21 + tt * .6) * Math.cos(j * .17 - tt * .45);
      if (bump > .01) { const dx = i * c - m.x, dy = j * c - m.y; v += .42 * bump * Math.exp(-(dx * dx + dy * dy) / (2 * 110 * 110)); }
      val[idx] = v;
    }
    ctx.clearRect(0, 0, W, H);
    const step = .9 / o.levels, phase = tt * .018, wraps = Math.floor(phase), shift = (phase - wraps) * step;
    const lo = -.45;
    for (const major of [false, true]) {
      ctx.beginPath();
      for (let k = 0; k <= o.levels; k++) { const isMajor = (((k - wraps) % 5) + 5) % 5 === 0; if (isMajor !== major) continue; trace(val, lo + k * step + shift); }
      ctx.setLineDash([]); ctx.lineWidth = major ? 1.5 : 1; ctx.strokeStyle = major ? col.b : col.line; ctx.globalAlpha = major ? .7 : 1; ctx.stroke();
    }
    ctx.globalAlpha = 1;
    if (o.hot) {
      const hx = W * (.74 + .03 * Math.sin(tt * .15)), hy = H * (.6 + .03 * Math.cos(tt * .12)), pulse = .94 + .06 * Math.sin(tt * .9), s2 = 2 * (W * .12) * (W * .12);
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const dx = i * c - hx, dy = (j * c - hy) * 1.25; hot[j * cols + i] = pulse * Math.exp(-(dx * dx + dy * dy) / s2); }
      ctx.beginPath(); [.2, .4, .6, .8].forEach(l => trace(hot, l)); ctx.setLineDash([5, 4]); ctx.lineWidth = 1.8; ctx.strokeStyle = col.a; ctx.stroke(); ctx.setLineDash([]);
    }
  };
  api.colors(); api.resize(); return api;
}
const engines = [];
$$('canvas.contours').forEach(cv => {
  const hero = cv.dataset.contours === 'hero';
  let h = 0; for (const ch of page) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const e = contours(cv, hero ? { cell: 15, levels: 20, hot: true, interactive: true, seed: 11, scale: 2.3, speed: 1 } : { cell: 20, levels: 14, seed: h % 997 + 3, scale: 1.9, speed: .7 });
  engines.push(e);
  new IntersectionObserver(([en]) => { e.visible = en.isIntersecting; }, { threshold: 0 }).observe(cv);
  if (hero) {
    const host = cv.parentElement, lat = $('#ro-lat'), lon = $('#ro-lon');
    host.addEventListener('mousemove', ev => {
      const r = cv.getBoundingClientRect(); e.mouse.x = ev.clientX - r.left; e.mouse.y = ev.clientY - r.top; e.mouse.on = true;
      if (lat) { lat.textContent = (37 - (e.mouse.y / r.height) * 8.5).toFixed(2) + '°N'; lon.textContent = (73 + (e.mouse.x / r.width) * 24).toFixed(2) + '°E'; }
    });
    host.addEventListener('mouseleave', () => { e.mouse.on = false; });
  }
});
/* Home hero: forest fire story animation, loaded only on the home page (fire-story.js). */
(function () {
  const hero = $('.hero[data-fs]'); if (!hero) return;
  const go = () => { if (window.FireStory) window.FireStory.mount(hero, { tr }); };
  if (window.FireStory) go(); else if (!window.__fsLoading) { window.__fsLoading = true; const sc = document.createElement('script'); sc.src = (window.__srcUrl || 'script.js').replace(/script\.js/, 'fire-story.js'); sc.onload = go; document.head.appendChild(sc); } else addEventListener('fsready', go, { once: true });
})();
addEventListener('themechange', () => engines.forEach(e => { e.colors(); if (reduce) e.frame(0); }));
let rzT; addEventListener('resize', () => { clearTimeout(rzT); rzT = setTimeout(() => engines.forEach(e => { e.resize(); if (reduce) e.frame(0); }), 150); });
if (reduce) engines.forEach(e => e.frame(0));
else (function loop() {
  let last = 0;
  /* Runs on every display refresh (60, 120, 144 Hz). If a frame costs more than ~7 ms the canvas drops to every other refresh so scrolling and the nav stay at full rate. */
  let gap = 0;
  (function tick(now) {
    if (GEN !== window.__gen) return;
    if (!document.hidden && now - last >= gap) {
      const t0 = performance.now(); last = now; engines.forEach(e => e.visible && e.frame(now));
      const cost = performance.now() - t0; gap = cost > 7 ? 15 : 0;
    }
    requestAnimationFrame(tick);
  })(0);
})();

/* ---------- Charts: line (with tooltip), grouped bars, wind rose ---------- */
(function () {
  let uid = 0;
  const niceMax = v => { const p = Math.pow(10, Math.floor(Math.log10(v))), m = v / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p; };
  const smooth = p => { let d = `M${p[0][0]} ${p[0][1]}`; for (let i = 0; i < p.length - 1; i++) { const p0 = p[i - 1] || p[i], p1 = p[i], p2 = p[i + 1], p3 = p[i + 2] || p2; d += ` C${p1[0] + (p2[0] - p0[0]) / 6} ${p1[1] + (p2[1] - p0[1]) / 6} ${p2[0] - (p3[0] - p1[0]) / 6} ${p2[1] - (p3[1] - p1[1]) / 6} ${p2[0]} ${p2[1]}`; } return d; };
  const nums = s => s.split(',').map(Number);
  const legend = (names, kind) => `<div class="legend">${kind === 'line'
    ? `<span class="lg"><svg viewBox="0 0 28 14"><line x1="0" y1="7" x2="28" y2="7" class="sa"/><circle cx="14" cy="7" r="4.5" class="ma"/></svg>${names[0]}</span><span class="lg"><svg viewBox="0 0 28 14"><line x1="0" y1="7" x2="28" y2="7" class="sb"/><rect x="9.5" y="2.5" width="9" height="9" class="mb"/></svg>${names[1]}</span>`
    : `<span class="lg"><svg viewBox="0 0 28 14"><rect x="4" y="1" width="20" height="12" fill="var(--a)"/></svg>${names[0]}</span><span class="lg"><svg viewBox="0 0 28 14"><defs><pattern id="lgh${uid}" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="var(--b-soft)"/><line x1="0" y1="0" x2="0" y2="6" stroke="var(--b)" stroke-width="2.5"/></pattern></defs><rect x="4" y="1" width="20" height="12" fill="url(#lgh${uid})" stroke="var(--b)" stroke-width="2"/></svg>${names[1]}</span>`}</div>`;

  $$('[data-linechart]').forEach(el => {
    const id = ++uid, A = nums(el.dataset.a), B = nums(el.dataset.b), labels = el.dataset.labels.split(','), names = (el.dataset.names || 'Series A,Series B').split(','), band = +(el.dataset.band || 0);
    const W = 640, H = 300, L = 46, R = 92, T = 16, Bm = 36, n = A.length, max = niceMax(Math.max(...A, ...B) * 1.05);
    const xs = A.map((_, i) => L + i * (W - L - R) / (n - 1)), y = v => T + (1 - v / max) * (H - T - Bm);
    const pa = A.map((v, i) => [xs[i], y(v)]), pb = B.map((v, i) => [xs[i], y(v)]);
    const grid = [0, 1, 2, 3, 4].map(k => { const yy = T + k * (H - T - Bm) / 4; return `<line class="gl" x1="${L}" x2="${W - R}" y1="${yy}" y2="${yy}"/><text x="${L - 8}" y="${yy + 4}" text-anchor="end">${Math.round(max * (1 - k / 4) * 10) / 10}</text>`; }).join('');
    const xl = labels.map((l, i) => (n > 8 && i % 2) ? '' : `<text x="${xs[i]}" y="${H - 12}" text-anchor="middle">${l}</text>`).join('');
    let bandPath = ''; if (band) { const up = A.map((v, i) => [xs[i], y(v + band)]), lo = A.map((v, i) => [xs[i], y(v - band)]).reverse(); bandPath = `<path class="band" d="${smooth(up)} L${lo[0][0]} ${lo[0][1]} ${smooth(lo).replace(/^M[^C]*/, '')} Z"/>`; }
    const la = pa[n - 1][1], lb = pb[n - 1][1], gap = Math.abs(la - lb) < 16, ya = gap ? Math.min(la, lb) - 8 : la, yb = gap ? Math.max(la, lb) + 14 : lb;
    const [na, nb] = la <= lb ? [ya, yb] : [yb, ya];
    const mA = pa.map((p, i) => `<circle class="mk ma" data-i="${i}" style="--i:${i}" cx="${p[0]}" cy="${p[1]}" r="4.6"/>`).join('');
    const mB = pb.map((p, i) => `<rect class="mk mb" data-i="${i}" style="--i:${i}" x="${p[0] - 4.6}" y="${p[1] - 4.6}" width="9.2" height="9.2"/>`).join('');
    el.insertAdjacentHTML('beforeend', legend(names, 'line') + `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${el.dataset.label || 'Line chart'}: ${names[0]} and ${names[1]}"><defs><clipPath id="cp${id}"><rect class="cp" x="0" y="-10" width="0" height="${H + 20}"/></clipPath></defs>${grid}${xl}<g clip-path="url(#cp${id})">${bandPath}<path class="sb" d="${smooth(pb)}"/><path class="sa" d="${smooth(pa)}"/></g>${mB}${mA}<line class="guide" x1="0" x2="0" y1="${T}" y2="${H - Bm}"/><text class="lab la" x="${xs[n - 1] + 14}" y="${la <= lb ? na : nb}" text-anchor="start">${names[0]}</text><text class="lab lb" x="${xs[n - 1] + 14}" y="${la <= lb ? nb : na}" text-anchor="start">${names[1]}</text></svg><div class="tip"></div>`);
    const sv = $('svg.chart', el), rect = $('.cp', el), guide = $('.guide', el), tip = $('.tip', el);
    el._reveal = () => { if (reduce) { rect.setAttribute('width', W); return; } const t0 = performance.now(); (function s(t) { const k = clamp((t - t0) / 2200), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; rect.setAttribute('width', e * W); if (k < 1) requestAnimationFrame(s); })(t0); };
    sv.addEventListener('pointermove', ev => {
      const r = sv.getBoundingClientRect(), cr = el.getBoundingClientRect(), px = (ev.clientX - r.left) / r.width * W;
      const i = clamp(Math.round(((px || 0) - L) / ((W - L - R) / (n - 1))), 0, n - 1);
      guide.setAttribute('x1', xs[i]); guide.setAttribute('x2', xs[i]); guide.classList.add('on');
      $$('.mk', sv).forEach(m => m.classList.toggle('hot', +m.dataset.i === i));
      tip.innerHTML = `<b>${tr(labels[i])}</b><br>● ${tr(names[0])}: <b>${A[i]}</b><br>■ ${tr(names[1])}: <b>${B[i]}</b>`;
      tip.classList.add('on');
      const tx = r.left - cr.left + xs[i] / W * r.width + 16; tip.style.left = Math.min(tx, cr.width - tip.offsetWidth - 8) + 'px'; tip.style.top = (r.top - cr.top + Math.min(pa[i][1], pb[i][1]) / H * r.height - 20) + 'px';
    });
    sv.addEventListener('pointerleave', () => { guide.classList.remove('on'); tip.classList.remove('on'); $$('.mk', sv).forEach(m => m.classList.remove('hot')); });
  });

  $$('[data-barchart]').forEach(el => {
    const id = ++uid, A = nums(el.dataset.a), B = nums(el.dataset.b), labels = el.dataset.labels.split(','), names = (el.dataset.names || 'Series A,Series B').split(',');
    const W = 640, H = 300, L = 46, R = 16, T = 16, Bm = 36, n = A.length, max = niceMax(Math.max(...A, ...B) * 1.1), y = v => T + (1 - v / max) * (H - T - Bm), gw = (W - L - R) / n, bw = gw * .32;
    const grid = [0, 1, 2, 3, 4].map(k => { const yy = T + k * (H - T - Bm) / 4; return `<line class="gl" x1="${L}" x2="${W - R}" y1="${yy}" y2="${yy}"/><text x="${L - 8}" y="${yy + 4}" text-anchor="end">${Math.round(max * (1 - k / 4) * 10) / 10}</text>`; }).join('');
    const bars = A.map((a, i) => { const x0 = L + i * gw + gw / 2; return `<rect class="bar bar-a" style="--i:${i}" x="${x0 - bw - 2}" y="${y(a)}" width="${bw}" height="${H - Bm - y(a)}" rx="2"/><rect class="bar bar-b" style="--i:${i + .5};fill:url(#hx${id})" x="${x0 + 2}" y="${y(B[i])}" width="${bw}" height="${H - Bm - y(B[i])}" rx="2"/><text class="val" style="--i:${i}" x="${x0 - bw / 2 - 2}" y="${y(a) - 6}">${a}</text><text class="val" style="--i:${i + .5}" x="${x0 + bw / 2 + 2}" y="${y(B[i]) - 6}">${B[i]}</text><text x="${x0}" y="${H - 12}" text-anchor="middle">${labels[i]}</text>`; }).join('');
    el.insertAdjacentHTML('beforeend', legend(names, 'bar') + `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${el.dataset.label || 'Bar chart'}: ${names[0]} and ${names[1]}"><defs><pattern id="hx${id}" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" style="fill:var(--b-soft)"/><line x1="0" y1="0" x2="0" y2="6" style="stroke:var(--b)" stroke-width="2.5"/></pattern></defs>${grid}${bars}</svg>`);
  });

  $$('[data-rose]').forEach(el => {
    const A = nums(el.dataset.a), B = nums(el.dataset.b), names = (el.dataset.names || 'Series A,Series B').split(','), C = 160, Rr = 118, max = Math.max(...A, ...B);
    const wedge = (i, v, hw) => { const r = v / max * Rr, a0 = (i * 22.5 - hw) * Math.PI / 180, a1 = (i * 22.5 + hw) * Math.PI / 180; return `M${C} ${C} L${C + r * Math.sin(a0)} ${C - r * Math.cos(a0)} A${r} ${r} 0 0 1 ${C + r * Math.sin(a1)} ${C - r * Math.cos(a1)} Z`; };
    const rings = [.25, .5, .75, 1].map(f => `<circle class="rg" cx="${C}" cy="${C}" r="${Rr * f}"/>`).join('');
    const spokes = [0, 1, 2, 3, 4, 5, 6, 7].map(k => { const a = k * 45 * Math.PI / 180; return `<line class="rl" x1="${C}" y1="${C}" x2="${C + Rr * Math.sin(a)}" y2="${C - Rr * Math.cos(a)}"/>`; }).join('');
    const card = [['N', 0, -1], ['E', 1, 0], ['S', 0, 1], ['W', -1, 0]].map(([l, dx, dy]) => `<text class="card-l" x="${C + dx * (Rr + 22)}" y="${C + dy * (Rr + 22)}">${l}</text>`).join('');
    const pa = A.map((v, i) => `<path class="petal pa" style="--i:${i};transform-origin:${C}px ${C}px" d="${wedge(i, v, 9)}"/>`).join('');
    const pb = B.map((v, i) => `<path class="petal pb" style="--i:${i + 1};transform-origin:${C}px ${C}px" d="${wedge(i, v, 9)}"/>`).join('');
    el.insertAdjacentHTML('beforeend', `<svg class="rose" viewBox="0 0 320 320" role="img" aria-label="${el.dataset.label || 'Wind rose'}: ${names[0]} filled petals, ${names[1]} dashed outline">${rings}${spokes}${pa}${pb}<g class="sweep"><line class="sw" x1="${C}" y1="${C}" x2="${C}" y2="${C - Rr}"/></g>${card}</svg><div class="legend" style="justify-content:center"><span class="lg"><svg viewBox="0 0 28 14"><rect x="4" y="1" width="20" height="12" fill="var(--a)"/></svg>${names[0]}</span><span class="lg"><svg viewBox="0 0 28 14"><rect x="4" y="2" width="20" height="10" fill="none" stroke="var(--b)" stroke-width="2.2" stroke-dasharray="5 4"/></svg>${names[1]}</span></div>`);
    onIO.observe($('svg.rose', el));
  });

  const cio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('on'); if (e.target._reveal) e.target._reveal(); cio.unobserve(e.target); } }), { threshold: .35 });
  $$('.chart-card').forEach(c => cio.observe(c));
})();

/* @pagestamp gallery.html */
/* ---------- Gallery: reads gallery/captions.txt, finds the image files, filters by section, lightbox ---------- */
(function () {
  const host = $('#gallery'); if (!host) return;
  const CATS = [
    { id: 'phd', prefix: 'PhD', label: 'PhD' }, { id: 'conf', prefix: 'Conf', label: 'Conference' }, { id: 'work', prefix: 'WORK', label: 'Workshops' },
    { id: 'meet', prefix: 'Meet', label: 'Meetings' }, { id: 'events', prefix: 'Event', label: 'Events' }, { id: 'field', prefix: 'Field', label: 'Field' }, { id: 'visit', prefix: 'Visit', label: 'Visit' }, { id: 'myspace', prefix: 'MSpace', label: 'My Space' }
  ];
  /* Photo labels: workshop photos read 'Workshop Handled' (taught or conducted) or 'Workshop Attended'. Add an ID here for workshops attended. */
  const ATTENDED = new Set(['WORK_012']);
  /* Photo labels that differ from their category name, by event ID */
  const LABELS = { Meet_077: 'PhD Research' };
  const catLabel = e => LABELS[e.base] || (e.cat.id === 'work' ? (ATTENDED.has(e.base) ? 'Workshop Attended' : 'Workshop Handled') : e.cat.label);
  const DIR = 'gallery/', EXTS = ['jpg', 'jpeg', 'png', 'webp', 'JPG', 'JPEG', 'PNG', 'WEBP'], MAXG = 40;
  const segs = $$('.seg'), btns = segs.flatMap(sg => $$('button', sg)), empty = $('#gal-empty');
  segs.forEach(sg => { const i = document.createElement('i'); i.className = 'seg-ind'; sg.prepend(i); });
  const place = () => segs.forEach(sg => { const ind = $('.seg-ind', sg), b = $('[aria-pressed="true"]', sg); if (!b) { ind.style.width = '0px'; return; } sg.classList.toggle('my-on', b.dataset.f === 'myspace'); ind.style.width = b.offsetWidth + 'px'; ind.style.transform = `translateX(${b.offsetLeft}px)`; });
  window.__segPlace = place; place(); addEventListener('resize', place); addEventListener('load', place);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);

  let items = [], filter = 'all', lastExt = null; try { lastExt = sessionStorage.getItem('gal-ext') || null; } catch (err) { /* ignore */ }
  const pad = (n, w) => String(n).padStart(w, '0');
  const load = src => new Promise(res => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
  /* gallery/manifest.json lists every photo (extension and size) and gallery/t/ holds light WebP copies for the tiles. */
  const manifestP = fetch(DIR + 'manifest.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).catch(() => null); let MAN = null;
  async function find(base, hint) {
    if (MAN === null) MAN = await manifestP || false;
    if (MAN) { const m = MAN[base]; if (!m) return null; const qv = m.v ? '?v=' + m.v : ''; const im = await load(DIR + 't/' + base + '.webp' + qv); if (im) { im._full = DIR + base + '.' + m.e + qv; im._w = m.w; im._h = m.h; return im; } hint = m.e; }
    const order = hint ? [hint] : [...new Set([lastExt, ...EXTS].filter(Boolean))];
    for (const ext of order) { const im = await load(DIR + base + '.' + ext); if (im) { lastExt = ext; try { sessionStorage.setItem('gal-ext', ext); } catch (err) { /* ignore */ } return im; } }
    return null;
  }
  /* Line format:  ID | caption.   ID is PhD_001 for one photo, or PhD_001_01, PhD_001_02 ... for the photos of one event. */
  function parse(text) {
    const map = new Map(), order = [];
    text.split(/\r?\n/).forEach(line => {
      line = line.trim(); if (!line || line[0] === '#') return;
      const i = line.search(/[|\t]/), id = (i < 0 ? line : line.slice(0, i)).trim(), cap = i < 0 ? '' : line.slice(i + 1).trim();
      const m = id.match(/^([A-Za-z]+)_(\d+)(?:_(\d{1,2}))?(?:\.(\w+))?$/); if (!m) return;
      const cat = CATS.find(c => c.prefix.toLowerCase() === m[1].toLowerCase()); if (!cat) return;
      const base = m[1] + '_' + m[2];
      if (!map.has(base)) { map.set(base, { base, cat, cap: '', caps: {}, ext: null }); order.push(base); }
      const e = map.get(base);
      const dm = cap.match(/^\[(\d{4}-\d{2}(?:-\d{2})?)(?:\/(\d{2}))?\]\s*/); let c2 = cap; if (dm) { e.date = dm[1]; if (dm[2]) e.dateEnd = dm[2]; c2 = cap.slice(dm[0].length); }
      if (m[3]) e.caps[+m[3]] = c2; else { e.cap = c2; if (m[4]) e.ext = m[4]; }
    });
    const list = order.map(b => map.get(b));
    /* Newest first across all sections; undated events keep their order in captions.txt after the dated ones. */
    const key = e => e.date ? Date.parse(e.date.length === 7 ? e.date + '-01' : e.date) : null;
    return list.map((e, i) => ({ e, i, t: key(e) })).sort((a, b) => (a.t == null) - (b.t == null) || (b.t - a.t) || (a.i - b.i)).map(x => x.e);
  }
  async function resolve(e) {
    let im = await find(e.base, e.ext), list = [];
    if (im) list = [{ src: im._full || im.src, th: im._full ? im.src : '', w: im._w || im.naturalWidth, h: im._h || im.naturalHeight, cap: e.caps[1] || '' }];
    else for (let k = 1; k <= MAXG; k++) { const g = await find(e.base + '_' + pad(k, 2)); if (!g) break; list.push({ src: g._full || g.src, th: g._full ? g.src : '', w: g._w || g.naturalWidth, h: g._h || g.naturalHeight, cap: e.caps[k] || '' }); }
    return list;
  }
  const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  /* Likes: kept in this browser only (localStorage). There is no server, so counts are not shared between visitors. */
  const LK = 'gal-likes'; let liked = new Set();
  try { liked = new Set(JSON.parse(localStorage.getItem(LK) || '[]')); } catch (err) { /* storage unavailable */ }
  const saveLikes = () => { try { localStorage.setItem(LK, JSON.stringify([...liked])); } catch (err) { /* ignore */ } };
  const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.6-9.1C.9 8.6 2.6 5 6.1 5c2 0 3.3 1 3.9 2.1C10.6 6 11.9 5 13.9 5c3.5 0 5.2 3.6 3.7 6.9C19.5 16.4 12 21 12 21z" transform="translate(1.1 0)"/></svg>';
  function burst(btn) {
    const r = btn.getBoundingClientRect(); if (RM && RM.matches) return;
    for (let i = 0; i < 7; i++) { const h = document.createElement('i'); h.className = 'gfly'; h.textContent = '\u2665'; h.style.left = (r.left + r.width / 2) + 'px'; h.style.top = (r.top + r.height / 2) + 'px'; h.style.setProperty('--dx', (Math.random() * 70 - 35) + 'px'); h.style.setProperty('--dy', -(50 + Math.random() * 60) + 'px'); h.style.setProperty('--d', (Math.random() * .15) + 's'); document.body.append(h); setTimeout(() => h.remove(), 1300); }
  }
  function paintLikes() { $$('.glike').forEach(b => { const on = liked.has(b.dataset.id); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); const lk = $('#lb-like'); if (lk && lk.dataset.id) { const on = liked.has(lk.dataset.id); lk.classList.toggle('on', on); lk.setAttribute('aria-pressed', on); } }
  function toggleLike(id, btn) { if (liked.has(id)) liked.delete(id); else { liked.add(id); burst(btn); } saveLikes(); paintLikes(); }
  const fmtDate = (d, end) => { try { const dt = new Date(d.length === 7 ? d + '-01T12:00:00' : d + 'T12:00:00'); let l = (document.documentElement.lang || 'en'); if (l === 'en') l = 'en-GB'; if (end && d.length === 10) { const f = new Intl.DateTimeFormat(l, { day: 'numeric', month: 'long', year: 'numeric' }); if (f.formatRange) return f.formatRange(dt, new Date(d.slice(0, 8) + end + 'T12:00:00')); } return dt.toLocaleDateString(l, d.length === 7 ? { month: 'long', year: 'numeric' } : { day: 'numeric', month: 'long', year: 'numeric' }); } catch (err) { return d; } };
  function build(e, list) {
    const f = document.createElement('figure'); f.className = 'gi' + (list.length > 1 ? ' multi' : ''); f.dataset.cat = e.cat.id; f.dataset.cursor = 'View'; f.tabIndex = 0; f.hidden = false;
    const cap = e.cap || list[0].cap;
    f.innerHTML = `<div class="gwrap"><div class="gimg${list.length === 1 && Math.abs(list[0].w / list[0].h / 1.5 - 1) > .12 ? ' fillbox' : ''}">${list.length === 1 && Math.abs(list[0].w / list[0].h / 1.5 - 1) > .12 ? `<i class="gfill" style="background-image:url('${esc(list[0].th || list[0].src)}')"></i>` : ''}<img src="${esc(list[0].th || list[0].src)}" width="${list[0].w}" height="${list[0].h}" alt="${esc(cap)}" decoding="async">${list.slice(1).map(p => `<img class="gx" src="${esc(p.th || p.src)}" alt="" decoding="async">`).join('')}<button type="button" class="glike" data-id="${esc(e.base)}" aria-pressed="false" aria-label="Like this photo" data-i18n-skip>${HEART}</button>${list.length > 1 ? `<span class="gbadge" aria-hidden="true" data-i18n-skip><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="3" y="7" width="13" height="13" rx="2"/><path d="M8 4h11a2 2 0 0 1 2 2v11"/></svg>${list.length}</span>` : ''}</div></div><figcaption><div class="gmeta"><b class="cat-${e.cat.id}">${esc(catLabel(e))}</b>${e.date ? `<i class="sep" aria-hidden="true">|</i><time datetime="${e.date}" data-i18n-skip>${fmtDate(e.date, e.dateEnd)}</time>` : ''}</div>${cap ? `<span class="gcap">${esc(cap)}</span>` : ''}</figcaption>`;
    const lb0 = f.querySelector('.glike'); lb0.addEventListener('click', ev => { ev.stopPropagation(); ev.preventDefault(); toggleLike(e.base, lb0); }); lb0.addEventListener('keydown', ev => ev.stopPropagation());
    paintLikes();
    if (list.length > 1) slideshow(f, list);
    return f;
  }
  /* Carousel for events with several photos: photos slide in from the right on a loop,
     autoplay pauses on hover, off screen, hidden tab or reduced motion; arrows, dots and swipe work too. */
  const RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)');
  const seed = { n: 0 };
  function slideshow(f, list) {
    const box = f.querySelector('.gimg'), imgs = [...box.querySelectorAll('img')]; const N = imgs.length; if (N < 2) return;
    const track = document.createElement('div'); track.className = 'gtrack';
    const r0 = 1.5;
    imgs.forEach((im, j) => {
      im.classList.remove('gx'); const p = list[j], odd = p && Math.abs(p.w / p.h / r0 - 1) > .12;
      if (!odd) { track.append(im); return; }
      const w = document.createElement('div'); w.className = 'gslide'; const bg = document.createElement('i'); bg.style.backgroundImage = `url("${p.th || p.src}")`; im.classList.add('ct'); w.append(bg, im); track.append(w);
    });
    track.append(imgs[0].cloneNode(true)); track.lastChild.setAttribute('alt', ''); track.lastChild.removeAttribute('loading');
    box.prepend(track);
    const mk = (cls, label, svg) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'gnav ' + cls; b.setAttribute('aria-label', label); b.innerHTML = svg; return b; };
    const prev = mk('prev', 'Previous photo', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>');
    const next = mk('next', 'Next photo', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>');
    const dots = document.createElement('div'); dots.className = 'gdots'; dots.innerHTML = imgs.map((_, j) => `<i data-j="${j}"></i>`).join('');
    box.append(prev, next, dots);
    const di = [...dots.children]; let k = 0, vis = false, hov = false, busy = false, t = 0;
    const all = () => [...track.children].map(c => c.tagName === 'IMG' ? c : c.querySelector('img'));
    const paint = () => { di.forEach((d, j) => d.classList.toggle('on', j === k % N)); all().forEach((im, j) => im.classList.toggle('on', j === k)); };
    const go = (n, anim = true) => {
      track.style.transition = anim ? '' : 'none'; k = n; track.style.transform = `translate3d(${-k * 100}%,0,0)`; paint();
      if (!anim) { void track.offsetWidth; track.style.transition = ''; }
    };
    let fin = 0;
    const settle = () => { clearTimeout(fin); busy = false; if (k >= N) go(0, false); };
    track.addEventListener('transitionend', e => { if (e.target === track) settle(); });
    const step = d => {
      if (busy) return;
      busy = true; clearTimeout(fin); fin = setTimeout(settle, 1350); /* fallback if transitionend never fires */
      if (d > 0) go(k + 1);
      else { if (k === 0) go(N, false); requestAnimationFrame(() => go(k - 1)); }
    };
    go(0, false);
    const stop = e => { e.stopPropagation(); e.preventDefault(); };
    prev.addEventListener('click', e => { stop(e); step(-1); }); next.addEventListener('click', e => { stop(e); step(1); });
    dots.addEventListener('click', e => { const j = e.target.dataset && e.target.dataset.j; if (j == null) return; stop(e); if (!busy && +j !== k % N) { busy = true; clearTimeout(fin); fin = setTimeout(settle, 1350); go(+j); } });
    let x0 = null; box.addEventListener('pointerdown', e => { x0 = e.clientX; }); box.addEventListener('pointerup', e => { if (x0 != null && Math.abs(e.clientX - x0) > 40) { step(e.clientX < x0 ? 1 : -1); box.dataset.sw = 1; setTimeout(() => delete box.dataset.sw, 50); } x0 = null; });
    box.addEventListener('click', e => { if (box.dataset.sw) { e.stopPropagation(); e.preventDefault(); } }, true);
    const tick = () => { if (!f.isConnected) { clearInterval(t); return; } if (vis && !hov && !document.hidden && !(RM && RM.matches)) step(1); };
    const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(en => { vis = en.isIntersecting; })) : null;
    if (io) io.observe(f); else vis = true;
    f.addEventListener('mouseenter', () => { hov = true; }); f.addEventListener('mouseleave', () => { hov = false; });
    setTimeout(() => { if (f.isConnected) t = setInterval(tick, 4200); }, (seed.n++ % 4) * 900);
  }
  function apply() {
    let shown = 0;
    items.forEach(it => { const hide = !revealed || !it.ok || (filter === 'all' ? it.e.cat.id === 'myspace' : it.e.cat.id !== filter); it.el.hidden = hide; if (!hide) { it.el.classList.remove('pop'); void it.el.offsetWidth; it.el.style.animationDelay = Math.min(shown, 14) * 55 + 'ms'; it.el.classList.add('pop'); shown++; } });
    empty.hidden = shown > 0 || !(filter === 'myspace' ? msDone : done);
  }
  btns.forEach(b => b.addEventListener('click', () => { btns.forEach(x => x.setAttribute('aria-pressed', x === b)); filter = b.dataset.f; place(); apply(); }));

  let done = false, msDone = false, revealed = true; /* progressive: each tile appears as soon as its thumbnail is ready, with the loading bar above (the earlier 'reveal together' version waited for every photo and looked blank on slow connections) */
  (async function init() {
    if (!SITE.galleryOn) { empty.hidden = false; empty.textContent = 'The gallery is temporarily switched off.'; return; }
    let text = '';
    try { const r = await fetch(DIR + 'captions.txt', { cache: 'no-cache' }); if (r.ok) text = await r.text(); else console.warn('[gallery] gallery/captions.txt not found (HTTP ' + r.status + ')'); } catch (err) { console.warn('[gallery] could not read gallery/captions.txt', err); }
    if (!text && location.protocol === 'file:') { empty.hidden = false; empty.textContent = 'Preview note: browsers block reading captions.txt when the page is opened by double-clicking the file. Open the site through GitHub Pages, or run "python -m http.server" in this folder and visit http://localhost:8000.'; }
    const entries = parse(text);
    items = entries.map(e => { const el = document.createElement('figure'); el.hidden = true; host.append(el); return { e, el, ok: false, list: [] }; });
    /* Everything except My Space loads first (progress bar above). My Space then loads in the background: its button fills like a progress bar, and its photos can already be opened while they arrive. */
    const A = items.filter(it => it.e.cat.id !== 'myspace'), B = items.filter(it => it.e.cat.id === 'myspace');
    let proc = 0, loaded = 0, okN = 0, shownP = 0;
    const bar = document.createElement('div'); bar.className = 'gload'; bar.setAttribute('role', 'progressbar'); bar.setAttribute('aria-label', 'Loading photos');
    bar.innerHTML = '<div class="gl-top"><span class="gl-t" data-i18n-skip>Loading photos</span><span class="gl-p" data-i18n-skip>0%</span></div><div class="gl-bar"><i></i></div>';
    host.before(bar);
    const upd = fin => {
      const tot = A.length + okN, p = fin ? 1 : Math.min(.99, (proc + loaded) / Math.max(1, tot)); shownP = Math.max(shownP, p);
      const v = Math.round(shownP * 100); bar.querySelector('i').style.transform = `scaleX(${shownP})`; bar.querySelector('.gl-p').textContent = v + '%'; bar.setAttribute('aria-valuenow', v);
      if (fin) setTimeout(() => { bar.classList.add('done'); setTimeout(() => bar.remove(), 700); }, 450);
    };
    upd();
    const myBtn = $('.seg-my'), msN = { proc: 0, loaded: 0, ok: 0 };
    const msUpd = fin => { if (!myBtn) return; const p = fin ? 1 : Math.min(.99, (msN.proc + msN.loaded) / Math.max(1, B.length + msN.ok)); myBtn.style.setProperty('--p', p); if (fin) setTimeout(() => { myBtn.classList.remove('filling'); myBtn.removeAttribute('aria-busy'); }, 700); };
    if (myBtn && B.length) { myBtn.classList.add('filling'); myBtn.setAttribute('aria-busy', 'true'); myBtn.style.setProperty('--p', 0); }
    const shownNow = e => filter === 'all' ? e.cat.id === 'myspace' ? false : true : e.cat.id === filter;
    setTimeout(() => { if (!revealed) { revealed = true; apply(); } }, 15000);   /* slow connection: show what has loaded after 15 s and let the rest join as it arrives */
    const runPool = async (list, ms) => {
      let next = 0;
      const worker = async () => {
        while (next < list.length) {
          const it = list[next++], l = await resolve(it.e);
          if (l.length) {
            const el = build(it.e, l); el.hidden = !revealed || !shownNow(it.e); it.el.replaceWith(el); it.el = el; it.list = l; it.ok = true; if (ms) msN.ok++; else okN++;
            const im = el.querySelector('img'), ok = () => { if (im.dataset.d) return; im.dataset.d = 1; el.classList.add('ready'); if (ms) { msN.loaded++; msUpd(msDone && msN.loaded >= msN.ok); } else { loaded++; upd(done && loaded >= okN); } };
            if (im.complete && im.naturalWidth) ok(); else { im.addEventListener('load', ok); im.addEventListener('error', ok); }
            if (window.__i18nAdd) window.__i18nAdd(el); wire(it);
          }
          if (ms) { msN.proc++; msUpd(); } else { proc++; upd(); }
        }
      };
      await Promise.all([worker(), worker(), worker(), worker(), worker(), worker()]);
    };
    await runPool(A, false);
    done = true; revealed = true; apply(); upd(loaded >= okN);
    A.filter(it => !it.ok).forEach(it => it.el.remove());
    await runPool(B, true);
    msDone = true; apply(); msUpd(msN.loaded >= msN.ok);
    B.filter(it => !it.ok).forEach(it => it.el.remove());
  })();

  /* Lightbox: every photo of the visible items, event photos in order */
  /* place names in captions become links to their institutes */
  const CAPL = [['CEFE-CNRS', 'https://www.cefe.cnrs.fr/en/research-dpt/functional-ecology/forecast-en'], ['ACARR, CUSAT', 'https://acarr.cusat.ac.in/'], ['CGMLI', 'https://home.iiserb.ac.in/~kumarp/'], ['TROPMET-2026', 'https://tropmet26.ncmrwf.gov.in/#/']];
  const capLinks = (el, text) => { const re = new RegExp(CAPL.map(x => x[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g'); let last = 0, m; while ((m = re.exec(text))) { if (m.index > last) el.append(document.createTextNode(text.slice(last, m.index))); const a = document.createElement('a'); a.href = CAPL.find(x => x[0] === m[0])[1]; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = m[0]; a.addEventListener('click', ev => ev.stopPropagation()); el.append(a); last = m.index + m[0].length; } if (last < text.length) el.append(document.createTextNode(text.slice(last))); };
  const lb = $('#lb'), img = $('#lb-img'), cap = $('#lb-cap'), count = $('#lb-count'); let slides = [], cur = 0; const warm = new Set();
  function slidesNow() { slides = []; items.forEach(it => { if (!it.ok || it.el.hidden) return; it.list.forEach((p, k) => slides.push({ base: it.e.base, src: p.src, th: p.th, cap: p.cap || it.e.cap, cat: catLabel(it.e), k, n: it.list.length })); }); }
  function show(i) {
    if (!slides.length) return; cur = (i + slides.length) % slides.length; const s = slides[cur];
    if (s.th && !warm.has(s.src)) { img.src = s.th; const fl = new Image(); fl.src = s.src; fl.decode().then(() => { warm.add(s.src); if (slides[cur] === s) img.src = s.src; }).catch(() => {}); } else img.src = s.src;
    img.alt = s.cap || '';
    [1, 2].forEach(d => { const nb = slides[(cur + d) % slides.length]; if (nb && !warm.has(nb.src)) { const x = new Image(); x.src = nb.src; x.decode().then(() => warm.add(nb.src)).catch(() => {}); } }); const lkb = $('#lb-like'); if (lkb) { lkb.dataset.id = s.base; paintLikes(); }
    cap.innerHTML = ''; const b = document.createElement('b'); b.textContent = tr(s.cat); cap.append(b); if (s.cap) capLinks(cap, tr(s.cap));
    count.textContent = pad(cur + 1, 2) + ' / ' + pad(slides.length, 2) + (s.n > 1 ? '  ·  ' + (s.k + 1) + '/' + s.n : '');
  }
  /* Lightbox autoplay: every 6 s the next photo slides in. Any manual action restarts the timer. Off for reduced motion until Play is pressed. */
  const AUTO_MS = 6000; let auto = !(RM && RM.matches), atimer = 0, moving = false;
  const prog = document.createElement('div'); prog.className = 'lb-prog'; prog.innerHTML = '<i></i>'; lb.append(prog);
  const play = document.createElement('button'); play.type = 'button'; play.className = 'lb-play'; lb.append(play);
  const paintPlay = () => { play.innerHTML = auto ? '<svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M7 4.5l12 7.5-12 7.5z"/></svg>'; play.setAttribute('aria-label', auto ? 'Pause slideshow' : 'Play slideshow'); play.setAttribute('aria-pressed', auto); };
  const stopTimer = () => { clearTimeout(atimer); const pi = prog.firstChild; pi.style.transition = 'none'; pi.style.transform = 'scaleX(0)'; };
  const armTimer = () => {
    stopTimer(); if (!auto || !lb.classList.contains('open')) return;
    const pi = prog.firstChild; void pi.offsetWidth; pi.style.transition = `transform ${AUTO_MS}ms linear`; pi.style.transform = 'scaleX(1)';
    atimer = setTimeout(() => { if (document.hidden) { armTimer(); return; } go(cur + 1, 1); }, AUTO_MS);
  };
  async function go(i, dir) {
    if (!slides.length || moving) return; moving = true; stopTimer();
    const n = (i + slides.length) % slides.length, nx = new Image(); nx.src = slides[n].src; try { await nx.decode(); warm.add(slides[n].src); } catch (e) { /* show anyway */ }
    const still = (RM && RM.matches) || !img.animate;
    if (!still) await img.animate([{ transform: 'translate3d(0,0,0)', opacity: 1 }, { transform: `translate3d(${-dir * 7}%,0,0) scale(.97)`, opacity: 0 }], { duration: 420, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' }).finished.catch(() => {});
    show(n);
    if (!still) { const a = img.animate([{ transform: `translate3d(${dir * 7}%,0,0) scale(.97)`, opacity: 0 }, { transform: 'translate3d(0,0,0) scale(1)', opacity: 1 }], { duration: 760, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'both' }); cap.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 700, easing: 'cubic-bezier(.16,1,.3,1)' }); await a.finished.catch(() => {}); img.getAnimations().forEach(x => x.cancel()); }
    moving = false; armTimer();
  }
  play.addEventListener('click', e => { e.stopPropagation(); auto = !auto; paintPlay(); if (auto) armTimer(); else stopTimer(); });
  paintPlay();
  function wire(it) {
    const open = () => { slidesNow(); const first = slides.findIndex(s => s.src === it.list[0].src); show(first < 0 ? 0 : first); lb.classList.add('open'); paintPlay(); armTimer(); };
    it.el.addEventListener('click', open); it.el.addEventListener('keydown', e => { if (e.key === 'Enter') open(); });
  }
  const lkb0 = $('#lb-like'); if (lkb0) lkb0.addEventListener('click', e => { e.stopPropagation(); toggleLike(lkb0.dataset.id, lkb0); });
  const close = () => { lb.classList.remove('open'); stopTimer(); };
  $('#lb-close').onclick = close; $('#lb-prev').onclick = () => go(cur - 1, -1); $('#lb-next').onclick = () => go(cur + 1, 1);
  lb.addEventListener('click', e => { if (e.target === lb) close(); });
  document.addEventListener('keydown', e => { if (!lb.classList.contains('open')) return; if (e.key === 'Escape') close(); if (e.key === 'ArrowLeft') go(cur - 1, -1); if (e.key === 'ArrowRight') go(cur + 1, 1); if (e.key === ' ') { e.preventDefault(); play.click(); } });
  let x0 = null;
  lb.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', e => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 50) show(cur + (dx < 0 ? 1 : -1)); x0 = null; });
})();
/* @endpagestamp */

/* @pagestamp workshops.html */
/* ---------- Workshops page: click a photo to enlarge (full-quality original, arrows within the same workshop) ---------- */
(function () {
  const groups = $$('.wk-pics'); if (!groups.length) return;
  let box = $('#wk-lb');
  if (!box) {
    box = document.createElement('div'); box.id = 'wk-lb'; box.className = 'lightbox'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
    box.innerHTML = '<button type="button" class="lb-btn lb-close" aria-label="Close">&times;</button><button type="button" class="lb-btn lb-prev" aria-label="Previous photo">&#8249;</button><img alt=""><button type="button" class="lb-btn lb-next" aria-label="Next photo">&#8250;</button><div class="lb-count"></div>';
    document.body.appendChild(box);
  }
  const im = box.querySelector('img'), cnt = box.querySelector('.lb-count'), pv = box.querySelector('.lb-prev'), nx = box.querySelector('.lb-next');
  let list = [], cur = 0;
  const show = i => {
    cur = (i + list.length) % list.length; const el = list[cur];
    im.src = el.currentSrc || el.src; im.alt = el.alt;
    const f = new Image(); f.src = el.dataset.full; f.decode().then(() => { if (list[cur] === el) im.src = f.src; }).catch(() => { if (list[cur] === el) im.src = el.dataset.full; });
    cnt.textContent = list.length > 1 ? (cur + 1) + ' / ' + list.length : '';
    pv.hidden = nx.hidden = list.length < 2;
  };
  const close = () => box.classList.remove('open');
  groups.forEach(g => {
    const imgs = $$('img[data-full]', g);
    imgs.forEach(el => {
      const open = () => { list = imgs; show(imgs.indexOf(el)); box.classList.add('open'); };
      el.addEventListener('click', open); el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
    });
  });
  box.querySelector('.lb-close').onclick = close; pv.onclick = () => show(cur - 1); nx.onclick = () => show(cur + 1);
  box.addEventListener('click', e => { if (e.target === box) close(); });
  document.addEventListener('keydown', e => { if (!box.classList.contains('open')) return; if (e.key === 'Escape') close(); if (e.key === 'ArrowLeft') show(cur - 1); if (e.key === 'ArrowRight') show(cur + 1); });
  addEventListener('pagehide', close);
})();
/* @endpagestamp */

/* @pagestamp contact.html */
/* ---------- Contact: appointment request (30-minute slots, rolling window, IST). Busy dates come from data-blocked on the page. ---------- */
(function () {
  const root = $('#appt'); if (!root) return;
  const D = root.dataset, DAYS = D.days.split(',').map(Number), STEP = +D.step || 30, hm = t => { const x = t.split(':').map(Number); return x[0] * 60 + x[1]; }, T0 = hm(D.start), T1 = hm(D.end), S0 = hm(D.satStart || D.start), S1 = hm(D.satEnd || D.end), XT = (D.extra || '').split(',').filter(Boolean), wkd = d => d.getDay() === 6 || (d.getDay() === 0 && XT.includes(ymd(d))), rng = d => HRS[ymd(d)] ? HRS[ymd(d)].map(hm) : (wkd(d) ? [S0, S1] : [T0, T1]);
  let LEN = 30; const lenNow = () => { const r = $('input[name="aplen"]:checked', root); return r ? +r.value : 30; };
  const BLK = (D.blocked || '').split(',').filter(Boolean).map(r => r.split('/'));
  const pad2 = n => String(n).padStart(2, '0'), ymd = d => d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  /* "today" in IST regardless of the visitor's own time zone */
  const nowIST = () => new Date(Date.now() + 330 * 60000 + new Date().getTimezoneOffset() * 60000);
  const today = nowIST(), first = new Date(today.getFullYear(), today.getMonth(), today.getDate() + (today.getHours() < 8 ? 1 : 2)), last = new Date(today.getFullYear(), today.getMonth() + (+D.months || 2), today.getDate());
  const EP = D.endpoint || ''; let BUSY = [], OFF = new Set(), NOTES = {}, HRS = {}, live = false;   /* live = availability and booking go through the Google Calendar script */
  const blocked = d => BLK.some(([a, b]) => ymd(d) >= a && ymd(d) <= (b || a)) || OFF.has(ymd(d));
  const open = d => d >= first && d <= last && (DAYS.includes(d.getDay()) || XT.includes(ymd(d))) && !blocked(d);
  const stamp = (d, lab) => Date.parse(ymd(d) + 'T' + lab + ':00+05:30');
  const free = (d, lab, len) => { const s = stamp(d, lab), e = s + len * 60000; return Date.now() < Date.parse(ymd(d) + 'T00:00:00+05:30') - 16 * 3600e3 && !BUSY.some(([a, b]) => s < b && e > a); };
  const anyFree = d => { if (!live) return true; const [a, z] = rng(d); for (let t = a; t + 30 <= z; t += STEP) if (free(d, pad2(Math.floor(t / 60)) + ':' + pad2(t % 60), 30)) return true; return false; };
  const cal = $('#ap-cal'), slots = $('#ap-slots'), mon = $('#ap-month'), sel = $('#ap-sel'), stat = $('#ap-stat');
  const loc = () => { let l = document.documentElement.lang || 'en'; return l === 'en' ? 'en-GB' : l; };
  let chosen = null, day = null, view = new Date(first.getFullYear(), first.getMonth(), 1);
  const pickView = () => { const fo = new Date(first); while (fo <= last && !(open(fo) && anyFree(fo))) fo.setDate(fo.getDate() + 1); view = new Date(fo.getFullYear(), fo.getMonth(), 1); }; /* start on the month of the first bookable day */
  pickView();
  const fmtD = d => { try { return d.toLocaleDateString(loc(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { return ymd(d); } };
  function drawCal() {
    const y = view.getFullYear(), m = view.getMonth(); let h = '';
    try { mon.textContent = view.toLocaleDateString(loc(), { month: 'long', year: 'numeric' }); } catch (e) { mon.textContent = (m + 1) + '/' + y; }
    for (let k = 0; k < 7; k++) { const wd = new Date(2024, 0, 7 + k); let n; try { n = wd.toLocaleDateString(loc(), { weekday: 'short' }); } catch (e) { n = 'SMTWTFS'[k]; } h += `<span class="wd">${n}</span>`; }
    const lead = new Date(y, m, 1).getDay(); for (let k = 0; k < lead; k++) h += '<span></span>';
    const nd = new Date(y, m + 1, 0).getDate();
    const t0 = new Date(); t0.setHours(0, 0, 0, 0);
    for (let n = 1; n <= nd; n++) { const d = new Date(y, m, n), ok = open(d), full = ok && !anyFree(d), tap = !ok && d >= t0, why = tap ? whyOf(d) : ''; h += `<button type="button" class="ad${ok ? (full ? ' full' : '') : ' off'}${tap ? ' tap' : ''}${(day && ymd(day) === ymd(d)) || (tap && noteDay === ymd(d)) ? ' on' : ''}" data-d="${ymd(d)}" ${ok ? '' : (tap ? 'aria-disabled="true"' : 'disabled')}${why ? ` title="${hx(why)}"` : ''}>${n}</button>`; }
    cal.innerHTML = h; calNote();
    $('#ap-prev').disabled = view <= new Date(first.getFullYear(), first.getMonth(), 1); $('#ap-next').disabled = view >= new Date(last.getFullYear(), last.getMonth(), 1);
  }
  /* any future day that cannot be booked (holiday, vacation, Sunday, blocked, not open yet) shows its reason under the month,
     on mouse hover on a computer and on a tap on a phone; nothing shows otherwise. Runs of days with the same reason are shown together. */
  let noteDay = null, hoverDay = null;
  function hx(t) { return String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]); }
  const atK = k => { const [y, m, n] = k.split('-').map(Number); return new Date(y, m - 1, n); };
  function whyOf(d) {
    const nt = NOTES[ymd(d)]; if (nt && nt.all && nt.why) return nt.why;
    if (d < first) return tr('Booking closed for this day');
    if (d > last) return tr('Not yet open for booking');
    if (d.getDay() === 0) { try { return d.toLocaleDateString(loc(), { weekday: 'long' }); } catch (e) { return 'Sunday'; } }
    return '';
  }
  function calNote() {
    let el = $('#ap-calnote', root); if (!el) { el = document.createElement('div'); el.id = 'ap-calnote'; el.setAttribute('aria-live', 'polite'); cal.after(el); }
    const k = hoverDay || noteDay; if (!k) { el.innerHTML = ''; return; }
    const d0 = atK(k), why = whyOf(d0), nt = NOTES[k], t0 = new Date(); t0.setHours(0, 0, 0, 0);
    let a = d0, b = d0;
    if (nt && nt.all) {
      const same = d => { const x = NOTES[ymd(d)]; return x && x.all && x.why === nt.why; };
      for (;;) { const p = new Date(a); p.setDate(p.getDate() - 1); if (p < t0 || !same(p)) break; a = p; }
      for (;;) { const q = new Date(b); q.setDate(q.getDate() + 1); if (!same(q)) break; b = q; }
    }
    const f = d => { try { return d.toLocaleDateString(loc(), { day: 'numeric', month: 'long' }); } catch (e) { return d.getDate() + '/' + (d.getMonth() + 1); } };
    const span = +a === +b ? f(a) : (a.getMonth() === b.getMonth() ? a.getDate() + '–' + f(b) : f(a) + '–' + f(b));
    const msg = why ? tr('Not available on {d}. Reason: {r}.').replace('{r}', why) : tr('Not available on {d}.');
    el.innerHTML = `<div class="apwk apblk">${hx(msg.replace('{d}', span))}</div>`;
  }
  function blkMsg(n) { if (n.r) return (n.why ? tr('Not available between {t} IST. Reason: {r}.') : tr('Not available between {t} IST.')).replace('{t}', n.r.map(x => x[0] + '–' + x[1]).join(', ')).replace('{r}', n.why); return (n.from ? (n.why ? tr('Not available from {t} IST. Reason: {r}.') : tr('Not available from {t} IST.')) : (n.why ? tr('Not available before {t} IST. Reason: {r}.') : tr('Not available before {t} IST.'))).replace('{t}', n.from || n.until).replace('{r}', n.why); }
  /* is a taken slot taken because of the day's block (and not a booking)? */
  function inBlk(n, t) { if (!n) return false; const m = s => { const x = s.split(':').map(Number); return x[0] * 60 + x[1]; }; if (n.r) return n.r.some(x => m(t) < m(x[1]) && m(t) + LEN > m(x[0])); return n.until ? m(t) < m(n.until) : m(t) + LEN > m(n.from); }
  function drawSlots() {
    if (!day) { slots.innerHTML = ''; return; }
    const [a, z] = rng(day); let h = `<div class="apd">${fmtD(day)}</div>` + (live && NOTES[ymd(day)] ? `<div class="apwk apblk" role="alert">${blkMsg(NOTES[ymd(day)])}</div>` : '') + (wkd(day) ? `<div class="apwk" role="alert">${tr('Weekend appointments may or may not be available and will be confirmed upon submission.')}</div>` : '') + '<div class="apt">';
    for (let t = a; t + LEN <= z; t += STEP) { const lab = pad2(Math.floor(t / 60)) + ':' + pad2(t % 60); if (live && !free(day, lab, LEN)) { h += `<button type="button" class="as taken" data-t="${lab}" data-taken="1" aria-disabled="true" title="${tr('Booked / unavailable')}">${lab}</button>`; continue; } h += `<button type="button" class="as${chosen === ymd(day) + ' ' + lab ? ' on' : ''}" data-t="${lab}">${lab}</button>`; }
    slots.innerHTML = h + '</div>';
  }
  /* meeting mode: offline shows a note that in-person meetings depend on availability */
  { const md = $('#ap-mode', root), mn = $('#ap-mnote', root); if (md && mn) { const f = () => { mn.hidden = md.value !== 'offline'; }; md.addEventListener('change', f); f(); } }
  cal.addEventListener('mouseover', e => { const a = e.target.closest('.ad'); if (!a) return; const k = a.classList.contains('tap') ? a.dataset.d : null; if (k !== hoverDay && matchMedia('(hover: hover)').matches) { hoverDay = k; calNote(); } });
  cal.addEventListener('mouseleave', () => { if (hoverDay) { hoverDay = null; calNote(); } });
  cal.addEventListener('click', e => { const b = e.target.closest('.ad'); if (!b || b.disabled) return; if (b.classList.contains('tap')) { noteDay = noteDay === b.dataset.d ? null : b.dataset.d; drawCal(); return; } noteDay = null; const [y, m, n] = b.dataset.d.split('-').map(Number); day = new Date(y, m - 1, n); chosen = null; sel.textContent = tr('No slot chosen yet'); drawCal(); drawSlots(); });
  slots.addEventListener('click', e => {
    const b = e.target.closest('.as'); if (!b) return; if (b.dataset.taken) { chosen = null; const nb = NOTES[ymd(day)]; sel.textContent = inBlk(nb, b.dataset.t) ? blkMsg(nb) : tr('This slot is booked or unavailable. Please choose another time.'); drawSlots(); return; } chosen = ymd(day) + ' ' + b.dataset.t;
    const t = b.dataset.t.split(':').map(Number), end = t[0] * 60 + t[1] + LEN; sel.textContent = fmtD(day) + ', ' + b.dataset.t + ' to ' + pad2(Math.floor(end / 60)) + ':' + pad2(end % 60) + ' IST'; drawSlots();
  });
  $$('input[name="aplen"]', root).forEach(r => r.addEventListener('change', () => { LEN = lenNow(); chosen = null; sel.textContent = tr('No slot chosen yet'); drawSlots(); }));
  $('#ap-prev').addEventListener('click', () => { view = new Date(view.getFullYear(), view.getMonth() - 1, 1); drawCal(); });
  $('#ap-next').addEventListener('click', () => { view = new Date(view.getFullYear(), view.getMonth() + 1, 1); drawCal(); });
  addEventListener('langchange', () => { drawCal(); drawSlots(); });
  $('#ap-form').addEventListener('submit', e => {
    e.preventDefault(); const say = (m, bad) => { stat.textContent = tr(m); stat.classList.toggle('bad', !!bad); };
    const name = $('#ap-name').value.trim(), email = $('#ap-email').value.trim(), topic = $('#ap-topic').value.trim();
    if (!chosen) { say('Please choose a day and a time.', true); return; }
    if (!name || !email || !topic) { say('Please fill in all fields.', true); return; }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { say('Enter a valid email address.', true); return; }
    const t = chosen.split(' ')[1].split(':').map(Number), end = t[0] * 60 + t[1] + LEN, when = chosen.split(' ')[0] + ', ' + chosen.split(' ')[1] + ' to ' + pad2(Math.floor(end / 60)) + ':' + pad2(end % 60) + ' IST';
    if (live) {
      const vt = window.__otp && window.__otp.ap ? window.__otp.ap.token() : '';
      if (!vt) { say('Please verify your email with the OTP first.', true); return; }
      const btn = $('#ap-send'); btn.disabled = true; say('');
      const lab = btn.textContent.trim(); btn.innerHTML = '<span class="apl"></span>'; const al = btn.firstChild; al.textContent = tr('Sending...');
      btn.classList.remove('done'); void btn.offsetWidth; btn.classList.add('sending');
      const reset = () => { btn.classList.remove('sending', 'done'); btn.innerHTML = ''; btn.textContent = lab; btn.disabled = false; }; let ok = false;
      fetch(EP, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ name, email, topic, len: LEN, mode: ($('#ap-mode', root) || {}).value === 'offline' ? 'offline' : 'online', start: stamp(day, chosen.split(' ')[1]), website: '', vtoken: vt }) })
        .then(r => r.json()).then(r => {
          if (r.ok) { ok = true; btn.classList.remove('sending'); btn.classList.add('done'); al.innerHTML = '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>' + tr('Sent'); setTimeout(reset, 5000); say('Your appointment request has been forwarded to Anandu. He will get back to you via email. Thank you!'); chosen = null; sel.textContent = tr('No slot chosen yet'); $('#ap-form').reset(); loadLive(); }
          else if (r.error === 'unverified') { say('Verification expired. Send a new OTP.', true); if (window.__otp && window.__otp.ap) window.__otp.ap.reset('Verification expired. Send a new OTP.'); }
          else if (r.error === 'taken' || r.error === 'too_soon' || r.error === 'hours') { say('That time is no longer available. Please choose another.', true); chosen = null; sel.textContent = tr('No slot chosen yet'); loadLive(); }
          else say('Something went wrong. Please email me directly.', true);
        }).catch(() => say('Something went wrong. Please email me directly.', true)).finally(() => { if (!ok) reset(); });
      return;
    }
    const subject = `Appointment request: ${when}`, body = `Requested slot (${LEN} minutes): ${when}\nName: ${name}\nEmail: ${email}\n\nTopic:\n${topic}`;
    say('Opening your email app.'); location.href = `mailto:${D.to}?cc=${SITE.cc}&subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  });
  function loadLive() {
    if (!EP) return;
    fetch(EP, { cache: 'no-store' }).then(r => r.json()).then(r => {
      BUSY = (r.busy || []).map(x => [+x[0], +x[1]]); OFF = new Set(r.daysOff || []); NOTES = r.notes || {}; HRS = r.hrs || {}; (r.xt || []).forEach(k => { if (!XT.includes(k)) XT.push(k); }); live = true; pickView(); drawCal(); drawSlots();
    }).catch(() => { live = false; });
  }
  drawCal(); loadLive();
})();
/* @endpagestamp */

/* @pagestamp contact.html */
/* ---------- Contact: email check by OTP (sent by the Google script). Forms stay locked until the OTP is accepted; the check lasts 20 minutes. ---------- */
(function otpGates() {
  const root = $('#appt'), EP = SITE.endpoint || (root && root.dataset.endpoint); if (!EP) return;
  const BW = ['director', 'registrar', 'chairman', 'chairperson', 'chancellor', 'associatedean', 'assistantdean', 'deputydean', 'assocdean', 'headofdept', 'headofdepartment', 'headofthedepartment', 'headofdivision'];
  const blockedEmail = e => { const w = e.toLowerCase(), flat = w.replace(/[^a-z0-9]/g, ''); return BW.some(x => flat.includes(x)) || w.split(/[^a-z0-9]+/).some(t => ['dean', 'hod', 'head'].includes(t)); };
  const valid = e => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e);
  window.__otp = window.__otp || {};
  const post = body => fetch(EP, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) }).then(r => r.json());
  const peers = {};
  const NLK = k => k === 'nl' || k === 'np';
  const MAND = k => NLK(k) ? 'OTP verification via email is mandatory to subscribe to the newsletter.' : 'OTP verification via email is mandatory to send a message or book an appointment.';
  function gate(key, form, emailEl, nameEl, opts) {
    if (!form || !emailEl || !nameEl) return;
    const VL = opts && opts.sub ? 'Verify and subscribe' : 'Verify';
    const box = document.createElement('div'); box.className = 'otp';
    box.innerHTML = '<div class="otp-line"><button type="button" class="btn ghost otp-send" disabled></button><button type="button" class="btn ghost otp-req" hidden></button><button type="button" class="btn ghost otp-edit" hidden></button><small class="otp-note" aria-live="polite"></small></div>'
      + '<div class="otp-ver" hidden><input class="otp-in" inputmode="numeric" maxlength="6" autocomplete="one-time-code" placeholder="000000" aria-label="OTP"><button type="button" class="btn otp-ok"></button><button type="button" class="btn ghost otp-re" disabled></button></div>';
    emailEl.closest('.frow').after(box);
    const sendB = $('.otp-send', box), reqB = $('.otp-req', box), note = $('.otp-note', box), ver = $('.otp-ver', box), inp = $('.otp-in', box), okB = $('.otp-ok', box), reB = $('.otp-re', box), edB = $('.otp-edit', box);
    sendB.textContent = tr('Send OTP'); reqB.textContent = tr('Request approval'); edB.textContent = tr('Edit');
    const PURPOSE = NLK(key) ? 'Newsletter' : key === 'ap' ? 'Appointment' : 'Message', APPR = 'This email address needs my approval first. Press Request approval; the request reaches me by email. Once I approve it, press Send OTP and you can continue without a code.';
    const showReq = on => { reqB.hidden = !on; }; okB.textContent = tr(VL); reB.textContent = tr('Resend');
    let tok = '', exp = 0, vEmail = '', vName = '', timer = 0, cool = 0, needSub = false;
    const lock = on => {
      [...form.elements].forEach(el => { if (el === emailEl || el === nameEl || box.contains(el)) return; if (el.type === 'submit') { el.disabled = false; el.classList.toggle('otp-locked', on); el.setAttribute('aria-disabled', on ? 'true' : 'false'); return; } el.disabled = on; });
      emailEl.readOnly = nameEl.readOnly = !on; emailEl.classList.toggle('otp-fixed', !on); nameEl.classList.toggle('otp-fixed', !on);
    };
    const say = (m, cls) => { note.textContent = tr(m); note.className = 'otp-note' + (cls ? ' ' + cls : ''); };
    const emailNow = () => emailEl.value.trim();
    const TICK = '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
    const start = (b, txt) => { b.classList.remove('done'); void b.offsetWidth; b.classList.add('sending'); b.innerHTML = '<span class="apl"></span>'; b.firstChild.textContent = txt; };
    const clear = (b, lab) => { b.classList.remove('sending', 'done'); b.textContent = lab; };
    const tick = (b, txt) => { b.classList.remove('sending'); b.classList.add('done'); b.innerHTML = '<span class="apl">' + TICK + '</span>'; b.firstChild.append(tr(txt)); };
    const finish = (b, ok, lab, doneTxt) => { b.classList.remove('sending'); if (!ok) { clear(b, lab); return Promise.resolve(); } tick(b, doneTxt); return new Promise(r => setTimeout(() => { clear(b, lab); r(); }, 1000)); };
    const live = () => tok && Date.now() < exp;
    function unfreeze() { needSub = false; inp.hidden = false; reB.hidden = false; clearInterval(cool); clear(okB, tr(VL)); clear(reB, tr('Resend')); inp.disabled = false; inp.placeholder = '000000'; inp.value = ''; okB.disabled = false; okB.classList.remove('frozen'); reB.classList.remove('frozen'); }
    function freeze() { clearInterval(cool); ver.hidden = false; sendB.hidden = true; inp.value = ''; inp.placeholder = '------'; inp.disabled = true; tick(okB, 'Verified'); okB.disabled = true; okB.classList.add('frozen'); clear(reB, tr('Resend')); reB.disabled = true; reB.classList.add('frozen'); }
    function idle(msg, cls, fromPeer) {
      clearTimeout(timer); const was = live(); tok = ''; vEmail = ''; unfreeze(); ver.hidden = true; edB.hidden = true; inp.value = ''; sendB.hidden = false; showReq(false); lock(true); form.classList.remove('otp-ok-on'); say(msg || MAND(key), msg ? cls : 'warn'); sendB.disabled = !valid(emailNow());
      if (!fromPeer && was) Object.keys(peers).forEach(k => { if (k !== key) peers[k].drop(msg, cls); });
    }
    function accept(t, x, name, email, fromPeer, subscribed) {
      tok = t; exp = x; vEmail = email.toLowerCase(); vName = name; nameEl.value = name; emailEl.value = email;
      freeze(); lock(false); edB.hidden = false;
      say(NLK(key) ? '✓ Email verified and subscribed. Thank you!' : '✓ Name and email are now verified. You can book the appointment, send messages or subscribe for the next 20 minutes.', 'ok'); form.classList.add('otp-ok-on');
      if (opts && opts.sub && fromPeer && !subscribed) { needSub = true; ver.hidden = false; inp.hidden = true; reB.hidden = true; okB.classList.remove('frozen'); okB.disabled = false; clear(okB, tr('Subscribe')); say('✓ Email already verified. Press Subscribe to finish.', 'ok'); }
      clearTimeout(timer); timer = setTimeout(() => idle('Verification expired. Send a new OTP.', 'bad'), Math.min(2147483647, Math.max(0, exp - Date.now())));
      if (!fromPeer) Object.keys(peers).forEach(k => { if (k !== key) peers[k].adopt(t, x, name, email, !!(opts && opts.sub)); });
    }
    function cooldown() { clearInterval(cool); let n = 30; reB.disabled = true; reB.textContent = tr('Resend') + ' (' + n + ')'; cool = setInterval(() => { n--; if (n <= 0) { clearInterval(cool); reB.disabled = false; reB.textContent = tr('Resend'); } else reB.textContent = tr('Resend') + ' (' + n + ')'; }, 1000); }
    async function sendOtp(btn) {
      const e = emailNow(), lab = btn === sendB ? 'Send OTP' : 'Resend';
      if (!valid(e)) { say('Enter a valid email address.', 'bad'); return; }
      sendB.disabled = reB.disabled = true; clearInterval(cool); start(btn, tr('Sending...')); say('');
      let ok = false, msg = '', byp = null;
      try {
        const r = await post({ kind: 'otp', email: e, purpose: NLK(key) ? 'subscribe' : '' });
        if (r.ok && r.bypass && r.token) { byp = r; ok = true; }
        else if (r.ok) ok = true;
        else msg = r.error === 'blocked' ? (showReq(true), APPR) : r.error === 'banned' ? 'Unfortunately, you cannot subscribe here.' : r.error === 'subscribed' ? 'This email is already subscribed.' : r.error === 'rate' ? 'Too many codes requested for this address. Please try again in an hour.' : r.error === 'busy' ? 'The OTP service is busy today. Please try again tomorrow or email me directly.' : r.error === 'invalid' ? 'Enter a valid email address.' : 'Could not send the OTP. Please try again.';
      } catch (err) { msg = 'Could not send the OTP. Please try again.'; }
      await finish(btn, ok, tr(lab), byp ? 'Approved' : 'Sent');
      if (byp && byp.trusted) { trustP = { token: byp.token, exp: byp.exp, e: e.toLowerCase() }; sendB.disabled = false; reB.disabled = false; useTrust(); if (!nameEl.value.trim()) nameEl.focus(); return; }
      if (byp) { const nm = nameEl.value.trim(); if (!nm) { say('Enter your name first.', 'bad'); sendB.disabled = false; reB.disabled = false; nameEl.focus(); return; } accept(byp.token, byp.exp, nm, e, false); say('✓ This address is approved, so no code is needed. You can request the appointment now.', 'ok'); return; }
      if (live()) return;
      if (ok) { ver.hidden = false; sendB.hidden = true; say(tr('OTP sent to {email}. Enter OTP to proceed.').replace('{email}', e)); inp.focus(); cooldown(); }
      else { say(msg, 'bad'); sendB.disabled = !valid(emailNow()); reB.disabled = false; }
    }
    sendB.addEventListener('click', () => sendOtp(sendB)); reB.addEventListener('click', () => sendOtp(reB));
    reqB.addEventListener('click', async () => {
      const e = emailNow(), n = nameEl.value.trim();
      if (!valid(e)) { say('Enter a valid email address.', 'bad'); return; }
      if (!n) { say('Enter your name first.', 'bad'); nameEl.focus(); return; }
      reqB.disabled = true; start(reqB, tr('Sending...')); let r = null; try { r = await post({ kind: 'access', email: e, name: n, purpose: PURPOSE }); } catch (err) { /* network */ }
      await finish(reqB, !!(r && r.ok), tr('Request approval'), 'Sent'); reqB.disabled = false;
      if (r && r.ok) say(r.status === 'allowed' ? 'This address does not need approval. Send the OTP.' : 'Request sent. I will reply by email once I decide. Then come back here and send the OTP.', 'ok');
      else say(r && r.error === 'declined' ? 'This address was declined recently.' : r && r.error === 'busy' ? 'Too many requests today. Please try again tomorrow.' : 'Could not send the request. Please try again.', 'bad');
    });
    async function doSub() {
      okB.disabled = true; start(okB, tr('Subscribing...')); const sOk = await opts.sub(tok, emailNow(), nameEl.value.trim());
      if (sOk) { needSub = false; inp.hidden = false; reB.hidden = false; freeze(); say('✓ Email verified and subscribed. Thank you!', 'ok'); if (opts.done) opts.done(); }
      else { clear(okB, tr('Subscribe')); okB.disabled = false; say(window.__nlBan ? 'Unfortunately, you cannot subscribe here.' : 'Could not subscribe. Please try again.', 'bad'); }
    }
    async function verify() {
      if (live()) { if (needSub) doSub(); return; }
      const code = inp.value.replace(/\D/g, ''); if (code.length !== 6) { say('Enter the 6-digit OTP.', 'bad'); return; }
      okB.disabled = true; start(okB, tr('Verifying...')); let r = null, err = false;
      try { r = await post({ kind: 'verify', email: emailNow(), otp: code }); } catch (x) { err = true; }
      if (r && r.ok && opts && opts.sub) {
        start(okB, tr('Subscribing...')); const sOk = await opts.sub(r.token, emailNow(), nameEl.value.trim());
        if (sOk) { accept(r.token, r.exp, nameEl.value, emailNow(), false); if (opts.done) opts.done(); } else { clear(okB, tr(VL)); idle(window.__nlBan ? 'Unfortunately, you cannot subscribe here.' : 'Verified, but could not subscribe. Please send a new OTP and try again.', 'bad'); }
        return;
      }
      if (r && r.ok) { accept(r.token, r.exp, nameEl.value, emailNow(), false); return; }
      clear(okB, tr(VL)); okB.disabled = false;
      if (err || !r) say('Could not check the OTP. Please try again.', 'bad');
      else say(r.error === 'wrong' ? tr('Wrong OTP. {n} tries left.').replace('{n}', r.left) : r.error === 'locked' ? 'Too many wrong tries. Send a new OTP.' : r.error === 'expired' ? 'OTP expired. Send a new one.' : 'Enter the 6-digit OTP.', 'bad');
    }
    form.addEventListener('click', e => { const sb = e.target.closest && e.target.closest('button[type="submit"]'); if (sb && form.contains(sb) && !live()) { e.preventDefault(); e.stopImmediatePropagation(); toast(NLK(key) ? 'Verify email to proceed with Subscription - Anandu' : key === 'ap' ? 'Verify email to proceed with Appointment - Anandu' : 'Verify email to proceed with Message - Anandu', 4200); } }, true);
    edB.addEventListener('click', () => {
      if (!live()) return; emailEl.readOnly = nameEl.readOnly = false; emailEl.classList.remove('otp-fixed'); nameEl.classList.remove('otp-fixed');
      edB.hidden = true; say('You can edit your name. Changing the email needs a new OTP.', 'ok'); nameEl.focus();
    });
    nameEl.addEventListener('input', () => { if (live()) vName = nameEl.value; });
    okB.addEventListener('click', verify); inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); verify(); } });
    inp.addEventListener('input', () => { inp.value = inp.value.replace(/\D/g, '').slice(0, 6); });
    /* people who already had an approved meeting with me skip the OTP: checked as soon as a valid email is typed */
    const WAIVE = '✓ OTP verification waived by the admin due to a prior interaction.';
    let trustT = 0, trustQ = '', trustP = null;
    const useTrust = () => {
      if (!trustP || live() || emailNow().toLowerCase() !== trustP.e) return;
      const nm = nameEl.value.trim(); if (!nm) { say('OTP verification waived by the admin due to a prior interaction. Enter your name to continue.', 'ok'); return; }
      const r = trustP; trustP = null; accept(r.token, r.exp, nm, emailNow(), !!(opts && opts.sub), false); say(opts && opts.sub ? '✓ OTP verification waived by the admin due to a prior interaction. Press Subscribe to finish.' : WAIVE, 'ok');
    };
    const checkTrust = () => {
      clearTimeout(trustT); const e = emailNow().toLowerCase(); if (!valid(e) || blockedEmail(e) || live() || e === trustQ) return;
      trustT = setTimeout(async () => { trustQ = e; let r = null; try { r = await post({ kind: 'trust', email: e }); } catch (x) { trustQ = ''; return; } if (r && r.ok && r.trusted && r.token && emailNow().toLowerCase() === e) { trustP = { token: r.token, exp: r.exp, e }; useTrust(); } }, 500);
    };
    nameEl.addEventListener('input', () => { if (trustP) useTrust(); });
    emailEl.addEventListener('input', checkTrust); emailEl.addEventListener('change', checkTrust);
    emailEl.addEventListener('input', () => {
      const e = emailNow(); if (live() && e.toLowerCase() === vEmail) return;
      if (live() || !ver.hidden) idle(); else { sendB.disabled = !valid(e); if (e && blockedEmail(e)) { say(APPR, 'bad'); showReq(true); } else { showReq(false); if (note.classList.contains('bad')) say(MAND(key), 'warn'); } }
    });
    form.addEventListener('reset', () => setTimeout(() => { if (live()) { emailEl.value = vEmail; nameEl.value = vName; } else idle(); }, 0));
    peers[key] = { adopt: (t, x, name, email, subscribed) => { if (live() && vEmail === email.toLowerCase()) { tok = t; exp = x; if (subscribed) needSub = false; return; } accept(t, x, name, email, true, subscribed); }, drop: (m, c) => idle(m, c, true) };
    window.__otp[key] = { token: () => (live() ? tok : ''), reset: m => idle(m, m ? 'bad' : '') };
    idle();
  }
  gate('cf', $('#cform'), $('#cf-email'), $('#cf-name')); gate('ap', $('#ap-form'), $('#ap-email'), $('#ap-name'));

  window.__nl = { gate, post, NLK };
})();
/* @endpagestamp */

/* ---------- Newsletter: subscribe form on the Contact page and a pop-up (10 s, X, Esc or swipe down to close). Uses the email OTP gate above; verifying subscribes. ---------- */
(function newsletter() {
  const NL = window.__nl; if (!NL) return;
  const { gate, post } = NL;
  const store = { get: k => { try { return localStorage.getItem(k); } catch (err) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (err) { /* storage unavailable */ } } };
  const subscribed = () => store.get('nl-sub') === '1';
  const subOk = async (t, e, n) => { let r = null; try { r = await post({ kind: 'subscribe', email: e, name: n, vtoken: t, website: '' }); } catch (err) { /* network */ } window.__nlBan = !!(r && r.error === 'banned'); if (r && r.ok) { store.set('nl-sub', '1'); return true; } return false; };
  const nlForm = $('#nl-form');
  if (nlForm) gate('nl', nlForm, $('#nl-email'), $('#nl-name'), { sub: subOk });
})();

/* ---------- Photo watermark: a faint corner text over gallery and workshop photos (CSS) and over the enlarged photo (this code). Switch: SITE.watermark. ---------- */
(function watermark() {
  if (!SITE.watermark) return;
  document.documentElement.classList.add('wmk'); document.documentElement.style.setProperty('--wm-text', JSON.stringify(SITE.watermarkText));
  const place = (box, im) => {
    let w = box.querySelector('.wm-lb');
    if (!w) { w = document.createElement('span'); w.className = 'wm-lb'; w.setAttribute('aria-hidden', 'true'); w.textContent = SITE.watermarkText; box.appendChild(w); }
    const r = im.getBoundingClientRect(), b = box.getBoundingClientRect();
    if (!r.width || !r.height || !im.getAttribute('src')) { w.hidden = true; return; }
    w.hidden = false; w.style.right = (b.right - r.right + r.width * .02) + 'px'; w.style.bottom = (b.bottom - r.bottom + r.height * .035) + 'px'; w.style.fontSize = Math.max(10, r.width * .03) + 'px';
  };
  const watch = box => {
    if (box.__wm) return; box.__wm = 1; const im = box.querySelector('img'); if (!im) return;
    const go = () => requestAnimationFrame(() => place(box, im));
    im.addEventListener('load', go); box.addEventListener('animationend', go); addEventListener('resize', go);
    new MutationObserver(go).observe(box, { subtree: true, attributes: true, attributeFilter: ['src', 'class', 'style'] });
    go();
  };
  const scan = () => $$('.lightbox').forEach(watch);
  scan(); new MutationObserver(scan).observe(document.body, { childList: true });
})();

/* ---------- Owner downloads: after the 1 + Enter owner check (sessionStorage ownunlock), enlarged photos get PNG and PDF download buttons.
   The files saved are the original photos without the on-screen watermark. Nobody else sees the buttons. ---------- */
(function ownerDownloads() {
  const OWN = () => { try { return matchMedia('(min-width: 1025px) and (hover: hover) and (pointer: fine)').matches && sessionStorage.getItem('ownunlock') === '1'; } catch (e) { return false; } };   /* desktop only */
  const nameOf = src => decodeURIComponent(String(src).split('?')[0].split('/').pop() || 'photo').replace(/\.[a-z0-9]+$/i, '') || 'photo';
  const save = (blob, fn) => { const u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = fn; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); };
  const bitmap = async src => { const b = await (await fetch(src, { cache: 'force-cache' })).blob(); return { blob: b, bmp: await createImageBitmap(b) }; };
  const toCanvas = bmp => { const c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height; c.getContext('2d').drawImage(bmp, 0, 0); return c; };
  const canvasBlob = (c, type, q) => new Promise(r => c.toBlob(r, type, q));
  async function png(src) { const { bmp } = await bitmap(src); save(await canvasBlob(toCanvas(bmp), 'image/png'), nameOf(src) + '.png'); }
  async function pdf(src) {
    const { blob, bmp } = await bitmap(src);
    let jpg = blob.type === 'image/jpeg' ? blob : await canvasBlob(toCanvas(bmp), 'image/jpeg', .95);
    const data = new Uint8Array(await jpg.arrayBuffer()), W = bmp.width, H = bmp.height, pw = +(W * .75).toFixed(2), ph = +(H * .75).toFixed(2);
    const enc = new TextEncoder(), parts = [], offs = []; let len = 0;
    const push = x => { const u = typeof x === 'string' ? enc.encode(x) : x; parts.push(u); len += u.length; };
    const obj = (n, body) => { offs[n] = len; push(n + ' 0 obj\n'); body(); push('\nendobj\n'); };
    const cs = 'q ' + pw + ' 0 0 ' + ph + ' 0 0 cm /Im0 Do Q';
    push('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
    obj(1, () => push('<< /Type /Catalog /Pages 2 0 R >>'));
    obj(2, () => push('<< /Type /Pages /Kids [3 0 R] /Count 1 >>'));
    obj(3, () => push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + pw + ' ' + ph + '] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>'));
    obj(4, () => { push('<< /Type /XObject /Subtype /Image /Width ' + W + ' /Height ' + H + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + data.length + ' >>\nstream\n'); push(data); push('\nendstream'); });
    obj(5, () => push('<< /Length ' + cs.length + ' >>\nstream\n' + cs + '\nendstream'));
    const x = len; let t = 'xref\n0 6\n0000000000 65535 f \n'; for (let i = 1; i <= 5; i++) t += String(offs[i]).padStart(10, '0') + ' 00000 n \n';
    push(t + 'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n' + x + '\n%%EOF');
    save(new Blob(parts, { type: 'application/pdf' }), nameOf(src) + '.pdf');
  }
  const bar = box => {
    let d = box.querySelector('.lb-dl');
    if (!OWN()) { if (d) d.remove(); return; }
    if (d) return;
    d = document.createElement('div'); d.className = 'lb-dl'; d.setAttribute('data-i18n-skip', '');
    d.innerHTML = '<button type="button" data-f="png" aria-label="Download this photo as PNG">&#8595; PNG</button><button type="button" data-f="pdf" aria-label="Download this photo as PDF">&#8595; PDF</button>';
    d.addEventListener('click', async e => {
      const b = e.target.closest('button'); if (!b) return; e.stopPropagation();
      const im = box.querySelector('img'); const src = im && (im.currentSrc || im.src); if (!src) return;
      b.disabled = true; const t = b.innerHTML; b.textContent = '...';
      try { await (b.dataset.f === 'pdf' ? pdf(src) : png(src)); } catch (err) { toast('Sorry, the download did not work.', 3000); }
      b.disabled = false; b.innerHTML = t;
    });
    ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend'].forEach(t => d.addEventListener(t, e => e.stopPropagation()));
    box.appendChild(d);
  };
  const scan = () => $$('.lightbox').forEach(bar);
  scan(); new MutationObserver(scan).observe(document.body, { childList: true, subtree: false });
  document.addEventListener('click', () => setTimeout(scan, 0), true);
})();

/* ---------- Compare slider and spotlight ---------- */
(function () {
  const s = $('#slider'), b = $('#layer-b'), h = $('#handle');
  if (s) s.addEventListener('input', () => { b.style.clipPath = `inset(0 0 0 ${s.value}%)`; h.style.left = s.value + '%'; });
  const spot = $('#spot'); if (!spot) return;
  let active = false, t = 0;
  const set = (x, y) => { spot.style.setProperty('--sx', x + 'px'); spot.style.setProperty('--sy', y + 'px'); };
  const move = (cx, cy) => { const r = spot.getBoundingClientRect(); active = true; set(cx - r.left, cy - r.top); };
  spot.addEventListener('mousemove', e => move(e.clientX, e.clientY));
  spot.addEventListener('touchmove', e => move(e.touches[0].clientX, e.touches[0].clientY), { passive: true });
  spot.addEventListener('mouseleave', () => { active = false; });
  (function loop(now) { if (GEN !== window.__gen) return; const dt = Math.min(64, now - (loop.p || now)) || 8; loop.p = now; if (!active && !reduce) { t += .0006 * dt; const r = spot.getBoundingClientRect(); set(r.width * (.5 + .3 * Math.cos(t)), r.height * (.5 + .26 * Math.sin(t * 1.3))); } requestAnimationFrame(loop); })(performance.now());
})();

/* ---------- Scroll-linked effects ---------- */
const nav = $('#nav'), bar = $('#progress'), heroInner = $('.hero-inner');
const hs = $('#showcase'), htrack = $('#htrack'), hbar = $('#hbar'), hcount = $('#hcount'), hcards = $$('.h-card');
const pipe = $('.pipe'), psteps = $$('.pstep');
const tl = $('#tl'), tlFill = $('#tl-fill');
const totop = $('#totop'), tfg = $('#totop-fg');
if (hs && reduce) hs.classList.add('simple');
if (reduce) { psteps.forEach(s => s.classList.add('on')); if (pipe) pipe.style.setProperty('--p', 1); }
totop.addEventListener('click', () => scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }));
let lastY = 0;
function onScroll() {
  const y = scrollY, max = Math.max(1, root.scrollHeight - innerHeight);
  bar.style.width = (y / max * 100) + '%';
  nav.classList.remove('hide'); lastY = y;   /* the header stays fixed at the top while scrolling */
  if (heroInner && !reduce) { const p = clamp(y / innerHeight); heroInner.style.opacity = 1 - p * 1.25; heroInner.style.transform = `translateY(${y * .18}px)`; }
  if (tl) { const r = tl.getBoundingClientRect(); tlFill.style.height = (clamp((innerHeight * .62 - r.top) / r.height) * 100) + '%'; }
  if (hs && !reduce && innerWidth > 720) {
    const r = hs.getBoundingClientRect();
    if (r.bottom > 0 && r.top < innerHeight) {
      const p = clamp(-r.top / (r.height - innerHeight)), mx = Math.max(0, htrack.scrollWidth - innerWidth);
      htrack.style.transform = `translateX(${-p * mx}px)`; hbar.style.width = (p * 100) + '%';
      if (hcount) hcount.textContent = String(Math.round(p * (hcards.length - 1)) + 1).padStart(2, '0');
      hcards.forEach(c => { const im = $('img', c); if (!im) return; const cr = c.getBoundingClientRect(); im.style.transform = `translateX(${((cr.left + cr.width / 2 - innerWidth / 2) / innerWidth) * -60}px) scale(1.2)`; });
    }
  } else if (htrack) htrack.style.transform = '';
  if (pipe && !reduce) {
    const r = pipe.getBoundingClientRect(), p = clamp((innerHeight * .78 - r.top) / (r.height * .85 + 60));
    pipe.style.setProperty('--p', p);
    psteps.forEach((s, i) => s.classList.toggle('on', p > 0.02 && p >= i / (psteps.length - 1) - .02));
  }
  totop.classList.toggle('show', y > 700); tfg.style.strokeDashoffset = 138.2 * (1 - y / max);
}
let ticking = false;
addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(() => { onScroll(); ticking = false; }); } }, { passive: true });
addEventListener('resize', onScroll); onScroll();


/* ---------- Text size, full screen, language, nav fit ---------- */
const SIZES = [92, 106, 120, 135, 155], DEF = 1;
const navEl = $('#nav'), menuEl = $('#menu');
function placeInd() { const ind = $('.ind', menuEl), a = $('a[aria-current]', menuEl); $$('a', menuEl).forEach(x => x.classList.toggle('pill', x === a)); if (ind && a) { ind.style.width = a.offsetWidth + 'px'; ind.style.transform = `translateX(${a.offsetLeft}px)`; } }
function fitNav() {
  root.classList.remove('nc');
  const need = innerWidth <= 1080 || navEl.scrollWidth > navEl.clientWidth + 1;
  if (need) root.classList.add('nc'); else document.body.classList.remove('menu-open');
  placeInd();
}
addEventListener('resize', fitNav);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitNav);
function setSize() {   /* the text-size buttons were removed: everyone gets the standard size, and an older saved choice is cleared */
  root.style.fontSize = SIZES[DEF] + '%'; try { localStorage.removeItem('fs'); } catch (e) {}
  fitNav();
}

const fsBtn = $('#fs-btn'), fsRoot = document.documentElement;
const fsOK = !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
const fsOn = () => document.fullscreenElement || document.webkitFullscreenElement;
function toggleFS() {
  if (!fsOK) return;
  try {
    if (fsOn()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    else { const p = (fsRoot.requestFullscreen || fsRoot.webkitRequestFullscreen).call(fsRoot); if (p && p.catch) p.catch(() => {}); }
  } catch (e) {}
}
function fsSync() {
  const on = !!fsOn(); root.classList.toggle('is-fs', on); fsBtn.setAttribute('aria-pressed', on);
  const l = tr(on ? 'Exit full screen (F)' : 'Full screen (F)'); fsBtn.setAttribute('aria-label', l); fsBtn.title = l; const mf = $('.mtools .mf'); if (mf) mf.textContent = tr(on ? 'Exit full screen' : 'Full screen'); setTimeout(fitNav, 60);
}
if (!fsOK) { fsBtn.style.display = 'none'; const mf = $('.mtools .mf'); if (mf) mf.style.display = 'none'; }
fsBtn.addEventListener('click', toggleFS);
document.addEventListener('fullscreenchange', fsSync); document.addEventListener('webkitfullscreenchange', fsSync);
document.addEventListener('keydown', e => {
  if (e.key !== 'f' && e.key !== 'F') return;
  if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
  const t = e.target; if (t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable)) return;
  e.preventDefault(); toggleFS();
});

/* Language engine: collects every text node, label and heading once, then swaps in the dictionary entry (i18n.js). */
const I = { nodes: [], attrs: [], splits: [], blocks: [], title: norm(document.title), desc: '' };
const INSTA = {}, escH = x => x.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/* A sentence that holds an institute link is translated as one piece, then the institute names are linked again. */
function blockApply(o, t) {
  const s = t(o.src); if (s === o.src) { o.el.innerHTML = o.html0; return; }
  const ks = Object.keys(INSTA).sort((a, b) => b.length - a.length).map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  let h = '', last = 0;
  if (ks.length) s.replace(new RegExp(ks.join('|'), 'g'), (m, off) => { h += escH(s.slice(last, off)) + INSTA[m]; last = off + m.length; return m; });
  o.el.innerHTML = h + escH(s.slice(last));
}
function collect(root, init) {
  const out = { nodes: [], attrs: [], blocks: [] };
  $$('a.inst', root).forEach(a => {
    const p = a.parentElement; if (!p || p.hasAttribute('data-i18n-block') || p.closest('script,style,noscript,canvas,[data-i18n-skip],[data-dyn],[data-split],.nt')) return;
    if (![...p.childNodes].every(c => c.nodeType === 3 || (c.nodeType === 1 && (c.matches('a.inst') || c.matches('span[translate="no"]'))))) return;
    $$('a.inst', p).forEach(x => {
      if (!INSTA[x.textContent]) INSTA[x.textContent] = x.outerHTML;
      const ab = x.textContent.match(/\(([A-Z][A-Za-z-]{1,12})\)$/);   /* "Long name (ABBR)" also relinks a bare ABBR in a translation */
      if (ab && !INSTA[ab[1]]) { const c = x.cloneNode(false); c.textContent = ab[1]; INSTA[ab[1]] = c.outerHTML; }
      const pre = x.textContent.match(/^([A-Z][A-Z-]{3,}) (Scholarship|Fellowship)$/);   /* "INSPIRE-SHE Scholarship": a translation usually keeps the name and translates the word */
      if (pre && !INSTA[pre[1]]) { const c = x.cloneNode(false); c.textContent = pre[1]; INSTA[pre[1]] = c.outerHTML; }
    });
    p.setAttribute('data-i18n-block', ''); const o = { el: p, html0: p.innerHTML, src: norm(p.textContent) }; I.blocks.push(o); out.blocks.push(o);
  });
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode(n) { const p = n.parentElement; if (!p || p.closest('script,style,noscript,canvas,[data-i18n-skip],[data-dyn],[data-split],.nt,[data-i18n-block]')) return NodeFilter.FILTER_REJECT; return n.nodeValue.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT; } });
  let n; while ((n = w.nextNode())) { const o = { n, src: norm(n.nodeValue), pre: n.nodeValue.match(/^\s*/)[0], post: n.nodeValue.match(/\s*$/)[0] }; I.nodes.push(o); out.nodes.push(o); }
  $$('[aria-label],[title],[alt]', root).forEach(el => {
    if (el.closest('[data-dyn],[data-i18n-skip]') || el.hasAttribute('data-split')) return;
    ['aria-label', 'title', 'alt'].forEach(a => { const v = el.getAttribute(a); if (v && v.trim()) { const o = { el, a, src: norm(v) }; I.attrs.push(o); out.attrs.push(o); } });
  });
  if (init) {
    $$('[data-split]').forEach(el => I.splits.push(el));
    const m = $('meta[name="description"]'); if (m) { I.desc = norm(m.content); I.meta = m; }
  }
  return out;
}
collect(document.body, true);
/* Content added after load (the gallery) is registered and translated here. */
window.__i18nAdd = root => {
  const r = collect(root), d = DICT[LANG] || {}, t = s => (LANG === 'en' || d[s] === undefined ? s : d[s]);
  r.nodes.forEach(o => { o.n.nodeValue = o.pre + t(o.src) + o.post; }); r.blocks.forEach(o => blockApply(o, t)); r.attrs.forEach(o => o.el.setAttribute(o.a, t(o.src)));
};
const EXTRA_KEYS = ['Switch to light theme', 'Switch to dark theme', 'Open menu', 'Close menu', 'Text size', 'Decrease text size', 'Increase text size', 'Language', 'Full screen (F)', 'Exit full screen (F)', 'Link copied to clipboard', 'Email address copied', 'Voice started', 'Voice paused. Click to resume, double click to restart.', 'Voice resumed', 'Restarting from the beginning', 'Read this page aloud. Click to pause or resume, double click to restart.', 'No voice for this language is installed on this device. The default voice will be used.'];
window.__i18nKeys = () => [...new Set([...I.nodes.map(o => o.src), ...I.blocks.map(o => o.src), ...I.attrs.map(o => o.src), ...I.splits.map(e => norm(e.dataset.src)), ...I.title.split(' | '), I.desc, ...EXTRA_KEYS])].filter(Boolean);

function applyThemeLabels() { const b = $('#theme'), t = root.dataset.theme; if (b) { const l = tr(t === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'); b.setAttribute('aria-label', l); b.title = l; } }
function refreshDyn() {
  const apSel = document.getElementById('ap-sel');
  if (apSel) ['No slot chosen yet', 'This slot is booked or unavailable. Please choose another time.'].forEach(k => { if ([k, ...Object.values(DICT).map(d => d[k])].includes(apSel.textContent)) apSel.textContent = tr(k); });
  applyThemeLabels(); $('#burger').setAttribute('aria-label', tr(document.body.classList.contains('menu-open') ? 'Close menu' : 'Open menu'));
  const sz = $('.sz'); if (sz) sz.setAttribute('aria-label', tr('Text size'));
  const lb = $('#lang-btn'); lb.setAttribute('aria-label', tr('Language')); lb.title = tr('Language');
  const sb = $('#share-btn'); if (sb) { sb.setAttribute('aria-label', tr('Share this website with someone else')); sb.title = tr('Share this website with someone else'); }
  $('#lang-code').textContent = (LANGS.find(l => l.c === LANG) || LANGS[0]).s;
  const mlc = $('#m-lang .mlc'); if (mlc) { mlc.textContent = (LANGS.find(l => l.c === LANG) || LANGS[0]).s; $('#m-lang .mlt').textContent = tr('Language'); }
  fsSync(); if (window.__voiceLabel) window.__voiceLabel();
}
function applyLang(code) {
  if (!LANGS.some(l => l.c === code)) code = 'en';
  LANG = code; root.lang = code; root.dir = code === 'ar' ? 'rtl' : 'ltr'; LS.set('lang', code);
  const d = DICT[code] || {}, t = s => (code === 'en' || d[s] === undefined ? s : d[s]);
  I.nodes.forEach(o => { o.n.nodeValue = o.pre + t(o.src) + o.post; });
  I.blocks.forEach(o => blockApply(o, t));
  I.attrs.forEach(o => o.el.setAttribute(o.a, t(o.src)));
  I.splits.forEach(el => renderSplit(el, t(norm(el.dataset.src))));
  document.title = I.title.split(' | ').map(p => (KEEP.test(p) ? p : t(p))).join(' | ');
  if (I.meta) I.meta.content = t(I.desc);
  $$('[data-lang]').forEach(b => b.setAttribute('aria-checked', b.dataset.lang === code));
  refreshDyn(); fitNav(); if (window.__segPlace) window.__segPlace(); if (window.__voiceLang) window.__voiceLang();
  dispatchEvent(new Event('langchange'));
  if (code !== 'en') {
    const miss = window.__i18nKeys().filter(k => /[A-Za-z]{3,}/.test(k) && !KEEP.test(k) && d[k] === undefined);
    if (miss.length) console.info('[i18n] no ' + code + ' translation yet for:', miss);
  }
}
(function langMenu() {
  const btn = $('#lang-btn'), menu = $('#lang-menu');
  const open = o => { menu.classList.toggle('open', o); btn.setAttribute('aria-expanded', o); };
  btn.addEventListener('click', e => { e.stopPropagation(); $('#share-menu').classList.remove('open'); open(!menu.classList.contains('open')); });
  document.addEventListener('click', e => { if (!e.target.closest('#lang-menu, #lang-btn')) open(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') open(false); });
  $('#share-btn').addEventListener('click', () => open(false));
  menu.addEventListener('click', e => { const b = e.target.closest('[data-lang]'); if (!b) return; applyLang(b.dataset.lang); open(false); });
})();


/* ---------- Voice assistant: reads the current tab aloud in the selected language (Web Speech API) ---------- */
(function voice() {
  const btn = $('#voice-btn'); if (!btn) return;
  const synth = window.speechSynthesis;
  if (!synth || typeof SpeechSynthesisUtterance === 'undefined') { btn.style.display = 'none'; return; }
  /* Each language: greeting, where the language list is (desk = header drop-down, phone = inside the menu next to A+), pause tip, and the per-page lead-in. {L} is replaced by the language list. */
  const V = {
    en: { tag: 'en-IN', ll: 'English, Malayalam, Hindi, French, German, Arabic, Spanish, Portuguese, Chinese, Japanese and Swedish', intro: 'Hello, this is Anandu Prabhakaran. Welcome to my website. I am your personal voice assistant, and I will help you understand what is here.', desk: 'This website is available in several languages. The list of languages is in the drop-down menu that opens with the language button at the top right of the page. The available languages are {L}. When you select a language, the page and my voice change to it automatically.', phone: 'This website is available in several languages. On a phone, the language option is inside the menu. Tap the menu button at the top right, and the language option appears next to the text size buttons. It opens the list of languages, which are {L}. When you select a language, the page and my voice change to it automatically.', tip: 'Press the voice button once to pause or resume, and twice to start again from the beginning.', here: 'Currently, you are in the {tab} tab. Here is the key information from this tab.' },
    ml: { tag: 'ml-IN', ll: 'ഇംഗ്ലീഷ്, മലയാളം, ഹിന്ദി, ഫ്രഞ്ച്, ജർമ്മൻ, അറബിക്, സ്പാനിഷ്, പോർച്ചുഗീസ്, ചൈനീസ്, ജാപ്പനീസ്, സ്വീഡിഷ്', intro: 'നമസ്കാരം, ഞാൻ ആനന്ദു പ്രഭാകരൻ. എന്റെ വെബ്സൈറ്റിലേക്ക് സ്വാഗതം. ഇവിടെയുള്ള വിവരങ്ങൾ മനസ്സിലാക്കാൻ സഹായിക്കുന്ന നിങ്ങളുടെ വ്യക്തിഗത വോയ്സ് അസിസ്റ്റന്റാണ് ഞാൻ.', desk: 'ഈ വെബ്സൈറ്റ് ഒന്നിലധികം ഭാഷകളിൽ ലഭ്യമാണ്. പേജിന്റെ മുകളിൽ വലതുവശത്തുള്ള ഭാഷാ ബട്ടൺ തുറക്കുന്ന ഡ്രോപ്പ്-ഡൗൺ മെനുവിലാണ് ഭാഷകളുടെ പട്ടിക. ലഭ്യമായ ഭാഷകൾ {L} എന്നിവയാണ്. ഒരു ഭാഷ തിരഞ്ഞെടുക്കുമ്പോൾ പേജും എന്റെ ശബ്ദവും സ്വയമേവ ആ ഭാഷയിലേക്ക് മാറും.', phone: 'ഈ വെബ്സൈറ്റ് ഒന്നിലധികം ഭാഷകളിൽ ലഭ്യമാണ്. ഫോണിൽ ഭാഷാ ഓപ്ഷൻ മെനുവിനുള്ളിലാണ്. മുകളിൽ വലതുവശത്തുള്ള മെനു ബട്ടണിൽ തൊട്ടാൽ അക്ഷര വലിപ്പ ബട്ടണുകൾക്കു സമീപം ഭാഷാ ഓപ്ഷൻ കാണാം. അത് ഭാഷകളുടെ പട്ടിക തുറക്കും; ഭാഷകൾ {L} എന്നിവയാണ്. ഒരു ഭാഷ തിരഞ്ഞെടുക്കുമ്പോൾ പേജും എന്റെ ശബ്ദവും സ്വയമേവ ആ ഭാഷയിലേക്ക് മാറും.', tip: 'ശബ്ദ ബട്ടൺ ഒരു തവണ അമർത്തിയാൽ നിർത്തുകയോ തുടരുകയോ ചെയ്യാം; രണ്ടു തവണ അമർത്തിയാൽ തുടക്കം മുതൽ വീണ്ടും തുടങ്ങും.', here: 'ഇപ്പോൾ നിങ്ങൾ {tab} ടാബിലാണ്. ഈ ടാബിലെ പ്രധാന വിവരങ്ങൾ ഇതാ.' },
    hi: { tag: 'hi-IN', ll: 'अंग्रेज़ी, मलयालम, हिंदी, फ़्रेंच, जर्मन, अरबी, स्पेनिश, पुर्तगाली, चीनी, जापानी और स्वीडिश', intro: 'नमस्ते, मैं आनंदु प्रभाकरन हूँ। मेरी वेबसाइट पर आपका स्वागत है। मैं आपका निजी वॉइस असिस्टेंट हूँ, जो यहाँ की जानकारी समझने में आपकी मदद करेगा।', desk: 'यह वेबसाइट कई भाषाओं में उपलब्ध है। भाषाओं की सूची पृष्ठ के ऊपर दाईं ओर स्थित भाषा बटन से खुलने वाले ड्रॉप-डाउन मेनू में है। उपलब्ध भाषाएँ हैं: {L}। कोई भाषा चुनने पर पृष्ठ और मेरी आवाज़ अपने आप उसी भाषा में बदल जाएँगे।', phone: 'यह वेबसाइट कई भाषाओं में उपलब्ध है। फ़ोन पर भाषा का विकल्प मेनू के भीतर है। ऊपर दाईं ओर मेनू बटन को छूने पर अक्षर के आकार वाले बटनों के पास भाषा का विकल्प दिखाई देगा। उसे छूने पर भाषाओं की सूची खुलेगी: {L}। कोई भाषा चुनने पर पृष्ठ और मेरी आवाज़ अपने आप उसी भाषा में बदल जाएँगे।', tip: 'आवाज़ बटन को एक बार दबाने पर वह रुकेगा या फिर शुरू होगा, और दो बार दबाने पर शुरू से दोबारा चलेगा।', here: 'अभी आप {tab} टैब में हैं। इस टैब की मुख्य जानकारी यह है।' },
    fr: { tag: 'fr-FR', ll: 'anglais, malayalam, hindi, français, allemand, arabe, espagnol, portugais, chinois, japonais et suédois', intro: "Bonjour, je suis Anandu Prabhakaran. Bienvenue sur mon site. Je suis votre assistant vocal personnel et je vous aiderai à en comprendre le contenu.", desk: "Ce site est disponible en plusieurs langues. La liste des langues se trouve dans le menu déroulant qui s'ouvre avec le bouton de langue, en haut à droite de la page. Les langues disponibles sont : {L}. Lorsque vous choisissez une langue, la page et ma voix passent automatiquement dans cette langue.", phone: "Ce site est disponible en plusieurs langues. Sur un téléphone, l'option de langue se trouve dans le menu. Appuyez sur le bouton de menu en haut à droite : l'option de langue apparaît à côté des boutons de taille du texte. Elle ouvre la liste des langues : {L}. Lorsque vous choisissez une langue, la page et ma voix passent automatiquement dans cette langue.", tip: "Appuyez une fois sur le bouton vocal pour mettre en pause ou reprendre, et deux fois pour recommencer depuis le début.", here: "Vous êtes actuellement dans l'onglet {tab}. Voici les informations essentielles de cet onglet." },
    de: { tag: 'de-DE', ll: 'Englisch, Malayalam, Hindi, Französisch, Deutsch, Arabisch, Spanisch, Portugiesisch, Chinesisch, Japanisch und Schwedisch', intro: 'Hallo, ich bin Anandu Prabhakaran. Willkommen auf meiner Website. Ich bin Ihr persönlicher Sprachassistent und helfe Ihnen, die Inhalte zu verstehen.', desk: 'Diese Website ist in mehreren Sprachen verfügbar. Die Liste der Sprachen befindet sich im Dropdown-Menü, das sich über die Taste zur Sprachauswahl oben rechts auf der Seite öffnet. Verfügbar sind: {L}. Wenn Sie eine Sprache auswählen, wechseln die Seite und meine Stimme automatisch in diese Sprache.', phone: 'Diese Website ist in mehreren Sprachen verfügbar. Auf dem Smartphone befindet sich die Sprachauswahl im Menü. Tippen Sie oben rechts auf die Menütaste; die Sprachauswahl erscheint neben den Tasten für die Schriftgröße. Sie öffnet die Liste der Sprachen: {L}. Wenn Sie eine Sprache auswählen, wechseln die Seite und meine Stimme automatisch in diese Sprache.', tip: 'Tippen Sie einmal auf die Taste für die Sprachausgabe, um zu pausieren oder fortzusetzen, und zweimal, um von vorn zu beginnen.', here: 'Sie befinden sich derzeit im Tab {tab}. Hier sind die wichtigsten Informationen aus diesem Tab.' },
    ar: { tag: 'ar-SA', ll: 'الإنجليزية والمالايالامية والهندية والفرنسية والألمانية والعربية والإسبانية والبرتغالية والصينية واليابانية والسويدية', intro: 'مرحباً، أنا أنندو برابهاكاران. أهلاً بكم في موقعي. أنا مساعدكم الصوتي الشخصي، وسأساعدكم على فهم محتويات الموقع.', desk: 'يتوفر هذا الموقع بعدة لغات. توجد قائمة اللغات في القائمة المنسدلة التي يفتحها زر اللغة في الجزء العلوي من الصفحة. اللغات المتاحة هي: {L}. عند اختياركم لغةً ما، تتحول الصفحة وصوتي إليها تلقائياً.', phone: 'يتوفر هذا الموقع بعدة لغات. على الهاتف يوجد خيار اللغة داخل القائمة. اضغطوا على زر القائمة في الجزء العلوي من الصفحة، وسيظهر خيار اللغة بجوار أزرار حجم الخط. يفتح هذا الخيار قائمة اللغات: {L}. عند اختياركم لغةً ما، تتحول الصفحة وصوتي إليها تلقائياً.', tip: 'اضغطوا زر الصوت مرة واحدة للإيقاف المؤقت أو المتابعة، ومرتين للبدء من جديد.', here: 'أنتم الآن في تبويب {tab}. إليكم أهم المعلومات في هذا التبويب.' },
    es: { tag: 'es-ES', ll: 'inglés, malayalam, hindi, francés, alemán, árabe, español, portugués, chino, japonés y sueco', intro: 'Hola, soy Anandu Prabhakaran. Bienvenido a mi sitio web. Soy su asistente de voz personal y le ayudaré a conocer su contenido.', desk: 'Este sitio está disponible en varios idiomas. La lista de idiomas se encuentra en el menú desplegable que abre el botón de idioma, en la parte superior derecha de la página. Los idiomas disponibles son: {L}. Al elegir un idioma, la página y mi voz cambian automáticamente a ese idioma.', phone: 'Este sitio está disponible en varios idiomas. En un teléfono, la opción de idioma está dentro del menú. Pulse el botón de menú, en la parte superior derecha; la opción de idioma aparece junto a los botones de tamaño del texto y abre la lista de idiomas: {L}. Al elegir un idioma, la página y mi voz cambian automáticamente a ese idioma.', tip: 'Pulse el botón de voz una vez para pausar o reanudar, y dos veces para empezar de nuevo desde el principio.', here: 'Actualmente está en la pestaña {tab}. Esta es la información clave de esta pestaña.' },
    pt: { tag: 'pt-BR', ll: 'inglês, malaiala, híndi, francês, alemão, árabe, espanhol, português, chinês, japonês e sueco', intro: 'Olá, eu sou Anandu Prabhakaran. Bem-vindo ao meu site. Sou seu assistente de voz pessoal e vou ajudá-lo a conhecer o conteúdo.', desk: 'Este site está disponível em vários idiomas. A lista de idiomas está no menu suspenso aberto pelo botão de idioma, no canto superior direito da página. Os idiomas disponíveis são: {L}. Ao escolher um idioma, a página e a minha voz mudam automaticamente para ele.', phone: 'Este site está disponível em vários idiomas. No celular, a opção de idioma fica dentro do menu. Toque no botão de menu, no canto superior direito; a opção de idioma aparece ao lado dos botões de tamanho do texto e abre a lista de idiomas: {L}. Ao escolher um idioma, a página e a minha voz mudam automaticamente para ele.', tip: 'Toque no botão de voz uma vez para pausar ou continuar, e duas vezes para recomeçar do início.', here: 'No momento, você está na aba {tab}. Estas são as informações principais desta aba.' },
    zh: { tag: 'zh-CN', ll: '英语、马拉雅拉姆语、印地语、法语、德语、阿拉伯语、西班牙语、葡萄牙语、中文、日语和瑞典语', intro: '您好，我是 Anandu Prabhakaran。欢迎访问我的网站。我是您的个人语音助手，将帮助您了解这里的内容。', desk: '本网站提供多种语言。语言列表位于页面右上角语言按钮展开的下拉菜单中。可选语言有：{L}。选择语言后，页面和我的语音会自动切换到该语言。', phone: '本网站提供多种语言。在手机上，语言选项位于菜单中。请点击右上角的菜单按钮，语言选项会出现在文字大小按钮旁边，点击后会显示语言列表：{L}。选择语言后，页面和我的语音会自动切换到该语言。', tip: '单击语音按钮可暂停或继续，双击则从头开始。', here: '您目前位于“{tab}”标签页。以下是该页面的关键信息。' },
    ja: { tag: 'ja-JP', ll: '英語、マラヤーラム語、ヒンディー語、フランス語、ドイツ語、アラビア語、スペイン語、ポルトガル語、中国語、日本語、スウェーデン語', intro: 'こんにちは、Anandu Prabhakaran です。私のウェブサイトへようこそ。私はあなた専用の音声アシスタントとして、ここにある内容の理解をお手伝いします。', desk: 'このウェブサイトは複数の言語でご利用いただけます。言語の一覧は、ページ右上の言語ボタンで開くドロップダウンメニューにあります。ご利用いただける言語は、{L}です。言語を選択すると、ページと私の音声が自動的にその言語に切り替わります。', phone: 'このウェブサイトは複数の言語でご利用いただけます。スマートフォンでは、言語の選択はメニューの中にあります。右上のメニューボタンをタップすると、文字サイズのボタンの隣に言語の選択が表示され、タップすると言語の一覧が開きます。言語は、{L}です。言語を選択すると、ページと私の音声が自動的にその言語に切り替わります。', tip: '音声ボタンを1回押すと一時停止または再開、2回押すと最初からやり直します。', here: '現在、「{tab}」タブをご覧になっています。このタブの重要な情報をお伝えします。' },
    sv: { tag: 'sv-SE', ll: 'engelska, malayalam, hindi, franska, tyska, arabiska, spanska, portugisiska, kinesiska, japanska och svenska', intro: 'Hej, jag heter Anandu Prabhakaran. Välkommen till min webbplats. Jag är din personliga röstassistent och hjälper dig att förstå innehållet.', desk: 'Den här webbplatsen finns på flera språk. Språklistan finns i rullgardinsmenyn som öppnas med språkknappen uppe till höger på sidan. Tillgängliga språk är: {L}. När du väljer ett språk byter sidan och min röst automatiskt till det språket.', phone: 'Den här webbplatsen finns på flera språk. På en mobiltelefon finns språkvalet i menyn. Tryck på menyknappen uppe till höger, så visas språkvalet bredvid knapparna för textstorlek. Det öppnar listan med språk: {L}. När du väljer ett språk byter sidan och min röst automatiskt till det språket.', tip: 'Tryck en gång på röstknappen för att pausera eller återuppta, och två gånger för att börja om från början.', here: 'Just nu är du på fliken {tab}. Här är den viktigaste informationen på den här fliken.' }
  };
  let voices = [], state = 'idle', queue = [], qi = 0, token = 0, warned = {}, introUsed = false, introN = 0;
  const PH = () => window.matchMedia && matchMedia('(max-width:700px)').matches;
  const seen = () => { try { return sessionStorage.getItem('voiceIntro') === '1'; } catch (e) { return false; } };
  const markSeen = () => { try { sessionStorage.setItem('voiceIntro', '1'); } catch (e) {} };
  const load = () => { voices = synth.getVoices() || []; };
  load(); if (synth.addEventListener) synth.addEventListener('voiceschanged', load);

  /* Best voices first: neural or natural online voices, then Google, then others, then plain local ones. */
  const cands = tag => {
    const base = tag.split('-')[0].toLowerCase(), t = tag.toLowerCase();
    const sc = v => (/natural|neural|online/i.test(v.name) ? 6 : 0) + (/google/i.test(v.name) ? 4 : 0) + (/microsoft|apple|siri|samantha|enhanced|premium/i.test(v.name) ? 2 : 0) + (v.lang.replace('_', '-').toLowerCase() === t ? 1 : 0) - (/espeak/i.test(v.name) ? 5 : 0);
    return voices.filter(v => v.lang && v.lang.replace('_', '-').toLowerCase().startsWith(base)).sort((a, b) => sc(b) - sc(a));
  };
  const pick = tag => { const c = cands(tag), want = LS.get('voice:' + tag); return c.find(v => v.name === want) || c[0] || null; };
  /* Spoken forms of names and acronyms that Malayalam, Hindi and Arabic voices tend to mispronounce or skip. */
  const SAY = {
    ml: [[/CoEDMM/g, 'സി ഒ ഇ ഡി എം എം'], [/IIT Roorkee/g, 'ഐഐടി റൂർക്കി'], [/WRF-SFIRE/g, 'ഡബ്ല്യു ആർ എഫ് സ്ഫയർ'], [/WRF/g, 'ഡബ്ല്യു ആർ എഫ്'], [/PMRF/g, 'പി എം ആർ എഫ്'], [/MoE JRF/g, 'എം ഒ ഇ ജെ ആർ എഫ്'], [/CMIP6/g, 'സിമിപ് സിക്സ്'], [/GEWEX/g, 'ജിവെക്സ്'], [/IISER Kolkata/g, 'ഐസർ കൊൽക്കത്ത'], [/NWP/g, 'എൻ ഡബ്ല്യു പി'], [/Python/g, 'പൈത്തൺ'], [/Origin Pro/g, 'ഒറിജിൻ പ്രോ']],
    hi: [[/CoEDMM/g, 'सीओईडीएमएम'], [/IIT Roorkee/g, 'आईआईटी रुड़की'], [/WRF-SFIRE/g, 'डब्ल्यूआरएफ एसफ़ायर'], [/WRF/g, 'डब्ल्यूआरएफ'], [/PMRF/g, 'पीएमआरएफ'], [/MoE JRF/g, 'एमओई जेआरएफ'], [/CMIP6/g, 'सीमिप सिक्स'], [/GEWEX/g, 'जीवेक्स'], [/IISER Kolkata/g, 'आईसर कोलकाता'], [/NWP/g, 'एनडब्ल्यूपी']],
    ar: [[/CoEDMM/g, 'سي أو إي دي إم إم'], [/IIT Roorkee/g, 'آي آي تي رورقي'], [/WRF-SFIRE/g, 'دبليو آر إف إس فاير'], [/WRF/g, 'دبليو آر إف'], [/PMRF/g, 'بي إم آر إف'], [/MoE JRF/g, 'إم أو إي جي آر إف'], [/CMIP6/g, 'سي ميب ستة'], [/GEWEX/g, 'جيويكس'], [/IISER Kolkata/g, 'آيسر كولكاتا'], [/NWP/g, 'إن دبليو بي'], [/Python/g, 'بايثون']]
  };
  const say = (t, code) => (SAY[code] || []).reduce((x, [r, w]) => x.replace(r, w), t);
  const chunks = text => (text.match(/[^.!?。！？।\n]+[.!?。！？।]?/g) || [text]).map(s => s.trim()).filter(Boolean).flatMap(s => {
    if (s.length <= 220) return [s];
    const parts = [], w = s.split(/(?<=[,;:、，])\s*/); let cur = '';
    w.forEach(x => { if ((cur + ' ' + x).length > 220 && cur) { parts.push(cur); cur = x; } else cur = cur ? cur + ' ' + x : x; });
    if (cur) parts.push(cur); return parts;
  });
  const clean = s => norm(s).replace(/[|•·→↗]/g, ' ').replace(/\s+/g, ' ').trim();

  function pageText() {
    const main = $('main'); if (!main) return [];
    const out = []; let total = 0;
    const add = el => {
      if (!el || el.closest('[data-dyn],[data-i18n-skip],.ticker,nav,footer,.pager,.seg,.chips-hidden')) return;
      const t = clean(el.getAttribute('data-split') !== null ? (el.getAttribute('aria-label') || el.textContent) : el.textContent);
      if (!t || t.length < 3 || total > 1100) return;
      const s = t.length > 340 ? t.slice(0, 340).replace(/\s+\S*$/, '') + '.' : t;
      if (out.includes(s)) return; out.push(s); total += s.length;
    };
    add($('h1', main));
    add($('.lead', main) || $('.hero p', main));
    $$('section', main).forEach(sec => { if (out.length >= 9) return; add($('h2', sec)); add($('p:not(.lead)', sec)); });
    return out.map(t => /[.!?。！？।]$/.test(t) ? t : t + '.');
  }
  function script(withIntro) {
    const L = V[LANG] || V.en, nav = SITE.nav.find(n => n.id === page), tab = tr(nav ? nav.label : 'Home');
    /* Greeting, language guidance and button tip are spoken once per tab session; later pages go straight to their own content. */
    const lead = withIntro ? [L.intro, (PH() ? L.phone : L.desk).replace('{L}', L.ll), L.tip] : [];
    return { tag: L.tag, lead, parts: [...lead, L.here.replace('{tab}', tab), ...pageText()] };
  }

  function setState(s) {
    state = s; btn.classList.toggle('speaking', s === 'speaking'); btn.classList.toggle('paused', s === 'paused');
    btn.setAttribute('aria-pressed', s !== 'idle');
  }
  function speakFrom(i, tag) {
    const my = ++token; synth.cancel();
    qi = i; setState('speaking');
    const v = pick(tag);
    if (!v && voices.length && !warned[tag]) { warned[tag] = 1; toast('No voice for this language is installed on this device. The default voice will be used.'); }
    const next = () => {
      if (my !== token) return;
      if (qi >= queue.length) { setState('idle'); return; }
      const u = new SpeechSynthesisUtterance(say(queue[qi], LANG));
      u.lang = tag; if (v) u.voice = v; u.rate = .95; u.pitch = 1;
      u.onend = () => { if (my === token) { qi++; if (introN && qi >= introN) { markSeen(); introN = 0; } next(); } };
      u.onerror = e => { if (my === token && e.error !== 'canceled' && e.error !== 'interrupted') { qi++; next(); } };
      synth.speak(u);
    };
    next();
  }
  /* replay = double click restart on the same page: speak exactly what this page said before. Language change mid-way skips the greeting once it has been heard. */
  function start(replay) {
    const withIntro = !seen() || (replay === true && introUsed);
    introUsed = withIntro;
    const sc = script(withIntro); introN = sc.lead.flatMap(chunks).length;
    queue = sc.parts.flatMap(chunks); speakFrom(0, sc.tag);
  }
  function stopAll() { token++; synth.cancel(); queue = []; qi = 0; setState('idle'); }
  function pause() { token++; synth.cancel(); setState('paused'); toast('Voice paused. Click to resume, double click to restart.'); }
  function resume() { toast('Voice resumed'); speakFrom(qi, (V[LANG] || V.en).tag); }
  function restart() { toast('Restarting from the beginning'); start(true); }

  let timer = 0;
  btn.addEventListener('click', () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (state === 'idle') { toast(PH() ? 'Voice started' : 'Voice started. Press L to change language and R to reset to English.', 5000); start(); }
      else if (state === 'speaking') pause(); else resume();
    }, 230);
  });
  btn.addEventListener('dblclick', e => { e.preventDefault(); clearTimeout(timer); restart(); });
  addEventListener('pagehide', () => { try { synth.cancel(); } catch (e) {} });

  function pickerLabel() {
    const vp = $('#voice-pick'); if (!vp) return;
    const tag = (V[LANG] || V.en).tag, c = cands(tag), cur = pick(tag);
    $('#vp-l').textContent = tr('Voice');
    $('#vp-n').textContent = cur ? cur.name.replace(/^(Microsoft|Google)\s+/i, '').replace(/\s*-.*$/, '').slice(0, 18) : tr('Default');
    const mv = $('#m-voice'); if (mv) { mv.textContent = tr('Voice') + ': ' + $('#vp-n').textContent; mv.disabled = c.length < 2; mv.style.opacity = c.length < 2 ? .6 : 1; }
    vp.disabled = c.length < 2; vp.style.opacity = c.length < 2 ? .6 : 1;
  }
  const vpBtn = $('#voice-pick');
  if (vpBtn) vpBtn.addEventListener('click', e => {
    e.stopPropagation();
    const tag = (V[LANG] || V.en).tag, c = cands(tag); if (c.length < 2) return;
    const cur = pick(tag), n = c[(c.indexOf(cur) + 1) % c.length];
    LS.set('voice:' + tag, n.name); pickerLabel(); toast(n.name);
    if (state === 'speaking') start(true);
  });
  if (synth.addEventListener) synth.addEventListener('voiceschanged', pickerLabel);
  window.__voiceLang = () => { pickerLabel(); if (state === 'speaking') start(); else if (state === 'paused') stopAll(); };
  window.__voiceLabel = () => { pickerLabel(); const l = tr('Read this page aloud. Click to pause or resume, double click to restart.'); btn.setAttribute('aria-label', l); btn.title = l; };
  window.__voiceLabel(); pickerLabel();
  window.__voiceToggle = () => { if (state === 'idle') { toast(PH() ? 'Voice started' : 'Voice started. Press L to change language and R to reset to English.', 5000); start(); } else if (state === 'speaking') pause(); else resume(); };
  window.__voiceState = () => state;
})();

/* ---------- Right-click shortcut menu and keys: F / F11 full screen, V voice assistant, L language (only while the voice assistant is on) ---------- */
(function ctxMenu() {
  const field = t => !!(t && t.closest && t.closest('input,textarea,select,[contenteditable="true"]'));
  const voiceOK = () => !!window.speechSynthesis && typeof SpeechSynthesisUtterance !== 'undefined' && !!$('#voice-btn');
  const voiceOn = () => voiceOK() && window.__voiceState && window.__voiceState() !== 'idle';
  const nextLang = () => { const i = LANGS.findIndex(l => l.c === LANG); return LANGS[(i + 1) % LANGS.length]; };
  function cycleLang() {
    if (!voiceOn()) { toast(tr('Turn on the voice assistant (V) to change language with L. Otherwise use the language button.')); return; }
    const n = nextLang(); applyLang(n.c); toast(n.n);
  }
  function resetLang() { if (LANG === 'en') { toast('Already in English'); return; } applyLang('en'); toast('English'); }
  let menu = null;
  const close = () => { if (menu) { menu.remove(); menu = null; } };
  /* typing boxes (name, email, message): the menu offers Paste and Full screen instead of the browser's own menu */
  const textBox = t => !!(t && t.closest && t.closest('textarea,input:not([type]),input[type=text],input[type=email],input[type=search],input[type=tel],input[type=url],input[type=number]'));
  const MAC = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || '');
  function pasteInto(el) {
    el.focus();
    const done = txt => {
      if (!txt) return;
      if (typeof el.setRangeText === 'function' && el.selectionStart != null) { el.setRangeText(txt, el.selectionStart, el.selectionEnd, 'end'); }
      else { el.value += txt; }
      el.dispatchEvent(new Event('input', { bubbles: true }));
    };
    const ask = () => toast(tr('Press') + ' ' + (MAC ? '\u2318V' : 'Ctrl+V') + ' ' + tr('to paste.'), 3200);
    try { if (navigator.clipboard && navigator.clipboard.readText) navigator.clipboard.readText().then(done, ask); else ask(); } catch (x) { ask(); }
  }
  function openAt(x, y, box, locked) {
    close();
    const st = window.__voiceState ? window.__voiceState() : 'idle';
    const rows = [];
    if (box) rows.push([MAC ? '\u2318V' : 'Ctrl+V', tr('Paste'), '', locked ? null : () => pasteInto(box)]);   /* a box that is locked until the email is verified offers Paste greyed out */
    if (fsOK) rows.push(['F / F11', tr(fsOn() ? 'Exit full screen' : 'Full screen'), '', toggleFS]);
    if (voiceOK()) rows.push([box ? '' : 'V', tr(st === 'speaking' ? 'Pause voice assistant' : st === 'paused' ? 'Resume voice assistant' : 'Voice assistant'), '', () => window.__voiceToggle()]);
    if (!box && voiceOn()) rows.push(['L', tr('Language change'), (LANGS.find(l => l.c === LANG) || LANGS[0]).s + ' > ' + nextLang().s, cycleLang]);
    if (!box && LANG !== 'en') rows.push(['R', tr('Reset language to English'), (LANGS.find(l => l.c === LANG) || LANGS[0]).s + ' > EN', resetLang]);
    if (!rows.length) return;
    menu = document.createElement('div'); menu.className = 'ctxm'; menu.setAttribute('role', 'menu'); menu.setAttribute('translate', 'no');
    rows.forEach(([k, label, sub, fn]) => {
      const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'menuitem');
      b.innerHTML = '<kbd></kbd><span class="cl"></span><span class="cs"></span>';
      b.querySelector('kbd').textContent = k; b.querySelector('.cl').textContent = label; b.querySelector('.cs').textContent = sub;
      if (!fn) { b.disabled = true; b.setAttribute('aria-disabled', 'true'); }
      b.addEventListener('click', e => { e.stopPropagation(); if (!fn) return; close(); fn(); });
      menu.appendChild(b);
    });
    document.body.appendChild(menu);
    const r = menu.getBoundingClientRect();
    menu.style.left = Math.max(8, Math.min(x, innerWidth - r.width - 8)) + 'px';
    menu.style.top = Math.max(8, Math.min(y, innerHeight - r.height - 8)) + 'px';
    requestAnimationFrame(() => menu && menu.classList.add('open'));
  }
  /* the form box under the pointer, also when it is disabled (locked boxes ignore the pointer, so the click lands on what is behind them) */
  const boxAt = e => {
    const t = e.target && e.target.closest && e.target.closest('textarea,input,select');
    if (t && t.type !== 'hidden') return t;
    return [...document.querySelectorAll('textarea,input,select')].find(el => { if (/^(hidden|checkbox|radio|file)$/.test(el.type)) return false; const r = el.getBoundingClientRect(); return r.width > 0 && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; }) || null;
  };
  document.addEventListener('contextmenu', e => {
    const bx = boxAt(e);
    if (bx) {   /* every typing box and dropdown gets the site's own menu, never the browser's (no Inspect) */
      e.preventDefault();
      const typing = textBox(bx) && bx.tagName !== 'SELECT';
      openAt(e.clientX, e.clientY, typing ? bx : null, typing && (bx.disabled || bx.readOnly));
      return;
    } if (field(e.target)) return; try { if (matchMedia('(min-width: 1025px) and (hover: hover) and (pointer: fine)').matches && sessionStorage.getItem('ownunlock') === '1') return; } catch (x) { } e.preventDefault(); openAt(e.clientX, e.clientY); });
  document.addEventListener('mousedown', e => { if (menu && !e.target.closest('.ctxm')) close(); }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  addEventListener('scroll', close, true); addEventListener('resize', close); addEventListener('blur', close);
  document.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
    if (e.key === 'F11') { if (fsOK) { e.preventDefault(); toggleFS(); } return; }
    if (field(e.target)) return;
    const k = (e.key || '').toLowerCase();
    if (k === 'v' && voiceOK()) { e.preventDefault(); window.__voiceToggle(); }
    else if (k === 'l') { e.preventDefault(); cycleLang(); }
    else if (k === 'r') { e.preventDefault(); resetLang(); }
  });
})();

setSize();
applyLang(LS.get('lang') || 'en');
addEventListener('load', fitNav);

})();

/* Visit counter: country and tab only, no IP address is stored. The country is looked up in the visitor's browser and only the country, the tab, the language and the seconds spent on the tab are sent to the Apps Script.
   The first page of a browser session counts as one visitor; later pages in the same session are recorded as tab views. Open the site once with ?novisit to exclude your own browser. */
(function () {
  let first = false, auto = false;
  try {
    if (!/^https?:$/.test(location.protocol) || /^(localhost|127\.|\[::1\])/.test(location.hostname) || !SITE.endpoint) return;
    if (/[?&]novisit\b/.test(location.search)) { try { localStorage.setItem('novisit', '1'); } catch (e) {} }
    if (localStorage.getItem('novisit') || sessionStorage.getItem('novisit') === '1') return;
    if (sessionStorage.getItem('idleauto')) { sessionStorage.removeItem('idleauto'); auto = true; }   /* reloaded by the idle rotation, not by a person: logged as such */
    first = !auto && !sessionStorage.getItem('visit'); sessionStorage.setItem('visit', '1');
  } catch (e) { return; }
  const get = async (u, f) => { const c = new AbortController(), t = setTimeout(() => c.abort(), 5000); try { const r = await fetch(u, { signal: c.signal, cache: 'no-store' }); return f(r); } finally { clearTimeout(t); } };
  (async () => {
    let cc = '', name = '';
    try { [cc, name] = (sessionStorage.getItem('visitcc') || '').split('|'); } catch (e) {}
    if (!/^[A-Z]{2}$/.test(cc || '')) {
      try { cc = await get('https://api.country.is/', async r => (await r.json()).country); } catch (e) {}
      if (!/^[A-Z]{2}$/.test(cc || '')) { try { cc = await get('https://www.cloudflare.com/cdn-cgi/trace', async r => ((await r.text()).match(/^loc=([A-Z]{2})$/m) || [])[1]); } catch (e) {} }
      if (!/^[A-Z]{2}$/.test(cc || '') || cc === 'XX' || cc === 'T1') return;
      name = cc; try { name = new Intl.DisplayNames(['en'], { type: 'region' }).of(cc) || cc; } catch (e) {}
      try { sessionStorage.setItem('visitcc', cc + '|' + name); } catch (e) {}
    }
    /* approximate state or province and city from the network address (no location permission involved), looked up once per session */
    let rg = '', ct = '';
    {
      let v = ''; try { v = sessionStorage.getItem('visitrg2') || ''; } catch (e) {}
      if (!v) { try { v = await get('https://ipapi.co/json/', async r => { const j = await r.json(); return String(j.region || '').slice(0, 40) + '|' + String(j.city || '').slice(0, 40); }); } catch (e) { v = ''; } try { sessionStorage.setItem('visitrg2', v || '|'); } catch (e) {} }
      [rg, ct] = String(v || '|').split('|'); rg = rg || ''; ct = ct || '';
    }
    const page = (location.pathname.split('/').pop() || 'index').replace(/\.html$/, '') || 'index';
    let sid = ''; try { sid = sessionStorage.getItem('vsid') || ''; if (!/^[a-f0-9]{12}$/.test(sid)) { sid = Array.from(crypto.getRandomValues(new Uint8Array(6)), b => b.toString(16).padStart(2, '0')).join(''); sessionStorage.setItem('vsid', sid); } } catch (e) { sid = ''; }
    try { if (sessionStorage.getItem('novisit') === '1') return; } catch (e) {}
    try { await fetch(SITE.endpoint, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ kind: 'visit', cc, name, rg, ct, page, first, sid, auto, lang: document.documentElement.lang || 'en', website: '' }) }); } catch (e) {}
    if (auto) return;   /* no reading time for a page nobody is looking at */
    /* time spent on this page: visible seconds, sent when the tab is hidden or closed.
       Stretches with no scroll, click, key or pointer activity longer than the limit are reported as idle
       (10 minutes on normal tabs, 3 minutes on the gallery) so that a tab left open is not counted as reading. */
    const LIM = (page === 'gallery' ? 180 : 600) * 1000;
    let seg = document.visibilityState === 'visible' ? Date.now() : 0, last = Date.now(), idle = 0;
    const act = () => { const n = Date.now(); if (seg && n - last > LIM) idle += n - last; last = n; };
    ['pointerdown', 'pointermove', 'keydown', 'scroll', 'wheel', 'touchstart', 'touchmove'].forEach(ev => addEventListener(ev, act, { passive: true, capture: true }));
    const send = () => {
      if (!seg) return;
      try { if (localStorage.getItem('novisit') || sessionStorage.getItem('novisit') === '1') return; } catch (e) {}
      const n = Date.now(); if (n - last > LIM) idle += n - last;
      const secs = Math.round((n - seg) / 1000), idl = Math.min(Math.round(idle / 1000), secs); seg = 0; idle = 0;
      if (secs < 1) return;
      try { fetch(SITE.endpoint, { method: 'POST', mode: 'no-cors', keepalive: true, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ kind: 'leave', cc, name, rg, page, sid, secs: Math.min(secs, 21600), idle: Math.min(idl, 21600), website: '' }) }); } catch (e) {}
    };
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') send(); else { seg = Date.now(); last = seg; idle = 0; } });
    addEventListener('pagehide', send);
  })();
})();

/* Owner check: after 1 + Enter is verified, this tab stops being counted as a visit:
   the views already logged in this tab's session are removed and later pages, tabs and time on page in this tab are not recorded. */
window.__noview = function () {
  let sid = ''; try { if (sessionStorage.getItem('novisit') === '1') return; sessionStorage.setItem('novisit', '1'); sid = sessionStorage.getItem('vsid') || ''; } catch (x) { return; }
  if (/^[a-f0-9]{12}$/.test(sid) && SITE.endpoint) { try { fetch(SITE.endpoint, { method: 'POST', mode: 'no-cors', keepalive: true, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ kind: 'unvisit', sid, website: '' }) }); } catch (x) {} }
};
(function(){var z=0;addEventListener('keydown',function(e){var t=e.target,n=t&&t.tagName;if(n==='INPUT'||n==='TEXTAREA'||n==='SELECT'||(t&&t.isContentEditable))return;if(e.key==='0'){z=Date.now();return}if(e.key==='Enter'&&Date.now()-z<900){e.preventDefault();location.href=atob('YWRtaW4=')}else z=0},true)})();

/* Desktop only: resting the pointer on the footer Admin login button for 2 s starts a 10 s fill with a countdown, then opens it; moving away cancels it (the header menu does not do this) */
(function(){var mq=matchMedia('(hover:hover) and (pointer:fine) and (min-width:1025px)'),SEL='a.admlnk',cur=null,tip=null,tm=0,rf=0;
var W={"en": ["You will be redirected to {m} in {n} {u}", "second", "seconds"], "ml": ["{n} {u}ിനുള്ളിൽ നിങ്ങളെ {m} എന്നതിലേക്ക് കൊണ്ടുപോകും", "സെക്കൻഡ", "സെക്കൻഡ"], "hi": ["{n} {u} में आपको {m} पर ले जाया जाएगा", "सेकंड", "सेकंड"], "fr": ["Vous serez redirigé vers {m} dans {n} {u}", "seconde", "secondes"], "de": ["Sie werden in {n} {u} zu {m} weitergeleitet", "Sekunde", "Sekunden"], "ar": ["ستتم إعادة توجيهك إلى {m} خلال {n} {u}", "ثانية", "ثوانٍ"], "es": ["Serás redirigido a {m} en {n} {u}", "segundo", "segundos"], "zh": ["{n} {u}后将跳转到{m}", "秒", "秒"], "ja": ["{n} {u}後に{m}へ移動します", "秒", "秒"], "pt": ["Você será redirecionado para {m} em {n} {u}", "segundo", "segundos"], "sv": ["Du skickas vidare till {m} om {n} {u}", "sekund", "sekunder"]};function msg(m,n){var L=(document.documentElement.lang||'en').slice(0,2),w=W[L]||W.en;return w[0].replace('{m}',m).replace('{n}',n).replace('{u}',n===1?w[1]:w[2]);}
function AT(){var d=(window.I18N||{})[document.documentElement.lang||'en'];return (d&&d['Admin login window'])||'Admin login window';}function stop(){clearTimeout(tm);cancelAnimationFrame(rf);if(cur){cur.classList.remove('hfill');cur.style.removeProperty('--hf');}if(tip){tip.remove();tip=null;}cur=null;}
function place(){if(!tip||!cur)return;var r=cur.getBoundingClientRect();tip.style.top=(r.bottom+10)+'px';var x=r.left+r.width/2-tip.offsetWidth/2;tip.style.left=Math.max(8,Math.min(innerWidth-tip.offsetWidth-8,x))+'px';}
function go(){var a=cur;if(!a)return;var adm=a.classList.contains('admlnk'),s=a.querySelector('.t>span'),name=adm?AT():(s?s.textContent:a.textContent).trim(),t0=performance.now(),last=-1;
tip=document.createElement('div');tip.className='hf-tip';tip.setAttribute('role','status');document.body.appendChild(tip);a.classList.add('hfill');
(function step(now){if(cur!==a)return;var p=Math.min(1,(now-t0)/10000),n=adm?Math.max(0,10-Math.floor((now-t0)/1000)):Math.max(1,Math.ceil(10-(now-t0)/1000));a.style.setProperty('--hf',(p*100).toFixed(2)+'%');if(n!==last){last=n;tip.textContent=msg(name,n);place();}
if(p>=1){stop();a.click();return;}rf=requestAnimationFrame(step);})(t0);}
document.addEventListener('mouseover',function(e){if(!mq.matches){if(cur)stop();return;}var a=e.target.closest?e.target.closest(SEL):null;if(a===cur)return;stop();if(!a||a.getAttribute('aria-current')==='page'||a.classList.contains('cur'))return;cur=a;tm=setTimeout(go,a.classList.contains('admlnk')?2000:5000);});
document.addEventListener('mouseout',function(e){if(cur&&!(e.relatedTarget&&cur.contains(e.relatedTarget)))stop();});
addEventListener('blur',stop);addEventListener('scroll',place,{passive:true});document.addEventListener('mousedown',function(e){if(cur&&!cur.contains(e.target))stop();});})();

/* @pagestamp contact.html */
/* Contact page: visitors by country (whole-percentage shares only, from the script's cached public summary) */
(function () {
  const box = document.getElementById('vcc'); if (!box || !SITE.endpoint) return;
  const COL = ['#0072B2', '#D55E00', '#009E73', '#CC79A7', '#E69F00', '#56B4E9', '#8C8C8C'];
  let data = null, per = 'all';
  const got = {};
  const pct = v => (v > 0 && v < 0.5 ? '<1' : String(Math.round(v))) + '%';
  const L = () => document.documentElement.lang || 'en';
  const T = t => { const d = (window.I18N || {})[L()]; return (d && d[t]) || t; };
  const nameOf = cc => { try { return new Intl.DisplayNames([L(), 'en'], { type: 'region' }).of(cc) || cc; } catch (e) { return cc; } };
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  function draw() {
    if (!data) return;
    box.querySelector('.vcc-x')?.remove();
    if (!data.c.length) { box.querySelector('.vcc-d').innerHTML = ''; box.querySelector('.vcc-l').innerHTML = ''; box.querySelector('.vcc-top').insertAdjacentHTML('afterend', `<p class="vcc-x">${esc(T('Not enough visitors in this period yet.'))}</p>`); return; }
    const FIX = { IN: COL[0], US: COL[2] }, free = COL.slice(0, 6).filter(c => !Object.values(FIX).includes(c));   /* India, the US and Other keep one colour in both views; the rest share what is left */
    let k = 0; const items = data.c.map(([cc, v]) => ({ cc, v, n: nameOf(cc), col: FIX[cc] || free[k++ % free.length] }));
    if (data.o > 0) items.push({ cc: '', v: data.o, n: T('Other countries'), col: COL[6] });
    let a = -Math.PI / 2, svg = '';
    const tot = items.reduce((s, x) => s + x.v, 0) || 1, R = 50, r = 34;
    items.forEach(x => {
      const f = x.v / tot; if (f <= 0) return;
      if (f >= 0.9999) { svg += `<circle cx="60" cy="60" r="${(R + r) / 2}" fill="none" stroke="${x.col}" stroke-width="${R - r}"/>`; return; }
      const b = a + f * 2 * Math.PI, L = f > 0.5 ? 1 : 0, P = (rr, t) => (60 + rr * Math.cos(t)).toFixed(2) + ' ' + (60 + rr * Math.sin(t)).toFixed(2);
      svg += `<path d="M${P(R, a)} A${R} ${R} 0 ${L} 1 ${P(R, b)} L${P(r, b)} A${r} ${r} 0 ${L} 0 ${P(r, a)}Z" fill="${x.col}" stroke="var(--surface)" stroke-width="1.2"/>`;
      a = b;
    });
    if (per === 'all' && data.n > 0) svg += `<text x="60" y="61" text-anchor="middle" font-size="22" font-weight="700" fill="var(--text)" font-family="inherit">${data.n.toLocaleString(L())}</text><text x="60" y="76" text-anchor="middle" font-size="9.5" fill="var(--muted)" font-family="inherit">${esc(T('visitors'))}</text>`;   /* total visitors in the middle, as in the admin portal */
    box.querySelector('.vcc-d').innerHTML = svg;
    box.querySelector('.vcc-l').innerHTML = items.map(x => `<li><i style="background:${x.col}"></i>${x.cc ? `<img class="vcc-fl" src="https://flagcdn.com/w40/${x.cc.toLowerCase()}.png" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : '<svg class="vcc-fl vcc-fo" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>'}${esc(x.n)}<b>${pct(x.v)}</b></li>`).join('');
  }
  function clean(d) {
    const x = { c: d.c.filter(x => Array.isArray(x) && /^[A-Z]{2}$/.test(x[0]) && isFinite(x[1])).map(x => [x[0], Math.max(0, Math.min(100, +x[1]))]), o: Math.max(0, Math.min(100, +d.o || 0)), n: Math.max(0, Math.floor(+d.n || 0)) };
    x.o += x.c.slice(4).reduce((a, v) => a + v[1], 0); x.c = x.c.slice(0, 4);   /* four countries, then everyone else as Other */
    return x;
  }
  function load(p) {
    if (got[p]) return Promise.resolve(got[p]);
    return fetch(SITE.endpoint + '?stats=countries' + (p === '7' ? '&days=7' : '') + (load.fresh ? '&t=' + Date.now() : ''), { credentials: 'omit', cache: load.fresh ? 'no-store' : 'default' }).then(r => r.json()).then(d => {
      if (!d || !d.ok || !Array.isArray(d.c) || (p === '7' && 'n' in d)) throw 0;   /* a server without the 7-day view answers with all-time data and a count */
      return (got[p] = clean(d));
    });
  }
  function show(p) {   /* since launch: shares and the total in the middle; last 7 days: shares only */
    per = p;
    box.querySelectorAll('.vcc-b').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.p === p)));
    box.querySelectorAll('.vcc-n').forEach(n => { n.hidden = n.dataset.p !== p; });
    box.classList.add('busy');
    load(p).then(x => { if (per !== p) return; data = x; box.classList.remove('busy'); draw(); }).catch(() => box.classList.remove('busy'));
  }
  box.querySelector('.vcc-r').addEventListener('click', e => {   /* fetch the current period again */
    const b = e.currentTarget; if (b.classList.contains('spin')) return;
    delete got[per]; load.fresh = true; b.classList.add('spin'); b.disabled = true;
    const p = per; load(p).then(x => { if (per === p) { data = x; draw(); } }).catch(() => {}).finally(() => { load.fresh = false; setTimeout(() => { b.classList.remove('spin'); b.disabled = false; }, 400); });
  });
  box.querySelector('.vcc-sw').addEventListener('click', e => { const b = e.target.closest('.vcc-b'); if (b && b.dataset.p !== per) show(b.dataset.p); });
  load('all').then(x => { if (!x.c.length) return; data = x; box.hidden = false; draw(); }).catch(() => {});
  load('7').catch(() => { box.querySelector('.vcc-sw').hidden = true; if (per === '7') show('all'); });   /* hide the switch until the 7-day view is available */
  addEventListener('langchange', draw);
})();
/* @endpagestamp */

/* Body links that open another site get a small external-link mark and normal (not bold) text */
(function () {
  const mark = () => {
    /* every plain text link in the page body gets the sliding hover underline (header menu and footer are outside <main>) */
    document.querySelectorAll('main a:not([class])').forEach(a => { if (!a.querySelector('img,svg') && a.textContent.trim()) a.classList.add('inst'); });
    document.querySelectorAll('main a[target="_blank"]:not(.btn):not(.xl)').forEach(a => {
    if (a.querySelector('img,svg') || !a.textContent.trim()) return;
    a.classList.add('xl');
  });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mark); else mark();
})();

/* After "Log out" in the admin portal (it opens /home?bye=1): a short sign-out confirmation, like the sign-in one */
(function () {
  if (!/[?&]bye=1\b/.test(location.search) || document.getElementById('bye')) return;
  try { history.replaceState(null, '', location.pathname + location.search.replace(/([?&])bye=1&?/, '$1').replace(/[?&]$/, '') + location.hash); } catch (e) { }
  const T = t => { const d = (window.I18N || {})[document.documentElement.lang || 'en']; return (d && d[t]) || t; };
  const o = document.createElement('div'); o.className = 'bye'; o.id = 'bye'; o.setAttribute('role', 'status');
  o.innerHTML = '<div class="bye-c"><div class="bye-sp"></div><p>' + T('Signing you out...') + '</p></div>';
  document.body.appendChild(o);
  setTimeout(() => {
    o.innerHTML = '<div class="bye-c bye-ok"><div class="bye-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></div><h2>' + T('Logged out') + '</h2><p>' + T('See you soon, Anandu.') + '</p></div>';
    setTimeout(() => { o.classList.add('out'); setTimeout(() => o.remove(), 500); }, 1700);
  }, 1100);
  o.addEventListener('click', () => { o.classList.add('out'); setTimeout(() => o.remove(), 500); });
})();

/* Idle rotation: if nobody moves the mouse, scrolls, types or touches the page, it acts by itself after 20, then 15, 10, 5 and from then on every 2 minutes:
   two reloads, then the next tab of the menu (Home, About me, ... round again, never Contact), and so on.
   Any activity resets both the timer and the count. A form with text typed in it is never reloaded. Auto reloads are not counted as visits.
   Runs silently, and only for visitors outside India. */
(function () {
  const W = window, STEPS = W.__idleSteps || [20, 15, 10, 5, 2].map(m => m * 60 * 1000);   /* waits before each automatic step; stays at the last one */
  const step = () => { let k = 0; try { k = +sessionStorage.getItem('idlestep') || 0; } catch (e) { } return k; };
  /* only for visitors outside India: the country comes from the same lookup the visit counter makes once per session */
  const abroad = () => { try { const cc = (sessionStorage.getItem('visitcc') || '').split('|')[0]; return /^[A-Z]{2}$/.test(cc) && cc !== 'IN'; } catch (e) { return false; } };
  if (W.__idleIv) clearInterval(W.__idleIv);
  if (!W.__idleLast) W.__idleLast = Date.now();
  const t0 = Date.now();
  const bump = () => { if (Date.now() - t0 < 4000) return;   /* the page's own scroll restore right after loading is not a person */
    W.__idleLast = Date.now(); try { sessionStorage.removeItem('idlecnt'); sessionStorage.removeItem('idlestep'); } catch (e) { } };
  ['mousemove', 'pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(t => addEventListener(t, bump, { passive: true, capture: true }));
  addEventListener('scroll', bump, { passive: true, capture: true });
  const typing = () => [...document.querySelectorAll('main input:not([type=hidden]):not([type=checkbox]):not([type=radio]), main textarea')].some(f => !f.readOnly && !f.disabled && String(f.value || '').trim());
  W.__idleIv = setInterval(() => {
    const k = step();
    if (Date.now() - W.__idleLast < STEPS[Math.min(k, STEPS.length - 1)]) return;
    if (typing() || !abroad()) { W.__idleLast = Date.now(); return; }
    let n = 0; try { n = (+sessionStorage.getItem('idlecnt') || 0) + 1; } catch (e) { }
    let next = '';
    if (n >= 3) {
      const all = [...document.querySelectorAll('#menu a[href]')], cur = all.findIndex(a => a.getAttribute('aria-current') === 'page');
      const ls = all.filter((a, j) => j === cur || !/contact/.test(a.getAttribute('href')));   /* never opens the Contact page */
      const i = ls.indexOf(all[cur]);
      if (ls.length > 1) next = ls[(i + 1) % ls.length].href;
      n = 0;
    }
    try { sessionStorage.setItem('idlecnt', String(n)); sessionStorage.setItem('idlestep', String(k + 1)); sessionStorage.setItem('idleauto', '1'); } catch (e) { }
    W.__idleLast = Date.now();
    if (next) location.assign(next); else location.reload();
  }, 30000);
})();

/* Old Google Site notice: the former Google Site shows this website in a frame (embed code uses ?from=gsites). Visitors who arrive that way see,
   once per browser session, a note that the website has moved, with a button to the new address. Nobody else sees it. */
(function movedNotice() {
  let framed = false; try { framed = window.top !== window.self; } catch (e) { framed = true; }
  const ref = document.referrer || '';
  if (!framed || !(/[?&]from=gsites\b/.test(location.search) || /sites\.google\.com|-sites\.googleusercontent\.com/.test(ref))) return;
  try { if (sessionStorage.getItem('movedseen') === '1') return; sessionStorage.setItem('movedseen', '1'); } catch (e) {}
  const NEW = 'https://anandu-prabhakaran.pages.dev/home';
  const tr = k => { let l = 'en'; try { l = localStorage.getItem('lang') || document.documentElement.lang || 'en'; } catch (e) {} const d = (window.I18N || {})[String(l).slice(0, 2)]; const v = d && d[k]; return v || k; };
  const d = document.createElement('div'); d.className = 'moved'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-labelledby', 'moved-h');
  d.innerHTML = `<div class="moved-b"><button type="button" class="moved-x" aria-label="${tr('Close')}">&times;</button><h2 id="moved-h">${tr('This website has moved to a new domain')}</h2>
    <p>${tr('Please visit and bookmark the new address:')}</p><p class="moved-u" translate="no">${NEW}</p>
    <a class="btn moved-go" href="${NEW}" target="_blank" rel="noopener">${tr('Go to the new website')} <span data-icon="arrow"></span></a></div>`;
  const close = () => { d.classList.remove('show'); setTimeout(() => d.remove(), 350); document.removeEventListener('keydown', onKey); };
  const onKey = e => { if (e.key === 'Escape') close(); };
  d.addEventListener('click', e => { if (e.target === d || e.target.closest('.moved-x')) close(); });
  document.addEventListener('keydown', onKey);
  const show = () => { document.body.appendChild(d); requestAnimationFrame(() => d.classList.add('show')); setTimeout(() => d.querySelector('.moved-go').focus({ preventScroll: true }), 300); };
  if (document.readyState === 'complete') setTimeout(show, 700); else addEventListener('load', () => setTimeout(show, 700));
})();

/* ---------- Banners from the admin portal: a moving strip under the menu and a decoration on the round photo, for today's active banners ---------- */
(function siteBanners() {
  if (typeof SITE === 'undefined' || !SITE.endpoint) return;
  const page = document.body.dataset.page, nav = document.getElementById('nav');
  if (!nav) return;
  const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  /* builds one banner strip; shared by the website and the portal preview */
  function xbarHTML(b, esc) {
    var ic = { star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="st" d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7-6.2-3.7-6.2 3.7 1.6-7L2 9.2l7.1-.6z"/></svg>',
      flake: '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="sn" d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M12 2l-2.5 2.5M12 2l2.5 2.5M12 22l-2.5-2.5M12 22l2.5-2.5"/></svg>',
      dot: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle class="dt" cx="12" cy="12" r="3.5"/></svg>', none: '' }[b.icon || 'star'];
    var one = b.segs.map(function (s) {
      var t = esc(s.t), w = s.u ? '<a href="' + esc(s.u) + '" target="_blank" rel="noopener"' + (s.b ? ' class="xb"' : '') + '>' + t + '</a>' : (s.b ? '<b>' + t + '</b>' : '<span>' + t + '</span>');
      return ic + w;
    }).join('');
    var rep = Math.max(1, Math.ceil(6 / b.segs.length)), g = '<div class="xgrp">' + new Array(rep + 1).join(one) + '</div>';
    var snow = ''; if (b.snow) { for (var i = 0; i < 24; i++) snow += '<i style="left:' + (i * 4.2 + (i * 37 % 5)) + '%;animation-duration:' + (2.6 + (i * 13 % 30) / 10) + 's;animation-delay:-' + ((i * 7 % 50) / 10) + 's;transform:scale(' + (0.5 + (i * 11 % 10) / 10) + ')"></i>'; }
    return '<div class="xbar" role="region" aria-label="Announcement" style="--xbg:' + b.bg + ';--xfg:' + b.fg + ';--xedge:' + b.edge + ';--xspd:' + b.speed + 's;--xsz:' + (b.size || 15) + 'px">'
      + (snow ? '<div class="xsnow" aria-hidden="true">' + snow + '</div>' : '') + '<div class="xtrack">' + g + g.replace('<div class="xgrp">', '<div class="xgrp" aria-hidden="true">') + '</div>'
      + '<button type="button" class="xx" aria-label="Close" title="Close">&times;</button></div>';
  }
  /* the decoration on the round photo (Santa cap, emoji or uploaded image); shared by the website and the portal */
  var CAP_SVG = '<svg viewBox="0 0 40 36" aria-hidden="true"><path d="M5 27 C9 13 17 4 28 5 C33 6 36 11 35 17 C33 13 30 12 28 14 C27 19 29 24 31 27Z" fill="#c62f3d"/><path d="M28 5 C33 6 36 11 35 17 C33 13 30 12 28 14Z" fill="#8f1d29"/><rect x="2" y="25" width="33" height="8" rx="4" fill="#fff" stroke="#d9dde3" stroke-width=".8"/><circle cx="35" cy="18" r="4.3" fill="#fff" stroke="#d9dde3" stroke-width=".8"/></svg>';
  function decoHTML(d, img, esc) {
    var inner = d.kind === 'cap' ? CAP_SVG : d.kind === 'emoji' ? '<span class="xde">' + esc(d.emoji || '') + '</span>' : (img ? '<img alt="" src="' + img + '">' : '');
    return '<span class="xdeco xa-' + (d.anim || 'none') + '" aria-hidden="true" style="--dx:' + d.x + 'px;--dy:' + d.y + 'px;--ds:' + d.size + 'px;--dr:' + d.rot + 'deg">' + inner + '</span>';
  }
  const shut = id => { try { return sessionStorage.getItem('bnx:' + id) === '1'; } catch (e) { return false; } };
  function place(list) {
    const strips = list.filter(b => b.strip && b.segs && b.segs.length && (b.pages === 'all' || (b.pages || []).includes(page)) && !shut(b.id));
    const deco = list.find(b => b.deco && b.deco.on);
    if (deco) {   /* the decoration sits on the photo in the header, on every page */
      const w = nav.querySelector('.idw'), av = w && w.querySelector('.avatar');
      if (w && av) {
        w.insertAdjacentHTML('beforeend', decoHTML(deco.deco, deco.img, esc));
        const fit = () => { const el = w.querySelector('.xdeco'); if (!el) return; const r = av.getBoundingClientRect(), q = w.getBoundingClientRect();
          el.style.setProperty('--ax', (r.left - q.left + r.width / 2) + 'px'); el.style.setProperty('--ay', (r.top - q.top + r.height / 2) + 'px');
          const top = el.getBoundingClientRect().top; nav.style.paddingTop = top < 4 ? (parseFloat(getComputedStyle(nav).paddingTop) + 4 - top) + 'px' : ''; };
        requestAnimationFrame(fit); addEventListener('resize', fit);
      }
    }
    if (!strips.length) return;
    const box = document.createElement('div'); box.className = 'xbars'; box.innerHTML = strips.map(b => xbarHTML(b, esc)).join('');
    [...box.children].forEach((el, i) => { el.dataset.id = strips[i].id; });
    document.body.appendChild(box);
    const main = document.querySelector('main');
    const pos = () => { box.style.top = nav.getBoundingClientRect().bottom + 'px'; if (main) main.style.paddingTop = box.offsetHeight ? box.offsetHeight + 'px' : ''; };
    pos(); addEventListener('resize', pos); if (window.ResizeObserver) new ResizeObserver(pos).observe(nav);
    box.addEventListener('click', e => { const x = e.target.closest('.xx'); if (!x) return; const bar = x.closest('.xbar'); try { sessionStorage.setItem('bnx:' + bar.dataset.id, '1'); } catch (er) { } bar.remove(); pos(); if (!box.children.length) { box.remove(); if (main) main.style.paddingTop = ''; } });
  }
  let cached = null; try { cached = JSON.parse(sessionStorage.getItem('bnr') || 'null'); } catch (e) { }
  if (cached && Date.now() - cached.t < 6e5 && Array.isArray(cached.b)) { place(cached.b); return; }
  fetch(SITE.endpoint + '?banners=1', { credentials: 'omit' }).then(r => r.json()).then(d => {
    if (!d || !d.ok || !Array.isArray(d.b)) return;
    try { sessionStorage.setItem('bnr', JSON.stringify({ t: Date.now(), b: d.b })); } catch (e) { }
    place(d.b);
  }).catch(() => {});
})();
