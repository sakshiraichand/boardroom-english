/* BoardRoom English — app.js: tabs, theme, today strip, offline, service worker. */
'use strict';
(function () {
  const { h, icon } = SC;
  const TABS = ['speak', 'listen', 'write', 'vocab', 'profile'];
  const TITLES = { speak: 'Speak', listen: 'Listen & Pronounce', write: 'Write', vocab: 'Vocab', profile: 'Profile' };
  const AREA_COLORS = { speak: 'var(--speak)', listen: 'var(--listen)', write: 'var(--write)', vocab: 'var(--vocab)' };
  const LINES = [
    'Five focused minutes beat one lazy hour.',
    'Leaders use short, clear sentences. Practise one today.',
    'Every mistake you fix today is one you will not make in the boardroom.',
    'Band 9 is built one small daily habit at a time.',
    'Say it once, clearly, with confidence.',
    'Your future self is listening. Give them good English.',
    'Precise words make people trust you faster.',
    'Slow and correct sounds more senior than fast and messy.',
  ];

  /* ---------- Theme ---------- */
  SC.applyTheme = function () {
    const t = SC.settings.get().theme;
    const dark = t === 'dark' || (t === 'auto' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', dark ? '#0E0F13' : '#F6F3EE');
  };
  if (window.matchMedia) {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onCh = () => SC.applyTheme();
    if (mq.addEventListener) mq.addEventListener('change', onCh); else if (mq.addListener) mq.addListener(onCh);
  }

  /* ---------- Today strip (greeting + 4 goal rings) ---------- */
  SC.ui.todayStrip = function ({ inverse = false } = {}) {
    const p = SC.log.todayProgress();
    const s = SC.settings.get();
    const ring = (area, label) => {
      const r = 22; const c = 2 * Math.PI * r; const v = p[area];
      const arc = SC.svg('circle', { cx: 27, cy: 27, r, fill: 'none', stroke: inverse ? '#fff' : AREA_COLORS[area], 'stroke-width': 6, 'stroke-linecap': 'round', 'stroke-dasharray': `${c} ${c}`, 'stroke-dashoffset': String(c * (1 - v)) });
      const g = SC.svg('svg', { viewBox: '0 0 54 54' }, SC.svg('circle', { cx: 27, cy: 27, r, fill: 'none', stroke: inverse ? 'rgba(255,255,255,.25)' : 'var(--bg-2)', 'stroke-width': 6 }), arc);
      return h('button', { class: 'ring-mini', style: { background: 'none', border: '0', color: inverse ? '#fff' : null, cursor: 'pointer', padding: '0' }, onclick: () => SC.go(area), 'aria-label': `${label}: ${Math.round(v * 100)}% of today's goal` }, g, v >= 1 ? '✓ ' + label : label);
    };
    const done = SC.AREAS.filter((a) => p[a] >= 1).length;
    const dayNum = Math.floor(SC.parseKey(SC.today()) / 86400000);
    const line = done === 4 ? 'All four done today. This is how Band 9 is built. 🎉' : LINES[dayNum % LINES.length];
    const rings = h('div', { class: 'rings' }, ring('speak', 'Speak'), ring('listen', 'Listen'), ring('write', 'Write'), ring('vocab', 'Vocab'));
    if (inverse) return rings;
    return h('div', null,
      h('div', { class: 'hello' }, h('h2', { text: `${SC.greeting()}${s.name ? ', ' + s.name : ''} · ${done}/4 goals today` }), h('p', { text: line })),
      h('div', { class: 'card' }, rings));
  };

  /* ---------- Tabs ---------- */
  let current = null;
  const rendered = {};
  SC.go = function (name) {
    if (!TABS.includes(name)) name = 'speak';
    if (current && current !== name && SC.tabs[current] && SC.tabs[current].hide) SC.tabs[current].hide();
    if (current !== name) { SC.tts.stop(); SC.listenOnce.cancel(); }
    current = name;
    document.body.dataset.tab = name;
    document.querySelectorAll('.view').forEach((v) => v.classList.toggle('active', v.dataset.tab === name));
    document.querySelectorAll('.tab').forEach((b) => { const on = b.dataset.tab === name; b.classList.toggle('active', on); b.setAttribute('aria-current', on ? 'page' : 'false'); });
    document.getElementById('pageTitle').textContent = TITLES[name];
    const view = document.getElementById('view-' + name);
    const tab = SC.tabs[name];
    try {
      if (!rendered[name]) { rendered[name] = true; tab.render(view); }
      if (tab.show) tab.show();
    } catch (e) {
      console.error(e);
      SC.mount(view, h('div', { class: 'card' }, h('h2', null, 'Something broke on this screen'), h('p', { class: 'small', text: SC.str(e && e.message) }), h('button', { class: 'btn', onclick: () => location.reload() }, 'Reload app')));
    }
    drawTopbar();
    if (location.hash !== '#' + name) history.replaceState(null, '', '#' + name);
    window.scrollTo({ top: 0 });
  };

  function drawTopbar() {
    const root = document.getElementById('topbarRight');
    SC.clear(root);
    const streak = SC.log.streak();
    root.appendChild(h('button', { class: 'streak-pill', style: { border: '0', cursor: 'pointer' }, 'aria-label': `Streak ${streak} days`, onclick: () => SC.go('profile') }, SC.icon('flame', 'flame'), String(streak)));
    const tab = SC.tabs[current];
    if (tab && tab.topbar) tab.topbar(root);
  }
  SC.on('progress', drawTopbar);

  /* ---------- Offline banner ---------- */
  function netState() { document.getElementById('offlineBanner').classList.toggle('hidden', navigator.onLine); }
  window.addEventListener('online', netState);
  window.addEventListener('offline', netState);

  /* ---------- Start ---------- */
  function start() {
    SC.applyTheme();
    SC.cache.prune(10);
    document.querySelectorAll('.tab-ico').forEach((s) => s.appendChild(icon(s.dataset.icon)));
    document.querySelectorAll('.tab').forEach((b) => b.addEventListener('click', () => SC.go(b.dataset.tab)));
    window.addEventListener('hashchange', () => { const n = location.hash.slice(1); if (n && n !== current) SC.go(n); });
    netState();
    SC.go(location.hash.slice(1) || 'speak');
    SC.tts.load().then(() => { if (current === 'listen' && SC.tabs.listen && SC.tabs.listen.mode !== 'test') SC.tabs.listen.draw(); });
    // Save any open speaking draft if the app is closed.
    window.addEventListener('pagehide', () => { const t = SC.tabs.speak; if (t && t.rec && (t.state === 'recording' || t.state === 'paused')) t.saveDraft(t.rec.text); });

    if ('serviceWorker' in navigator && location.protocol === 'https:') {
      navigator.serviceWorker.register('./sw.js', { scope: './' }).then((reg) => {
        reg.addEventListener('updatefound', () => {
          const nw = reg.installing;
          if (nw) nw.addEventListener('statechange', () => { if (nw.state === 'installed' && navigator.serviceWorker.controller) SC.toast('App updated. Close and reopen it to use the new version.', 5000); });
        });
      }).catch(() => { /* offline install not available */ });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
