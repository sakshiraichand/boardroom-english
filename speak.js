/* BoardRoom English — Speak tab
 * Daily topic → 5/10 minute talk with live transcript → IELTS-style feedback + grammar lessons.
 */
'use strict';
(function () {
  const { h, icon, mount } = SC;

  const KINDS = ['IELTS Part 2 cue card', 'IELTS Part 3 discussion', 'Business / C-suite'];
  const TOPIC_SCHEMA = {
    type: 'OBJECT',
    properties: {
      kind: { type: 'STRING', enum: KINDS },
      title: { type: 'STRING' },
      points: { type: 'ARRAY', items: { type: 'STRING' } },
      tip: { type: 'STRING' },
    },
    required: ['kind', 'title', 'points', 'tip'],
  };

  const ANALYSIS_SCHEMA = {
    type: 'OBJECT',
    properties: {
      overall: { type: 'NUMBER', description: 'IELTS speaking band 0-9 in half bands' },
      fluency: { type: 'NUMBER', description: 'Fluency and Coherence band' },
      lexical: { type: 'NUMBER', description: 'Lexical Resource band' },
      grammar: { type: 'NUMBER', description: 'Grammatical Range and Accuracy band' },
      pronunciation: { type: 'NUMBER', description: 'Rough estimate only, from transcript clarity' },
      summary: { type: 'STRING', description: '2-3 simple sentences: the honest big picture.' },
      strengths: { type: 'ARRAY', items: { type: 'STRING' } },
      focus: { type: 'ARRAY', items: { type: 'STRING' }, description: 'Top 3 things to improve next, very concrete.' },
      mistakes: { type: 'ARRAY', items: SC.SCHEMA.mistake },
      better: {
        type: 'ARRAY',
        description: '2-3 of the learner sentences rewritten in confident, precise C-suite style.',
        items: { type: 'OBJECT', properties: { original: { type: 'STRING' }, improved: { type: 'STRING' }, why: { type: 'STRING' } }, required: ['original', 'improved', 'why'] },
      },
    },
    required: ['overall', 'fluency', 'lexical', 'grammar', 'pronunciation', 'summary', 'strengths', 'focus', 'mistakes', 'better'],
  };

  /* ---------------- Shared analysis (also used by Listen tab) ---------------- */
  SC.speakAnalyze = async function ({ text, topic, minutes, typed = false, accent }) {
    const stats = SC.speechStats(text, minutes);
    const prompt = [
      `Task: assess this ${typed ? 'typed' : 'spoken'} IELTS-style answer and teach grammar.`,
      `Topic: ${topic ? topic.title : 'Free talk'}`,
      topic && topic.points ? `Topic points: ${SC.arr(topic.points).join(' | ')}` : '',
      `Speaking time: ${minutes.toFixed(1)} minutes. Words: ${stats.words}. Words per minute: ${stats.wpm}. Filler words counted: ${stats.fillerTotal}.`,
      accent ? `The learner was practising a ${accent} accent.` : '',
      typed ? '' : 'IMPORTANT: This is an automatic speech-to-text transcript. It has no punctuation and no capital letters. Do NOT count missing punctuation or capitals as mistakes. Speech recognition also makes errors: if a strange word sounds like a sensible word, assume a recognition error and do not count it as a grammar mistake.',
      'Instructions:',
      '1. Give honest IELTS speaking bands (0-9, half bands) for the 4 criteria and overall. The pronunciation band is only a rough estimate because you cannot hear the voice.',
      '2. List the real grammar and word-choice mistakes, most important first. Quote the exact words. If the same pattern repeats, list at most 3 examples of it. Maximum 25 mistakes.',
      '3. For each mistake: corrected version, type, why (simple), rule (define grammar words), formula, when to use it vs similar forms, 2-3 new examples, and exactly 3 fill-in-the-blank practice questions using ___.',
      '4. Rewrite the learner\'s best 2-3 sentences in confident, precise C-suite style.',
      'Learner text:',
      SC.learnerBlock(text),
    ].filter(Boolean).join('\n');
    const result = await SC.ai.json({
      system: SC.TUTOR, prompt, schema: ANALYSIS_SCHEMA, maxTokens: 16384, temperature: 0.3,
      validate: (r) => r && Number.isFinite(Number(r.overall)) && Array.isArray(r.mistakes),
    });
    ['overall', 'fluency', 'lexical', 'grammar', 'pronunciation'].forEach((k) => { result[k] = SC.clamp(SC.roundHalf(SC.num(result[k], 0)), 0, 9); });
    result.mistakes = SC.arr(result.mistakes).map((m) => SC.mistakes.clean(m)).filter((m) => m.quote && m.corrected && SC.norm(m.quote) !== SC.norm(m.corrected));
    result.better = SC.arr(result.better).filter((b) => b && b.improved);
    return { result, stats };
  };

  SC.renderSpeakResults = function ({ result: r, stats, text, minutes }) {
    const box = h('div', { class: 'results' });
    box.appendChild(h('div', { class: 'card' },
      h('div', { class: 'eyebrow' }, 'Your estimated speaking band'),
      h('div', { class: 'band-hero' }, SC.ui.bandRing(r.overall, { label: 'of 9' }),
        h('div', { class: 'grow' },
          SC.ui.critBar('Fluency & Coherence', r.fluency),
          SC.ui.critBar('Vocabulary (Lexical Resource)', r.lexical),
          SC.ui.critBar('Grammar range & accuracy', r.grammar),
          SC.ui.critBar('Pronunciation*', r.pronunciation))),
      h('p', { class: 'tiny muted mt', text: '*Pronunciation is a rough guess from the text only. A transcript cannot judge your real accent. All bands are estimates, not official IELTS scores.' }),
      h('div', { class: 'stats-row' },
        h('div', { class: 'stat' }, h('b', { text: String(stats.wpm) }), h('span', null, 'words / min')),
        h('div', { class: 'stat' }, h('b', { text: String(stats.fillerTotal) }), h('span', null, 'filler words')),
        h('div', { class: 'stat' }, h('b', { text: stats.variety + '%' }), h('span', null, 'word variety'))),
      h('p', { class: 'small muted mt', text: stats.wpm ? (stats.wpm < 100 ? 'Speed: a bit slow. Natural speech is about 120–160 words per minute.' : stats.wpm > 180 ? 'Speed: very fast. Slow down a little for clarity.' : 'Speed: good, natural pace.') : '' }),
      Object.keys(stats.fillers).length ? h('p', { class: 'small' }, h('b', null, 'Fillers: '), Object.entries(stats.fillers).map(([k, v]) => `"${k}" ×${v}`).join(', ')) : null,
      stats.repeated.length ? h('p', { class: 'small' }, h('b', null, 'Words you repeated a lot: '), stats.repeated.map(([k, v]) => `${k} ×${v}`).join(', '), '. Try synonyms.') : null));

    box.appendChild(h('div', { class: 'card' },
      h('div', { class: 'eyebrow' }, 'Big picture'),
      h('p', { text: r.summary }),
      SC.arr(r.strengths).length ? [h('h3', null, 'What you did well'), h('ul', { class: 'bullets' }, SC.arr(r.strengths).map((s) => h('li', { text: s })))] : null,
      SC.arr(r.focus).length ? [h('h3', { class: 'mt' }, 'Focus next'), h('ul', { class: 'bullets' }, SC.arr(r.focus).map((s) => h('li', { text: s })))] : null));

    const mCard = h('div', { class: 'card' },
      h('div', { class: 'eyebrow' }, 'Grammar lessons'),
      h('h2', { text: r.mistakes.length ? `${r.mistakes.length} mistake${r.mistakes.length > 1 ? 's' : ''} found` : 'No grammar mistakes found!' }),
      h('p', { class: 'muted small', text: r.mistakes.length ? 'Tap each one to learn the rule and practise. All are saved to your Mistake Notebook.' : 'Excellent accuracy in this talk.' }));
    r.mistakes.forEach((m, i) => mCard.appendChild(SC.ui.mistakeCard(m, { open: i === 0 })));
    box.appendChild(mCard);

    if (r.better.length) {
      box.appendChild(h('div', { class: 'card' },
        h('div', { class: 'eyebrow' }, 'Say it like a CEO'),
        r.better.map((b) => h('div', { class: 'mt' },
          h('p', { class: 'muted small', text: 'You said: ' + b.original }),
          h('p', { class: 'serif', text: b.improved }),
          h('div', { class: 'row' }, h('button', { class: 'btn small ghost', onclick: () => SC.tts.say(b.improved) }, icon('volume'), 'Listen'), h('span', { class: 'small muted', text: b.why }))))));
    }
    if (text) {
      box.appendChild(h('details', { class: 'card' }, h('summary', null, h('b', null, 'Your full transcript'), h('span', { class: 'muted small', text: ` (${stats.words} words, ${minutes.toFixed(1)} min)` })), h('p', { class: 'mt', text })));
    }
    return box;
  };

  /* ---------------- Tab ---------------- */
  const tab = {
    el: null, state: 'idle', length: 5, elapsed: 0, rec: null, timer: null, last: 0, saveT: 0, topic: null,

    render(el) {
      this.el = el;
      SC.on('settings', () => { if (this.state === 'idle' && this.visible) this.draw(); });
    },
    show() { this.visible = true; if (this.state === 'idle') this.draw(); },
    hide() { this.visible = false; if (SC.talk) SC.talk.stop(); },

    draw() {
      const el = this.el;
      mount(el, SC.ui.todayStrip ? SC.ui.todayStrip() : null);
      // Two ways to practise speaking: free talk with the chat partner, or a timed topic.
      if (!this.sub) this.sub = SC.store.get('speak.sub', 'talk');
      const partner = SC.str((SC.store.get('talk.settings', {}) || {}).name) || 'Aria';
      el.appendChild(h('div', { class: 'seg', style: { marginBottom: '14px' } },
        [['talk', `💬 Talk with ${partner}`], ['session', '⏱ Timed topic']].map(([k, l]) =>
          h('button', { class: this.sub === k ? 'on' : '', onclick: () => {
            if (this.state !== 'idle') { SC.toast('Finish your timed talk first.'); return; }
            if (SC.talk) SC.talk.stop();
            this.sub = k; SC.store.set('speak.sub', k); this.draw();
          } }, l))));
      if (this.sub === 'talk' && SC.talk) {
        if (!SC.getKey()) el.appendChild(SC.ui.needKey());
        const box = h('div'); el.appendChild(box);
        SC.talk.render(box);
        return;
      }
      const review = SC.ui.reviewCard({ compact: true });
      if (review) el.appendChild(review);
      const draft = SC.store.get('speak.draft', null);
      if (draft && SC.str(draft.text).trim() && this.state === 'idle') el.appendChild(this.draftCard(draft));
      this.topicBox = h('div');
      el.appendChild(this.topicBox);
      this.sessionBox = h('div');
      el.appendChild(this.sessionBox);
      this.resultBox = h('div');
      el.appendChild(this.resultBox);
      this.loadTopic();
      this.drawSession();
      const last = SC.store.get('speak.lastResult', null);
      if (last && last.date === SC.today() && this.state === 'idle') {
        this.resultBox.appendChild(h('div', { class: 'eyebrow mt' }, 'Your last feedback today'));
        this.resultBox.appendChild(SC.renderSpeakResults(last));
      }
    },

    draftCard(d) {
      const words = SC.countWords(d.text);
      return h('div', { class: 'card flat' },
        h('div', { class: 'eyebrow' }, 'Unfinished talk saved'),
        h('p', { text: `You have ${words} words saved from ${d.date === SC.today() ? 'today' : d.date}. Nothing was lost.` }),
        h('div', { class: 'btn-row' },
          h('button', { class: 'btn small', onclick: () => { this.topic = d.topic || this.topic; this.length = d.length || 5; this.elapsed = d.elapsed || 0; this.startSession(d.text); } }, 'Continue'),
          h('button', { class: 'btn small ghost', onclick: () => this.analyze(d.text, d.topic, Math.max(0.5, (d.elapsed || 60) / 60), false) }, 'Check it now'),
          h('button', { class: 'btn small line', onclick: async () => { if (await SC.confirm('Delete this saved talk?', { ok: 'Delete', danger: true })) { SC.store.del('speak.draft'); this.draw(); } } }, 'Delete')));
    },

    async loadTopic(forceNew) {
      const box = this.topicBox;
      if (this._loading && !forceNew) { mount(box, SC.ui.loading('Getting today\'s topic…')); this._loading.then(() => this.topic && this.drawTopic()); return; }
      if (!SC.getKey()) { mount(box, SC.ui.needKey()); return; }
      let day = SC.cache.get('speak.topic');
      if (day && !forceNew && day.list && day.list.length) { this.topic = day.list[day.idx || 0]; this.drawTopic(); return; }
      mount(box, SC.ui.loading(forceNew ? 'Finding a new topic…' : 'Getting today\'s topic…'));
      const hist = SC.arr(SC.store.get('speak.topicHistory', []));
      const dayNum = Math.floor(SC.parseKey(SC.today()) / 86400000);
      const kind = forceNew ? SC.pick(KINDS) : KINDS[dayNum % KINDS.length];
      let done; this._loading = new Promise((r) => { done = r; });
      try {
        const t = await SC.ai.json({
          system: SC.TUTOR,
          prompt: [
            `Create ONE speaking topic of this kind: "${kind}".`,
            kind === 'IELTS Part 2 cue card' ? 'Format like a real IELTS cue card: "Describe ..." and 3-4 "You should say:" points, plus "and explain ...".' : '',
            kind === 'IELTS Part 3 discussion' ? 'Give one abstract discussion question and 3-4 follow-up questions, like IELTS Part 3.' : '',
            kind === 'Business / C-suite' ? 'Make it a realistic senior-leadership speaking task: e.g. a board update, a negotiation, presenting a strategy, leading a hard meeting, handling a crisis. Give 3-4 points to cover.' : '',
            'The tip should be one short, practical speaking tip in simple English.',
            hist.length ? `Do not repeat these recent topics: ${hist.slice(-25).join(' | ')}` : '',
          ].filter(Boolean).join('\n'),
          schema: TOPIC_SCHEMA, maxTokens: 2048, temperature: 0.95,
          validate: (x) => x && x.title,
        });
        const topic = { kind: SC.str(t.kind) || kind, title: SC.str(t.title), points: SC.arr(t.points).map(SC.str), tip: SC.str(t.tip) };
        day = day && day.list ? day : { list: [], idx: 0 };
        day.list.push(topic); day.idx = day.list.length - 1;
        SC.cache.set('speak.topic', day);
        hist.push(topic.title); SC.store.set('speak.topicHistory', hist.slice(-60));
        this.topic = topic; if (this.topicBox.isConnected) this.drawTopic();
      } catch (e) {
        mount(this.topicBox, SC.ui.aiError(e, () => this.loadTopic(forceNew)));
      } finally { this._loading = null; done(); }
    },

    drawTopic() {
      const t = this.topic; if (!t) return;
      mount(this.topicBox, h('div', { class: 'card' },
        h('div', { class: 'row between' }, h('div', { class: 'eyebrow' }, 'Today\'s topic · ' + t.kind),
          h('button', { class: 'icon-btn', 'aria-label': 'Read the topic aloud', onclick: () => SC.tts.say(t.title + '. ' + t.points.join('. ')) }, icon('volume'))),
        h('div', { class: 'topic-title', text: t.title }),
        h('ul', { class: 'bullets' }, t.points.map((p) => h('li', { text: p }))),
        t.tip ? h('div', { class: 'notice' }, h('b', null, 'Tip: '), t.tip) : null,
        h('div', { class: 'btn-row mt' },
          h('button', { class: 'btn small line', disabled: this.state !== 'idle', onclick: () => this.loadTopic(true) }, icon('refresh'), 'New topic'))));
    },

    drawSession() {
      const box = this.sessionBox;
      if (this.state !== 'idle') return;
      const supported = SC.speech.supported;
      const seg = h('div', { class: 'seg' },
        [5, 10].map((n) => h('button', { class: this.length === n ? 'on' : '', onclick: () => { this.length = n; this.drawSession(); } }, `${n} minutes`)));
      const card = h('div', { class: 'card' },
        h('div', { class: 'eyebrow' }, 'Speaking session'),
        seg,
        h('div', { class: 'timer mt', text: SC.fmtTime(this.length * 60) }),
        supported
          ? h('div', { class: 'rec-wrap' }, h('button', { class: 'rec-btn', 'aria-label': 'Start speaking', onclick: () => { this.elapsed = 0; this.startSession(''); } }, icon('mic')))
          : h('div', { class: 'notice warn', text: SC.speech.message() }),
        h('p', { class: 'center muted small', text: supported ? 'Tap the mic and talk about the topic. Pauses are fine — it keeps listening.' : '' }),
        h('div', { class: 'center' }, h('button', { class: 'btn small line', onclick: () => this.typeInstead() }, icon('keyboard'), 'Type my answer instead')));
      mount(box, card);
    },

    typeInstead() {
      const ta = h('textarea', { placeholder: 'Type your answer to the topic here…', 'aria-label': 'Your answer' });
      const cnt = h('div', { class: 'counter-bar' }, h('span', { text: '0 words' }));
      ta.addEventListener('input', () => { cnt.firstChild.textContent = SC.countWords(ta.value) + ' words'; });
      mount(this.sessionBox, h('div', { class: 'card' },
        h('div', { class: 'eyebrow' }, 'Type your answer'), ta, cnt,
        h('div', { class: 'btn-row mt' },
          h('button', { class: 'btn line', onclick: () => this.drawSession() }, 'Back'),
          h('button', { class: 'btn', onclick: () => { if (SC.countWords(ta.value) < 15) { SC.toast('Write at least 15 words.'); return; } this.analyze(ta.value, this.topic, Math.max(1, SC.countWords(ta.value) / 130), true); } }, 'Check my answer'))));
    },

    startSession(initialText) {
      if (!SC.speech.supported) { SC.toast(SC.speech.message()); return; }
      this.state = 'recording';
      if (this.topic) this.drawTopic();
      const timerEl = h('div', { class: 'timer' });
      const recBtn = h('button', { class: 'rec-btn live', 'aria-label': 'Pause' }, icon('pause'));
      const trEl = h('div', { class: 'transcript', 'aria-live': 'polite' });
      const wcEl = h('b', { text: '0' }); const wpmEl = h('b', { text: '0' }); const stEl = h('b', { text: 'Live' });
      const pauseBtn = h('button', { class: 'btn line' }, icon('pause'), 'Pause');
      const finishBtn = h('button', { class: 'btn' }, icon('check'), 'Finish & check');
      const msgEl = h('div');
      const self = this;

      const paint = (full, committed, interim) => {
        SC.clear(trEl);
        trEl.appendChild(document.createTextNode(committed || ''));
        if (interim) trEl.appendChild(h('span', { class: 'interim', text: ' ' + interim }));
        if (!committed && !interim) trEl.appendChild(h('span', { class: 'muted', text: 'Start talking… your words appear here.' }));
        trEl.scrollTop = trEl.scrollHeight;
        const wc = SC.countWords(full); wcEl.textContent = String(wc);
        wpmEl.textContent = String(self.elapsed > 10 ? Math.round(wc / (self.elapsed / 60)) : 0);
        const now = Date.now();
        if (now - self.saveT > 1000) { self.saveT = now; self.saveDraft(full); }
      };

      this.rec = new SC.LongRecognizer({
        lang: 'en-US',
        initialText,
        onUpdate: paint,
        onState: (s) => {
          if (this.state === 'done') return;
          stEl.textContent = s === 'listening' ? 'Live' : s === 'paused' ? 'Paused' : 'Stopped';
          recBtn.classList.toggle('live', s === 'listening');
        },
        onError: (code, msg) => {
          mount(msgEl, h('div', { class: 'notice ' + (code === 'tap-resume' ? 'warn' : 'bad'), text: msg }));
          if (code !== 'tap-resume') { this.state = 'paused'; setBtns(); }
          else { this.state = 'paused'; setBtns(); }
        },
      });

      const setBtns = () => {
        const p = this.state === 'paused';
        SC.mount(pauseBtn, icon(p ? 'play' : 'pause'), p ? 'Resume' : 'Pause');
        SC.mount(recBtn, icon(p ? 'mic' : 'pause'));
        recBtn.setAttribute('aria-label', p ? 'Resume' : 'Pause');
        recBtn.classList.toggle('live', !p);
      };
      const toggle = async () => {
        if (this.state === 'recording') { this.state = 'paused'; setBtns(); await this.rec.pause(); this.saveDraft(this.rec.text); }
        else if (this.state === 'paused') { SC.clear(msgEl); this.state = 'recording'; setBtns(); this.rec.resume(); }
      };
      pauseBtn.addEventListener('click', toggle);
      recBtn.addEventListener('click', toggle);
      finishBtn.addEventListener('click', () => this.finish());

      mount(this.sessionBox, h('div', { class: 'card' },
        h('div', { class: 'row between' }, h('div', { class: 'eyebrow' }, `${this.length}-minute session`), h('span', { class: 'chip acc' }, stEl)),
        timerEl,
        h('div', { class: 'rec-wrap' }, recBtn),
        h('div', { class: 'stats-row' },
          h('div', { class: 'stat' }, wcEl, h('span', null, 'words')),
          h('div', { class: 'stat' }, wpmEl, h('span', null, 'words / min')),
          h('div', { class: 'stat' }, h('b', { text: String(this.length) }), h('span', null, 'min goal'))),
        msgEl,
        h('div', { class: 'mt' }, trEl),
        h('div', { class: 'btn-row mt' }, pauseBtn, finishBtn),
        h('p', { class: 'tiny muted center mt', text: 'Your words are saved every second. Audio is never stored.' })));
      SC.clear(this.resultBox);
      paint(initialText, initialText, '');

      const total = this.length * 60;
      this.last = Date.now();
      clearInterval(this.timer);
      this.timer = setInterval(() => {
        const now = Date.now(); const dt = (now - this.last) / 1000; this.last = now;
        if (this.state === 'recording') this.elapsed += dt;
        const left = total - this.elapsed;
        timerEl.textContent = SC.fmtTime(left);
        timerEl.classList.toggle('low', left <= 30);
        if (left <= 0 && this.state === 'recording') this.finish();
      }, 250);
      SC.wake.on();
      this.rec.start();
    },

    saveDraft(text) {
      SC.store.set('speak.draft', { text: SC.str(text), topic: this.topic, length: this.length, elapsed: Math.round(this.elapsed), date: SC.today() });
    },

    async finish() {
      if (this.state === 'done') return;
      const wasState = this.state;
      this.state = 'done';
      clearInterval(this.timer);
      SC.wake.off();
      let text = '';
      try { text = this.rec ? await this.rec.stop() : ''; } catch (e) { text = this.rec ? this.rec.text : ''; }
      this.saveDraft(text);
      const minutes = Math.max(0.25, this.elapsed / 60);
      if (SC.countWords(text) < 15) {
        this.state = 'idle';
        SC.toast(wasState ? 'Too short to check. Speak a bit more (at least 15 words).' : '');
        this.drawSession();
        if (SC.countWords(text) > 0) this.draw();
        return;
      }
      this.analyze(text, this.topic, minutes, false);
    },

    async analyze(text, topic, minutes, typed) {
      this.state = 'done';
      mount(this.sessionBox, SC.ui.loading('Your coach is reading your answer carefully… (about 20–40 seconds)'));
      SC.clear(this.resultBox);
      window.scrollTo({ top: this.sessionBox.offsetTop - 80, behavior: 'smooth' });
      try {
        const { result, stats } = await SC.speakAnalyze({ text, topic, minutes, typed });
        SC.mistakes.addMany(result.mistakes, 'speak');
        SC.scores.add('speak', result.overall, { f: result.fluency, l: result.lexical, g: result.grammar, p: result.pronunciation });
        const hist = SC.arr(SC.store.get('speak.history', []));
        hist.push({ date: SC.today(), topic: topic ? topic.title : '', words: stats.words, minutes: Math.round(minutes * 10) / 10, band: result.overall, transcript: text.slice(0, 6000) });
        SC.store.set('speak.history', hist.slice(-120));
        SC.log.add('speak', { minutes: Math.round(minutes * 10) / 10, count: 1, note: topic ? topic.title : 'Speaking practice' });
        SC.store.del('speak.draft');
        const payload = { result, stats, text, minutes, date: SC.today() };
        SC.store.set('speak.lastResult', payload);
        this.state = 'idle';
        this.drawSession();
        mount(this.resultBox, SC.renderSpeakResults(payload));
        SC.celebrate();
        window.scrollTo({ top: this.resultBox.offsetTop - 70, behavior: 'smooth' });
      } catch (e) {
        this.state = 'idle';
        mount(this.sessionBox, SC.ui.aiError(e, () => this.analyze(text, topic, minutes, typed)),
          h('p', { class: 'small muted center', text: 'Your talk is saved. You can check it later from the "Unfinished talk" card.' }));
      }
    },
  };

  SC.tabs.speak = tab;
})();
