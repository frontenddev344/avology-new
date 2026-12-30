/* ===== Settings: edit these ===== */
const SITE = {
  email: 'contact@avologypro.com',
  // Paste a form service URL (for example Formspree) to receive messages directly.
  // While empty, the form opens the visitor's email app with the message filled in.
  formEndpoint: '',
  // Paste your profile URLs. A link appears in the footer for each one you fill in.
  social: { LinkedIn: '', Instagram: '', X: '', YouTube: '' },
  // Paste the four client video links from YouTube, in order.
  videos: ['', '', '', '']
};
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const desktop = matchMedia('(min-width:1161px)');
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ===== Mega menu and mobile menu ===== */
const megas = $$('.has-mega');
function setMega(li, open) {
  li.classList.toggle('open', open);
  $('button', li).setAttribute('aria-expanded', open);
}
function closeMegas(except) { megas.forEach(m => m !== except && setMega(m, false)); }
megas.forEach(li => {
  let timer;
  const btn = $('button', li);
  li.addEventListener('pointerenter', ev => {
    if (!desktop.matches || ev.pointerType !== 'mouse') return;
    clearTimeout(timer);
    timer = setTimeout(() => { closeMegas(li); setMega(li, true); }, 70);
  });
  li.addEventListener('pointerleave', ev => {
    if (!desktop.matches || ev.pointerType !== 'mouse') return;
    clearTimeout(timer);
    timer = setTimeout(() => setMega(li, false), 160);
  });
  btn.addEventListener('click', ev => {
    clearTimeout(timer);
    // With a mouse the panel is already open on hover, so a click keeps it open.
    const hovering = desktop.matches && ev.detail > 0 && ev.pointerType === 'mouse';
    const open = hovering || !li.classList.contains('open');
    closeMegas(li);
    setMega(li, open);
  });
  li.addEventListener('focusout', ev => {
    if (desktop.matches && ev.relatedTarget && !li.contains(ev.relatedTarget)) setMega(li, false);
  });
});
document.addEventListener('click', ev => { if (desktop.matches && !ev.target.closest('.has-mega')) closeMegas(); });

const burger = $('.burger');
function setNav(open) {
  document.body.classList.toggle('nav-open', open);
  document.body.classList.toggle('lock', open);
  burger.setAttribute('aria-expanded', open);
  burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  if (open) document.documentElement.style.setProperty('--nb', $('.site-header').getBoundingClientRect().bottom + 'px');
  if (!open) closeMegas();
}
burger.addEventListener('click', () => setNav(!document.body.classList.contains('nav-open')));
desktop.addEventListener('change', () => setNav(false));
document.addEventListener('keydown', ev => {
  if (ev.key !== 'Escape') return;
  const open = $('.has-mega.open');
  if (open) { if (open.contains(document.activeElement)) $('button', open).focus(); setMega(open, false); }
  else if (document.body.classList.contains('nav-open')) { setNav(false); burger.focus(); }
});

$$('.mcol').forEach(c => $$('li', c).forEach((li, i) => li.style.setProperty('--d', i)));

/* ===== Homepage agent demo ===== */
const run = $('[data-run]');
if (run && !calm) {
  const items = $$('li', run), state = $('[data-state]', run);
  let i = 0;
  const reset = () => { i = 0; state.textContent = 'Running'; items.forEach(x => x.classList.add('wait')); };
  const tick = () => {
    if (i < items.length) { items[i++].classList.remove('wait'); if (i === items.length) state.textContent = 'Done'; setTimeout(tick, i === items.length ? 4500 : 1100); }
    else { reset(); setTimeout(tick, 700); }
  };
  reset(); setTimeout(tick, 600);
}

/* ===== Tabs ===== */
$$('[data-tabs]').forEach(box => {
  const tabs = $$('[role=tab]', box);
  const pick = t => tabs.forEach(x => {
    const on = x === t;
    x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1;
    document.getElementById(x.getAttribute('aria-controls')).hidden = !on;
  });
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => pick(t));
    t.addEventListener('keydown', ev => {
      const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[ev.key];
      if (!step) return;
      ev.preventDefault();
      const n = tabs[(i + step + tabs.length) % tabs.length]; pick(n); n.focus();
    });
  });
});

/* ===== Filters and blog search ===== */
$$('[data-filter]').forEach(sec => {
  const btns = $$('.filters button', sec), items = $$('[data-cat]', sec), empty = $('.empty', sec), search = $('[data-search]');
  let cat = 'all';
  const apply = () => {
    const q = empty && search ? search.value.trim().toLowerCase() : '';
    let shown = 0;
    items.forEach(x => { const ok = (cat === 'all' || x.dataset.cat === cat) && x.textContent.toLowerCase().includes(q); x.hidden = !ok; shown += ok; });
    if (empty) empty.hidden = shown > 0;
  };
  btns.forEach(b => b.addEventListener('click', () => { cat = b.dataset.f; btns.forEach(x => x.setAttribute('aria-pressed', x === b)); apply(); }));
  if (empty && search) search.addEventListener('input', apply);
});

/* ===== Counters ===== */
if (!calm && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver(list => list.forEach(en => {
    if (!en.isIntersecting) return;
    io.unobserve(en.target);
    const el = en.target, full = el.textContent, end = parseInt(full, 10), tail = full.replace(/^\d+/, ''), t0 = performance.now();
    if (isNaN(end) || end > 1000) return;
    const step = t => { const k = Math.min(1, (t - t0) / 1100); el.textContent = Math.round(end * (1 - (1 - k) ** 3)) + tail; if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }), { threshold: .6 });
  $$('[data-count]').forEach(x => io.observe(x));
}

/* ===== Forms ===== */
$$('[data-form]').forEach(form => {
  const done = $('.done', form), fields = $$('input,select,textarea', form);
  const check = f => {
    let msg = '';
    if (f.required && !f.value.trim()) msg = f.tagName === 'SELECT' ? 'Choose an option.' : 'Fill in this field.';
    else if (f.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.value.trim())) msg = 'Enter an email like name@company.com.';
    else if (f.type === 'tel' && f.value && !/^[+\d][\d\s().-]{6,}$/.test(f.value.trim())) msg = 'Enter a valid phone number.';
    const e = document.getElementById(f.id + '-e');
    e.textContent = msg; e.hidden = !msg;
    f.setAttribute('aria-invalid', !!msg);
    msg ? f.setAttribute('aria-describedby', e.id) : f.removeAttribute('aria-describedby');
    return !msg;
  };
  fields.forEach(f => f.addEventListener('input', () => f.getAttribute('aria-invalid') === 'true' && check(f)));
  form.addEventListener('submit', async ev => {
    ev.preventDefault();
    const bad = fields.filter(f => !check(f));
    if (bad.length) { bad[0].focus(); return; }
    const data = new FormData(form), btn = $('[type=submit]', form);
    const say = t => { done.textContent = t; done.hidden = false; };
    if (SITE.formEndpoint) {
      btn.disabled = true;
      try {
        const r = await fetch(SITE.formEndpoint, { method: 'POST', body: data, headers: { Accept: 'application/json' } });
        if (!r.ok) throw 0;
        form.reset(); say('Thank you. Your message was sent, and we will reply within 48 hours.');
      } catch { say('Your message was not sent. Please try again or email ' + SITE.email + '.'); }
      btn.disabled = false;
    } else {
      const body = [...data].filter(([, v]) => v).map(([k, v]) => k + ': ' + v).join('\n');
      location.href = 'mailto:' + SITE.email + '?subject=' + encodeURIComponent(form.dataset.subject) + '&body=' + encodeURIComponent(body);
      say('Your email app should open with the message ready. Press send there to finish. If nothing opens, email ' + SITE.email + '.');
    }
  });
});

/* ===== Footer ===== */
$$('[data-year]').forEach(x => x.textContent = new Date().getFullYear());
$$('[data-social]').forEach(x => Object.entries(SITE.social).forEach(([n, u]) => {
  if (!u) return;
  const a = document.createElement('a'); a.href = u; a.textContent = n; a.target = '_blank'; a.rel = 'noopener'; x.append(a);
}));

/* ===== Service list with image preview ===== */
$$('[data-index]').forEach(box => {
  const rows = $$('.ilist>a', box), figs = $$('.iview figure', box);
  const show = n => { rows.forEach((x, i) => x.classList.toggle('on', i === n)); figs.forEach((x, i) => x.classList.toggle('on', i === n)); };
  rows.forEach((x, i) => { x.addEventListener('pointerenter', ev => ev.pointerType === 'mouse' && show(i)); x.addEventListener('focus', () => show(i)); });
});

/* ===== Client videos ===== */
$$('[data-video]').forEach(b => b.addEventListener('click', () => {
  const id = ((SITE.videos[b.dataset.video] || '').match(/(?:v=|youtu\.be\/|shorts\/|embed\/)([\w-]{11})/) || [])[1];
  const d = document.createElement('dialog'), close = document.createElement('button');
  close.textContent = 'Close video'; close.onclick = () => d.close();
  if (id) { const f = document.createElement('iframe'); f.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1'; f.allow = 'autoplay; encrypted-media; fullscreen'; f.title = 'Client video'; d.append(f); }
  else { const p = document.createElement('p'); p.textContent = 'This video is coming soon.'; d.append(p); }
  d.append(close);
  d.addEventListener('close', () => d.remove());
  d.addEventListener('click', ev => ev.target === d && d.close());
  document.body.append(d); d.showModal();
}));

/* ===== Scroll animations ===== */
function splitLines(h) {
  const html = h.innerHTML, words = [];
  h.childNodes.forEach(n => n.textContent.trim().split(/\s+/).forEach(w => w && words.push([w, n.nodeName === 'EM'])));
  h.setAttribute('aria-label', words.map(w => w[0]).join(' '));
  h.innerHTML = '';
  const spans = words.map(([w, em]) => { const x = document.createElement(em ? 'em' : 'span'); x.textContent = w; h.append(x, ' '); return x; });
  const lines = []; let top = null;
  spans.forEach(x => { const t = x.offsetTop; if (top === null || Math.abs(t - top) > 6) { lines.push([]); top = t; } lines[lines.length - 1].push(x); });
  h.textContent = '';
  lines.forEach((l, i) => {
    const o = document.createElement('span'), n = document.createElement('span'); let run = null;
    o.className = 'ln'; o.setAttribute('aria-hidden', 'true'); o.style.setProperty('--l', i);
    l.forEach((x, k) => { const t = (k ? ' ' : '') + x.textContent; if (x.nodeName === 'EM') { if (!run) { if (k) n.append(' '); run = document.createElement('em'); n.append(run); run.append(x.textContent); } else run.append(t); } else n.append(t); });
    o.append(n); h.append(o);
  });
  return html;
}
if (!calm && 'IntersectionObserver' in window) {
  const heads = $$('.shead h2,.cta h2,.intro h2,.sticky h2');
  const io = new IntersectionObserver(list => list.forEach(en => {
    if (!en.isIntersecting && en.boundingClientRect.top > 0) return;
    io.unobserve(en.target); en.target.classList.add('in');
    setTimeout(() => en.target.classList.add('fin'), 1900);
  }), { rootMargin: '0px 0px -12% 0px' });
  const start = () => {
    heads.forEach(h => { const t = splitLines(h); if (!h.matches('h1')) { h.classList.add('rv-h'); io.observe(h); }
      // After the entrance, return to plain text so the heading wraps again on resize.
      let w = innerWidth; addEventListener('resize', () => { if (innerWidth !== w) { w = innerWidth; h.removeAttribute('aria-label'); h.innerHTML = t; h.classList.remove('rv-h'); } }); });
    $$('.cells,.four,.three,.steps,.cards,.cgrid,.tiers,.trio,.people,.fgridc,.wgrid,.bloggrid,.hl,.time,.stack,.stats,.vids,.duo,.faqs,.ilist,.outc,.built ol,.facts').forEach(g => { [...g.children].forEach((c, i) => c.style.setProperty('--k', i % 6)); g.classList.add('rv-g'); io.observe(g); });
    $$('.intro figure,.post figure,.browser:not([data-zoom])').forEach(f => { f.classList.add('rv-i'); io.observe(f); });
    $$('.why,.cta,.fan').forEach(f => { f.classList.add('rv-x'); io.observe(f); });
  };
  (document.fonts ? Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 400))]) : Promise.resolve()).then(start);
}

/* ===== Typed headings ===== */
$$('h1[data-type]').forEach(h => {
  const text = h.textContent.trim();
  if (calm) return h.classList.add('typed');
  h.setAttribute('aria-label', text); h.textContent = '';
  const chars = [];
  text.split(' ').forEach((w, i) => {
    if (i) h.append(' ');
    const s = document.createElement('span'); s.className = 'w'; s.setAttribute('aria-hidden', 'true');
    [...w].forEach(c => { const x = document.createElement('span'); x.className = 'ch'; x.textContent = c; s.append(x); chars.push(x); });
    h.append(s);
  });
  h.classList.add('typed');
  const gap = Math.min(42, 1700 / chars.length); let i = 0, last = null;
  const tick = () => {
    if (last) last.classList.remove('cur');
    if (i === chars.length) { last.classList.add('cur', 'end'); setTimeout(() => last.classList.remove('cur', 'end'), 2600); return; }
    last = chars[i++]; last.classList.add('on', 'cur'); setTimeout(tick, gap);
  };
  setTimeout(tick, 350);
});

/* Types a phrase, holds it, erases it and moves to the next one. */
function rotate(el, list) {
  if (calm || list.length < 2) return;
  let n = 0, i = el.textContent.length, del = true;
  el.classList.add('live');
  const step = () => {
    const w = list[n];
    if (del) { el.textContent = w.slice(0, --i) || '\u200b'; if (i <= 0) { del = false; i = 0; n = (n + 1) % list.length; return setTimeout(step, 260); } return setTimeout(step, 38); }
    el.textContent = w.slice(0, ++i);
    if (i === w.length) { del = true; return setTimeout(step, 2300); }
    setTimeout(step, 78);
  };
  setTimeout(step, 2600);
}
$$('h1[data-rotate]').forEach(h => {
  const list = JSON.parse(h.dataset.rotate);
  h.setAttribute('aria-label', h.textContent.trim().replace(/\s+/g, ' ')); [...h.children].forEach(x => x.setAttribute('aria-hidden', 'true'));
  rotate($('.rot', h), list);
});
$$('[data-words]').forEach(x => rotate(x, JSON.parse(x.dataset.words)));

/* ===== Background video: pause when out of view, or when motion is reduced ===== */
$$('.hv').forEach(v => {
  if (calm) { v.removeAttribute('autoplay'); v.pause(); return; }
  new IntersectionObserver(([en]) => en.isIntersecting ? v.play().catch(() => {}) : v.pause()).observe(v);
});

/* ===== Case study list ===== */
$$('[data-cases]').forEach(sec => {
  const PAGE = 8, rows = $$('.crow', sec), btns = $$('.filters button', sec), more = $('.loadm', sec);
  let cat = 'all', limit = PAGE;
  const draw = () => {
    const hit = rows.filter(r => cat === 'all' || r.dataset.cat === cat), n = Math.min(limit, hit.length);
    rows.forEach(r => r.hidden = true); hit.slice(0, n).forEach(r => r.hidden = false);
    $$('[data-shown]', sec).forEach(x => x.textContent = n); $$('[data-total]', sec).forEach(x => x.textContent = hit.length);
    $('.loadm b', sec).style.width = n / hit.length * 100 + '%'; $('.loadm button', sec).hidden = n === hit.length; more.hidden = hit.length <= PAGE;
  };
  btns.forEach(b => b.addEventListener('click', () => { cat = b.dataset.f; limit = PAGE; btns.forEach(x => x.setAttribute('aria-pressed', x === b)); draw(); }));
  $('.loadm button', sec).addEventListener('click', () => { const first = rows.filter(r => r.hidden && (cat === 'all' || r.dataset.cat === cat))[0]; limit += PAGE; draw(); if (first) $('a', first).focus({ preventScroll: true }); });
  draw();
  if (!calm) { const o = new IntersectionObserver(l => l.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); o.unobserve(en.target); } }), { rootMargin: '0px 0px -8% 0px' }); rows.forEach(r => { r.classList.add('pre'); o.observe(r); }); }
});

/* ===== Case study page ===== */
$$('[data-chal]').forEach(sec => {
  const items = $$('ol>li', sec), num = $('.cnt strong', sec), bar = $('.cnt b', sec);
  const o = new IntersectionObserver(l => l.forEach(en => { if (!en.isIntersecting) return; const i = items.indexOf(en.target); num.textContent = i + 1; bar.style.width = (i + 1) / items.length * 100 + '%'; items.forEach((x, k) => x.classList.toggle('now', k === i)); }), { rootMargin: '-40% 0px -45% 0px' });
  items.forEach(x => o.observe(x));
});
$$('.plan li').forEach((x, i, all) => { if (calm) return x.classList.add('lit'); new IntersectionObserver(([en]) => { if (en.boundingClientRect.top < innerHeight * .7) x.classList.add('lit'); }, { rootMargin: '0px 0px -30% 0px' }).observe(x); });
$$('[data-zoom]').forEach(b => b.addEventListener('click', () => {
  const im = $('img', b), d = document.createElement('dialog'), big = new Image(), close = document.createElement('button');
  big.src = im.src; big.alt = im.alt || im.dataset.x || ''; close.textContent = 'Close'; close.onclick = () => d.close(); d.className = 'zoom'; d.append(big, close);
  d.addEventListener('close', () => d.remove()); d.addEventListener('click', ev => ev.target === d && d.close());
  document.body.append(d); d.showModal();
}));
$$('[data-car]').forEach(sec => { const t = $('.track', sec); $$('.arrows button', sec).forEach((b, i) => b.addEventListener('click', () => t.scrollBy({ left: (i ? 1 : -1) * t.firstElementChild.offsetWidth, behavior: calm ? 'instant' : 'smooth' }))); });
