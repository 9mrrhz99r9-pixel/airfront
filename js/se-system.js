'use strict';

// 合成音SE（WebAudio）。音量は設定のSE音量に従う。
let seAudioContext = null;
let seLastPlayed = {};

function playSe(name) {
  const volume = (typeof gameSettings !== 'undefined'
    ? gameSettings.seVolume : 100) / 100 * 2.2;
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
    // 軽いエコーで厚みを出す
    const delay = ctx.createDelay();
    delay.delayTime.value = 0.09;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.25;
    const wet = ctx.createGain();
    wet.gain.value = 0.18;
    gain.connect(delay);
    delay.connect(feedback);
    feedback.connect(delay);
    delay.connect(wet);
    wet.connect(ctx.destination);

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

    if (name === 'shoot') {
      tone('square', 990, 520, 0.07, 0.04);
      tone('sine', 1980, 1040, 0.05, 0.02);
    } else if (name === 'hit') {
      tone('triangle', 340, 170, 0.06, 0.07);
      noise(0.04, 0.05, 3000);
    } else if (name === 'kill') {
      noise(0.18, 0.16, 1600);
      tone('triangle', 520, 130, 0.16, 0.1);
    } else if (name === 'explosion') {
      noise(0.45, 0.3, 700);
      tone('sine', 120, 40, 0.4, 0.22);
    } else if (name === 'damage') {
      tone('sawtooth', 240, 55, 0.28, 0.18);
      noise(0.22, 0.14, 1200);
    } else if (name === 'defeat') {
      noise(1.0, 0.32, 500);
      tone('sawtooth', 180, 36, 1.0, 0.16);
      tone('sine', 90, 30, 1.0, 0.2);
    } else if (name === 'clear') {
      [523, 659, 784, 1047].forEach((f, i) => {
        setTimeout(() => tone('triangle', f, f, 0.22, 0.1), i * 110);
      });
    } else if (name === 'click') {
      tone('sine', 1200, 900, 0.05, 0.06);
    }
  } catch (error) {
    // 音が出せない環境では無視
  }
}


// 合成BGMループ（戦闘用）。開始はユーザー操作後。
let bgmTimer = null;
let bgmGain = null;
let bgmStep = 0;

function bgmVolumeLevel() {
  return (typeof gameSettings !== 'undefined'
    ? gameSettings.bgmVolume : 70) / 100 * 1.1;
}
function updateBgmVolume() {
  if (bgmGain && seAudioContext) {
    bgmGain.gain.setValueAtTime(
      bgmVolumeLevel(), seAudioContext.currentTime);
  }
}
let bgmMode = 'normal';
function startBgm(mode) {
  const nextMode = mode || 'normal';
  if (bgmTimer && bgmMode === nextMode) return;
  stopBgm();
  bgmMode = nextMode;
  bgmStep = 0;
  try {
    if (!seAudioContext) {
      seAudioContext = new (window.AudioContext ||
        window.webkitAudioContext)();
    }
    if (seAudioContext.state === 'suspended') {
      seAudioContext.resume();
    }
    const ctx = seAudioContext;
    if (!bgmGain) {
      bgmGain = ctx.createGain();
      bgmGain.connect(ctx.destination);
    }
    updateBgmVolume();
    const lastBoss = bgmMode === 'lastBoss';
    // 通常: Am-F-C-G / ラスボス: Dm-Bb-Gm-A
    const progB = [
      [73.4, 146.8, 174.6, 220],
      [98, 196, 246.9, 293.7],
      [130.8, 261.6, 329.6, 392],
      [110, 220, 261.6, 329.6]
    ];
    const chords = lastBoss ? [
      [73.4, 146.8, 174.6, 220],
      [58.3, 116.5, 146.8, 174.6],
      [49, 98, 116.5, 146.8],
      [55, 110, 138.6, 164.8]
    ] : [
      [110, 220, 261.6, 329.6],
      [87.3, 174.6, 220, 261.6],
      [130.8, 261.6, 329.6, 392],
      [98, 196, 246.9, 293.7]
    ];
    const stepDur = 60 / (lastBoss ? 160 : 140) / 2;
    function scheduleStep() {
      const t = ctx.currentTime + 0.05;
      const bar8 = Math.floor(bgmStep / 8) % 8;
      const section = Math.floor(bar8 / 4);
      const chord = (!lastBoss && section === 1)
        ? progB[bar8 % 4] : chords[bar8 % 4];
      function note(freq, type, dur, vol, dist) {
        const osc = ctx.createOscillator();
        osc.type = type;
        osc.frequency.value = freq;
        const g = ctx.createGain();
        g.gain.setValueAtTime(vol, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + dur);
        if (dist) {
          const shaper = ctx.createWaveShaper();
          const curve = new Float32Array(256);
          for (let i = 0; i < 256; i++) {
            curve[i] = Math.tanh((i / 128 - 1) * 3);
          }
          shaper.curve = curve;
          osc.connect(shaper);
          shaper.connect(g);
        } else {
          osc.connect(g);
        }
        g.connect(bgmGain);
        osc.start(t);
        osc.stop(t + dur);
      }
      if (lastBoss) {
        const progs = [
          [73.4, 58.3, 87.3, 65.4],
          [49, 73.4, 77.8, 55],
          [73.4, 58.3, 87.3, 65.4]
        ];
        const bar12 = Math.floor(bgmStep / 8) % 12;
        const sec = Math.floor(bar12 / 4);
        const root = progs[sec][bar12 % 4];
        const oct = sec < 2 ? 2 : 4;
        const pat = sec !== 1
          ? [1, 1, 1.5, 1, 1, 1, 1.335, 1.5]
          : [1, 1, 1, 1.189, 1, 1, 1.5, 1.335];
        const r = root * pat[bgmStep % 8];
        note(r * oct, 'sawtooth', stepDur * 0.95, 0.15, true);
        note(r * oct * 1.5, 'sawtooth', stepDur * 0.95, 0.09, true);
        note(r * oct * 2, 'sawtooth', stepDur * 0.95, 0.07, true);
        if (sec >= 1 && bgmStep % 2 === 0) {
          const lead = [587.3, 523.3, 466.2, 440,
            698.5, 880, 1046.5, 880];
          note(lead[Math.floor(bgmStep / 2) % 8],
            'square', stepDur * 1.9, 0.08, true);
        }
        if (bgmStep % 2 === 0) note(130, 'sine', 0.1, 0.42);
      } else {
        const progsN = [
          [[110,220,261.6,329.6],[87.3,174.6,220,261.6],
           [130.8,261.6,329.6,392],[98,196,246.9,293.7]],
          [[73.4,146.8,174.6,220],[98,196,246.9,293.7],
           [130.8,261.6,329.6,392],[110,220,261.6,329.6]],
          [[87.3,174.6,220,261.6],[98,196,246.9,293.7],
           [82.4,164.8,196,246.9],[110,220,261.6,329.6]],
          [[110,220,261.6,329.6],[87.3,174.6,220,261.6],
           [130.8,261.6,329.6,392],[98,196,246.9,293.7]],
          [[73.4,146.8,174.6,220],[82.4,164.8,196,246.9],
           [87.3,174.6,220,261.6],[98,196,246.9,293.7]],
          [[110,220,261.6,329.6],[130.8,261.6,329.6,392],
           [87.3,174.6,220,261.6],[98,196,246.9,293.7]]
        ];
        const bar24 = Math.floor(bgmStep / 8) % 24;
        const secN = Math.floor(bar24 / 4);
        const chN = progsN[secN][bar24 % 4];
        const arps = [
          [1,2,3,2,1,2,3,2],[3,2,1,2,3,2,1,2],
          [1,3,2,3,1,3,2,3],[3,3,2,1,2,3,2,1],
          [2,1,3,1,2,3,1,2],[1,2,3,3,2,1,2,3]
        ];
        if (secN !== 4) {
          note(chN[arps[secN][bgmStep % 8]] * 2,
            'triangle', stepDur * 1.8, 0.11);
        } else if (bgmStep % 4 === 0) {
          note(chN[1] * 2, 'triangle', stepDur * 4, 0.1);
        }
        if (secN >= 1 && secN !== 4 && bgmStep % 2 === 0) {
          note(chN[3] * 4, 'square', stepDur * 1.5, 0.045);
        }
        if ((secN === 3 || secN === 5) && bgmStep % 2 === 0) {
          const leadN = secN === 3
            ? [880,783.99,659.25,587.33,880,1046.5,880,659.25]
            : [659.25,880,1046.5,880,783.99,659.25,587.33,659.25];
          note(leadN[Math.floor(bgmStep / 2) % 8],
            'triangle', stepDur * 1.9, 0.07);
        }
        if (bgmStep % 2 === 0) {
          note(chN[0], 'sine', stepDur * 3.5, 0.2);
        }
        if (bgmStep % 8 === 0) {
          chN.slice(1).forEach(f =>
            note(f, 'sine', stepDur * 8, 0.045));
        }
        if (secN >= 2 && secN !== 4 && bgmStep % 4 === 0) {
          note(120, 'sine', 0.1, 0.3);
        }
      }
      bgmStep++;
    }
    scheduleStep();
    bgmTimer = setInterval(scheduleStep, stepDur * 1000);
  } catch (error) {
    // 音が出せない環境では無視
  }
}
function stopBgm() {
  if (bgmTimer) {
    clearInterval(bgmTimer);
    bgmTimer = null;
  }
}
