/* BoardRoom English — Vocab tab
 * 5 new C-suite words a day → Learn cards → Say it → Night test (pronounce, spell, explain).
 */
'use strict';
(function () {
  const { h, icon, mount } = SC;

  const WORDS_SCHEMA = {
    type: 'OBJECT',
    properties: {
      words: {
        type: 'ARRAY',
        items: {
          type: 'OBJECT',
          properties: {
            word: { type: 'STRING' }, pos: { type: 'STRING', description: 'part of speech, e.g. verb' },
            ipaUS: { type: 'STRING' }, ipaNZ: { type: 'STRING' },
            respell: { type: 'STRING', description: 'easy respelling with stress in CAPITALS, e.g. MIT-ih-gayt' },
            syllables: { type: 'STRING', description: 'syllables split with hyphens, e.g. mit-i-gate' },
            meaning: { type: 'STRING', description: 'very simple meaning' },
            example: { type: 'STRING', description: 'business example sentence' },
            collocations: { type: 'ARRAY', items: { type: 'STRING' } },
            mistake: { type: 'STRING', description: 'a common learner mistake with this word, and the correct form' },
            synonym: { type: 'STRING' },
          },
          required: ['word', 'pos', 'ipaUS', 'ipaNZ', 'respell', 'syllables', 'meaning', 'example', 'collocations', 'mistake', 'synonym'],
        },
      },
    },
    required: ['words'],
  };
  const JUDGE_SCHEMA = {
    type: 'OBJECT',
    properties: {
      results: { type: 'ARRAY', items: { type: 'OBJECT', properties: { word: { type: 'STRING' }, score: { type: 'INTEGER', description: '0-10: how correct the explanation is' }, feedback: { type: 'STRING' } }, required: ['word', 'score', 'feedback'] } },
      overall: { type: 'STRING' },
    },
    required: ['results', 'overall'],
  };

  const LETTERS = { a: 'a', ay: 'a', eh: 'a', b: 'b', be: 'b', bee: 'b', c: 'c', see: 'c', sea: 'c', cee: 'c', d: 'd', dee: 'd', e: 'e', f: 'f', ef: 'f', eff: 'f', g: 'g', gee: 'g', jee: 'g', h: 'h', aitch: 'h', haitch: 'h', age: 'h', i: 'i', eye: 'i', j: 'j', jay: 'j', k: 'k', kay: 'k', okay: 'k', l: 'l', el: 'l', ell: 'l', m: 'm', em: 'm', n: 'n', en: 'n', o: 'o', oh: 'o', owe: 'o', p: 'p', pee: 'p', pea: 'p', q: 'q', queue: 'q', cue: 'q', r: 'r', are: 'r', ar: 'r', s: 's', es: 's', ess: 's', t: 't', tea: 't', tee: 't', u: 'u', you: 'u', v: 'v', vee: 'v', w: 'w', x: 'x', ex: 'x', y: 'y', why: 'y', z: 'z', zed: 'z', zee: 'z' };
  function lettersFromSpeech(text) {
    const toks = SC.norm(text).replace(/double u/g, 'w').split(/[\s-]+/).filter(Boolean);
    let out = ''; let dbl = false;
    for (const t of toks) {
      if (t === 'double') { dbl = true; continue; }
      let L = LETTERS[t];
      if (!L && t.length > 1 && /^[a-z]+$/.test(t) && toks.length === 1) return t; // phone joined the letters into a word
      if (!L) continue;
      out += dbl ? L + L : L; dbl = false;
    }
    return out;
  }
  function saidWord(target, alts) {
    const t = SC.norm(target);
    return SC.arr(alts).some((a) => {
      const w = SC.words(a); const na = SC.norm(a);
      return na === t || w.includes(t) || na.replace(/\s/g, '') === t.replace(/\s/g, '') || w.some((x) => x.length > 4 && SC.lev(x, t) <= 1);
    });
  }
  const learned = () => SC.arr(SC.store.get('vocab.words', []));
  const saveLearned = (l) => SC.store.set('vocab.words', l.slice(-1500));

  const tab = {
    el: null, mode: null,

    render(el) {
      this.el = el;
      const hr = new Date().getHours();
      this.mode = hr < 12 ? 'learn' : hr < 19 ? 'say' : 'test';
      this.draw();
    },
    show() {},

    draw() {
      mount(this.el,
        h('div', { class: 'seg' }, [['learn', '☀️ Learn'], ['say', '🗣 Say it'], ['test', '🌙 Night test']].map(([k, l]) =>
          h('button', { class: this.mode === k ? 'on' : '', onclick: () => { SC.tts.stop(); this.mode = k; this.draw(); } }, l))));
      this.body = h('div', { class: 'mt' });
      this.el.appendChild(this.body);
      this.ensureWords().then((day) => {
        if (!day) return;
        if (this.mode === 'learn') this.drawLearn(day);
        else if (this.mode === 'say') this.drawSay(day);
        else this.drawTest(day);
      });
    },

    async ensureWords(force) {
      let day = force ? null : SC.cache.get('vocab.day');
      if (day && SC.arr(day.words).length) return day;
      if (!SC.getKey()) { mount(this.body, SC.ui.needKey()); return null; }
      mount(this.body, SC.ui.loading('Choosing today\'s 5 words…'));
      const known = learned().map((w) => w.word);
      try {
        const r = await SC.ai.json({
          system: SC.TUTOR,
          prompt: `Choose 5 new English words for a senior business leader who wants IELTS Band 9. Precise, useful, C1-C2 level, common in boardrooms and high-band IELTS answers (for example: mitigate, scrutinise, viable, contingency, articulate). Not obscure. Mix parts of speech. Give IPA for US and for New Zealand English, an easy respelling, syllables, a very simple meaning, a business example sentence, 2-3 collocations, one common mistake learners make with it, and one synonym.${known.length ? '\nNEVER use any of these already-learned words: ' + known.slice(-300).join(', ') : ''}`,
          schema: WORDS_SCHEMA, maxTokens: 4096, temperature: 0.9,
          validate: (x) => x && Array.isArray(x.words) && x.words.length >= 3,
        });
        const knownSet = new Set(known.map(SC.norm));
        const words = SC.arr(r.words).filter((w) => w && w.word && !knownSet.has(SC.norm(w.word))).slice(0, 5).map((w) => ({
          word: SC.str(w.word).trim(), pos: SC.str(w.pos), ipaUS: SC.str(w.ipaUS), ipaNZ: SC.str(w.ipaNZ), respell: SC.str(w.respell), syllables: SC.str(w.syllables),
          meaning: SC.str(w.meaning), example: SC.str(w.example), collocations: SC.arr(w.collocations).map(SC.str), mistake: SC.str(w.mistake), synonym: SC.str(w.synonym),
        }));
        if (!words.length) throw new SC.Error('parse', 'The AI gave words you already know. Try again.');
        day = { words, said: {}, learnedLogged: false };
        SC.cache.set('vocab.day', day);
        const l = learned();
        words.forEach((w) => l.push(Object.assign({ date: SC.today(), failed: false, lastTest: '', tests: 0 }, w)));
        saveLearned(l);
        return day;
      } catch (e) { mount(this.body, SC.ui.aiError(e, () => this.draw())); return null; }
    },

    playBtns(text, small) {
      return h('div', { class: 'row' },
        h('button', { class: 'btn ghost ' + (small ? 'small' : 'small'), onclick: () => SC.tts.say(text, 'en-US', 0.85) }, icon('volume'), 'US'),
        h('button', { class: 'btn ghost small', onclick: () => SC.tts.say(text, 'en-NZ', 0.85) }, icon('volume'), 'NZ'));
    },

    /* ---------- Learn ---------- */
    drawLearn(day) {
      const dots = h('div', { class: 'dots' }, day.words.map((_, i) => h('i', { class: i === 0 ? 'on' : '' })));
      const car = h('div', { class: 'carousel' }, day.words.map((w) => h('div', { class: 'vcard' },
        h('p', { class: 'word', text: w.word }),
        h('div', { class: 'row wrap' }, h('span', { class: 'pos', text: w.pos }), h('span', { class: 'chip acc', text: w.respell })),
        h('div', { class: 'mt' }, this.playBtns(w.word)),
        h('div', { class: 'ipa mt', text: `US ${w.ipaUS}   ·   NZ ${w.ipaNZ}` }),
        h('dl', null,
          h('dt', null, 'Syllables'), h('dd', { text: w.syllables }),
          h('dt', null, 'Spelling'), h('dd', { class: 'ipa', text: w.word.toUpperCase().split('').join(' · ') }),
          h('dt', null, 'Meaning'), h('dd', { text: w.meaning }),
          h('dt', null, 'In business'), h('dd', null, h('span', { class: 'serif', text: w.example }), ' ', h('button', { class: 'chip', 'aria-label': 'Listen to example', onclick: () => SC.tts.say(w.example) }, icon('volume'))),
          h('dt', null, 'Goes with'), h('dd', { text: w.collocations.join(' · ') }),
          h('dt', null, 'Avoid this mistake'), h('dd', { text: w.mistake }),
          h('dt', null, 'Synonym'), h('dd', { text: w.synonym })))));
      car.addEventListener('scroll', () => {
        const i = Math.round(car.scrollLeft / (car.scrollWidth / day.words.length));
        [...dots.children].forEach((d, k) => d.classList.toggle('on', k === i));
      }, { passive: true });
      const doneBtn = h('button', { class: 'btn block', disabled: day.learnedLogged, onclick: () => {
        const d = SC.cache.get('vocab.day'); d.learnedLogged = true; SC.cache.set('vocab.day', d);
        SC.log.add('vocab', { minutes: 5, count: 1, note: 'Learned 5 words' });
        SC.celebrate(); this.mode = 'say'; this.draw();
      } }, icon('check'), day.learnedLogged ? 'Learned today ✓' : 'I have read all 5 words');
      mount(this.body,
        h('div', { class: 'hello' }, h('h2', null, 'Today\'s 5 words'), h('p', null, 'Swipe the cards. Tap US / NZ to hear each word.')),
        car, dots, h('div', { class: 'mt' }, doneBtn),
        h('button', { class: 'btn small line mt', onclick: async () => {
          if (!(await SC.confirm('Replace today\'s words with 5 new ones? Uses one AI request.', { ok: 'New words' }))) return;
          const old = SC.cache.get('vocab.day');
          const names = new Set(SC.arr(old && old.words).map((w) => SC.norm(w.word)));
          saveLearned(learned().filter((w) => !(w.date === SC.today() && names.has(SC.norm(w.word)) && !w.tests)));
          SC.cache.del('vocab.day'); this.draw();
        } }, icon('refresh'), 'Different words'));
    },

    /* ---------- Say it ---------- */
    drawSay(day) {
      const accent = SC.settings.get().accent;
      const list = h('div', { class: 'card' },
        h('div', { class: 'eyebrow' }, 'Say it practice'),
        h('p', { class: 'small muted', text: 'Tap the mic and say the word clearly. Your phone checks if it understood you. This is an approximate check.' }));
      if (!SC.speech.supported) list.appendChild(h('div', { class: 'notice warn', text: SC.speech.message() }));
      day.words.forEach((w) => {
        const st = h('span', { class: 'chip ' + (day.said[w.word] ? 'ok' : ''), text: day.said[w.word] ? '✓ said' : 'not yet' });
        const heard = h('div', { class: 'tiny muted' });
        const mic = h('button', { class: 'icon-btn', 'aria-label': 'Say ' + w.word, disabled: !SC.speech.supported }, icon('mic'));
        mic.onclick = async () => {
          SC.tts.stop(); mic.disabled = true; heard.textContent = 'Listening…';
          try {
            const r = await SC.listenOnce({ lang: accent, maxMs: 6000 });
            const ok = saidWord(w.word, r.alts.length ? r.alts : [r.text]);
            heard.textContent = r.text ? `Heard: "${r.text}"` : 'Heard nothing. Try again, a bit louder.';
            st.className = 'chip ' + (ok ? 'ok' : 'bad'); st.textContent = ok ? '✓ said' : 'try again';
            if (ok) { const d = SC.cache.get('vocab.day'); d.said[w.word] = true; SC.cache.set('vocab.day', d); SC.log.add('vocab', { minutes: 0.5, count: 0 }); }
          } catch (e) { heard.textContent = e.message; }
          finally { mic.disabled = false; }
        };
        list.appendChild(h('div', { class: 'list-item' },
          h('button', { class: 'icon-btn', 'aria-label': 'Hear ' + w.word, onclick: () => SC.tts.say(w.word, accent, 0.85) }, icon('volume')),
          h('div', { class: 'grow' }, h('b', { class: 'serif', text: w.word }), ' ', h('span', { class: 'muted small', text: w.respell }), heard),
          st, mic));
      });
      const allSaid = day.words.every((w) => day.said[w.word]);
      mount(this.body, list, allSaid ? h('div', { class: 'notice ok', text: 'All 5 words said! Come back tonight for the test.' }) : null);
    },

    /* ---------- Night test ---------- */
    buildTestList(day) {
      const todayWords = day.words.map((w) => Object.assign({ review: false }, w));
      const names = new Set(todayWords.map((w) => SC.norm(w.word)));
      const pool = learned().filter((w) => !names.has(SC.norm(w.word)) && w.date < SC.today());
      pool.sort((a, b) => (b.failed - a.failed) || SC.str(a.lastTest).localeCompare(SC.str(b.lastTest)));
      const review = pool.slice(0, 2).map((w) => Object.assign({ review: true }, w));
      return todayWords.concat(review);
    },

    drawTest(day) {
      let t = SC.cache.get('vocab.test');
      if (t && t.done) { this.drawTestResult(t); return; }
      if (!t) {
        mount(this.body, h('div', { class: 'card' },
          h('div', { class: 'eyebrow' }, 'Night test'),
          h('h2', null, 'Pronounce · Spell · Explain'),
          h('p', { class: 'small', text: `For each word: 1) say it, 2) spell it, 3) explain the meaning in your own words. Today's 5 words + up to 2 older words for review. Score out of 100.` }),
          h('button', { class: 'btn block mt', onclick: () => { t = { list: this.buildTestList(day), i: 0, step: 0, res: [], done: false }; SC.cache.set('vocab.test', t); this.drawStep(t); } }, icon('play'), 'Start the test')));
        return;
      }
      this.drawStep(t);
    },

    drawStep(t) {
      const save = () => SC.cache.set('vocab.test', t);
      const w = t.list[t.i];
      const r = (t.res[t.i] = t.res[t.i] || { word: w.word, review: w.review, pron: null, spell: null, spellGiven: '', meaning: '' });
      const accent = SC.settings.get().accent;
      const next = () => { t.step++; if (t.step > 2) { t.step = 0; t.i++; } save(); if (t.i >= t.list.length) this.judge(t); else this.drawStep(t); };
      const steps = h('div', { class: 'steps' }, t.list.map((_, k) => h('i', { class: k < t.i ? 'done' : k === t.i ? 'now' : '' })));
      const head = h('div', { class: 'row between mt' }, h('span', { class: 'chip acc', text: `Word ${t.i + 1} of ${t.list.length}${w.review ? ' · review' : ''}` }), h('span', { class: 'chip', text: ['1 Say it', '2 Spell it', '3 Explain it'][t.step] }));
      const card = h('div', { class: 'card' }, steps, head);
      const out = h('div', { class: 'mt' });

      if (t.step === 0) {
        card.append(h('p', { class: 'small muted mt', text: 'Say this word clearly:' }), h('p', { class: 'word serif center', style: { fontSize: '34px', fontWeight: '700', margin: '6px 0' }, text: w.word }));
        const mic = h('button', { class: 'btn block', disabled: !SC.speech.supported }, icon('mic'), 'Tap and say it');
        mic.onclick = async () => {
          mic.disabled = true; mount(out, h('p', { class: 'muted', text: 'Listening…' }));
          try {
            const res = await SC.listenOnce({ lang: accent, maxMs: 6000 });
            r.pron = saidWord(w.word, res.alts.length ? res.alts : [res.text]); save();
            mount(out, h('div', { class: 'notice ' + (r.pron ? 'ok' : 'bad'), text: r.pron ? `✓ Good! Heard "${res.text}".` : `Heard "${res.text || 'nothing'}". Listen and try once more, or go on.` }),
              h('div', { class: 'btn-row mt' }, r.pron ? null : this.playBtns(w.word), h('button', { class: 'btn', onclick: next }, 'Next', icon('chev'))));
          } catch (e) { mount(out, h('div', { class: 'notice bad', text: e.message })); }
          finally { mic.disabled = false; }
        };
        card.append(mic, SC.speech.supported ? null : h('div', { class: 'notice warn', text: SC.speech.message() }),
          h('button', { class: 'btn small line mt', onclick: () => { r.pron = null; save(); next(); } }, 'Skip (no microphone)'), out);
      } else if (t.step === 1) {
        const inp = h('input', { type: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', placeholder: 'Type the spelling', 'aria-label': 'Spelling' });
        const check = () => {
          r.spellGiven = inp.value.trim(); r.spell = SC.norm(r.spellGiven).replace(/\s/g, '') === SC.norm(w.word).replace(/\s/g, ''); save();
          mount(out, h('div', { class: 'notice ' + (r.spell ? 'ok' : 'bad'), text: r.spell ? '✓ Correct spelling!' : `Correct spelling: ${w.word.toUpperCase().split('').join(' ')}` }), h('button', { class: 'btn mt', onclick: next }, 'Next', icon('chev')));
        };
        inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') check(); });
        const lettersBtn = h('button', { class: 'btn small line', disabled: !SC.speech.supported }, icon('mic'), 'Say the letters');
        lettersBtn.onclick = async () => {
          lettersBtn.disabled = true;
          try { const res = await SC.listenOnce({ lang: accent, maxMs: 12000 }); const s = lettersFromSpeech(res.text); inp.value = s; if (!s) SC.toast('Could not catch the letters. Type them instead.'); }
          catch (e) { SC.toast(e.message); } finally { lettersBtn.disabled = false; }
        };
        card.append(h('p', { class: 'small muted mt', text: 'Listen and spell the word (the word is hidden now):' }),
          h('div', { class: 'row wrap' }, h('button', { class: 'btn ghost', onclick: () => SC.tts.say(w.word, accent, 0.8) }, icon('volume'), 'Hear the word'), lettersBtn),
          h('p', { class: 'small', text: 'Hint: ' + w.meaning }),
          h('div', { class: 'row mt' }, inp, h('button', { class: 'btn', onclick: check }, 'Check')), out);
      } else {
        const ta = h('textarea', { placeholder: `What does "${w.word}" mean? Explain in your own words, maybe with an example.`, 'aria-label': 'Meaning', style: { minHeight: '120px' }, value: r.meaning });
        const mic = h('button', { class: 'btn small line', disabled: !SC.speech.supported }, icon('mic'), 'Speak instead');
        mic.onclick = async () => {
          mic.disabled = true; SC.mount(mic, h('span', { class: 'spinner' }), 'Listening…');
          try { const res = await SC.listenOnce({ lang: accent, maxMs: 20000, onInterim: (x) => { ta.value = x; } }); if (res.text) ta.value = res.text; }
          catch (e) { SC.toast(e.message); } finally { mic.disabled = false; SC.mount(mic, icon('mic'), 'Speak instead'); }
        };
        card.append(h('p', { class: 'small muted mt', text: 'Explain the meaning of:' }), h('p', { class: 'serif', style: { fontSize: '28px', fontWeight: '700', margin: '4px 0' }, text: w.word }),
          ta, h('div', { class: 'btn-row mt' }, mic, h('button', { class: 'btn', onclick: () => { r.meaning = ta.value.trim(); save(); if (!r.meaning) { SC.toast('Write a short explanation, or type "I don\'t know".'); return; } next(); } }, t.i === t.list.length - 1 ? 'Finish' : 'Next', icon('chev'))));
      }
      mount(this.body, card);
    },

    async judge(t) {
      mount(this.body, SC.ui.loading('Checking your explanations…'));
      let j = null;
      try {
        j = await SC.ai.json({
          system: SC.TUTOR,
          prompt: 'Judge if the learner understands each word. Be kind but accurate. Score 0-10: 10 = clearly correct meaning; 6-8 = mostly right; 3-5 = partly right or too vague; 0-2 = wrong or "I don\'t know". Grammar mistakes in the explanation do NOT lower the score. Feedback: one or two short simple sentences, include the correct meaning if they were wrong.\n' +
            t.list.map((w, k) => `Word ${k + 1}: "${w.word}" (true meaning: ${w.meaning}). Learner explanation: ${SC.learnerBlock(t.res[k] ? t.res[k].meaning : '')}`).join('\n'),
          schema: JUDGE_SCHEMA, maxTokens: 3000, temperature: 0.2,
          validate: (x) => x && Array.isArray(x.results),
        });
      } catch (e) {
        // AI not available: let the learner judge themselves.
        this.selfJudge(t, e); return;
      }
      t.list.forEach((w, k) => {
        const m = SC.arr(j.results).find((x) => SC.norm(x.word) === SC.norm(w.word)) || SC.arr(j.results)[k] || { score: 0, feedback: '' };
        t.res[k].meaningScore = SC.clamp(SC.num(m.score), 0, 10); t.res[k].feedback = SC.str(m.feedback);
      });
      t.overall = SC.str(j.overall);
      this.finishTest(t);
    },

    selfJudge(t, err) {
      const card = h('div', { class: 'card' }, h('div', { class: 'eyebrow' }, 'Check yourself'),
        h('p', { class: 'small', text: `The AI could not check your answers (${err.message}). Compare your explanation with the real meaning and be honest:` }));
      t.list.forEach((w, k) => {
        const r = t.res[k]; r.meaningScore = r.meaningScore != null ? r.meaningScore : 0;
        const yes = h('button', { class: 'btn small ghost' }, 'I was right'); const no = h('button', { class: 'btn small line' }, 'I was wrong');
        yes.onclick = () => { r.meaningScore = 9; yes.classList.remove('ghost'); no.classList.add('line'); };
        no.onclick = () => { r.meaningScore = 1; no.classList.remove('line'); };
        card.appendChild(h('div', { class: 'list-item' }, h('div', { class: 'grow' }, h('b', { text: w.word }), h('div', { class: 'small muted', text: 'You: ' + (r.meaning || '-') }), h('div', { class: 'small', text: 'Real: ' + w.meaning })), h('div', { class: 'row' }, yes, no)));
      });
      card.appendChild(h('button', { class: 'btn block mt', onclick: () => { t.overall = 'Self-checked.'; this.finishTest(t); } }, 'See my score'));
      mount(this.body, card);
    },

    finishTest(t) {
      let total = 0;
      const l = learned();
      t.res.forEach((r, k) => {
        const spellPts = r.spell ? 1 : 0; const meanPts = SC.num(r.meaningScore) / 10;
        const s = r.pron == null ? spellPts * 40 + meanPts * 60 : (r.pron ? 30 : 0) + spellPts * 30 + meanPts * 40;
        r.score = Math.round(s); total += s;
        const lw = l.find((x) => SC.norm(x.word) === SC.norm(t.list[k].word));
        if (lw) { lw.tests = SC.num(lw.tests) + 1; lw.lastTest = SC.today(); lw.failed = r.score < 70; lw.lastScore = r.score; }
      });
      saveLearned(l);
      t.score = Math.round(total / Math.max(1, t.res.length));
      t.done = true;
      SC.cache.set('vocab.test', t);
      SC.scores.add('vocab', t.score);
      SC.log.add('vocab', { minutes: 8, count: 1, note: `Night test ${t.score}/100` });
      if (t.score >= 70) SC.celebrate();
      this.drawTestResult(t);
    },

    drawTestResult(t) {
      const card = h('div', { class: 'card' },
        h('div', { class: 'eyebrow' }, 'Tonight\'s score'),
        h('div', { class: 'band-hero' }, SC.ui.bandRing(t.score, { max: 100, label: '/ 100' }), h('p', { class: 'grow', text: t.overall || '' })));
      t.list.forEach((w, k) => {
        const r = t.res[k] || {};
        card.appendChild(h('div', { class: 'list-item' },
          h('div', { class: 'badge-num', text: String(r.score != null ? r.score : '-') }),
          h('div', { class: 'grow' },
            h('b', { class: 'serif', text: w.word }), w.review ? h('span', { class: 'chip', text: 'review' }) : null,
            h('div', { class: 'small' },
              h('span', { class: 'chip ' + (r.pron == null ? '' : r.pron ? 'ok' : 'bad'), text: r.pron == null ? 'say: skipped' : r.pron ? 'say ✓' : 'say ✗' }), ' ',
              h('span', { class: 'chip ' + (r.spell ? 'ok' : 'bad'), text: r.spell ? 'spell ✓' : `spell ✗ (${r.spellGiven || '-'})` }), ' ',
              h('span', { class: 'chip ' + (SC.num(r.meaningScore) >= 6 ? 'ok' : 'bad'), text: `meaning ${SC.num(r.meaningScore)}/10` })),
            r.feedback ? h('div', { class: 'small muted', text: r.feedback }) : null)));
      });
      card.appendChild(h('p', { class: 'small muted mt', text: 'Words under 70 will come back in your next tests.' }));
      card.appendChild(h('button', { class: 'btn line small mt', onclick: async () => { if (await SC.confirm('Take the test again?', { ok: 'Retake' })) { SC.cache.del('vocab.test'); this.draw(); } } }, icon('replay'), 'Retake'));
      mount(this.body, card);
    },
  };

  SC.tabs.vocab = tab;
})();
