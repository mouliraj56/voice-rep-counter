(() => {
  'use strict';

  /* ---------- Helpers ---------- */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const uid = () => Math.random().toString(36).slice(2, 9);
  const todayKey = () => new Date().toLocaleDateString('en-CA');
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const CIRC = 2 * Math.PI * 112;
  const KEY = 'repvoice.v1';
  const CANCEL = Symbol('cancel');
  const SKIPEX = Symbol('skip-exercise');

  /* ---------- Defaults (from the 24-Nov-2026 prescription; edit freely) ---------- */
  const ex = (name, reps, sets, lift, hold, lower, rest, notes = '', libId = null) =>
    ({ id: uid(), libId, name, reps, sets, lift, hold, lower, rest, notes });

  // Build a plan entry from a library exercise (timings are only suggestions)
  const fromLib = (lib, sets) => {
    const [reps, s, lift, hold, lower, rest] = lib.d;
    return ex(lib.name, reps, sets || s, lift, hold, lower, rest, '', lib.id);
  };

  const PRESCRIBED = ['ankle-pumps', 'static-quads', 'static-hams', 'heel-slides', 'slr-flex', 'slr-abd', 'slr-add',
    'slr-ext', 'ul-bridge', 'sup-hip-abd', 'prone-knee-bend', 'dynamic-quads'];
  const defaultExercises = () => PRESCRIBED.map(id => fromLib(libById(id), 2));

  const libOf = e => (e && e.libId ? libById(e.libId) : null);

  const defaultSettings = {
    voiceURI: '', rate: 0.95, pitch: 1, volume: 1,
    countDir: 'up', countdown: 3, coachEvery: 3, showGuide: true, guide3d: true,
    cues: true, encourage: true, beep: true,
    theme: 'dark', accent: '#2dd4bf',
    voiceCmd: false, autoAdvance: false,
  };

  const ACCENTS = ['#2dd4bf', '#38bdf8', '#a78bfa', '#f472b6', '#fb923c', '#a3e635'];

  /* ---------- State ---------- */
  const LEGACY = ['ATMS', 'SQ', 'SH', 'Heel slides', 'SLR – all planes', 'UL bridging', 'Sup hip abd', 'PKB/DQ'];

  // Older saved data had plain-text names. Give them library links (animation + coaching).
  function upgrade(st) {
    if (st.exercises.every(e => LEGACY.includes(e.name))) {
      st.exercises = defaultExercises();
      st.selectedId = null; st.log = {};
      return;
    }
    st.exercises.forEach(e => {
      if (e.libId) return;
      const n = e.name.trim().toLowerCase();
      const hit = LIB.find(l => l.name.toLowerCase() === n || l.alias.some(a => a.toLowerCase() === n));
      if (hit) e.libId = hit.id;
    });
  }

  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY));
      if (s && Array.isArray(s.exercises) && s.exercises.length) {
        const out = {
          settings: { ...defaultSettings, ...s.settings },
          exercises: s.exercises,
          selectedId: s.selectedId,
          log: s.log || {},
        };
        upgrade(out);
        return out;
      }
    } catch { /* ignore */ }
    return { settings: { ...defaultSettings }, exercises: defaultExercises(), selectedId: null, log: {} };
  }
  const state = load();
  const save = () => localStorage.setItem(KEY, JSON.stringify(state));
  const S = state.settings;

  const run = { token: 0, running: false, paused: false, skipWait: false, skipEx: false, skippable: false, label: 'Ready' };
  let wakeLock = null;

  const current = () => state.exercises.find(e => e.id === state.selectedId) || state.exercises[0];
  const idxOf = id => state.exercises.findIndex(e => e.id === id);
  const doneSets = id => (state.log[todayKey()] || {})[id] || 0;

  /* ---------- Toast ---------- */
  let toastTimer;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2400);
  }

  /* ---------- Speech & sound ---------- */
  const synth = window.speechSynthesis;
  let voices = [];

  let voiceList = [];
  let voiceQuery = '';

  function loadVoices() {
    if (!synth) return;
    voices = synth.getVoices();
    voiceList = [...voices].sort((a, b) => {
      const ae = a.lang.startsWith('en') ? 0 : 1, be = b.lang.startsWith('en') ? 0 : 1;
      return ae - be || a.name.localeCompare(b.name);
    });
    renderVoices();
  }

  // "te-IN" -> "Telugu, India", so people can search by language name
  const langNames = (() => {
    try { return { lang: new Intl.DisplayNames(['en'], { type: 'language' }), region: new Intl.DisplayNames(['en'], { type: 'region' }) }; }
    catch { return null; }
  })();
  function langLabel(tag) {
    if (!langNames) return tag;
    try {
      const [l, r] = tag.split(/[-_]/);
      return [langNames.lang.of(l), r && langNames.region.of(r.toUpperCase())].filter(Boolean).join(', ');
    } catch { return tag; }
  }

  // Shows only the voices that match every word typed in the search box
  // (matched against name, language code and language name). The chosen voice always stays listed.
  function renderVoices() {
    const sel = $('#voiceSelect');
    const words = voiceQuery.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const matches = v => {
      const hay = `${v.name} ${v.lang} ${langLabel(v.lang)}`.toLowerCase();
      return words.every(w => hay.includes(w));
    };
    const shown = voiceList.filter(v => v.voiceURI === S.voiceURI || matches(v));
    sel.textContent = '';
    sel.append(new Option('Browser default', ''));
    shown.forEach(v => sel.append(new Option(`${v.name} – ${langLabel(v.lang)} (${v.lang})`, v.voiceURI)));
    sel.value = S.voiceURI;

    const hits = words.length ? voiceList.filter(matches).length : voiceList.length;
    $('#voiceCount').textContent = !voiceList.length ? 'No voices found on this device'
      : words.length && !hits ? `No voice matches “${voiceQuery.trim()}” on this device. Add one in Windows Settings › Time & language › Speech, or try English or Hindi.`
      : words.length ? `${hits} of ${voiceList.length} voices` : `${voiceList.length} voices available`;
  }

  // Keep references so the browser cannot garbage-collect an utterance mid-word
  // (a known Chrome bug that cuts speech off half way).
  const liveUtterances = new Set();

  // Number of lines queued or playing. The counter waits for this to reach 0
  // before saying the next thing, so speech is never cut off.
  let speechBusy = 0;

  function speak(text) {
    if (!synth) return;
    text = String(text);
    const u = new SpeechSynthesisUtterance(text);
    const v = voices.find(v => v.voiceURI === S.voiceURI);
    if (v) { u.voice = v; u.lang = v.lang; }
    u.rate = S.rate; u.pitch = S.pitch; u.volume = S.volume;
    // Browsers sometimes never fire onend; fall back to a generous length-based estimate.
    const estimate = (1200 + text.length * 110) / S.rate;
    let done = false, timer = setTimeout(finish, estimate + 4000);
    function finish() {
      if (done) return;
      done = true; clearTimeout(timer);
      liveUtterances.delete(u);
      speechBusy = Math.max(0, speechBusy - 1);
    }
    u.onstart = () => { clearTimeout(timer); timer = setTimeout(finish, estimate + 1500); };
    u.onend = u.onerror = finish;
    liveUtterances.add(u);
    speechBusy++;
    synth.speak(u);
  }

  function stopSpeech() {
    if (synth) synth.cancel();
    liveUtterances.clear();
    speechBusy = 0;
  }

  let actx;
  function beep(freq = 880, dur = 0.12) {
    if (!S.beep) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const o = actx.createOscillator(), g = actx.createGain();
      o.frequency.value = freq; o.type = 'sine';
      g.gain.setValueAtTime(0.0001, actx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.25 * S.volume, actx.currentTime + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + dur);
      o.connect(g).connect(actx.destination);
      o.start(); o.stop(actx.currentTime + dur + 0.02);
    } catch { /* ignore */ }
  }

  async function requestWake() {
    try { if ('wakeLock' in navigator) wakeLock = await navigator.wakeLock.request('screen'); } catch { /* ignore */ }
  }
  function releaseWake() { try { wakeLock && wakeLock.release(); } catch { /* ignore */ } wakeLock = null; }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && run.running) requestWake();
  });

  /* ---------- UI rendering ---------- */
  const ICON_PLAY = '<svg viewBox="0 0 24 24" width="34" height="34" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>';
  const ICON_PAUSE = '<svg viewBox="0 0 24 24" width="34" height="34" fill="currentColor"><path d="M7 5h4v14H7zm6 0h4v14h-4z"/></svg>';

  function applyTheme() {
    const t = S.theme === 'auto'
      ? (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark')
      : S.theme;
    document.documentElement.dataset.theme = t;
    document.documentElement.style.setProperty('--accent', S.accent);
    $('meta[name="theme-color"]').content = t === 'dark' ? '#0a0f1f' : '#eef2fb';
    // 3D scenes bake colours in when loaded, so rebuild them after a theme change
    if (guide && guide.is3d) { guideSig = ''; renderGuide(current()); }
    if (LP.guide && LP.guide.is3d && LP.view && $('#dlgLib').open) previewLib(libById(LP.view));
  }

  function renderList() {
    const list = $('#exList');
    list.innerHTML = '';
    let total = 0, done = 0;
    state.exercises.forEach((e, i) => {
      const d = doneSets(e.id);
      total += e.sets; done += Math.min(d, e.sets);
      const li = document.createElement('li');
      const finished = d >= e.sets;
      li.innerHTML = `
        <button type="button" class="ex-item ${e.id === current().id ? 'active' : ''} ${finished ? 'done' : ''}" data-id="${e.id}">
          <span class="ex-badge">${finished ? '✓' : i + 1}</span>
          <span class="ex-info"><b></b><span>${e.sets} × ${e.reps}${e.hold ? ` · hold ${e.hold}s` : ''} · ${Math.min(d, e.sets)}/${e.sets} done</span></span>
        </button>`;
      li.querySelector('b').textContent = e.name;
      list.appendChild(li);
    });
    $('#todayText').textContent = `${done} / ${total} sets`;
    $('#todayFill').style.width = total ? `${(done / total) * 100}%` : '0';
  }

  function renderPlayer() {
    const e = current();
    $('#exName').textContent = e.name;
    $('#exMeta').textContent =
      `${e.sets} sets × ${e.reps} reps · up ${e.lift}s${e.hold ? ` · hold ${e.hold}s` : ''}${e.lower ? ` · down ${e.lower}s` : ''} · rest ${e.rest}s`;
    $('#exNotes').textContent = e.notes || '';
    renderGuide(e);
    if (!run.running) {
      showCount(S.countDir === 'down' ? e.reps : 0, e.reps, 0);
      renderSets(0, e.sets);
      setPhase('', 'Ready', 0);
    }
  }

  /* ---------- Animated guide ---------- */
  let guide = null, guideSig = '';

  function renderGuide(e) {
    const lib = libOf(e);
    const box = $('#guide');
    if (!guide) return;
    if (!S.showGuide || !lib) { box.classList.add('hidden'); guide.stop(); guideSig = ''; return; }
    box.classList.remove('hidden');
    $('#focusPill').textContent = `🎯 ${lib.focus}`;
    $('#guideHow').textContent = lib.how;
    $('#guideCaution').textContent = lib.caution ? `⚠ ${lib.caution}` : '';
    const sig = `${e.id}|${lib.anim}|${e.lift}|${e.hold}|${e.lower}`;
    if (sig === guideSig) return;
    guideSig = sig;
    const ok = lib.anim && guide.load(lib.anim, { lift: e.lift, hold: e.hold, lower: e.lower });
    guide.setVisible(!!ok);
    if (ok) guide.start(); else guide.stop();
  }

  function makeGuides() {
    if (guide) guide.dispose();
    if (LP.guide) LP.guide.dispose();
    guide = createGuide($('#guideSvg'), () => run.paused, S.guide3d);
    LP.guide = createGuide($('#libSvg'), undefined, S.guide3d);
    guideSig = '';
  }

  function renderSets(currentSet, total) {
    const e = current();
    const d = run.running ? currentSet - 1 : Math.min(doneSets(e.id), total);
    $('#setDots').innerHTML = Array.from({ length: total }, (_, i) => {
      const cls = i < d ? 'done' : (run.running && i === currentSet - 1 ? 'current' : '');
      return `<span class="${cls}">Set ${i + 1}</span>`;
    }).join('');
  }

  function showCount(n, reps, done) {
    const el = $('#count');
    el.textContent = n;
    el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
    $('#countOf').textContent = `of ${reps} reps`;
    $('#ringBar').style.strokeDashoffset = CIRC * (1 - (reps ? done / reps : 0));
  }

  function showSeconds(n) {
    const el = $('#count');
    el.textContent = n;
    el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
    $('#countOf').textContent = 'seconds';
  }

  function setPhase(cls, label, ms) {
    run.label = label;
    $('#phaseLabel').textContent = run.paused ? 'Paused' : label;
    if (guide) guide.setPhase(cls, ms);
    const f = $('#phaseFill');
    f.className = '';
    void f.offsetWidth;
    if (cls) {
      f.style.setProperty('--d', `${ms}ms`);
      f.className = cls;
    }
  }

  function setRunUI() {
    const p = $('#player');
    p.classList.toggle('running', run.running);
    p.classList.toggle('paused', run.paused);
    $('#mainIcon').innerHTML = run.running && !run.paused ? ICON_PAUSE : ICON_PLAY;
    $('#btnMain').setAttribute('aria-label', run.running && !run.paused ? 'Pause' : 'Start');
    $('#mainLabel').textContent = !run.running ? 'Press Start or hit Space'
      : run.paused ? 'Paused – press play to continue' : 'Press pause or say “pause”';
    $('#btnStop').disabled = !run.running;
    $('#btnSkip').disabled = !run.running;
  }

  function select(id) {
    state.selectedId = id;
    save();
    renderList();
    renderPlayer();
  }

  /* ---------- Timing engine ---------- */
  // Waits `ms`, honouring pause, stop and skip. Returns true if skipped early.
  async function wait(ms, token, skippable = false) {
    let left = ms, last = performance.now();
    run.skippable = skippable;
    run.skipWait = false;
    while (left > 0) {
      await new Promise(r => setTimeout(r, 40));
      if (token !== run.token) throw CANCEL;
      if (run.skipEx) throw SKIPEX;
      if (skippable && run.skipWait) { run.skipWait = false; run.skippable = false; return true; }
      const now = performance.now();
      if (!run.paused) left -= now - last;
      last = now;
    }
    run.skippable = false;
    return false;
  }

  // Waits until everything already spoken has finished. Returns the time waited (ms).
  async function speechIdle(token) {
    let waited = 0;
    while (speechBusy > 0 && waited < 20000) { await wait(50, token); waited += 50; }
    return waited;
  }

  async function sayAfter(text, token) {
    const waited = await speechIdle(token);
    speak(text);
    return waited;
  }

  async function phase(cls, label, secs, token, cue) {
    const ms = secs * 1000;
    setPhase(cls, label, ms);
    const waited = cue && secs >= 1 ? await sayAfter(cue, token) : 0;
    await wait(Math.max(0, ms - waited), token);
  }

  // Let the current spoken line finish (e.g. the focus tip) before the countdown starts.
  async function waitSpeech(token) {
    let waited = 0;
    while (speechBusy > 0 && waited < 25000) {
      if (await wait(100, token, true)) { stopSpeech(); break; }
      waited += 100;
    }
  }

  const spokenName = e => e.name.replace(/\s*\(.*?\)/g, '').replace(/\s[–-]\s/g, ', ').replace(/\s+/g, ' ').trim();

  async function countdownBlock(secs, token, label, cls, spokenIntro) {
    if (secs <= 0) return;
    setPhase(cls, label, secs * 1000);
    if (spokenIntro) speak(spokenIntro);
    for (let n = secs; n >= 1; n--) {
      showSeconds(n);
      if (n <= 3) { beep(700 + (3 - n) * 100, 0.1); speak(n); }
      if (await wait(1000, token, true)) break;
    }
    beep(1200, 0.2);
  }

  async function runExercise(e, token) {
    try {
      const lib = libOf(e);
      const coachOn = S.coachEvery > 0 && lib && lib.coach.length > 0;
      let coachIdx = 0;
      setPhase('ready', 'Get in position', 0);
      speak(`Get ready. ${spokenName(e)}.${coachOn ? ' ' + lib.intro : ''}`);
      await waitSpeech(token);
      await countdownBlock(S.countdown, token, 'Get ready', 'ready');
      for (let set = 1; set <= e.sets; set++) {
        renderSets(set, e.sets);
        for (let rep = 1; rep <= e.reps; rep++) {
          const n = S.countDir === 'down' ? e.reps - rep + 1 : rep;
          let text = String(n);
          if (S.encourage && e.reps >= 6) {
            if (rep === e.reps) text += '. Last one';
            else if (rep === Math.ceil(e.reps / 2)) text += '. Halfway';
          }
          await speechIdle(token);
          showCount(n, e.reps, rep);
          speak(text);

          // A short muscle-focus line, spoken during the first phase that is long enough
          let coach = '', target = '';
          if (coachOn && rep % S.coachEvery === 0 && e.lift + e.hold + e.lower >= 4) {
            target = [['hold', e.hold], ['lift', e.lift], ['lower', e.lower]].find(([, s]) => s >= 2)?.[0] || '';
            if (target) coach = lib.coach[coachIdx++ % lib.coach.length];
          }
          const cue = (name, word) => [S.cues ? word : '', target === name ? coach : ''].filter(Boolean).join('. ');

          await phase('lift', 'Up', e.lift, token, cue('lift', ''));
          if (e.hold > 0) await phase('hold', 'Hold', e.hold, token, cue('hold', 'hold'));
          if (e.lower > 0) await phase('lower', 'Down', e.lower, token, cue('lower', 'down'));
        }

        state.log[todayKey()] = state.log[todayKey()] || {};
        state.log[todayKey()][e.id] = (state.log[todayKey()][e.id] || 0) + 1;
        save();
        renderList();
        beep(1000, 0.25);

        if (set < e.sets) {
          await countdownBlock(e.rest, token, 'Rest', 'rest',
            `Set ${set} complete. Rest for ${e.rest} seconds.`);
          if (e.rest <= 0) await wait(400, token);
          speak(`Set ${set + 1}`);
          await wait(1500, token);
        } else {
          renderSets(e.sets + 1, e.sets);
        }
      }
      speak(`${spokenName(e)} complete. Well done.`);
      setPhase('', 'Complete', 0);
      await wait(2200, token);
    } catch (err) {
      if (err === SKIPEX) { run.skipEx = false; stopSpeech(); return; }
      throw err;
    }
  }

  async function start() {
    if (run.running) { if (run.paused) resume(); return; }
    run.running = true; run.paused = false; run.skipEx = false; run.skipWait = false;
    const token = ++run.token;
    setRunUI();
    requestWake();
    beep(600, 0.01); // unlock audio on user gesture
    try {
      let i = idxOf(current().id);
      for (;;) {
        const e = state.exercises[i];
        if (e.id !== state.selectedId) select(e.id);
        await runExercise(e, token);
        i++;
        if (!S.autoAdvance || i >= state.exercises.length) break;
        const nx = state.exercises[i];
        select(nx.id);
        setPhase('', 'Up next', 0);
        speak(`Moving on to ${spokenName(nx)}`);
        await wait(3500, token);
      }
      if (S.autoAdvance) { speak('Session complete. Great work.'); toast('Session complete 🎉'); }
    } catch (err) {
      if (err !== CANCEL) console.error(err);
    } finally {
      if (token === run.token) finish();
    }
  }

  function finish() {
    run.running = false; run.paused = false; run.token++;
    releaseWake();
    setRunUI();
    renderList();
    renderPlayer();
  }

  function pause() {
    if (!run.running || run.paused) return;
    run.paused = true;
    stopSpeech();
    $('#phaseLabel').textContent = 'Paused';
    setRunUI();
  }

  function resume() {
    if (!run.running || !run.paused) return;
    run.paused = false;
    $('#phaseLabel').textContent = run.label;
    setRunUI();
  }

  function stop() {
    if (!run.running) return;
    run.token++;
    stopSpeech();
    finish();
  }

  function skip() {
    if (!run.running) return;
    if (run.paused) resume();
    stopSpeech();
    if (run.skippable) run.skipWait = true; else run.skipEx = true;
  }

  /* ---------- Voice commands ---------- */
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let rec = null;

  function handleCommand(t) {
    t = t.toLowerCase();
    if (/\b(pause|hold on|wait)\b/.test(t)) { pause(); toast('Paused'); }
    else if (/\b(resume|continue|go on)\b/.test(t)) { resume(); }
    else if (/\b(stop|reset|cancel)\b/.test(t)) { stop(); toast('Stopped'); }
    else if (/\b(skip)\b/.test(t)) { skip(); }
    else if (/\b(start|begin)\b/.test(t) && !run.running) { start(); }
  }

  function updateVoiceChip() {
    const b = $('#btnVoiceCmd');
    b.classList.toggle('on', S.voiceCmd);
    $('#voiceCmdLabel').textContent = S.voiceCmd ? 'Listening…' : 'Voice commands off';
  }

  function startRecognition() {
    if (!SR) return;
    rec = new SR();
    rec.continuous = true; rec.interimResults = false; rec.lang = 'en-US';
    rec.onresult = ev => {
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        if (ev.results[i].isFinal) handleCommand(ev.results[i][0].transcript);
      }
    };
    rec.onerror = ev => {
      if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
        S.voiceCmd = false; save(); updateVoiceChip(); toast('Microphone permission denied');
      }
    };
    rec.onend = () => { if (S.voiceCmd) { try { rec.start(); } catch { /* already started */ } } };
    try { rec.start(); } catch { /* ignore */ }
  }
  function stopRecognition() { if (rec) { const r = rec; rec = null; r.onend = null; try { r.stop(); } catch { /* ignore */ } } }

  function toggleVoiceCmd() {
    if (!SR) return toast('Voice commands need Chrome or Edge');
    S.voiceCmd = !S.voiceCmd;
    save(); updateVoiceChip();
    if (S.voiceCmd) { startRecognition(); toast('Say: pause · resume · skip · stop'); } else stopRecognition();
  }

  /* ---------- Settings dialog ---------- */
  function syncSettingsUI() {
    $$('[data-set]').forEach(el => {
      const k = el.dataset.set;
      if (el.type === 'checkbox') el.checked = !!S[k]; else el.value = S[k];
    });
    $$('[data-out]').forEach(o => {
      const k = o.dataset.out;
      o.textContent = k === 'volume' ? `${Math.round(S[k] * 100)}%` : `${(+S[k]).toFixed(2).replace(/0$/, '')}×`;
      if (k === 'pitch') o.textContent = (+S[k]).toFixed(2).replace(/0$/, '');
    });
    $$('.swatch').forEach(s => s.classList.toggle('sel', s.dataset.color.toLowerCase() === S.accent.toLowerCase()));
    $('#autoAdvance').checked = S.autoAdvance;
  }

  function buildSwatches() {
    const box = $('#swatches');
    box.innerHTML = ACCENTS.map(c =>
      `<button type="button" class="swatch" data-color="${c}" style="background:${c}" aria-label="Accent ${c}"></button>`).join('') +
      '<input type="color" id="customAccent" aria-label="Custom colour" />';
    $('#customAccent').value = S.accent;
    box.addEventListener('click', e => {
      const b = e.target.closest('.swatch');
      if (!b) return;
      S.accent = b.dataset.color; $('#customAccent').value = S.accent;
      save(); applyTheme(); syncSettingsUI();
    });
    $('#customAccent').addEventListener('input', e => {
      S.accent = e.target.value; save(); applyTheme(); syncSettingsUI();
    });
  }

  function bindSettings() {
    $$('[data-set]').forEach(el => {
      el.addEventListener('input', () => {
        const k = el.dataset.set;
        if (el.type === 'checkbox') S[k] = el.checked;
        else if (el.type === 'range') S[k] = +el.value;
        else if (el.type === 'number') S[k] = clamp(+el.value || 0, +el.min || 0, +el.max || 999);
        else S[k] = k === 'coachEvery' ? +el.value : el.value;
        save();
        if (k === 'theme') applyTheme();
        if (k === 'guide3d') makeGuides();
        if (k === 'countDir' || k === 'showGuide' || k === 'guide3d') { guideSig = ''; renderPlayer(); }
        syncSettingsUI();
      });
    });
    $('#autoAdvance').addEventListener('change', e => { S.autoAdvance = e.target.checked; save(); });
    const vs = $('#voiceSearch');
    vs.addEventListener('input', e => { voiceQuery = e.target.value; renderVoices(); });
    // Enter would submit the dialog form and close Settings; keep it in the search box
    vs.addEventListener('keydown', e => { if (e.key === 'Enter') e.preventDefault(); });
    $('#btnTestVoice').addEventListener('click', () => speak('One. Two. Three. Halfway there.'));
    $('#btnClearToday').addEventListener('click', () => {
      delete state.log[todayKey()]; save(); renderList(); renderPlayer(); toast("Today's progress cleared");
    });
    $('#btnResetAll').addEventListener('click', () => {
      if (!confirm('Replace your exercises with the defaults? Your settings stay.')) return;
      if (run.running) stop();
      state.exercises = defaultExercises(); state.selectedId = state.exercises[0].id; state.log = {};
      save(); renderList(); renderPlayer(); toast('Defaults restored');
    });
    buildSwatches();
    syncSettingsUI();
  }

  /* ---------- Exercise editor ---------- */
  let editingId = null;

  function openEditor(id) {
    editingId = id;
    const e = id ? state.exercises.find(x => x.id === id) : ex('', 10, 3, 2, 0, 2, 30);
    $('#exDlgTitle').textContent = id ? 'Edit exercise' : 'New exercise';
    $('#fName').value = e.name; $('#fReps').value = e.reps; $('#fSets').value = e.sets;
    $('#fLift').value = e.lift; $('#fHold').value = e.hold; $('#fLower').value = e.lower;
    $('#fRest').value = e.rest; $('#fNotes').value = e.notes || '';
    $('#btnDelete').style.display = id && state.exercises.length > 1 ? '' : 'none';
    $('#dlgEx').showModal();
  }

  function saveEditor() {
    const n = (sel, lo, hi) => clamp(+$(sel).value || 0, lo, hi);
    const data = {
      name: $('#fName').value.trim() || 'Exercise',
      reps: Math.round(n('#fReps', 1, 200)), sets: Math.round(n('#fSets', 1, 20)),
      lift: n('#fLift', 0.5, 30), hold: n('#fHold', 0, 60), lower: n('#fLower', 0, 30),
      rest: n('#fRest', 0, 600), notes: $('#fNotes').value.trim(),
    };
    if (editingId) Object.assign(state.exercises.find(x => x.id === editingId), data);
    else { const e = { id: uid(), ...data }; state.exercises.push(e); state.selectedId = e.id; }
    save(); renderList(); renderPlayer();
  }

  /* ---------- Exercise library picker ---------- */
  const LP = { cat: 'all', stage: 'all', q: '', picked: new Set(), view: null, guide: null };
  const catName = id => (LIB_CATS.find(c => c.id === id) || {}).name || '';
  const stageName = id => (LIB_STAGES.find(c => c.id === id) || {}).name || '';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function libVisible() {
    const q = LP.q.trim().toLowerCase();
    return LIB.filter(l =>
      (LP.cat === 'all' || l.cat === LP.cat) && (LP.stage === 'all' || l.stage === LP.stage) &&
      (!q || [l.name, l.focus, catName(l.cat), ...l.alias].join(' ').toLowerCase().includes(q)));
  }

  function renderLibChips() {
    const chip = (kind, id, name) => `<button type="button" class="chip-btn ${LP[kind] === id ? 'on' : ''}" data-kind="${kind}" data-id="${id}">${name}</button>`;
    $('#libCats').innerHTML = chip('cat', 'all', 'All') + LIB_CATS.map(c => chip('cat', c.id, c.name)).join('');
    $('#libStages').innerHTML = chip('stage', 'all', 'Any stage') + LIB_STAGES.map(c => chip('stage', c.id, c.name)).join('');
  }

  function renderLibList() {
    const items = libVisible();
    const inPlan = id => state.exercises.some(e => e.libId === id);
    $('#libList').innerHTML = items.length ? items.map(l => `
      <li class="lib-item ${LP.view === l.id ? 'view' : ''} ${inPlan(l.id) ? 'in-plan' : ''}" data-id="${l.id}">
        <input type="checkbox" tabindex="-1" ${LP.picked.has(l.id) ? 'checked' : ''} />
        <div><b>${esc(l.name)}</b><small>${esc(l.focus)}</small></div>
        <span class="tag">${inPlan(l.id) ? 'In plan' : stageName(l.stage).split(' ')[0]}</span>
      </li>`).join('') : '<li class="lib-empty">No exercises match. Try another word or add a custom exercise.</li>';
    $('#btnLibAdd').textContent = LP.picked.size ? `Add ${LP.picked.size} selected` : 'Add selected';
    $('#btnLibAdd').disabled = !LP.picked.size;
  }

  function previewLib(l) {
    LP.view = l.id;
    $('#libName').textContent = l.name;
    $('#libFocus').textContent = `🎯 ${l.focus}`;
    $('#libHow').textContent = `${l.how}  Suggested: ${l.d[1]} × ${l.d[0]}${l.d[3] ? `, hold ${l.d[3]}s` : ''}.`;
    $('#libCaution').textContent = l.caution ? `⚠ ${l.caution}` : '';
    const ok = l.anim && LP.guide.load(l.anim, { lift: l.d[2], hold: l.d[3], lower: l.d[4] });
    LP.guide.setVisible(!!ok);
    if (ok) LP.guide.start(); else LP.guide.stop();
  }

  function openLibrary() {
    LP.picked.clear(); LP.q = ''; $('#libSearch').value = '';
    renderLibChips(); renderLibList();
    $('#dlgLib').showModal();
    const first = libVisible()[0];
    if (first) previewLib(first);
    renderLibList();
  }

  function addPicked() {
    const added = LIB.filter(l => LP.picked.has(l.id)).map(l => fromLib(l));
    if (!added.length) return;
    state.exercises.push(...added);
    state.selectedId = added[0].id;
    save(); renderList(); renderPlayer();
    $('#dlgLib').close();
    toast(`${added.length} exercise${added.length > 1 ? 's' : ''} added to your plan`);
  }

  function bindLibrary() {
    const dlg = $('#dlgLib');
    dlg.addEventListener('close', () => LP.guide.stop());
    $('#btnLibClose').addEventListener('click', () => dlg.close());
    $('#libSearch').addEventListener('input', e => {
      LP.q = e.target.value; renderLibList();
      const first = libVisible()[0]; if (first) { previewLib(first); renderLibList(); }
    });
    const chips = e => {
      const b = e.target.closest('.chip-btn'); if (!b) return;
      LP[b.dataset.kind] = b.dataset.id; renderLibChips(); renderLibList();
    };
    $('#libCats').addEventListener('click', chips);
    $('#libStages').addEventListener('click', chips);
    $('#libList').addEventListener('click', e => {
      const li = e.target.closest('.lib-item'); if (!li) return;
      const id = li.dataset.id;
      if (LP.picked.has(id)) LP.picked.delete(id); else LP.picked.add(id);
      previewLib(libById(id)); renderLibList();
    });
    $('#btnLibAdd').addEventListener('click', addPicked);
    $('#btnLibCustom').addEventListener('click', () => { dlg.close(); openEditor(null); });
  }

  /* ---------- Wire up ---------- */
  function init() {
    if (!state.selectedId || idxOf(state.selectedId) < 0) state.selectedId = state.exercises[0].id;
    applyTheme();
    $('#ringBar').style.strokeDasharray = CIRC;
    $('#ringBar').style.strokeDashoffset = CIRC;

    if (!synth) toast('Speech is not supported in this browser');
    else { loadVoices(); synth.onvoiceschanged = loadVoices; }

    makeGuides();
    bindLibrary();
    bindSettings();
    updateVoiceChip();
    if (!SR) { $('#btnVoiceCmd').title = 'Voice commands need Chrome or Edge'; }
    else if (S.voiceCmd) startRecognition();

    renderList(); renderPlayer(); setRunUI();

    $('#exList').addEventListener('click', e => {
      const b = e.target.closest('.ex-item');
      if (!b) return;
      if (run.running) return toast('Stop the current exercise first');
      select(b.dataset.id);
    });
    $('#btnMain').addEventListener('click', () => {
      if (!run.running) start(); else if (run.paused) resume(); else pause();
    });
    $('#btnStop').addEventListener('click', stop);
    $('#btnSkip').addEventListener('click', skip);
    $('#btnVoiceCmd').addEventListener('click', toggleVoiceCmd);
    $('#btnSettings').addEventListener('click', () => { syncSettingsUI(); $('#dlgSettings').showModal(); });
    $('#btnAdd').addEventListener('click', () => { if (run.running) return toast('Stop the current exercise first'); openLibrary(); });
    $('#btnEdit').addEventListener('click', () => { if (run.running) return toast('Stop the current exercise first'); openEditor(current().id); });

    $('#exForm').addEventListener('submit', e => {
      if (e.submitter && e.submitter.value === 'save') saveEditor();
    });
    $('#btnDelete').addEventListener('click', () => {
      if (!confirm('Delete this exercise?')) return;
      state.exercises = state.exercises.filter(x => x.id !== editingId);
      state.selectedId = state.exercises[0].id;
      save(); renderList(); renderPlayer();
      $('#dlgEx').close();
    });
    $$('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d) d.close(); }));

    document.addEventListener('keydown', e => {
      if (e.code !== 'Space' || /INPUT|TEXTAREA|SELECT|BUTTON/.test(e.target.tagName) || document.querySelector('dialog[open]')) return;
      e.preventDefault();
      $('#btnMain').click();
    });
    matchMedia('(prefers-color-scheme: light)').addEventListener('change', () => S.theme === 'auto' && applyTheme());
  }

  init();
})();
