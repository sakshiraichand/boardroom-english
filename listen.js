/* BoardRoom English — Listen & Pronounce tab
 * Accent switch (US / NZ), shadowing, accent topic practice,
 * daily 40-question IELTS-style listening test, listening error log.
 */
'use strict';
(function () {
  const { h, icon, mount } = SC;

  const FOCUS = {
    'en-US': ['Flap T: water, better, city, data', 'Say every R: car, work, here, quarter', 'TH sounds: think, three, this, other', 'V and W: very, well, video, revenue, want', 'Weak forms and the schwa: to, for, can, of', 'Word stress in business words: develop, analysis, strategic, economy', 'Linking words: turn it on, pick it up, an agenda', 'Can vs can\'t', 'Dark L at the end: deal, will, global, model', 'Short and long vowels: ship/sheep, full/fool'],
    'en-NZ': ['NZ short i: fish, six, big, think (more central)', 'NZ short e sounds close to i: pen, bed, yes, check', 'Non-rhotic R: no R after a vowel — car, work, quarter', 'Ear and air sound the same: beer/bear, here/hair', 'NZ short a is raised: bag, cat, have, plan', 'The NZ "goat" vowel: no, go, know, slow', 'Gentle rising tone at the end of statements', 'NZ long a: dance, plant, can\'t, chance'],
  };
  const PRACTICE_TOPICS = [
    'Describe your perfect working day.', 'Explain a decision you made that changed your career.', 'Talk about a leader you admire and why.',
    'Describe a city you would like to work in.', 'How should companies support remote workers?', 'Talk about a time you solved a problem at work.',
    'Should big companies pay more tax? Give your view.', 'Describe a skill you want to learn this year.', 'How will AI change jobs in the next ten years?',
    'Talk about a product you use every day and why.', 'Describe a difficult conversation you had and what you learned.', 'What makes a meeting useful or useless?',
    'Explain how you plan your week.', 'Talk about travel: what makes a trip memorable?', 'Should students work while studying?',
    'Describe your hometown to a foreign investor.', 'How do you handle stress at work?', 'Talk about a book, film or podcast that taught you something.',
    'Pitch a new business idea in two minutes.', 'What does good customer service look like?', 'Explain the pros and cons of social media for businesses.',
    'Describe a time you had to persuade someone.', 'How can a company build trust with customers?', 'Talk about a goal you achieved and how.',
    'What makes a team successful?', 'Should managers be friends with their team?', 'Describe the best advice you have ever received.',
    'How has your city changed in the last ten years?', 'Give a short update to your board about this quarter.', 'Explain one habit that made you more productive.',
  ];

  const SHADOW_SCHEMA = {
    type: 'OBJECT',
    properties: {
      focus: { type: 'STRING' },
      explain: { type: 'STRING', description: 'How to make this sound: mouth, tongue, lips. Very simple English, 3-4 short sentences.' },
      items: { type: 'ARRAY', items: { type: 'OBJECT', properties: { text: { type: 'STRING' }, words: { type: 'ARRAY', items: { type: 'STRING' } }, tip: { type: 'STRING' } }, required: ['text', 'words', 'tip'] } },
    },
    required: ['focus', 'explain', 'items'],
  };
  const TIPS_SCHEMA = {
    type: 'OBJECT',
    properties: {
      overall: { type: 'STRING' },
      tips: { type: 'ARRAY', items: { type: 'OBJECT', properties: { word: { type: 'STRING' }, respell: { type: 'STRING', description: 'Easy respelling with stress in CAPITALS, e.g. WAH-der' }, ipa: { type: 'STRING' }, mouth: { type: 'STRING', description: 'Mouth/tongue/lips guidance in simple English' } }, required: ['word', 'respell', 'ipa', 'mouth'] } },
    },
    required: ['overall', 'tips'],
  };
  const SECTION_SCHEMA = {
    type: 'OBJECT',
    properties: {
      title: { type: 'STRING' },
      context: { type: 'STRING', description: 'One sentence shown before listening, e.g. "You will hear a woman phoning a sports centre."' },
      instructions: { type: 'STRING', description: 'IELTS-style instructions including the word limit in capitals.' },
      speakers: { type: 'ARRAY', items: { type: 'OBJECT', properties: { name: { type: 'STRING' }, gender: { type: 'STRING', enum: ['male', 'female'] } }, required: ['name', 'gender'] } },
      lines: { type: 'ARRAY', items: { type: 'OBJECT', properties: { speaker: { type: 'STRING' }, text: { type: 'STRING' } }, required: ['speaker', 'text'] } },
      plan: {
        type: 'OBJECT',
        description: 'Only for map/plan questions. A grid plan.',
        properties: {
          rows: { type: 'INTEGER' }, cols: { type: 'INTEGER' },
          cells: { type: 'ARRAY', items: { type: 'OBJECT', properties: { row: { type: 'INTEGER' }, col: { type: 'INTEGER' }, label: { type: 'STRING' } }, required: ['row', 'col', 'label'] } },
        },
      },
      questions: {
        type: 'ARRAY',
        items: {
          type: 'OBJECT',
          properties: {
            type: { type: 'STRING', enum: ['gap', 'mcq', 'map'] },
            prompt: { type: 'STRING', description: 'For gap questions include ___ where the answer goes.' },
            options: { type: 'ARRAY', items: { type: 'STRING' }, description: 'For mcq: 3 options starting "A ", "B ", "C ". For map: the letters.' },
            answer: { type: 'STRING', description: 'Gap: the exact words. mcq/map: the letter only.' },
            alt: { type: 'ARRAY', items: { type: 'STRING' }, description: 'Other accepted spellings/forms, e.g. "8" and "eight".' },
            wordLimit: { type: 'INTEGER' },
            evidence: { type: 'STRING', description: 'The exact sentence from the script that contains the answer.' },
          },
          required: ['type', 'prompt', 'answer', 'evidence'],
        },
      },
    },
    required: ['title', 'context', 'instructions', 'speakers', 'lines', 'questions'],
  };

  const SECTION_SPECS = [
    'SECTION 1: an everyday conversation between two people (for example booking, joining a club, renting, an enquiry). About 650-750 words. Questions 1-10 are FORM COMPLETION: type "gap", prompts like "Name of hotel: ___". Rule: "Write ONE WORD AND/OR A NUMBER for each answer." (wordLimit 1). Include a name spelled letter by letter, a phone number or date, a price, and at least two distractors (a detail that is said and then corrected).',
    'SECTION 2: a monologue in an everyday social context (for example a guide explaining a new community centre, park or office). About 650-750 words. Questions 11-14 are MULTIPLE CHOICE (type "mcq", options "A ...", "B ...", "C ...", answer is one letter). Questions 15-20 are MAP LABELLING (type "map"): give a "plan" grid with rows 3 and cols 4; put letters A-H in 8 cells and real landmarks (e.g. "Main entrance", "Car park", "Reception", "Lift") in the other cells. Each question names a place, options are the letters A-H, answer is one letter. The speaker must describe locations clearly using left/right/next to/opposite/behind.',
    'SECTION 3: an academic discussion between 2 or 3 speakers (students and a tutor) about a study project. About 700-800 words. Questions 21-26 are MULTIPLE CHOICE (type "mcq", options "A ...", "B ...", "C ...", answer is one letter), using paraphrase so the answer words are not identical to the script. Questions 27-30 are SENTENCE COMPLETION (type "gap"). Rule: "Write NO MORE THAN TWO WORDS for each answer." (wordLimit 2).',
    'SECTION 4: an academic lecture (monologue) on a business, science or social topic. About 750-850 words. Questions 31-40 are NOTE/SUMMARY COMPLETION (type "gap"). Rule: "Write ONE WORD ONLY for each answer." (wordLimit 1). Answers must appear in the script in the same order as the questions.',
  ];

  const RAW_TO_BAND = [[39, 9], [37, 8.5], [35, 8], [32, 7.5], [30, 7], [26, 6.5], [23, 6], [18, 5.5], [16, 5], [13, 4.5], [10, 4], [8, 3.5], [6, 3], [4, 2.5], [0, 0]];
  const rawToBand = (raw) => { for (const [min, b] of RAW_TO_BAND) if (raw >= min) return b; return 0; };

  const ERR = {
    blank: 'Missed detail (no answer)',
    limit: 'Word limit broken',
    spelling: 'Spelling',
    grammar: 'Grammar slip (singular/plural or form)',
    number: 'Missed number or detail',
    distractor: 'Distractor (you heard a wrong detail)',
    paraphrase: 'Misread paraphrase',
  };

  /* -------- helpers -------- */
  const accentName = (a) => (a === 'en-NZ' ? 'New Zealand' : 'US');
  function voiceFor(accent) { const s = SC.settings.get(); return SC.tts.pick(accent, accent === 'en-NZ' ? s.voiceNZ : s.voiceUS); }
  function recLangs(accent) { return accent === 'en-NZ' ? ['en-NZ', 'en-AU', 'en-GB'] : ['en-US']; }
  async function listenAccent(accent, opts) {
    const langs = recLangs(accent);
    let lastErr;
    for (const lang of langs) {
      try { const r = await SC.listenOnce(Object.assign({ lang }, opts)); r.lang = lang; return r; }
      catch (e) { lastErr = e; if (e.code !== 'language-not-supported') throw e; }
    }
    throw lastErr;
  }

  function markQuestion(q, given, script) {
    const g = SC.str(given).trim();
    if (q.type === 'mcq' || q.type === 'map') {
      const letter = (s) => (SC.str(s).trim().match(/^[A-Za-z]/) || [''])[0].toUpperCase();
      const ok = !!g && letter(g) === letter(q.answer);
      return { ok, err: ok ? null : !g ? 'blank' : 'paraphrase' };
    }
    if (!g) return { ok: false, err: 'blank' };
    const limit = SC.num(q.wordLimit, 0);
    const inLimit = !limit || SC.countWords(g) <= limit;
    const right = SC.checkAnswer(g, q.answer, q.alt);
    if (right && inLimit) return { ok: true };
    if (!inLimit) return { ok: false, err: 'limit' };
    const ng = SC.norm(g); const na = SC.norm(q.answer);
    if (/\d/.test(na) || /\d/.test(ng)) {
      if (SC.lev(ng.replace(/\s/g, ''), na.replace(/\s/g, '')) <= 1 && /[a-z]/.test(na)) return { ok: false, err: 'spelling' };
      return { ok: false, err: 'number' };
    }
    const plural = [ng + 's', ng + 'es', ng.replace(/y$/, 'ies')].includes(na) || [na + 's', na + 'es', na.replace(/y$/, 'ies')].includes(ng);
    if (plural) return { ok: false, err: 'grammar' };
    const allowed = Math.max(1, Math.floor(na.length / 4));
    if (SC.lev(ng, na) <= allowed) return { ok: false, err: 'spelling' };
    if (ng.length > 2 && SC.norm(script).includes(ng)) return { ok: false, err: 'distractor' };
    return { ok: false, err: 'paraphrase' };
  }
  function findEvidence(q, sec) {
    if (q.evidence) return q.evidence;
    const a = SC.norm(q.answer);
    const line = SC.arr(sec.lines).find((l) => SC.norm(l.text).includes(a));
    return line ? line.text : '';
  }

  /* -------- Tab -------- */
  const tab = {
    el: null, mode: 'shadow', player: null,

    render(el) { this.el = el; this.draw(); },
    show() { /* keep state */ },
    hide() { if (this.player) this.player.stop(); SC.tts.stop(); },

    draw() {
      const s = SC.settings.get();
      this.accent = s.accent === 'en-NZ' ? 'en-NZ' : 'en-US';
      mount(this.el, this.accentCard());
      const errCount = SC.arr(SC.store.get('listen.errors', [])).filter((e) => !e.fixed).length;
      const modes = [['shadow', 'Shadow'], ['topic', 'Accent talk'], ['test', 'Daily test'], ['errors', errCount ? `Errors (${errCount})` : 'Errors']];
      this.el.appendChild(h('div', { class: 'seg', role: 'tablist' }, modes.map(([k, label]) => h('button', { class: this.mode === k ? 'on' : '', role: 'tab', onclick: () => { if (this.player) this.player.stop(); SC.tts.stop(); this.mode = k; this.draw(); } }, label))));
      this.body = h('div', { class: 'mt' });
      this.el.appendChild(this.body);
      if (this.mode === 'shadow') this.drawShadow();
      else if (this.mode === 'topic') this.drawTopic();
      else if (this.mode === 'test') this.drawTest();
      else this.drawErrors();
    },

    accentCard() {
      const s = SC.settings.get();
      const card = h('div', { class: 'card' });
      const seg = h('div', { class: 'seg' }, [['en-US', '🇺🇸 US English'], ['en-NZ', '🇳🇿 NZ English']].map(([k, label]) =>
        h('button', { class: this.accent === k ? 'on' : '', onclick: () => { SC.settings.set({ accent: k }); if (this.player) this.player.stop(); this.draw(); } }, label)));
      card.appendChild(seg);
      const pick = voiceFor(this.accent);
      const voices = SC.tts.english();
      const pref = this.accent === 'en-NZ' ? s.voiceNZ : s.voiceUS;
      const sel = h('select', { 'aria-label': 'Voice', onchange: (e) => { SC.settings.set(this.accent === 'en-NZ' ? { voiceNZ: e.target.value } : { voiceUS: e.target.value }); this.draw(); } },
        h('option', { value: '', text: 'Automatic (best match)' }),
        voices.map((v) => h('option', { value: v.name, selected: v.name === pref, text: `${v.name} (${SC.tts.langOf(v)})` })));
      const rate = h('input', { type: 'range', min: '0.7', max: '1.2', step: '0.05', value: String(s.rate), 'aria-label': 'Speed', oninput: (e) => { rateLbl.textContent = Number(e.target.value).toFixed(2) + '×'; }, onchange: (e) => SC.settings.set({ rate: Number(e.target.value) }) });
      const rateLbl = h('b', { text: Number(s.rate).toFixed(2) + '×' });
      card.appendChild(h('label', { class: 'field' }, h('span', null, 'Voice on this phone'), sel));
      card.appendChild(h('div', { class: 'field' }, h('div', { class: 'row between small' }, h('span', null, 'Speed (0.7× – 1.2×)'), rateLbl), rate));
      if (!SC.tts.supported) card.appendChild(h('div', { class: 'notice bad', text: 'This browser cannot speak text aloud. Listening practice will not work here. Try Safari on iPhone or Chrome on Android.' }));
      else if (!voices.length) card.appendChild(h('div', { class: 'notice warn', text: 'No English voices found yet. Wait 2 seconds and tap the accent again. On Android, install "Speech Services by Google".' }));
      else if (!pick.exact) {
        card.appendChild(h('div', { class: 'notice warn' }, h('b', null, `No ${accentName(this.accent)} voice on this phone. `),
          `Using ${pick.voice ? pick.voice.name : 'the default voice'} (${pick.lang}) instead. You can add more voices in your phone settings (iPhone: Settings › Accessibility › Spoken Content › Voices › English; Android: Settings › Text-to-speech › Google › Install voice data).`));
      }
      return card;
    },

    /* ================= Section A: Shadowing ================= */
    async drawShadow(force) {
      const box = this.body;
      if (!SC.getKey()) { mount(box, SC.ui.needKey()); return; }
      const key = 'listen.shadow.' + this.accent;
      let set = force ? null : SC.cache.get(key);
      if (!set) {
        mount(box, SC.ui.loading('Making today\'s shadowing sentences…'));
        const list = FOCUS[this.accent];
        const dayNum = Math.floor(SC.parseKey(SC.today()) / 86400000);
        const focus = force ? SC.pick(list) : list[dayNum % list.length];
        try {
          set = await SC.ai.json({
            system: SC.TUTOR,
            prompt: `Create a shadowing set for ${accentName(this.accent)} English pronunciation.\nToday's focus: ${focus}.\nGive 6 items. Items 1-4: one natural sentence (8-16 words). Items 5-6: a short paragraph (25-40 words). Use business and everyday professional topics. Each item must contain several words with today's focus sound. "words" = the focus words in that item. "tip" = one short, simple tip for that item. The learner is from India: mention common Indian-English habits to avoid when relevant (for example V/W, TH, retroflex T/D, syllable-timed rhythm).`,
            schema: SHADOW_SCHEMA, maxTokens: 4096, temperature: 0.8,
            validate: (x) => x && Array.isArray(x.items) && x.items.length >= 3,
          });
          set.items = SC.arr(set.items).filter((i) => i && i.text).slice(0, 8);
          set.i = 0;
          SC.cache.set(key, set);
        } catch (e) { mount(box, SC.ui.aiError(e, () => this.drawShadow(force))); return; }
      }
      this.shadowSet = set;
      this.drawShadowItem();
    },

    drawShadowItem() {
      const set = this.shadowSet; const key = 'listen.shadow.' + this.accent;
      const i = SC.clamp(SC.num(set.i), 0, set.items.length - 1);
      const it = set.items[i];
      const resBox = h('div');
      const go = (n) => { set.i = SC.clamp(i + n, 0, set.items.length - 1); SC.cache.set(key, set); this.drawShadowItem(); };
      const play = (rate) => { const v = voiceFor(this.accent); SC.tts.stop(); SC.tts.speak(it.text, { lang: v.lang, voice: v.voice, rate: rate || SC.settings.get().rate }); };
      const speakBtn = h('button', { class: 'btn' }, icon('mic'), 'Now you say it');
      speakBtn.addEventListener('click', async () => {
        if (!SC.speech.supported) { mount(resBox, h('div', { class: 'notice warn', text: SC.speech.message() })); return; }
        SC.tts.stop();
        SC.mount(speakBtn, h('span', { class: 'spinner' }), 'Listening… speak now');
        speakBtn.disabled = true;
        const live = h('p', { class: 'muted small' });
        mount(resBox, live);
        try {
          const r = await listenAccent(this.accent, { maxMs: 20000, onInterim: (t) => { live.textContent = t; } });
          if (!r.text) { mount(resBox, h('div', { class: 'notice warn', text: 'I did not hear anything. Tap and speak a bit louder.' })); return; }
          // choose the alternative that matches best
          let best = SC.compareWords(it.text, r.text); let heard = r.text;
          SC.arr(r.alts).forEach((a) => { const c = SC.compareWords(it.text, a); if (c.score > best.score) { best = c; heard = a; } });
          SC.log.add('listen', { minutes: 0.5, count: 1, note: 'Shadowing' });
          const hist = SC.arr(SC.store.get('listen.shadowScores', [])); hist.push({ d: SC.today(), s: best.score, a: this.accent }); SC.store.set('listen.shadowScores', hist.slice(-300));
          SC.scores.add('pron', best.score);
          const tipsBox = h('div');
          mount(resBox,
            h('div', { class: 'row between mt' }, h('h3', { text: `Match score: ${best.score}%` }), h('span', { class: 'chip ' + (best.score >= 85 ? 'ok' : best.score >= 60 ? 'warn' : 'bad'), text: best.score >= 85 ? 'Great' : best.score >= 60 ? 'Good try' : 'Practise more' })),
            SC.ui.compareView(best),
            h('div', { class: 'legend' }, h('span', null, h('i', { style: { background: 'var(--ok)' } }), 'heard right'), h('span', null, h('i', { style: { background: 'var(--bad)' } }), 'missed'), h('span', null, h('i', { style: { background: 'var(--warn)' } }), 'heard a different word')),
            h('p', { class: 'small muted', text: 'Phone heard: "' + heard + '"' }),
            h('p', { class: 'tiny muted', text: 'This is an approximate check. It compares the words your phone understood, not your exact sounds or accent.' }),
            h('button', { class: 'btn ghost small mt', onclick: () => this.getTips(it, heard, best, tipsBox) }, icon('sparkle'), 'Get pronunciation tips'),
            tipsBox);
        } catch (e) {
          mount(resBox, h('div', { class: 'notice bad', text: e.message || 'Could not use the microphone.' }));
        } finally {
          SC.mount(speakBtn, icon('mic'), 'Try again'); speakBtn.disabled = false;
        }
      });

      mount(this.body,
        h('div', { class: 'card' },
          h('div', { class: 'eyebrow' }, `Today's focus · ${accentName(this.accent)}`),
          h('h2', { text: set.focus }),
          h('p', { class: 'small', text: set.explain }),
          h('button', { class: 'btn small line', onclick: async () => { if (await SC.confirm('Make a new shadowing set? This uses one AI request.', { ok: 'Yes, new set' })) this.drawShadow(true); } }, icon('refresh'), 'New set')),
        h('div', { class: 'card' },
          h('div', { class: 'row between' }, h('span', { class: 'chip acc', text: `${i + 1} of ${set.items.length}` }),
            h('div', { class: 'row' }, h('button', { class: 'icon-btn', 'aria-label': 'Previous', disabled: i === 0, onclick: () => go(-1) }, icon('back')), h('button', { class: 'icon-btn', 'aria-label': 'Next', disabled: i >= set.items.length - 1, onclick: () => go(1) }, icon('chev')))),
          h('p', { class: 'topic-title', text: it.text }),
          h('div', { class: 'row wrap' }, SC.arr(it.words).map((w) => h('button', { class: 'chip acc', onclick: () => SC.tts.say(w, this.accent, 0.8) }, icon('volume'), w))),
          it.tip ? h('div', { class: 'notice' }, h('b', null, 'Tip: '), it.tip) : null,
          h('div', { class: 'btn-row mt' },
            h('button', { class: 'btn ghost', onclick: () => play() }, icon('play'), 'Listen'),
            h('button', { class: 'btn line', onclick: () => play(0.7) }, 'Slow 0.7×')),
          h('div', { class: 'btn-row mt' }, speakBtn),
          resBox));
    },

    async getTips(it, heard, cmp, box) {
      mount(box, SC.ui.loading('Getting tips…'));
      try {
        const problems = cmp.problems.map((p) => (p.op === 'wrong' ? `${p.t} (heard as "${p.heard}")` : `${p.t} (missed)`)).join(', ') || 'none';
        const r = await SC.ai.json({
          system: SC.TUTOR,
          prompt: `Accent: ${accentName(this.accent)} English. Target sentence: "${it.text}". The phone's speech recognition heard: ${SC.learnerBlock(heard)}\nWords with problems: ${problems}.\nGive pronunciation tips for up to 5 words (the problem words first, then the focus words ${SC.arr(it.words).join(', ')}). For each: easy respelling with stress in CAPITALS, IPA for ${accentName(this.accent)} English, and mouth/tongue/lips guidance in very simple English. "overall" = one short encouraging sentence plus the most important fix. Remember the check is approximate.`,
          schema: TIPS_SCHEMA, maxTokens: 3000, temperature: 0.4,
          validate: (x) => x && Array.isArray(x.tips),
        });
        mount(box, h('div', { class: 'mt' }, h('p', { text: r.overall }),
          SC.arr(r.tips).map((t) => h('div', { class: 'list-item' },
            h('button', { class: 'icon-btn', 'aria-label': 'Hear ' + t.word, onclick: () => SC.tts.say(t.word, this.accent, 0.75) }, icon('volume')),
            h('div', { class: 'grow' }, h('b', { text: t.word }), ' ', h('span', { class: 'chip', text: t.respell }), ' ', h('span', { class: 'muted small', text: t.ipa }), h('div', { class: 'small', text: t.mouth }))))));
      } catch (e) { mount(box, SC.ui.aiError(e, () => this.getTips(it, heard, cmp, box))); }
    },

    /* ================= Section B: Accent topic talk ================= */
    drawTopic() {
      const topic = this.practiceTopic || (this.practiceTopic = SC.pick(PRACTICE_TOPICS));
      const trEl = h('div', { class: 'transcript' }, h('span', { class: 'muted', text: 'Your words appear here.' }));
      const timerEl = h('div', { class: 'timer', text: '0:00' });
      const msg = h('div');
      const out = h('div');
      const startBtn = h('button', { class: 'btn' }, icon('mic'), 'Start (about 2 minutes)');
      const stopBtn = h('button', { class: 'btn dark hidden' }, icon('stop'), 'Stop');
      let rec = null; let t0 = 0; let tick = null;

      const begin = (lang) => {
        rec = new SC.LongRecognizer({
          lang,
          onUpdate: (full, committed, interim) => { SC.clear(trEl); trEl.appendChild(document.createTextNode(committed)); if (interim) trEl.appendChild(h('span', { class: 'interim', text: ' ' + interim })); trEl.scrollTop = trEl.scrollHeight; },
          onError: (code, m) => {
            if (code === 'language-not-supported' && recLangs(this.accent).indexOf(lang) < recLangs(this.accent).length - 1) {
              const next = recLangs(this.accent)[recLangs(this.accent).indexOf(lang) + 1];
              mount(msg, h('div', { class: 'notice warn', text: `Voice typing in ${lang} is not available here. Using ${next} instead.` }));
              begin(next); return;
            }
            mount(msg, h('div', { class: 'notice ' + (code === 'tap-resume' ? 'warn' : 'bad'), text: m }));
            if (code === 'tap-resume') { startBtn.classList.remove('hidden'); SC.mount(startBtn, icon('mic'), 'Resume'); startBtn.onclick = () => { rec.resume(); startBtn.classList.add('hidden'); }; }
          },
        });
        rec.start();
      };
      startBtn.onclick = () => {
        if (!SC.speech.supported) { mount(msg, h('div', { class: 'notice warn', text: SC.speech.message() })); return; }
        SC.clear(out); SC.clear(msg);
        startBtn.classList.add('hidden'); stopBtn.classList.remove('hidden');
        t0 = Date.now(); SC.wake.on();
        tick = setInterval(() => { const s = (Date.now() - t0) / 1000; timerEl.textContent = SC.fmtTime(s); if (s >= 180) stopBtn.click(); }, 500);
        begin(recLangs(this.accent)[0]);
      };
      stopBtn.onclick = async () => {
        clearInterval(tick); SC.wake.off();
        stopBtn.classList.add('hidden'); startBtn.classList.remove('hidden'); SC.mount(startBtn, icon('mic'), 'Start again');
        startBtn.onclick = () => this.drawTopic();
        const text = rec ? await rec.stop() : '';
        const minutes = Math.max(0.25, (Date.now() - t0) / 60000);
        if (SC.countWords(text) < 10) { mount(out, h('div', { class: 'notice warn', text: 'Too short to check. Speak for at least 30 seconds.' })); return; }
        SC.log.add('listen', { minutes: Math.round(minutes * 10) / 10, count: 1, note: 'Accent talk' });
        const fb = h('button', { class: 'btn ghost block mt' }, icon('sparkle'), 'Get grammar & band feedback (uses 1 AI request)');
        fb.onclick = async () => {
          mount(out, SC.ui.loading('Checking your talk…'));
          try {
            const { result, stats } = await SC.speakAnalyze({ text, topic: { title: topic, points: [] }, minutes, accent: accentName(this.accent) });
            SC.mistakes.addMany(result.mistakes, 'accent-talk');
            SC.scores.add('speak', result.overall, { src: 'accent' });
            mount(out, SC.renderSpeakResults({ result, stats, text, minutes }));
          } catch (e) { mount(out, SC.ui.aiError(e, () => fb.click())); }
        };
        mount(out, h('div', { class: 'card flat' }, h('h3', null, 'Done!'), h('p', { class: 'small', text: `${SC.countWords(text)} words in ${minutes.toFixed(1)} minutes.` }), fb));
      };

      mount(this.body,
        h('div', { class: 'card' },
          h('div', { class: 'eyebrow' }, `Speak in a ${accentName(this.accent)} accent`),
          h('div', { class: 'topic-title', text: topic }),
          h('p', { class: 'small muted', text: `Your phone will listen in ${recLangs(this.accent)[0]}. Try to use today's accent sounds. Speak for 1–3 minutes.` }),
          h('div', { class: 'btn-row' },
            h('button', { class: 'btn small line', onclick: () => { this.practiceTopic = SC.pick(PRACTICE_TOPICS.filter((t) => t !== topic)); this.drawTopic(); } }, icon('refresh'), 'Random topic'),
            h('button', { class: 'btn small ghost', onclick: () => SC.tts.say(topic, this.accent) }, icon('volume'), 'Hear it')),
          timerEl, msg, h('div', { class: 'mt' }, trEl),
          h('div', { class: 'btn-row mt' }, startBtn, stopBtn)),
        out);
    },

    /* ================= Section C: Daily listening test ================= */
    testData() { return SC.cache.get('listen.test') || { sections: [null, null, null, null], answers: {}, played: {}, submitted: false, mode: 'practice', cur: 0 }; },
    saveTest(t) { SC.cache.set('listen.test', t); },

    drawTest() {
      const t = this.testData();
      if (t.submitted && t.result) { this.drawTestResult(t); return; }
      const box = this.body;
      if (!SC.getKey()) { mount(box, SC.ui.needKey()); return; }
      const steps = h('div', { class: 'steps' }, [0, 1, 2, 3].map((i) => h('i', { class: t.sections[i] ? (i === t.cur ? 'now' : 'done') : '' })));
      if (!t.sections[0]) {
        mount(box, h('div', { class: 'card' },
          h('div', { class: 'eyebrow' }, 'Daily listening test'),
          h('h2', null, '40 questions · about 20 minutes'),
          h('ul', { class: 'bullets small' },
            h('li', null, 'Section 1: everyday conversation (form completion)'),
            h('li', null, 'Section 2: everyday talk (multiple choice + map)'),
            h('li', null, 'Section 3: student discussion (multiple choice + sentences)'),
            h('li', null, 'Section 4: academic lecture (note completion)')),
          h('p', { class: 'small muted', text: 'Each section is made when you reach it (saves free AI quota). Read the questions before you press Play. Watch the word limits.' }),
          h('div', { class: 'seg mt' }, [['exam', 'Exam mode (play once)'], ['practice', 'Practice mode']].map(([k, l]) =>
            h('button', { class: t.mode === k ? 'on' : '', onclick: () => { t.mode = k; this.saveTest(t); this.drawTest(); } }, l))),
          h('button', { class: 'btn block mt', onclick: () => this.genSection(0) }, icon('play'), 'Start Section 1')));
        return;
      }
      const s = t.cur;
      const sec = t.sections[s];
      if (!sec) { this.genSection(s); return; }
      this.drawSection(t, s, sec, steps);
    },

    async genSection(i) {
      const t = this.testData();
      mount(this.body, h('div', { class: 'card' },
        h('div', { class: 'eyebrow' }, `Section ${i + 1} of 4`),
        h('div', { class: 'progress' }, h('i', { style: { width: ((i) / 4) * 100 + '%' } })),
        h('div', { class: 'loading-card mt' }, h('span', { class: 'spinner' }), h('span', { text: `Writing Section ${i + 1} (script + 10 questions)… about 20–40 seconds.` }))));
      try {
        const sec = await SC.ai.json({
          system: 'You are an expert IELTS Listening test writer. You write realistic, fair, natural IELTS Listening sections. All answers must be clearly stated in the script, in the same order as the questions. Return only JSON matching the schema.',
          prompt: `${SECTION_SPECS[i]}\nThe script will be read aloud by a computer voice in ${accentName(this.accent)} English, so write natural spoken English, no stage directions, no sound effects. Use the speakers' names in "speaker". Number of questions: exactly 10. Every question must have "evidence" = the exact script sentence containing the answer. For gap answers, give "alt" with other accepted forms (e.g. digits and words, British/American spelling).`,
          schema: SECTION_SCHEMA, maxTokens: 12288, temperature: 0.8,
          validate: (x) => x && Array.isArray(x.lines) && x.lines.length >= 4 && Array.isArray(x.questions) && x.questions.length >= 8,
        });
        sec.questions = SC.arr(sec.questions).slice(0, 10).map((q, k) => ({
          n: i * 10 + k + 1, type: ['gap', 'mcq', 'map'].includes(q.type) ? q.type : 'gap',
          prompt: SC.str(q.prompt), options: SC.arr(q.options).map(SC.str), answer: SC.str(q.answer), alt: SC.arr(q.alt).map(SC.str),
          wordLimit: SC.num(q.wordLimit, i === 2 ? 2 : 1), evidence: SC.str(q.evidence),
        }));
        sec.lines = SC.arr(sec.lines).map((l) => ({ speaker: SC.str(l.speaker), text: SC.str(l.text) })).filter((l) => l.text);
        const fresh = this.testData();
        fresh.sections[i] = sec; fresh.cur = i;
        this.saveTest(fresh);
        this.drawTest();
      } catch (e) {
        mount(this.body, SC.ui.aiError(e, () => this.genSection(i)));
      }
      return t;
    },

    buildChunks(sec, s) {
      const pair = SC.tts.pickPair(this.accent, this.accent === 'en-NZ' ? SC.settings.get().voiceNZ : SC.settings.get().voiceUS);
      const speakers = SC.arr(sec.speakers);
      const idx = {}; speakers.forEach((sp, k) => { idx[sp.name] = k; });
      const chunks = [];
      chunks.push({ text: `Section ${s + 1}. ${sec.context} First, you have some time to look at questions ${s * 10 + 1} to ${s * 10 + 10}.`, voice: pair.a, lang: pair.lang, pitch: 1, gapAfter: 12000, line: -1 });
      sec.lines.forEach((l, li) => {
        const k = idx[l.speaker] != null ? idx[l.speaker] : 0;
        const sp = speakers[k] || {};
        const voice = k % 2 === 0 ? pair.a : pair.b;
        const pitch = pair.distinct ? (k >= 2 ? 1.1 : 1) : (sp.gender === 'female' ? 1.15 : 0.88);
        const parts = SC.splitSentences(l.text);
        parts.forEach((p, pi) => chunks.push({ text: p, voice, lang: pair.lang, pitch, gapAfter: pi === parts.length - 1 ? 550 : 220, line: li }));
      });
      chunks.push({ text: `That is the end of section ${s + 1}.`, voice: pair.a, lang: pair.lang, pitch: 1, gapAfter: 200, line: -1 });
      return chunks;
    },

    drawSection(t, s, sec, steps) {
      const exam = t.mode === 'exam';
      const played = !!(t.played && t.played[s]);
      const chunks = this.buildChunks(sec, s);
      const bar = h('i');
      const nowLine = h('div', { class: 'now-line' });
      const scriptBox = h('div', { class: 'hidden mt' });
      const lineEls = sec.lines.map((l) => h('p', { class: 'small' }, h('b', { text: l.speaker + ': ' }), l.text));
      lineEls.forEach((e) => scriptBox.appendChild(e));
      const playBtn = h('button', { class: 'btn' }, icon('play'), played && exam ? 'Already played' : 'Play');
      const pauseBtn = h('button', { class: 'btn line' + (exam ? ' hidden' : '') }, icon('pause'), 'Pause');
      const backBtn = h('button', { class: 'btn line' + (exam ? ' hidden' : ''), 'aria-label': 'Back one sentence' }, icon('rewind'));
      if (played && exam) playBtn.disabled = true;

      if (this.player) this.player.stop();
      const player = (this.player = new SC.ChunkPlayer(chunks, {
        rate: SC.settings.get().rate,
        onIndex: (i, c) => {
          bar.style.width = Math.round((i / chunks.length) * 100) + '%';
          nowLine.textContent = exam ? `Playing… ${Math.round((i / chunks.length) * 100)}%` : (c.line >= 0 ? `${sec.lines[c.line].speaker}: …` : '');
          lineEls.forEach((e, k) => e.classList.toggle('chip', k === c.line));
        },
        onState: (st) => {
          if (st === 'playing') { SC.mount(playBtn, icon('play'), 'Playing…'); playBtn.disabled = true; SC.wake.on(); }
          if (st === 'paused' || st === 'stopped') { SC.mount(playBtn, icon('play'), 'Resume'); playBtn.disabled = exam; SC.wake.off(); }
          if (st === 'done') {
            bar.style.width = '100%'; nowLine.textContent = 'Finished. Check your answers.'; SC.wake.off();
            const cur = this.testData(); cur.played = cur.played || {}; cur.played[s] = true; this.saveTest(cur);
            SC.mount(playBtn, icon('replay'), exam ? 'Played' : 'Play again'); playBtn.disabled = exam;
          }
        },
      }));
      playBtn.onclick = () => {
        if (!SC.tts.supported) { SC.toast('This browser cannot play speech.'); return; }
        if (player.state === 'paused') player.resume(); else player.play(player.state === 'done' ? 0 : undefined);
      };
      pauseBtn.onclick = () => player.pause();
      backBtn.onclick = () => player.back();

      const qBox = h('div');
      if (sec.plan && SC.arr(sec.plan.cells).length) qBox.appendChild(this.planView(sec.plan));
      sec.questions.forEach((q) => qBox.appendChild(this.questionView(q, t)));

      const last = s === 3;
      mount(this.body,
        h('div', { class: 'card' }, steps,
          h('div', { class: 'row between mt' }, h('div', { class: 'eyebrow' }, `Section ${s + 1} of 4 · ${exam ? 'Exam mode' : 'Practice mode'}`)),
          h('h2', { text: sec.title }),
          h('p', { class: 'small', text: sec.context }),
          h('div', { class: 'progress mt' }, bar), nowLine,
          h('div', { class: 'player mt' }, playBtn, pauseBtn, backBtn),
          exam ? h('p', { class: 'tiny muted', text: 'Exam mode: the audio plays once with no pause, like the real test.' }) : h('button', { class: 'btn small line mt', onclick: (e) => { scriptBox.classList.toggle('hidden'); e.target.textContent = scriptBox.classList.contains('hidden') ? 'Show transcript' : 'Hide transcript'; } }, 'Show transcript'),
          scriptBox),
        h('div', { class: 'card' }, h('div', { class: 'notice', text: sec.instructions }), qBox),
        h('div', { class: 'btn-row' },
          s > 0 ? h('button', { class: 'btn line', onclick: () => { player.stop(); const c = this.testData(); c.cur = s - 1; this.saveTest(c); this.drawTest(); } }, icon('back'), 'Back') : null,
          last
            ? h('button', { class: 'btn', onclick: async () => { if (await SC.confirm('Submit all 40 answers now? Empty answers count as wrong.', { ok: 'Submit' })) { player.stop(); this.submitTest(); } } }, icon('check'), 'Submit test')
            : h('button', { class: 'btn', onclick: () => { player.stop(); const c = this.testData(); c.cur = s + 1; this.saveTest(c); if (c.sections[s + 1]) this.drawTest(); else this.genSection(s + 1); } }, `Next: Section ${s + 2}`, icon('chev'))));
    },

    planView(plan) {
      const rows = SC.clamp(SC.num(plan.rows, 3), 1, 6); const cols = SC.clamp(SC.num(plan.cols, 4), 1, 6);
      const grid = h('div', { class: 'plan', style: { gridTemplateColumns: `repeat(${cols}, 1fr)` } });
      const cells = SC.arr(plan.cells);
      // The AI may count rows/cols from 0 or from 1. Detect which.
      const off = cells.length && cells.every((x) => SC.num(x.row) >= 1 && SC.num(x.col) >= 1) ? 1 : 0;
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const cell = cells.find((x) => SC.num(x.row) - off === r && SC.num(x.col) - off === c);
        const label = cell ? SC.str(cell.label) : '';
        grid.appendChild(h('div', { class: 'cell ' + (/^[A-H]$/.test(label) ? 'letter' : label ? '' : 'empty'), text: label }));
      }
      return h('div', null, h('div', { class: 'eyebrow' }, 'Plan'), grid);
    },

    questionView(q, t) {
      const key = String(q.n);
      const val = SC.str(t.answers[key]);
      const save = (v) => { const c = this.testData(); c.answers[key] = v; this.saveTest(c); };
      const item = h('div', { class: 'q-item' }, h('div', null, h('span', { class: 'qn', text: String(q.n) }), h('span', { text: q.prompt })));
      if (q.type === 'gap') {
        const inp = h('input', { type: 'text', value: val, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-label': 'Answer ' + q.n, oninput: (e) => save(e.target.value) });
        item.appendChild(h('div', { class: 'mt' }, inp));
      } else {
        const opts = q.type === 'map' && !q.options.length ? ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'] : q.options;
        if (q.type === 'map') {
          const sel = h('select', { 'aria-label': 'Answer ' + q.n, onchange: (e) => save(e.target.value) }, h('option', { value: '', text: 'Choose a letter' }),
            opts.map((o) => { const L = (SC.str(o).match(/[A-Za-z]/) || [''])[0].toUpperCase(); return h('option', { value: L, selected: val === L, text: L }); }));
          item.appendChild(h('div', { class: 'mt' }, sel));
        } else {
          const list = h('div', { class: 'opt-list mt' });
          opts.forEach((o) => {
            const L = (SC.str(o).trim().match(/^[A-Za-z]/) || [''])[0].toUpperCase();
            const radio = h('input', { type: 'radio', name: 'q' + q.n, value: L, checked: val === L });
            const lab = h('label', { class: 'opt' + (val === L ? ' sel' : '') }, radio, h('span', { text: o }));
            radio.addEventListener('change', () => { save(L); list.querySelectorAll('.opt').forEach((x) => x.classList.remove('sel')); lab.classList.add('sel'); });
            list.appendChild(lab);
          });
          item.appendChild(list);
        }
      }
      return item;
    },

    submitTest() {
      const t = this.testData();
      const items = []; let raw = 0;
      t.sections.forEach((sec, s) => {
        if (!sec) return;
        const script = sec.lines.map((l) => l.text).join(' ');
        sec.questions.forEach((q) => {
          const given = SC.str(t.answers[String(q.n)]);
          const m = markQuestion(q, given, script);
          if (m.ok) raw++;
          items.push({ n: q.n, s, ok: m.ok, err: m.err, given, q, evidence: findEvidence(q, sec), instructions: sec.instructions });
        });
      });
      const total = t.sections.filter(Boolean).length * 10;
      const scaled = total ? Math.round((raw / total) * 40) : 0;
      const band = rawToBand(scaled);
      t.submitted = true; t.result = { raw, total, band, items, accent: this.accent };
      this.saveTest(t);
      SC.scores.add('listen', band, { raw, total });
      SC.log.add('listen', { minutes: Math.round((total / 40) * 22), count: 1, note: `Listening test ${raw}/${total}` });
      const errs = SC.arr(SC.store.get('listen.errors', []));
      items.filter((x) => !x.ok).forEach((x) => errs.push({
        id: SC.uid(), date: SC.today(), type: x.q.type, prompt: x.q.prompt, options: x.q.options, answer: x.q.answer, alt: x.q.alt,
        wordLimit: x.q.wordLimit, evidence: x.evidence, errorType: x.err, given: x.given, instructions: x.instructions, attempts: 0, fixed: false, accent: this.accent,
      }));
      SC.store.set('listen.errors', errs.slice(-400));
      SC.celebrate();
      this.drawTestResult(t);
    },

    drawTestResult(t) {
      const r = t.result;
      const byErr = {};
      r.items.filter((x) => !x.ok).forEach((x) => { byErr[x.err] = (byErr[x.err] || 0) + 1; });
      const wrongBox = h('div');
      r.items.forEach((x) => {
        const correct = x.q.type === 'gap' ? x.q.answer : `${x.q.answer}${x.q.options.length ? ' — ' + (x.q.options.find((o) => SC.str(o).trim().toUpperCase().startsWith(x.q.answer.toUpperCase())) || '') : ''}`;
        wrongBox.appendChild(h('div', { class: 'q-item ' + (x.ok ? 'ok' : 'bad') },
          h('div', null, h('span', { class: 'qn', text: String(x.n) }), h('span', { text: x.q.prompt })),
          x.ok ? h('div', { class: 'small', text: '✓ ' + x.given }) : [
            h('div', { class: 'small mt' }, 'Your answer: ', h('b', { text: x.given || '(empty)' }), ' · Correct: ', h('b', { class: 'right', text: correct })),
            h('span', { class: 'chip bad mt', text: ERR[x.err] || 'Wrong' }),
            x.evidence ? h('div', { class: 'evidence' }, h('b', null, 'In the audio: '), x.evidence) : null,
          ]));
      });
      mount(this.body,
        h('div', { class: 'card' },
          h('div', { class: 'eyebrow' }, 'Today\'s listening result'),
          h('div', { class: 'band-hero' }, SC.ui.bandRing(r.band, { label: 'est. band' }),
            h('div', null, h('div', { class: 'kpi' }, h('div', { class: 'lab' }, 'Score'), h('div', { class: 'num', text: `${r.raw}/${r.total}` }), h('div', { class: 'sub', text: 'Band is an estimate from the usual IELTS table.' })))),
          Object.keys(byErr).length ? h('div', { class: 'mt' }, h('h3', null, 'Your error types'), Object.entries(byErr).sort((a, b) => b[1] - a[1]).map(([k, v]) => h('div', { class: 'row between small' }, h('span', { text: ERR[k] || k }), h('b', { text: String(v) })))) : h('p', { class: 'notice ok', text: 'Perfect score!' }),
          h('p', { class: 'small muted mt', text: 'Wrong answers are saved in your Error Log. Re-try them until you get them right.' }),
          h('div', { class: 'btn-row mt' },
            h('button', { class: 'btn ghost', onclick: () => { this.mode = 'errors'; this.draw(); } }, 'Open Error Log'),
            h('button', { class: 'btn line', onclick: async () => { if (await SC.confirm('Start a brand new test today? This uses 4 more AI requests.', { ok: 'New test' })) { SC.cache.del('listen.test'); this.drawTest(); } } }, icon('refresh'), 'New test'))),
        h('div', { class: 'card' }, h('h3', null, 'All answers'), wrongBox));
    },

    /* ================= Error log ================= */
    drawErrors() {
      const all = SC.arr(SC.store.get('listen.errors', []));
      const open = all.filter((e) => !e.fixed);
      const saveErr = (id, patch) => { const l = SC.arr(SC.store.get('listen.errors', [])); const e = l.find((x) => x.id === id); if (e) Object.assign(e, patch); SC.store.set('listen.errors', l); };
      const card = h('div', { class: 'card' },
        h('div', { class: 'eyebrow' }, 'Listening Error Log'),
        h('h2', { text: open.length ? `${open.length} question${open.length > 1 ? 's' : ''} to fix` : 'Nothing to fix right now' }),
        h('p', { class: 'small muted', text: 'Tap "Hear it" to play the part of the audio again, then answer. Each one stays here until you get it right.' }));
      open.slice(0, 15).forEach((e) => {
        const fb = h('div', { class: 'fb' });
        const box = h('div', { class: 'quiz-q' });
        let input;
        if (e.type === 'gap') input = h('input', { type: 'text', autocomplete: 'off', autocapitalize: 'off', placeholder: e.wordLimit ? `Max ${e.wordLimit} word${e.wordLimit > 1 ? 's' : ''}` : 'Your answer' });
        else {
          const opts = e.type === 'map' && !SC.arr(e.options).length ? ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'] : SC.arr(e.options);
          input = h('select', null, h('option', { value: '', text: 'Choose' }), opts.map((o) => h('option', { value: (SC.str(o).match(/[A-Za-z]/) || [''])[0].toUpperCase(), text: o })));
        }
        const check = () => {
          const m = markQuestion({ type: e.type, answer: e.answer, alt: e.alt, wordLimit: e.wordLimit, options: e.options }, input.value, e.evidence);
          const attempts = SC.num(e.attempts) + 1; e.attempts = attempts;
          if (m.ok) { saveErr(e.id, { fixed: true, attempts, fixedOn: SC.today() }); box.classList.add('ok'); fb.textContent = 'Correct! Removed from your log.'; SC.log.add('listen', { minutes: 0.5, count: 0, note: 'Error log fix' }); }
          else { saveErr(e.id, { attempts }); box.classList.add('bad'); fb.textContent = attempts >= 2 ? `Answer: ${e.answer}. It will come back next time.` : 'Not yet. Listen again and try once more.'; }
        };
        SC.mount(box,
          h('div', { class: 'row between' }, h('span', { class: 'chip bad', text: ERR[e.errorType] || 'Error' }), h('span', { class: 'tiny muted', text: e.date })),
          h('div', { class: 'q mt', text: e.prompt }),
          h('div', { class: 'small muted', text: `Last time you wrote: ${e.given || '(empty)'}` }),
          h('div', { class: 'row mt' }, h('button', { class: 'btn small ghost', onclick: () => SC.tts.say(e.evidence || e.prompt, e.accent || this.accent) }, icon('volume'), 'Hear it'), input, h('button', { class: 'btn small', onclick: check }, 'Check')),
          fb);
        card.appendChild(box);
      });
      if (open.length > 15) card.appendChild(h('p', { class: 'small muted', text: `Showing 15 of ${open.length}. Fix these to see more.` }));
      const fixed = all.filter((e) => e.fixed).length;
      if (fixed) card.appendChild(h('p', { class: 'small mt', text: `✓ ${fixed} fixed so far.` }));
      mount(this.body, card);
    },
  };

  SC.tabs.listen = tab;
})();
