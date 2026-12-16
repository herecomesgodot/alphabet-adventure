// Speaking: plays the parent's recording for a clip if there is one,
// otherwise the device voice. Letter parts are spoken on their own so the
// device voice reads "A" as the letter, not the word "a".
(function (root) {
  'use strict';
  const AA = root.AA;

  let audioCtx = null;
  let retry = null;
  let childName = '';
  let token = 0;
  let current = null;
  const buffers = new Map();
  const mutedListeners = [];
  const api = { recorded: new Set() };

  function notifyMuted(isMuted) {
    for (const cb of mutedListeners) cb(isMuted);
  }

  // Recheck on every prompt because the voice list can appear late.
  function chooseVoice() {
    let all;
    try { all = speechSynthesis.getVoices(); } catch { return null; }
    if (!all.length) return null;
    const en = all.filter((v) => /^en[-_]/i.test(v.lang));
    const us = en.filter((v) => /US/i.test(v.lang));
    const preferred = ['Samantha', 'Google US English', 'Microsoft Aria', 'Microsoft Jenny', 'Karen', 'Moira'];
    for (const name of preferred) {
      const v = en.find((x) => x.name.includes(name));
      if (v) return v;
    }
    return us[0] || en[0] || null;
  }

  let recording = false;

  // On supporting phones, use media volume only after a user starts ABC.
  // Hand the session back to the browser during capture so it can route the mic.
  function setSession(type) {
    try {
      const session = root.navigator?.audioSession;
      if (session && session.type !== type) session.type = type;
    } catch { /* Older browsers may expose a read-only session. */ }
  }

  api.setRecording = function (active) {
    recording = active;
    if (active) {
      api.stop();
      setSession('auto');
    } else wake();
  };

  function wake() {
    if (!recording && !document.hidden) setSession('playback');
    try {
      if (root.speechSynthesis?.paused) speechSynthesis.resume();
    } catch { /* A recording may still be playable. */ }
    try {
      const Ctx = root.AudioContext || root.webkitAudioContext;
      if (Ctx && (!audioCtx || audioCtx.state === 'closed')) audioCtx = new Ctx();
      if (audioCtx && audioCtx.state !== 'running') {
        const ctx = audioCtx;
        ctx.resume().catch(() => {
          if (ctx === audioCtx && ctx.state !== 'running' && !document.hidden) notifyMuted(true);
        });
      }
    } catch { notifyMuted(true); }
  }

  api.unlock = function (audible = false) {
    wake();
    if (audible && audioCtx) chime(token);
    // Prime speech from the Play gesture as well as starting Web Audio.
    if (audible && root.speechSynthesis && root.SpeechSynthesisUtterance) {
      try {
        speechSynthesis.speak(new SpeechSynthesisUtterance(' '));
        current = { stop: () => { try { speechSynthesis.cancel(); } catch {} } };
      } catch { /* The first prompt will retry with the selected voice. */ }
    }
    if (audioCtx) {
      const ctx = audioCtx;
      setTimeout(() => {
        if (ctx === audioCtx && !document.hidden && ctx.state !== 'running') notifyMuted(true);
      }, 650);
    }
  };

  api.retry = function () {
    const replay = retry;
    api.unlock(!replay);
    if (replay) return replay();
    if (audioCtx?.state === 'running') notifyMuted(false);
  };

  api.setChildName = (n) => { childName = n || ''; };
  api.onMuted = (cb) => mutedListeners.push(cb);

  api.refreshRecorded = async function () {
    api.recorded = new Set(await AA.storage.listRecordingIds());
    buffers.clear();
    return api.recorded;
  };

  async function bufferFor(id) {
    if (buffers.has(id)) return buffers.get(id);
    const blob = await AA.storage.getRecording(id);
    if (!blob || !audioCtx) return null;
    const buf = await audioCtx.decodeAudioData(await blob.arrayBuffer());
    buffers.set(id, buf);
    return buf;
  }

  function playBuffer(buf, my) {
    return new Promise((resolve) => {
      if (my !== token || !audioCtx || audioCtx.state === 'closed') return resolve(false);
      const src = audioCtx.createBufferSource();
      src.buffer = buf;
      src.connect(audioCtx.destination);
      const finish = (ok) => {
        clearTimeout(timeout);
        src.onended = null;
        if (!ok) { try { src.stop(); } catch { /* already stopped */ } }
        if (current === task) current = null;
        resolve(ok);
      };
      const task = { stop: () => finish(false) };
      const timeout = setTimeout(task.stop, buf.duration * 1000 + 900);
      src.onended = () => finish(true);
      current = task;
      try { src.start(0); } catch { finish(false); }
    });
  }

  function utter(text, voice, my) {
    return new Promise((resolve) => {
      if (my !== token) return resolve('cancelled');
      const synth = root.speechSynthesis;
      let timer, done = false;
      function finish(result) {
        if (done) return;
        done = true;
        clearTimeout(timer);
        if (current === task) current = null;
        resolve(result);
      }
      const task = { stop() {
        finish('cancelled');
        try { synth.cancel(); } catch { /* engine unavailable */ }
      }};
      try {
        const u = new SpeechSynthesisUtterance(text);
        u.lang = voice?.lang || 'en-US';
        if (voice) u.voice = voice;
        u.volume = 1;
        u.rate = 0.85;
        u.pitch = 1.1;
        u.onend = () => finish('ok');
        u.onerror = e => finish(e.error || 'failed');
        current = task;
        // Cancel stalled speech before a later tap can unstick an old prompt.
        timer = setTimeout(() => {
          finish('timeout');
          try { synth.cancel(); } catch { /* engine unavailable */ }
        }, 1800 + text.length * 120);
        if (synth.paused) synth.resume();
        synth.speak(u);
      } catch { finish('failed'); }
    });
  }

  async function speak(text, my) {
    if (my !== token || !text) return true;
    if (!root.speechSynthesis || !root.SpeechSynthesisUtterance) return false;
    const voice = chooseVoice();
    let result = await utter(text, voice, my);
    if (voice && my === token && !['ok','not-allowed','cancelled','timeout'].includes(result)) {
      result = await utter(text, null, my);
    }
    return result === 'ok';
  }

  function chime(my) {
    return new Promise((resolve) => {
      if (!audioCtx || my !== token) return resolve();
      const t = audioCtx.currentTime;
      [660, 880].forEach((f, i) => {
        const o = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t + i * 0.15);
        g.gain.exponentialRampToValueAtTime(0.2, t + i * 0.15 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.15 + 0.3);
        o.connect(g).connect(audioCtx.destination);
        o.start(t + i * 0.15);
        o.stop(t + i * 0.15 + 0.32);
      });
      setTimeout(resolve, 500);
    });
  }

  api.stop = function () {
    token++;
    if (current) current.stop();
    current = null;
    if (retry) notifyMuted(false);
    retry = null;
  };

  // Resume on a return to the app and, when required, in the next real tap.
  function resumeIfNeeded() {
    if (!document.hidden && !recording && audioCtx) wake();
  }
  document.addEventListener('visibilitychange', resumeIfNeeded);
  document.addEventListener('pointerup', resumeIfNeeded, true);
  root.addEventListener('pageshow', resumeIfNeeded);

  function result(my, ok, replay) {
    if (my !== token) return;
    retry = ok ? null : replay;
    notifyMuted(!ok);
    if (!ok && audioCtx?.state === 'running') chime(my);
  }

  api.say = async function (parts) {
    api.stop();
    wake();
    const my = token;
    // Keep recorded sounds and letter names separate. Combining only the
    // ordinary words lets the first phrase start inside a speaker tap.
    const sequence = [];
    for (const p of parts) {
      const text = p.id === 'child-name' ? childName : p.text;
      const recorded = api.recorded.has(p.id);
      const words = !recorded && !/^(name|sound)-/.test(p.id);
      const last = sequence[sequence.length - 1];
      if (words && last?.words && text) last.text += ' ' + text;
      else if (text || recorded) sequence.push({ id:p.id, text, recorded, words });
    }
    let ok = true;
    for (const item of sequence) {
      if (my !== token) return;
      if (item.recorded) {
        try {
          const buf = await bufferFor(item.id);
          if (buf && await playBuffer(buf, my)) continue;
        } catch { /* Try the device voice without changing the saved clip. */ }
      }
      if (!item.text || !await speak(item.text, my)) ok = false;
    }
    result(my, ok, () => api.say(parts));
  };

  api.playBlob = async function (blob) {
    api.stop();
    wake();
    const my = token;
    let ok = false;
    try {
      const buf = await audioCtx.decodeAudioData(await blob.arrayBuffer());
      ok = await playBuffer(buf, my);
    } catch { /* Keep the take available for a retry. */ }
    result(my, ok, () => api.playBlob(blob));
  };

  // A short liquid sound mixed under praise. Leave voice, playback and retry
  // state alone, including when a device has no usable Web Audio context.
  api.bubblePop = function () {
    if (recording || !audioCtx || audioCtx.state !== 'running') return;
    try {
      for (const [delay,hz,level] of [[0,310,.088],[.063,540,.046],[.125,740,.026]]) {
        const at=audioCtx.currentTime+delay;
        const osc=audioCtx.createOscillator();
        const amp=audioCtx.createGain();
        osc.frequency.setValueAtTime(hz,at);
        osc.frequency.exponentialRampToValueAtTime(hz*2.35,at+.072);
        amp.gain.setValueAtTime(.0001,at);
        amp.gain.exponentialRampToValueAtTime(level,at+.009);
        amp.gain.exponentialRampToValueAtTime(.0001,at+.111);
        osc.connect(amp).connect(audioCtx.destination);
        osc.start(at);
        osc.stop(at+.125);
      }
    } catch { /* Optional effects must never block a child's response. */ }
  };

  // Short, low-volume tones share the existing audio session. They do not
  // interrupt spoken letters or change whether a voice prompt needs a retry.
  api.trainSound = function (departure) {
    if (recording || !audioCtx || audioCtx.state !== 'running') return;
    try {
      const tones=departure ? [[0,587,.21],[0,740,.21],[.24,740,.31],[.24,932,.31]] : [[0,660,.09],[.049,880,.108]];
      for(const [delay,hz,length] of tones){
        const t=audioCtx.currentTime+delay;
        const note=audioCtx.createOscillator();
        const gain=audioCtx.createGain();
        note.frequency.setValueAtTime(hz*.96,t);
        note.frequency.exponentialRampToValueAtTime(hz,t+.029);
        gain.gain.setValueAtTime(.0001,t);
        gain.gain.exponentialRampToValueAtTime(departure ? .026 : .039,t+.018);
        gain.gain.exponentialRampToValueAtTime(.0001,t+length);
        note.connect(gain).connect(audioCtx.destination);
        note.start(t);
        note.stop(t+length+.012);
      }
    } catch { /* Letters remain playable even without sound effects. */ }
  };

  api.chime = () => { api.stop(); return chime(++token); };

  AA.voice = api;
})(self);
