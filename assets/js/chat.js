/* Floating assistant and scroll-to-top button, added to every page. */
(() => {
  const ENDPOINT = 'chat/chat.php';           // Server script that returns AI replies.
  const icon = p => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
  const I = {
    bot: icon('<path d="M12 8V4H8"/><rect width="16" height="12" x="4" y="8" rx="3"/><path d="M2 14h2M20 14h2M15 13v2M9 13v2"/>'),
    x: icon('<path d="M18 6 6 18M6 6l12 12"/>'),
    send: icon('<path d="M5 12h14M12 5l7 7-7 7"/>'),
    up: icon('<path d="M12 19V5M5 12l7-7 7 7"/>')
  };
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const store = { get: k => { try { return sessionStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, v); } catch {} } };
  const make = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };

  /* Scroll to top */
  const top = make(`<button type="button" class="totop" aria-label="Back to top"><svg class="ring" viewBox="0 0 60 60" aria-hidden="true"><rect x="2" y="2" width="56" height="56" rx="18" pathLength="100"/></svg>${I.up}</button>`);
  document.body.append(top);
  const bar = top.querySelector('rect');
  const onScroll = () => { top.classList.toggle('show', scrollY > 160); const max = document.documentElement.scrollHeight - innerHeight; bar.style.strokeDashoffset = 100 - (max > 0 ? scrollY / max * 100 : 0); };
  addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll); onScroll();
  top.addEventListener('click', () => scrollTo({ top: 0, behavior: calm ? 'instant' : 'smooth' }));

  /* Chat window */
  const ui = make(`<div class="chat">
    <div class="chat-tip" hidden><p>Hi there! Have a question? Ask our assistant.</p><button type="button" aria-label="Dismiss">${I.x}</button></div>
    <section class="chat-win" role="dialog" aria-label="Avology assistant" hidden>
      <header><span class="chat-av">${I.bot}</span><div><strong>Avology Assistant</strong><small>Automated replies, day and night</small></div><button type="button" class="chat-x" aria-label="Close chat">${I.x}</button></header>
      <div class="chat-log" role="log" aria-live="polite" tabindex="0"></div>
      <form><label class="vh" for="chat-in">Your question</label><input id="chat-in" maxlength="500" autocomplete="off" placeholder="Ask about services or pricing"><button type="submit" aria-label="Send">${I.send}</button></form>
      <p class="chat-foot">Prefer a person? <a href="https://wa.me/918219658223">WhatsApp us</a> or <a href="contact-us.html">send a message</a>.</p>
    </section>
    <button type="button" class="chat-btn" aria-expanded="false" aria-label="Open chat assistant"><span>${I.bot}</span><span>${I.x}</span></button></div>`);
  document.body.append(ui);
  const $ = s => ui.querySelector(s), win = $('.chat-win'), log = $('.chat-log'), btn = $('.chat-btn'), input = $('input'), tip = $('.chat-tip');
  let history = [], busy = false, online = location.protocol.startsWith('http');
  try { history = JSON.parse(store.get('avoChat')) || []; } catch {}

  const bubble = (who, text, link) => {
    const m = document.createElement('div'); m.className = 'msg ' + who;
    const p = document.createElement('p'); p.textContent = text; m.append(p);
    if (link && link.u) { const a = document.createElement('a'); a.href = link.u + '.html'; a.textContent = link.n || 'Read more'; m.append(a); }
    log.append(m); log.scrollTop = log.scrollHeight; return m;
  };
  const quick = list => {
    const q = document.createElement('div'); q.className = 'quick';
    list.forEach(t => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.onclick = () => { q.remove(); ask(t); }; q.append(b); });
    log.append(q);
  };

  /* Built-in answers: searches the website's own content. */
  const STOP = new Set('a an the is are was be do does did can could will would you your we our us i me my it its of to in on for with and or how what which who when where why much many about have has this that there please tell need want get make build develop'.split(' '));
  const stem = w => w.length > 4 ? w.replace(/(ing|ies|es|s|ed)$/, '') : w.replace(/s$/, '');
  const ALIAS = { price: 'cost', pricing: 'cost', budget: 'cost', rate: 'cost', charge: 'cost', ecommerce: 'e-commerce', site: 'website', iphone: 'ios', bot: 'agent', chatbot: 'agent', maintain: 'maintenance', cheap: 'cost', fees: 'cost', nextjs: 'next.js', react: 'react', duration: 'long', time: 'long' };
  const words = t => t.toLowerCase().replace(/[^a-z0-9.\-+ ]/g, ' ').split(/\s+/).map(w => w.replace(/^[.\-]+|[.\-]+$/g, '')).filter(w => w && !STOP.has(w)).map(w => stem(ALIAS[w] || w));
  let kb = null, idf = {};
  const loadKB = () => kb ? Promise.resolve() : new Promise(done => {
    const s = document.createElement('script'); s.src = 'assets/js/knowledge.js';
    s.onload = s.onerror = () => {
      kb = (window.AVO_KB || []).map(x => ({ ...x, t: new Set(words(x.q)), b: new Set(words(x.a)) }));
      const n = {}; kb.forEach(x => new Set([...x.t, ...x.b]).forEach(w => n[w] = (n[w] || 0) + 1));
      Object.keys(n).forEach(w => idf[w] = Math.log(1 + kb.length / n[w])); done();
    };
    document.head.append(s);
  });
  const local = async q => {
    await loadKB();
    const l = q.toLowerCase().trim();
    if (/^(hi|hey|hello|good (morning|evening|afternoon)|namaste)\b.{0,12}$/.test(l)) return { text: 'Hello! Ask me about our services, prices, process or past work.' };
    if (/\b(thanks|thank you|great|perfect)\b/.test(l) && l.length < 30) return { text: 'You are welcome. Is there anything else I can help with?' };
    if (/\b(human|real person|agent please|talk to (someone|a person)|representative)\b/.test(l)) return { text: 'Of course. Call or WhatsApp +91 82196 58223, or send a message and a person will reply within 48 hours.', link: { u: 'contact-us', n: 'Contact us' } };
    const ws = [...new Set(words(q))]; let best = null, score = 0;
    kb.forEach((x, i) => { let v = 0; ws.forEach(w => { if (x.t.has(w)) v += 2 * (idf[w] || 0); else if (x.b.has(w)) v += .7 * (idf[w] || 0); }); v = v / (1 + x.t.size * .012) + (i < 16 && v ? .6 : 0); if (v > score) { score = v; best = x; } });
    if (best && score > 3.2) return { text: best.a, link: best };
    return { text: 'I do not have an answer to that yet. Our team can help on a free 30-minute call, or by email at contact@avologypro.com.', link: { u: 'contact-us', n: 'Contact us' } };
  };
  const remote = async () => {
    const r = await fetch(ENDPOINT, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ messages: history.slice(-12).map(m => ({ role: m.role, content: m.content })) }) });
    if (r.status === 429) return { text: 'You have sent many messages in a short time. Please wait a few minutes or contact us directly.', link: { u: 'contact-us', n: 'Contact us' } };
    if (!r.ok) { if (r.status === 503 || r.status === 404 || r.status === 405) online = false; throw 0; }
    return { text: (await r.json()).reply };
  };
  async function ask(text) {
    text = text.trim(); if (!text || busy) return;
    busy = true; ui.querySelectorAll('.quick').forEach(x => x.remove());
    bubble('me', text); history.push({ role: 'user', content: text });
    const dots = document.createElement('div'); dots.className = 'msg bot dots'; dots.innerHTML = '<i></i><i></i><i></i>'; dots.setAttribute('aria-label', 'Writing a reply'); log.append(dots); log.scrollTop = log.scrollHeight;
    const wait = new Promise(r => setTimeout(r, calm ? 0 : 600));
    let a; try { if (!online) throw 0; a = await remote(); } catch { a = await local(text); }
    await wait; dots.remove(); bubble('bot', a.text, a.link);
    history.push({ role: 'assistant', content: a.text, link: a.link ? { u: a.link.u, n: a.link.n } : null });
    store.set('avoChat', JSON.stringify(history.slice(-20))); busy = false;
  }
  let started = false;
  const start = () => {
    if (started) return; started = true;
    bubble('bot', 'Hi! I am the Avology assistant. What would you like to know?');
    history.length ? history.forEach(m => bubble(m.role === 'user' ? 'me' : 'bot', m.content, m.link)) : quick(['How much does an AI agent cost?', 'What services do you offer?', 'How long does an MVP take?', 'Show me your work']);
    loadKB();
  };
  const toggle = on => {
    win.hidden = !on; ui.classList.toggle('open', on); btn.setAttribute('aria-expanded', on); btn.setAttribute('aria-label', on ? 'Close chat assistant' : 'Open chat assistant');
    tip.hidden = true; store.set('avoTip', '1');
    if (on) { start(); log.scrollTop = log.scrollHeight; if (matchMedia('(hover:hover)').matches) input.focus(); } else btn.focus();
  };
  btn.onclick = () => toggle(win.hidden); $('.chat-x').onclick = () => toggle(false);
  ui.addEventListener('keydown', ev => { if (ev.key === 'Escape' && !win.hidden) { ev.stopPropagation(); toggle(false); } });
  $('form').onsubmit = ev => { ev.preventDefault(); const v = input.value; input.value = ''; ask(v); };
  tip.querySelector('button').onclick = () => { tip.hidden = true; store.set('avoTip', '1'); };
  tip.querySelector('p').onclick = () => toggle(true);
  if (!store.get('avoTip')) setTimeout(() => { if (win.hidden && !store.get('avoTip')) tip.hidden = false; }, 5000);
})();
