'use strict';

// 設定画面（感度・エフェクトはゲーム処理へ接続済み。SEは音源未実装）
const SETTINGS_SAVE_KEY = 'sky_defender_settings_v1';
const DEFAULT_SETTINGS = {
  seVolume: 100,
  bgmVolume: 70,
  sensitivity: 100,
  effects: true
};

function loadSettings() {
  try {
    const saved = JSON.parse(
      localStorage.getItem(SETTINGS_SAVE_KEY)
    );
    return {
      seVolume: Number.isFinite(saved?.seVolume)
        ? Math.min(100, Math.max(0, saved.seVolume))
        : DEFAULT_SETTINGS.seVolume,
      bgmVolume: Number.isFinite(saved?.bgmVolume)
        ? Math.min(100, Math.max(0, saved.bgmVolume))
        : DEFAULT_SETTINGS.bgmVolume,
      sensitivity: Number.isFinite(saved?.sensitivity)
        ? Math.min(200, Math.max(50, saved.sensitivity))
        : DEFAULT_SETTINGS.sensitivity,
      effects: typeof saved?.effects === 'boolean'
        ? saved.effects
        : DEFAULT_SETTINGS.effects
    };
  } catch (error) {
    return { ...DEFAULT_SETTINGS };
  }
}

let gameSettings = loadSettings();

function saveSettings() {
  localStorage.setItem(
    SETTINGS_SAVE_KEY,
    JSON.stringify(gameSettings)
  );
}

const settingsScreen =
  document.getElementById('settingsScreen');
const seVolumeInput =
  document.getElementById('seVolumeInput');
const seVolumeValue =
  document.getElementById('seVolumeValue');
const bgmVolumeInput =
  document.getElementById('bgmVolumeInput');
const bgmVolumeValue =
  document.getElementById('bgmVolumeValue');
const sensitivityInput =
  document.getElementById('sensitivityInput');
const sensitivityValue =
  document.getElementById('sensitivityValue');
const effectsToggleButton =
  document.getElementById('effectsToggleButton');

function renderSettings() {
  seVolumeInput.value = gameSettings.seVolume;
  seVolumeValue.textContent = `${gameSettings.seVolume}%`;
  bgmVolumeInput.value = gameSettings.bgmVolume;
  bgmVolumeValue.textContent = `${gameSettings.bgmVolume}%`;
  sensitivityInput.value = gameSettings.sensitivity;
  sensitivityValue.textContent =
    `${gameSettings.sensitivity}%`;
  effectsToggleButton.textContent =
    gameSettings.effects ? 'ON' : 'OFF';
}

seVolumeInput.addEventListener('input', () => {
  gameSettings.seVolume = Number(seVolumeInput.value);
  seVolumeValue.textContent = `${gameSettings.seVolume}%`;
  saveSettings();
});

bgmVolumeInput.addEventListener('input', () => {
  gameSettings.bgmVolume = Number(bgmVolumeInput.value);
  bgmVolumeValue.textContent = `${gameSettings.bgmVolume}%`;
  saveSettings();
  if (typeof updateBgmVolume === 'function') updateBgmVolume();
});

sensitivityInput.addEventListener('input', () => {
  gameSettings.sensitivity = Number(sensitivityInput.value);
  sensitivityValue.textContent =
    `${gameSettings.sensitivity}%`;
  saveSettings();
});

effectsToggleButton.addEventListener('click', () => {
  gameSettings.effects = !gameSettings.effects;
  renderSettings();
  saveSettings();
});

document.getElementById('settingsResetButton')
  .addEventListener('click', () => {
    gameSettings = { ...DEFAULT_SETTINGS };
    renderSettings();
    saveSettings();
  });

document.getElementById('settingsBackButton')
  .addEventListener('click', () => {
    settingsScreen.classList.add('hidden');
    if (window.settingsReturnToPause) {
      window.settingsReturnToPause = false;
      document.getElementById('pauseMenu')
        .classList.remove('hidden');
    } else {
      document.getElementById('titleScreen')
        .classList.remove('hidden');
    }
  });

renderSettings();
