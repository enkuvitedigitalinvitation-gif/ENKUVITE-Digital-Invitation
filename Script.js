/* ENKUVITE ዕንቁ ቫይት — invitation engine.
   Do not put customer details here. Edit data/invitation.json instead. */
'use strict';

const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const el = (tag, props = {}, ...kids) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...kids.filter(Boolean));
  return node;
};
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

const LABELS = {
  open: 'Open the invitation', story: 'Our story', gallery: 'Gallery', video: 'Film',
  event: 'The celebration', countdown: 'Counting the days', card: 'Your invitation card',
  home: 'Home', welcome: 'Welcome', date: 'Date', time: 'Time', venue: 'Venue',
  map: 'Open in Google Maps', calendar: 'Add to calendar',
  png: 'Download PNG', pdf: 'Download PDF',
  days: 'Days', hours: 'Hours', minutes: 'Minutes', seconds: 'Seconds',
  today: 'Today is the day!', passed: 'Thank you for celebrating with us.', dear: 'Dear',
  musicError: 'The music could not be played.', cardError: 'The card could not be created.'
};

let toastTimer;
function toast(message) {
  const t = $('#toast');
  t.textContent = message; t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, 5000);
}

/* Only allow relative paths and http(s) links from the config. */
function safeUrl(url) {
  if (!url) return '';
  try {
    const u = new URL(url, location.href);
    return ['http:', 'https:', 'file:'].includes(u.protocol) ? u.href : '';
  } catch { return ''; }
}

async function load() {
  /* ?config=graduation-am loads data/graduation-am.json (handy for previews) */
  const name = (new URLSearchParams(location.search).get('config') || 'invitation').replace(/[^\w-]/g, '');
  const res = await fetch(`data/${name}.json`, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`data/${name}.json not found (${res.status})`);
  const cfg = await res.json();
  if (!cfg.names || !cfg.event) throw new Error('The config needs "names" and "event".');
  return cfg;
}

function applyTheme(theme = {}) {
  const map = { background: '--bg', surface: '--surface', text: '--ink', muted: '--muted', accent: '--accent', door: '--door' };
  for (const [key, prop] of Object.entries(map))
    if (theme[key]) document.documentElement.style.setProperty(prop, theme[key]);
  const css = getComputedStyle(document.documentElement);
  const read = p => css.getPropertyValue(p).trim();
  return { background: read('--bg'), text: read('--ink'), accent: read('--accent') };
}

/* ---------- Content ---------- */
function eventTimes(ev) {
  const start = new Date(ev.start);
  const valid = !Number.isNaN(start.getTime());
  const end = ev.end ? new Date(ev.end) : new Date(start.getTime() + 4 * 3600e3);
  return { start, end, valid };
}

function format(cfg) {
  const ev = cfg.event, { start, valid } = eventTimes(ev);
  const intl = options => {
    if (!valid) return '';
    try { return new Intl.DateTimeFormat(cfg.locale || 'en-GB', { timeZone: ev.timeZone || 'Africa/Addis_Ababa', ...options }).format(start); }
    catch { return start.toDateString(); }
  };
  return {
    date: ev.dateText || intl({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }),
    time: ev.timeText || intl({ hour: 'numeric', minute: '2-digit', hour12: true })
  };
}

function render(cfg, L) {
  const ev = cfg.event, f = format(cfg), cover = cfg.cover || {}, hero = cfg.hero || {}, hello = cfg.welcome || {};
  document.documentElement.lang = cfg.lang || 'en';
  document.title = `${cfg.names} · ${ev.title || ''}`;
  const set = (id, value) => { const n = $('#' + id); n.textContent = value || ''; n.hidden = !value; };

  set('coverEyebrow', cover.eyebrow); set('coverTitle', cfg.names); set('coverSub', cover.subtitle);
  set('openBtn', L.open);
  const guest = new URLSearchParams(location.search).get('to');
  if (guest) set('guest', `${L.dear} ${guest.slice(0, 60)}`);

  set('heroEyebrow', hero.eyebrow || ev.title); set('heroNames', cfg.names); set('heroDate', f.date);
  const photo = safeUrl(hero.image);
  if (photo) $('#heroBg').style.backgroundImage = `url("${photo}")`;

  set('welcomeTitle', hello.title); set('welcomeText', hello.text); set('welcomeSign', hello.signature);

  for (const id of ['story', 'gallery', 'video', 'event', 'countdown', 'card']) $(`#${id} h2`).textContent = L[id];

  (cfg.messages || []).forEach(m => $('#messages').append(
    el('article', { className: `message reveal ${m.type === 'quote' ? 'quote' : ''}` },
      m.title && el('h3', { textContent: m.title }),
      el('p', { textContent: m.text }),
      m.by && el('cite', { textContent: '— ' + m.by }))));

  (cfg.gallery || []).forEach((p, i) => {
    const img = el('img', { src: safeUrl(p.src), alt: p.caption || `Photo ${i + 1}`, loading: 'lazy' });
    if (p.width && p.height) { img.width = p.width; img.height = p.height; }
    const b = el('button', { type: 'button', className: 'reveal' }, img);
    b.dataset.caption = p.caption || '';
    img.onerror = () => { b.remove(); if (!$('#photos').children.length) removeSection('gallery'); };
    $('#photos').append(b);
  });

  (cfg.videos || []).forEach(v => $('#videos').append(videoNode(v)));

  const facts = [[L.date, f.date], [L.time, f.time], [L.venue, [ev.venue, ev.address].filter(Boolean).join('\n')]];
  facts.filter(x => x[1]).forEach(([k, v]) => $('#facts').append(
    el('div', {}, el('small', { textContent: k }), el('strong', { textContent: v, style: 'white-space:pre-line' }))));

  const place = ev.mapQuery || [ev.venue, ev.address].filter(Boolean).join(', ');
  const link = safeUrl(ev.mapUrl) || (place && 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(place));
  set('mapLink', link ? L.map : ''); if (link) $('#mapLink').href = link;
  if (place && ev.showMap !== false) $('#map').append(el('iframe', {
    title: L.venue, loading: 'lazy', referrerPolicy: 'no-referrer-when-downgrade',
    src: `https://maps.google.com/maps?q=${encodeURIComponent(place)}&z=15&output=embed`
  }));
  (ev.program || []).forEach(p => $('#program').append(
    el('li', { className: 'reveal' }, el('time', { textContent: p.time || '' }), el('span', { textContent: p.title }))));

  set('calBtn', eventTimes(ev).valid ? L.calendar : '');
  set('pngBtn', L.png); set('pdfBtn', L.pdf);
  set('footNames', cfg.names); set('footThanks', cfg.thanks);
  set('brand', cfg.brand || 'ENKUVITE ዕንቁ ቫይት');
  if (cfg.contact) $('.brand').append(` · ${cfg.contact}`);

  if (!hello.title && !hello.text) removeSection('welcome');
  if (!cfg.messages?.length) removeSection('story');
  if (!cfg.gallery?.length) removeSection('gallery');
  if (!$('#videos').children.length) removeSection('video');
  if (!eventTimes(ev).valid) removeSection('countdown');
  return f;
}

function removeSection(id) {
  $('#' + id)?.remove();
  $(`#nav a[href="#${id}"]`)?.remove();
  if (id === 'welcome') $('.scroll-cue')?.remove();
}

function videoNode(v) {
  const url = v.src || v.url || '';
  const yt = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/))([\w-]{11})/);
  const vimeo = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  let media;
  if (yt || vimeo) {
    media = el('iframe', {
      src: yt ? `https://www.youtube-nocookie.com/embed/${yt[1]}?rel=0` : `https://player.vimeo.com/video/${vimeo[1]}`,
      title: v.caption || 'Video', loading: 'lazy', allow: 'fullscreen; encrypted-media; picture-in-picture', allowFullscreen: true
    });
    /* clicks inside a cross-origin player move focus into the iframe */
    addEventListener('blur', () => { if (document.activeElement === media) $('#music').pause(); });
  } else {
    media = el('video', { controls: true, playsInline: true, preload: 'metadata', src: safeUrl(url), poster: safeUrl(v.poster) });
    media.addEventListener('play', () => {
      $('#music').pause();
      $$('video').forEach(o => { if (o !== media) o.pause(); });
    });
  }
  const frame = el('div', { className: 'frame' }, media);
  const fig = el('figure', { className: 'reveal' }, frame, v.caption && el('figcaption', { textContent: v.caption }));
  media.onerror = () => frame.replaceChildren(el('p', { textContent: 'This video is unavailable.', style: 'padding:2rem' }));
  return fig;
}

/* ---------- Music ---------- */
function setupMusic(cfg, L) {
  const audio = $('#music'), player = $('#player'), btn = $('#playBtn'), src = safeUrl(cfg.music?.src);
  if (!src) return { start() {} };
  let broken = false;
  audio.src = src;
  audio.volume = Number($('#volume').value);
  const sync = () => {
    const on = !audio.paused;
    player.classList.toggle('playing', on);
    btn.setAttribute('aria-pressed', on);
    btn.setAttribute('aria-label', on ? 'Pause music' : 'Play music');
  };
  ['play', 'pause'].forEach(e => audio.addEventListener(e, sync));
  audio.addEventListener('error', () => { broken = true; player.hidden = true; });
  const play = () => audio.play().then(() => $$('video').forEach(v => v.pause())).catch(() => toast(L.musicError));
  btn.onclick = () => audio.paused ? play() : audio.pause();
  $('#volume').oninput = e => { audio.volume = e.target.value; };
  let resume = false;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { resume = !audio.paused; audio.pause(); } else if (resume) play();
  });
  return { start() { if (!broken) { player.hidden = false; play(); } } };
}

/* ---------- Door opening ---------- */
function setupDoors(music) {
  const cover = $('#cover'), main = $('#main'), flash = $('#flash');
  let opened = false;
  const open = () => {
    if (opened) return;
    opened = true;
    music.start(); /* must run directly inside the click, for autoplay rules */
    cover.classList.add('opening');
    const wait = reducedMotion ? 50 : 2100;
    setTimeout(() => flash.classList.add('on'), wait);
    setTimeout(() => {
      cover.hidden = true; main.hidden = false; $('#nav').hidden = false;
      document.body.classList.remove('locked');
      scrollTo({ top: 0, behavior: 'instant' });
      flash.classList.remove('on');
      observe();
      $('#heroNames').focus({ preventScroll: true });
    }, wait + (reducedMotion ? 50 : 850));
  };
  $('#openBtn').onclick = open;
  $('.portal').onclick = open;
}

/* ---------- Scroll reveal and active navigation ---------- */
function observe() {
  if (!('IntersectionObserver' in window)) return $$('.reveal').forEach(n => n.classList.add('in'));
  const reveal = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); reveal.unobserve(e.target); }
  }), { threshold: .08 });
  $$('.reveal').forEach(n => reveal.observe(n));
  const spy = new IntersectionObserver(entries => entries.forEach(e => {
    if (!e.isIntersecting) return;
    $$('#nav a').forEach(a => {
      const on = a.hash === '#' + e.target.id;
      a.classList.toggle('active', on);
      if (on) $('#nav').scrollTo({ left: a.offsetLeft - $('#nav').clientWidth / 2 + a.offsetWidth / 2, behavior: 'smooth' });
    });
  }), { rootMargin: '-45% 0px -50% 0px' });
  $$('#main > header, #main > section').forEach(s => spy.observe(s));
}

function setupNav(L) {
  for (const id of ['home', 'welcome', 'story', 'gallery', 'video', 'event', 'countdown', 'card'])
    $('#nav').append(el('a', { href: '#' + id, textContent: L[id] }));
}

/* ---------- Lightbox ---------- */
function setupLightbox() {
  const box = $('#lightbox'), img = $('img', box), cap = $('figcaption', box);
  let index = 0, opener = null, x = null;
  const items = () => $$('#photos button');
  const show = i => {
    const list = items(); index = (i + list.length) % list.length;
    const source = $('img', list[index]);
    img.style.animation = 'none'; void img.offsetWidth; img.style.animation = '';
    img.src = source.src; img.alt = source.alt;
    cap.textContent = `${list[index].dataset.caption}  ${index + 1} / ${list.length}`.trim();
  };
  const close = () => { box.hidden = true; document.body.classList.remove('locked'); opener?.focus(); };
  document.addEventListener('click', e => {
    const b = e.target.closest('#photos button');
    if (!b) return;
    opener = b; box.hidden = false; document.body.classList.add('locked');
    show(items().indexOf(b)); $('.lb-close').focus();
  });
  $('.lb-close').onclick = close;
  $('.lb-prev').onclick = () => show(index - 1);
  $('.lb-next').onclick = () => show(index + 1);
  box.onclick = e => { if (e.target === box) close(); };
  document.addEventListener('keydown', e => {
    if (box.hidden) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft') show(index - 1);
    if (e.key === 'ArrowRight') show(index + 1);
    if (e.key === 'Tab') {
      const f = $$('button', box), i = f.indexOf(document.activeElement);
      e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
    }
  });
  box.addEventListener('touchstart', e => { x = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
  box.addEventListener('touchend', e => {
    if (x === null) return;
    const d = e.changedTouches[0].clientX - x;
    if (Math.abs(d) > 50) show(index + (d < 0 ? 1 : -1));
  }, { passive: true });
}

/* ---------- Countdown ---------- */
function setupCountdown(cfg, L) {
  const { start, end, valid } = eventTimes(cfg.event);
  if (!valid) return;
  const cells = ['days', 'hours', 'minutes', 'seconds'].map(k => {
    const n = el('strong', { textContent: '00' });
    $('#clock').append(el('div', {}, n, el('small', { textContent: L[k] })));
    return n;
  });
  let timer;
  const tick = () => {
    const now = Date.now(), s = Math.max(0, Math.floor((start - now) / 1000));
    [s / 86400, s / 3600 % 24, s / 60 % 60, s % 60].forEach((v, i) => {
      cells[i].textContent = String(Math.floor(v)).padStart(2, '0');
    });
    if (now >= start) {
      $('#clock').hidden = true;
      const m = $('#countMsg'); m.hidden = false; m.textContent = now < end ? L.today : L.passed;
      if (now >= end) clearInterval(timer);
    }
  };
  timer = setInterval(tick, 1000); tick();
}

/* ---------- Calendar file ---------- */
function setupCalendar(cfg) {
  $('#calBtn').onclick = () => {
    const ev = cfg.event, { start, end } = eventTimes(ev);
    const stamp = d => d.toISOString().replace(/[-:]|\.\d{3}/g, '');
    const esc = s => String(s || '').replace(/[\;,]/g, '\\$&').replace(/\n/g, '\\n');
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ENKUVITE//Invitation//EN', 'BEGIN:VEVENT',
      `UID:${start.getTime()}@enkuvite`, `DTSTAMP:${stamp(new Date())}`, `DTSTART:${stamp(start)}`, `DTEND:${stamp(end)}`,
      `SUMMARY:${esc(cfg.names + ' – ' + (ev.title || ''))}`,
      `LOCATION:${esc([ev.venue, ev.address].filter(Boolean).join(', '))}`,
      'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    Card.save(new Blob([ics], { type: 'text/calendar' }), 'invitation.ics');
  };
}

/* ---------- Invitation card ---------- */
async function setupCard(cfg, f, theme, L) {
  const canvas = $('#cardCanvas'), ev = cfg.event;
  canvas.setAttribute('aria-label', `${cfg.names}, ${ev.title}, ${f.date}, ${f.time}, ${ev.venue}`);
  const file = (cfg.fileName || 'invitation-card').replace(/[^\w-]/g, '-');
  try {
    await Card.draw(canvas, {
      eyebrow: cfg.cover?.eyebrow || '', names: cfg.names, title: ev.title || '', date: f.date, time: f.time,
      venue: ev.venue || '', address: ev.address || '', brand: cfg.brand || 'ENKUVITE ዕንቁ ቫይት'
    }, theme);
    for (const [id, kind] of [['#pngBtn', 'png'], ['#pdfBtn', 'pdf']]) {
      const b = $(id); b.disabled = false;
      b.onclick = () => Card[kind](canvas, file).catch(() => toast(L.cardError));
    }
  } catch (err) { console.error(err); toast(L.cardError); }
}

(async function init() {
  try {
    const cfg = await load();
    const L = { ...LABELS, ...cfg.labels };
    const theme = applyTheme(cfg.theme);
    setupNav(L);
    const f = render(cfg, L);
    setupDoors(setupMusic(cfg, L));
    setupLightbox();
    setupCountdown(cfg, L);
    setupCalendar(cfg);
    $('#cover').hidden = false;
    $('#loader').hidden = true;
    setupCard(cfg, f, theme, L);
  } catch (err) {
    console.error(err);
    $('#loaderText').textContent = location.protocol === 'file:'
      ? 'Please run a local server (python3 -m http.server) instead of opening the file directly.'
      : 'This invitation could not be loaded. ' + err.message;
  }
})();
