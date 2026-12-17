/* BoardRoom English — Profile tab + Settings
 * Streak, heatmap, band estimates + trends, weakest areas, Mistake Notebook,
 * Listening Error Log summary, Settings (key, model, accent, goals, theme, backup).
 */
'use strict';
(function () {
  const { h, icon, mount, svg } = SC;

  const DRILL_SCHEMA = {
    type: 'OBJECT',
    properties: {
      title: { type: 'STRING' },
      explain: { type: 'STRING', description: 'The rule in very simple English, 3-5 short sentences.' },
      formula: { type: 'STRING' },
      items: { type: 'ARRAY', items: { type: 'OBJECT', properties: { q: { type: 'STRING' }, answer: { type: 'STRING' }, alt: { type: 'ARRAY', items: { type: 'STRING' } } }, required: ['q', 'answer'] } },
    },
    required: ['title', 'explain', 'formula', 'items'],
  };
  const LISTEN_ERR_NAMES = { blank: 'Listening: missed answers', limit: 'Listening: word limit', spelling: 'Listening: spelling', grammar: 'Listening: singular/plural slips', number: 'Listening: numbers & details', distractor: 'Listening: distractors', paraphrase: 'Listening: paraphrase' };
  const CRIT_NAMES = { speak: { f: 'Speaking fluency', l: 'Speaking vocabulary', g: 'Speaking grammar', p: 'Pronunciation (estimate)' }, write: { t: 'Writing: task response', c: 'Writing: coherence', l: 'Writing: vocabulary', g: 'Writing: grammar' } };

  /* -------- Weak areas from the learner's own data -------- */
  function weakAreas() {
    const out = [];
    SC.mistakes.byType().forEach((g) => { if (g.open) out.push({ key: 'm:' + g.type, label: g.type, detail: `${g.open} open mistake${g.open > 1 ? 's' : ''} · seen ${g.count}×`, weight: g.open * 2 + g.count * 0.5, topic: `grammar: ${g.type}. Learner's real mistakes: ${g.items.filter((m) => !m.mastered).slice(0, 5).map((m) => `"${m.quote}" → "${m.corrected}"`).join('; ')}` }); });
    const errs = SC.arr(SC.store.get('listen.errors', [])).filter((e) => !e.fixed);
    const byErr = {}; errs.forEach((e) => { byErr[e.errorType] = (byErr[e.errorType] || 0) + 1; });
    Object.entries(byErr).forEach(([k, v]) => out.push({ key: 'l:' + k, label: LISTEN_ERR_NAMES[k] || 'Listening', detail: `${v} unfixed question${v > 1 ? 's' : ''}`, weight: v * 1.5, topic: `IELTS listening skill: ${LISTEN_ERR_NAMES[k] || k}. Make gap-fill practice about this (e.g. spelling common IELTS listening words, plurals, numbers, recognising paraphrase).`, listen: true }));
    const failed = SC.arr(SC.store.get('vocab.words', [])).filter((w) => w.failed);
    if (failed.length) out.push({ key: 'v', label: 'Vocabulary to review', detail: failed.slice(0, 4).map((w) => w.word).join(', '), weight: failed.length * 1.5, topic: `using these words correctly in business sentences: ${failed.slice(0, 8).map((w) => w.word).join(', ')}` });
    ['speak', 'write'].forEach((skill) => {
      const l = SC.scores.list(skill).slice(-5); if (l.length < 2) return;
      const keys = Object.keys(CRIT_NAMES[skill]);
      const avgs = keys.map((k) => { const v = l.map((x) => SC.num(x[k], NaN)).filter(Number.isFinite); return [k, v.length ? v.reduce((a, b) => a + b, 0) / v.length : 9]; }).sort((a, b) => a[1] - b[1]);
      const [k, v] = avgs[0];
      if (v < 9) out.push({ key: `c:${skill}:${k}`, label: CRIT_NAMES[skill][k], detail: `average ${SC.roundHalf(v)} (your lowest ${skill === 'speak' ? 'speaking' : 'writing'} score)`, weight: (9 - v) * 2, topic: `${CRIT_NAMES[skill][k]} for IELTS band 7-9: useful structures and phrases` });
    });
    return out.sort((a, b) => b.weight - a.weight).slice(0, 5);
  }

  /* -------- Charts (inline SVG, no libraries) -------- */
  function heatmap(onPick) {
    const weeks = 15; const days = SC.log.all();
    const today = SC.parseKey(SC.today());
    const W = weeks * 16; const Hh = 7 * 16 + 14;
    const s = svg('svg', { viewBox: `0 0 ${W + 18} ${Hh}`, role: 'img', 'aria-label': 'Practice calendar for the last 15 weeks' });
    const labels = ['M', '', 'W', '', 'F', '', 'S'];
    labels.forEach((l, i) => { if (l) s.appendChild(svg('text', { x: 0, y: 14 + i * 16 + 9, 'font-size': 9, fill: 'var(--ink-3)' }, l)); });
    const first = new Date(today); first.setDate(first.getDate() - (weeks - 1) * 7 - ((today.getDay() + 6) % 7));
    const colors = ['var(--bg-2)', 'color-mix(in srgb, var(--profile) 30%, var(--bg-2))', 'color-mix(in srgb, var(--profile) 55%, var(--bg-2))', 'color-mix(in srgb, var(--profile) 80%, var(--bg-2))', 'var(--profile)'];
    for (let w = 0; w < weeks; w++) for (let d = 0; d < 7; d++) {
      const dt = new Date(first); dt.setDate(first.getDate() + w * 7 + d);
      if (dt > today) continue;
      const k = SC.dateKey(dt); const day = days[k] || {};
      const n = SC.AREAS.filter((a) => day[a] && (day[a].count > 0 || day[a].min > 0)).length;
      const r = svg('rect', { x: 14 + w * 16, y: 14 + d * 16, width: 13, height: 13, rx: 3, fill: colors[n], tabindex: 0, 'aria-label': k });
      if (k === SC.today()) { r.setAttribute('stroke', 'var(--ink)'); r.setAttribute('stroke-width', '1.5'); }
      r.addEventListener('click', () => onPick(k));
      s.appendChild(r);
      if (dt.getDate() <= 7 && d === 0) s.appendChild(svg('text', { x: 14 + w * 16, y: 9, 'font-size': 8, fill: 'var(--ink-3)' }, dt.toLocaleString('en', { month: 'short' })));
    }
    return h('div', { class: 'heatmap' }, s,
      h('div', { class: 'legend' }, 'Less', colors.map((c) => h('i', { style: { background: c } })), 'More (number of skills practised)'));
  }

  function trendChart() {
    const series = [['speak', 'Speaking', 'var(--speak)'], ['listen', 'Listening', 'var(--listen)'], ['write', 'Writing', 'var(--write)']];
    const data = series.map(([k]) => SC.scores.list(k).slice(-20));
    if (!data.some((d) => d.length)) return h('p', { class: 'small muted', text: 'Your trend lines appear after your first speaking, listening or writing check.' });
    const W = 320; const H = 170; const P = { l: 26, r: 10, t: 10, b: 20 };
    const iw = W - P.l - P.r; const ih = H - P.t - P.b;
    const y = (v) => P.t + ih - (SC.clamp(v, 0, 9) / 9) * ih;
    const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Band trend chart' });
    [0, 3, 5, 7, 9].forEach((v) => {
      s.appendChild(svg('line', { x1: P.l, x2: W - P.r, y1: y(v), y2: y(v), stroke: 'var(--line)', 'stroke-width': 1, 'stroke-dasharray': v === 9 ? '4 3' : null }));
      s.appendChild(svg('text', { x: 4, y: y(v) + 3, 'font-size': 9, fill: 'var(--ink-3)' }, String(v)));
    });
    s.appendChild(svg('text', { x: W - P.r, y: y(9) - 3, 'font-size': 9, fill: 'var(--ink-3)', 'text-anchor': 'end' }, 'target 9.0'));
    data.forEach((d, si) => {
      if (!d.length) return;
      const n = Math.max(2, d.length);
      const pts = d.map((p, i) => [P.l + (d.length === 1 ? iw / 2 : (i / (n - 1)) * iw), y(p.v)]);
      if (pts.length > 1) s.appendChild(svg('polyline', { points: pts.map((p) => p.join(',')).join(' '), fill: 'none', stroke: series[si][2], 'stroke-width': 2.5, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));
      pts.forEach((p) => s.appendChild(svg('circle', { cx: p[0], cy: p[1], r: 3, fill: series[si][2] })));
    });
    s.appendChild(svg('text', { x: P.l, y: H - 4, 'font-size': 9, fill: 'var(--ink-3)' }, 'older'));
    s.appendChild(svg('text', { x: W - P.r, y: H - 4, 'font-size': 9, fill: 'var(--ink-3)', 'text-anchor': 'end' }, 'latest'));
    return h('div', { class: 'chart' }, s, h('div', { class: 'legend' }, series.map(([, l, c]) => h('span', null, h('i', { style: { background: c } }), l))));
  }

  /* -------- Profile tab -------- */
  const tab = {
    el: null,
    render(el) { this.el = el; this.draw(); SC.on('progress', () => { if (this.visible) this.draw(); }); },
    show() { this.visible = true; this.draw(); },
    hide() { this.visible = false; },

    draw() {
      const el = this.el;
      const streak = SC.log.streak(); const best = SC.log.best();
      const dayBox = h('div', { class: 'mt' });
      const showDay = (k) => {
        const d = SC.log.day(k);
        const rows = SC.AREAS.map((a) => { const x = d[a]; return h('div', { class: 'row between small' }, h('span', { text: SC.AREA_NAMES[a] }), h('b', { text: x ? `${Math.round(SC.num(x.min))} min · ${SC.num(x.count)} done` : '—' })); });
        const notes = SC.AREAS.flatMap((a) => SC.arr(d[a] && d[a].notes));
        mount(dayBox, h('div', { class: 'notice' }, h('b', { text: k === SC.today() ? 'Today' : SC.parseKey(k).toDateString() }), rows, notes.length ? h('div', { class: 'tiny muted mt', text: notes.slice(-6).join(' · ') }) : null));
      };

      const sp = SC.scores.estimate('speak'); const li = SC.scores.estimate('listen'); const wr = SC.scores.estimate('write');
      const have = [sp, li, wr].filter((x) => x != null);
      const overall = have.length ? SC.roundHalf(have.reduce((a, b) => a + b, 0) / have.length) : null;
      const voc = SC.scores.list('vocab').slice(-5); const vocAvg = voc.length ? Math.round(voc.reduce((a, b) => a + b.v, 0) / voc.length) : null;
      const pr = SC.scores.list('pron').slice(-20); const prAvg = pr.length ? Math.round(pr.reduce((a, b) => a + b.v, 0) / pr.length) : null;
      const kpi = (lab, v, sub) => h('div', { class: 'kpi' }, h('div', { class: 'lab', text: lab }), h('div', { class: 'num', text: v == null ? '–' : String(v) }), h('div', { class: 'sub', text: sub }));
      const gap = (v) => (v == null ? 'no data yet' : v >= 9 ? 'at target!' : `${(9 - v).toFixed(1)} to target 9.0`);

      mount(el,
        h('div', { class: 'card accent' },
          h('div', { class: 'row between' },
            h('div', null, h('div', { class: 'eyebrow' }, 'Daily streak'), h('div', { style: { fontSize: '44px', fontWeight: '800', lineHeight: '1' }, text: `${streak} day${streak === 1 ? '' : 's'}` }), h('div', { class: 'muted small', text: `Best: ${best} days` })),
            h('div', { style: { width: '64px', height: '64px' } }, icon('flame'))),
          h('div', { class: 'mt' }, SC.ui.todayStrip({ inverse: true }))),
        h('div', { class: 'card' }, h('div', { class: 'eyebrow' }, 'Practice calendar'), heatmap(showDay), dayBox),
        h('div', { class: 'card' },
          h('div', { class: 'eyebrow' }, 'Estimated bands (target 9.0)'),
          h('div', { class: 'kpis' },
            kpi('Overall', overall, gap(overall)), kpi('Speaking', sp, gap(sp)), kpi('Listening', li, gap(li)), kpi('Writing', wr, gap(wr)),
            kpi('Vocab tests', vocAvg == null ? null : vocAvg + '/100', 'average of last 5'), kpi('Shadowing match', prAvg == null ? null : prAvg + '%', 'approximate')),
          h('p', { class: 'tiny muted mt', text: 'These are ESTIMATES from the AI and your practice. They get more reliable as you practise more. Reading is not included, so "Overall" is not an official IELTS score.' }),
          h('h3', { class: 'mt' }, 'Trend'), trendChart()),
        this.improveCard(),
        this.notebookCard(),
        this.listenLogCard());
      showDay(SC.today());
    },

    improveCard() {
      const list = weakAreas();
      const card = h('div', { class: 'card' }, h('div', { class: 'eyebrow' }, 'What to improve next'));
      if (!list.length) { card.appendChild(h('p', { class: 'muted', text: 'Do a speaking, writing or listening check first. Your weak areas will appear here.' })); return card; }
      list.forEach((w, i) => {
        const out = h('div');
        card.appendChild(h('div', { class: 'list-item' },
          h('div', { class: 'badge-num', text: String(i + 1) }),
          h('div', { class: 'grow' }, h('b', { text: w.label }), h('div', { class: 'small muted', text: w.detail })),
          h('button', { class: 'btn small', onclick: () => (w.listen ? (SC.go('listen'), SC.tabs.listen.mode = 'errors', SC.tabs.listen.draw()) : this.drill(w, out)) }, w.listen ? 'Fix now' : 'Practise')));
        card.appendChild(out);
      });
      return card;
    },

    async drill(w, out) {
      if (!SC.getKey()) { mount(out, SC.ui.needKey()); return; }
      mount(out, SC.ui.loading('Making exercises for you…'));
      const cacheKey = 'drill.' + w.key.replace(/[^a-zA-Z0-9]/g, '_').slice(0, 40);
      try {
        const r = await SC.ai.json({
          system: SC.TUTOR,
          prompt: `Make a short targeted practice for this learner weakness: ${w.topic}.\nExplain the rule simply, give the formula, then 8 fill-in-the-blank questions (use ___ for the blank), getting slightly harder. Use business and IELTS contexts. "alt" = other fully correct answers.`,
          schema: DRILL_SCHEMA, maxTokens: 4096, temperature: 0.6, cacheKey,
          validate: (x) => x && Array.isArray(x.items) && x.items.length >= 3,
        });
        let right = 0; let n = 0;
        const score = h('p', { class: 'small' });
        mount(out, h('div', { class: 'card flat mt' },
          h('h3', { text: r.title }), h('p', { class: 'small', text: r.explain }), h('div', { class: 'formula', text: r.formula }),
          SC.ui.quiz(SC.arr(r.items).filter((x) => x && x.q && x.answer), { onResult: (ok) => { n++; if (ok) right++; score.textContent = `${right} / ${n} right`; if (n === 1) SC.log.add('write', { minutes: 4, count: 0, note: 'Targeted drill' }); } }),
          score));
      } catch (e) { mount(out, SC.ui.aiError(e, () => this.drill(w, out))); }
    },

    notebookCard() {
      const groups = SC.mistakes.byType();
      const card = h('div', { class: 'card' }, h('div', { class: 'eyebrow' }, 'Mistake Notebook'));
      const due = SC.mistakes.due().length;
      const total = SC.mistakes.all().length; const mastered = SC.mistakes.all().filter((m) => m.mastered).length;
      card.appendChild(h('p', { class: 'small', text: total ? `${total} mistakes saved · ${mastered} mastered · ${due} to review today` : 'Your grammar mistakes from Speak and Write will be saved here.' }));
      if (due) card.appendChild(h('button', { class: 'btn small ghost', onclick: () => { const s = SC.sheet({ title: 'Review today' }); s.body.appendChild(SC.ui.reviewCard() || h('p', { text: 'All done!' })); } }, icon('refresh'), `Review ${due} now`));
      groups.forEach((g) => {
        const inner = h('div');
        const det = h('details', { class: 'mistake' },
          h('summary', null, h('div', { class: 'row between' }, h('b', { text: g.type }), h('span', { class: 'chip ' + (g.open ? 'bad' : 'ok'), text: g.open ? `${g.open} open` : 'all mastered' })),
            h('div', { class: 'tiny muted', text: `Seen ${g.count} time${g.count > 1 ? 's' : ''} · last ${g.last}` })),
          h('div', { class: 'body' }, inner));
        det.addEventListener('toggle', () => { if (det.open && !inner.firstChild) g.items.slice().reverse().slice(0, 20).forEach((m) => inner.appendChild(SC.ui.mistakeCard(m))); });
        card.appendChild(det);
      });
      return card;
    },

    listenLogCard() {
      const errs = SC.arr(SC.store.get('listen.errors', []));
      const open = errs.filter((e) => !e.fixed);
      const by = {}; open.forEach((e) => { by[e.errorType] = (by[e.errorType] || 0) + 1; });
      return h('div', { class: 'card' },
        h('div', { class: 'eyebrow' }, 'Listening Error Log'),
        h('p', { class: 'small', text: errs.length ? `${open.length} to fix · ${errs.length - open.length} fixed` : 'Wrong answers from your daily listening tests appear here.' }),
        Object.entries(by).map(([k, v]) => h('div', { class: 'row between small' }, h('span', { text: LISTEN_ERR_NAMES[k] || k }), h('b', { text: String(v) }))),
        open.length ? h('button', { class: 'btn small ghost mt', onclick: () => { SC.tabs.listen.mode = 'errors'; SC.go('listen'); SC.tabs.listen.draw(); } }, 'Re-try them now') : null);
    },

    topbar(root) { root.appendChild(h('button', { class: 'icon-btn', 'aria-label': 'Settings', onclick: () => SC.openSettings() }, icon('gear'))); },
  };
  SC.tabs.profile = tab;

  /* ================= Settings ================= */
  SC.openSettings = function () {
    const s = SC.settings.get();
    const keyIn = h('input', { type: 'password', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', placeholder: 'Paste your Gemini API key', value: SC.getKey(), 'aria-label': 'Gemini API key' });
    const showBtn = h('button', { class: 'btn small line', onclick: () => { keyIn.type = keyIn.type === 'password' ? 'text' : 'password'; showBtn.textContent = keyIn.type === 'password' ? 'Show' : 'Hide'; } }, 'Show');
    const modelIn = h('input', { type: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', value: s.model, 'aria-label': 'Model ID' });
    const testOut = h('div');
    const saveKeyModel = () => {
      const m = modelIn.value.trim();
      if (!SC.validModel(m)) { SC.toast('Model name can only have letters, numbers, dots and dashes.'); return false; }
      SC.setKey(keyIn.value); SC.settings.set({ model: m }); return true;
    };
    const testBtn = h('button', { class: 'btn ghost block mt' }, icon('refresh'), 'Test connection / list models');
    testBtn.onclick = async () => {
      if (!saveKeyModel()) return;
      mount(testOut, h('p', { class: 'small' }, h('span', { class: 'spinner' }), ' Talking to Google…'));
      try {
        const models = await SC.ai.listModels();
        if (!models.length) { mount(testOut, h('div', { class: 'notice warn', text: 'Key works, but no text models were listed. Keep the default model name.' })); return; }
        const cur = modelIn.value.trim();
        const sel = h('select', { 'aria-label': 'Choose model', onchange: (e) => { modelIn.value = e.target.value; SC.settings.set({ model: e.target.value }); SC.toast('Model saved: ' + e.target.value); } },
          models.map((m) => h('option', { value: m.id, selected: m.id === cur, text: `${m.id}${m.label ? ' — ' + m.label : ''}` })));
        const inList = models.some((m) => m.id === cur);
        mount(testOut, h('div', { class: 'notice ok' }, h('b', null, '✓ Your key works. '), `${models.length} models available.`),
          !inList ? h('div', { class: 'notice warn', text: `"${cur}" is not in your list. Pick one below — a "flash" or "flash-lite" model is best for the free tier.` }) : null,
          h('label', { class: 'field' }, h('span', null, 'Pick a model'), sel),
          h('p', { class: 'tiny muted', text: 'Tip: "flash" models give better teaching. "flash-lite" models are faster and have bigger free limits.' }));
      } catch (e) { mount(testOut, h('div', { class: 'notice bad', text: e.message })); }
    };
    const seg = (items, cur, onPick) => {
      const wrap = h('div', { class: 'seg' });
      items.forEach(([k, l]) => { const b = h('button', { class: cur === k ? 'on' : '', onclick: () => { [...wrap.children].forEach((x) => x.classList.remove('on')); b.classList.add('on'); onPick(k); } }, l); wrap.appendChild(b); });
      return wrap;
    };
    const goalIn = (k, label, min, max) => h('label', { class: 'field' }, h('span', null, label),
      h('input', { type: 'number', inputmode: 'numeric', min: String(min), max: String(max), value: String(s.goals[k]), onchange: (e) => { const v = SC.clamp(Math.round(SC.num(e.target.value, s.goals[k])), min, max); e.target.value = String(v); SC.settings.set({ goals: { [k]: v } }); } }));

    const importIn = h('input', { type: 'file', accept: 'application/json,.json', class: 'sr-only' });
    importIn.addEventListener('change', () => { const f = importIn.files && importIn.files[0]; if (f) importBackup(f); importIn.value = ''; });

    const sheet = SC.sheet({
      title: 'Settings',
      onClose: () => { SC.emit('settings', SC.settings.get()); },
      content: h('div', null,
        h('div', { class: 'card' },
          h('div', { class: 'eyebrow' }, 'AI brain (Google Gemini, free)'),
          h('label', { class: 'field' }, h('span', null, 'API key'), h('div', { class: 'row' }, keyIn, showBtn)),
          h('p', { class: 'tiny muted' }, 'Get a free key at ', h('a', { href: 'https://aistudio.google.com/apikey', target: '_blank', rel: 'noopener noreferrer' }, 'aistudio.google.com/apikey'), '. It is saved only on this phone and sent only to Google. It is never put in backups.'),
          h('label', { class: 'field' }, h('span', null, 'Model ID'), modelIn),
          h('p', { class: 'tiny muted', text: `Default: ${SC.DEFAULT_MODEL}. Google changes model names over time — use the button below to see what your key can use.` }),
          h('button', { class: 'btn block mt', onclick: () => { if (saveKeyModel()) { SC.toast('Saved'); } } }, icon('check'), 'Save key & model'),
          testBtn, testOut),
        h('div', { class: 'card' },
          h('div', { class: 'eyebrow' }, 'Practice'),
          h('label', { class: 'field' }, h('span', null, 'Default accent')), seg([['en-US', 'US English'], ['en-NZ', 'NZ English']], s.accent, (k) => SC.settings.set({ accent: k })),
          h('label', { class: 'field' }, h('span', null, 'Your first name (for greetings, optional)'), h('input', { type: 'text', value: s.name, maxlength: '30', onchange: (e) => SC.settings.set({ name: e.target.value.trim().slice(0, 30) }) })),
          h('h3', { class: 'mt' }, 'Daily goals'),
          goalIn('speakMin', 'Speaking minutes per day', 1, 60), goalIn('listen', 'Listening / pronunciation activities per day', 1, 10),
          goalIn('write', 'Writing checks per day', 1, 5), goalIn('vocab', 'Vocab activities per day (learn / test)', 1, 5)),
        h('div', { class: 'card' },
          h('div', { class: 'eyebrow' }, 'Look'),
          seg([['auto', 'Auto'], ['light', 'Light'], ['dark', 'Dark']], s.theme, (k) => { SC.settings.set({ theme: k }); SC.applyTheme(); })),
        h('div', { class: 'card' },
          h('div', { class: 'eyebrow' }, 'Your data (only on this phone)'),
          h('p', { class: 'small muted', text: 'Progress, transcripts and scores are stored only in this browser. Audio is never saved. Export a backup every week — if you clear Safari data, it is gone.' }),
          h('div', { class: 'btn-row' },
            h('button', { class: 'btn ghost', onclick: exportBackup }, icon('download'), 'Export backup'),
            h('button', { class: 'btn line', onclick: () => importIn.click() }, icon('upload'), 'Import backup')),
          importIn,
          h('button', { class: 'btn danger block mt', onclick: resetAll }, icon('trash'), 'Reset all progress')),
        h('p', { class: 'tiny muted center', text: `BoardRoom English v${SC.version} · no trackers · no ads · your data stays on your phone (AI requests go to Google).` })),
    });
    return sheet;
  };

  function exportBackup() {
    const data = {};
    SC.store.keys().forEach((k) => { if (k === 'apikey') return; data[k] = SC.store.get(k, null); });
    const payload = { app: 'boardroom-english', version: SC.version, exported: new Date().toISOString(), data };
    SC.downloadText(`boardroom-english-backup-${SC.today()}.json`, JSON.stringify(payload));
    SC.toast('Backup file created. Save it to Files / Drive.');
  }

  function importBackup(file) {
    if (file.size > 15 * 1024 * 1024) { SC.toast('This file is too big to be a backup.'); return; }
    const reader = new FileReader();
    reader.onload = async () => {
      let obj;
      try { obj = JSON.parse(String(reader.result)); } catch (e) { SC.toast('This is not a valid backup file.'); return; }
      if (!obj || typeof obj !== 'object' || obj.app !== 'boardroom-english' || !obj.data || typeof obj.data !== 'object' || Array.isArray(obj.data)) { SC.toast('This is not a BoardRoom English backup.'); return; }
      const entries = Object.entries(obj.data).filter(([k]) => /^[a-zA-Z0-9._-]{1,120}$/.test(k) && k !== 'apikey');
      if (!entries.length) { SC.toast('The backup is empty.'); return; }
      if (!(await SC.confirm(`Replace your current progress with this backup from ${SC.str(obj.exported).slice(0, 10) || 'unknown date'}? (${entries.length} items)`, { ok: 'Replace', danger: true }))) return;
      SC.store.keys().forEach((k) => { if (k !== 'apikey') SC.store.del(k); });
      entries.forEach(([k, v]) => SC.store.set(k, v));
      SC.toast('Backup restored. Reloading…');
      setTimeout(() => location.reload(), 900);
    };
    reader.onerror = () => SC.toast('Could not read the file.');
    reader.readAsText(file);
  }

  async function resetAll() {
    if (!(await SC.confirm('This deletes ALL progress, scores, mistakes and saved lessons on this phone. Your API key is kept. Export a backup first if you might want it.', { ok: 'Delete everything', danger: true, title: 'Reset all progress?' }))) return;
    if (!(await SC.confirm('Last check: really delete everything?', { ok: 'Yes, delete', danger: true }))) return;
    SC.store.keys().forEach((k) => { if (k !== 'apikey') SC.store.del(k); });
    SC.toast('All progress deleted. Reloading…');
    setTimeout(() => location.reload(), 900);
  }
})();
