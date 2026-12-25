'use strict';
/* Offline WebAudio soundscape, all synthesized: a slow original pentatonic
   gamelan-ish loop (saron-like struck bars + low kempul gong), filtered rain
   noise, wind whoosh, sluice surge, tram bell and task jingle. Starts only
   after the first input; the on-screen MUTE button (or key 0) silences it. */
RL.audio = { ctx: null, master: null, muted: false, step: 0, nextNote: 0, rainGain: null, windGain: null };
RL.PENTATONIC = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];
RL.MELODY = [4, -1, 5, 4, 2, -1, 3, 2, 1, -1, 2, 3, 4, -1, -1, 2,
             4, -1, 5, 7, 5, 4, 3, -1, 2, 3, 1, -1, 0, -1, -1, -1];
RL.startAudio = function () {
  const A = RL.audio;
  if (A.ctx) { if (A.ctx.state === 'suspended') A.ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  A.ctx = new AC();
  A.master = A.ctx.createGain();
  A.master.gain.value = A.muted ? 0 : 0.8;
  A.master.connect(A.ctx.destination);
  const noiseBuffer = A.ctx.createBuffer(1, A.ctx.sampleRate * 2, A.ctx.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  A.noiseBuffer = noiseBuffer;
  const rain = A.ctx.createBufferSource(); rain.buffer = noiseBuffer; rain.loop = true;
  const rainFilter = A.ctx.createBiquadFilter(); rainFilter.type = 'bandpass'; rainFilter.frequency.value = 1600; rainFilter.Q.value = 0.4;
  A.rainGain = A.ctx.createGain(); A.rainGain.gain.value = 0.045;
  rain.connect(rainFilter); rainFilter.connect(A.rainGain); A.rainGain.connect(A.master); rain.start();
  const wind = A.ctx.createBufferSource(); wind.buffer = noiseBuffer; wind.loop = true; wind.playbackRate.value = 0.4;
  const windFilter = A.ctx.createBiquadFilter(); windFilter.type = 'lowpass'; windFilter.frequency.value = 420;
  A.windGain = A.ctx.createGain(); A.windGain.gain.value = 0.03;
  wind.connect(windFilter); windFilter.connect(A.windGain); A.windGain.connect(A.master); wind.start();
  A.nextNote = A.ctx.currentTime + 0.2;
  setInterval(RL.scheduleGamelan, 180);
};
RL.struckBar = function (freq, when, volume, decay) {
  const A = RL.audio; if (!A.ctx) return;
  for (const [mult, gain] of [[1, 1], [2.76, 0.32], [5.4, 0.1]]) {
    const osc = A.ctx.createOscillator(), g = A.ctx.createGain();
    osc.type = 'sine'; osc.frequency.value = freq * mult;
    g.gain.setValueAtTime(volume * gain, when);
    g.gain.exponentialRampToValueAtTime(0.0001, when + decay);
    osc.connect(g); g.connect(A.master); osc.start(when); osc.stop(when + decay + 0.05);
  }
};
RL.scheduleGamelan = function () {
  const A = RL.audio; if (!A.ctx) return;
  if (A.muted) { A.nextNote = A.ctx.currentTime + 0.2; return; }
  while (A.nextNote < A.ctx.currentTime + 0.45) {
    const note = RL.MELODY[A.step % RL.MELODY.length];
    if (note >= 0) RL.struckBar(RL.PENTATONIC[note], A.nextNote, 0.11, 1.5);
    if (A.step % 16 === 0) RL.struckBar(130.81, A.nextNote, 0.16, 3.4);       /* kempul */
    if (A.step % 4 === 2) RL.struckBar(1046.5, A.nextNote, 0.028, 0.5);      /* soft kempyang */
    A.step++; A.nextNote += 0.46;
  }
};
RL.setMuted = function (muted) {
  RL.audio.muted = muted;
  if (RL.audio.master) RL.audio.master.gain.value = muted ? 0 : 0.8;
  const btn = document.getElementById('muteButton');
  if (btn) btn.textContent = muted ? 'SOUND OFF' : 'MUTE';
};
RL.noiseBurst = function (seconds, filterType, fromFreq, toFreq, volume) {
  const A = RL.audio; if (!A.ctx || A.muted) return;
  const src = A.ctx.createBufferSource(); src.buffer = A.noiseBuffer; src.loop = true;
  const filter = A.ctx.createBiquadFilter(); filter.type = filterType;
  const now = A.ctx.currentTime;
  filter.frequency.setValueAtTime(fromFreq, now);
  filter.frequency.exponentialRampToValueAtTime(Math.max(40, toFreq), now + seconds);
  const g = A.ctx.createGain();
  g.gain.setValueAtTime(volume, now);
  g.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
  src.connect(filter); filter.connect(g); g.connect(A.master);
  src.start(now); src.stop(now + seconds + 0.05);
};
RL.audioSurge = function () { RL.noiseBurst(1.6, 'lowpass', 300, 1400, 0.32); };
RL.audioSplash = function () { RL.noiseBurst(0.5, 'bandpass', 900, 420, 0.16); };
RL.audioWhoosh = function () { RL.noiseBurst(1.1, 'bandpass', 320, 980, 0.14); };
RL.audioBell = function () {
  const A = RL.audio; if (!A.ctx || A.muted) return;
  RL.struckBar(1567.98, A.ctx.currentTime, 0.09, 1.1);
  RL.struckBar(1567.98, A.ctx.currentTime + 0.28, 0.07, 1.1);
};
RL.audioJingle = function () {
  const A = RL.audio; if (!A.ctx || A.muted) return;
  [0, 2, 4, 5].forEach((n, i) => RL.struckBar(RL.PENTATONIC[n] * 2, A.ctx.currentTime + i * 0.13, 0.09, 1.2));
};
