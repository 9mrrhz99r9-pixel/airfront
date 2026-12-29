'use strict';

// 合成音SE（WebAudio）。音量は設定のSE音量に従う。
let seAudioContext = null;
let seLastPlayed = {};

function playSe(name) {
  const volume = (typeof gameSettings !== 'undefined'
    ? gameSettings.seVolume : 100) / 100;
  if (volume <= 0) return;
  const now = performance.now();
  const throttle = name === 'shoot' ? 90 : 40;
  if (seLastPlayed[name] && now - seLastPlayed[name] < throttle) return;
  seLastPlayed[name] = now;
  try {
    if (!seAudioContext) {
      seAudioContext = new (window.AudioContext ||
        window.webkitAudioContext)();
    }
    if (seAudioContext.state === 'suspended') {
      seAudioContext.resume();
    }
    const ctx = seAudioContext;
    const t = ctx.currentTime;
    const gain = ctx.createGain();
    gain.connect(ctx.destination);

    function tone(type, from, to, dur, vol) {
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(from, t);
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(1, to), t + dur);
      gain.gain.setValueAtTime(vol * volume, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain);
      osc.start(t);
      osc.stop(t + dur);
    }
    function noise(dur, vol, freq) {
      const len = Math.floor(ctx.sampleRate * dur);
      const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      }
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = freq;
      gain.gain.setValueAtTime(vol * volume, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      src.connect(filter);
      filter.connect(gain);
      src.start(t);
    }

    if (name === 'shoot') tone('square', 880, 440, 0.08, 0.05);
    else if (name === 'hit') tone('triangle', 300, 150, 0.06, 0.08);
    else if (name === 'explosion') noise(0.35, 0.25, 800);
    else if (name === 'damage') {
      tone('sawtooth', 220, 55, 0.25, 0.18);
      noise(0.2, 0.12, 1200);
    } else if (name === 'defeat') {
      noise(0.8, 0.3, 500);
      tone('sawtooth', 160, 40, 0.8, 0.15);
    }
  } catch (error) {
    // 音が出せない環境では無視
  }
}
