'use strict';
// プレイヤースキン管理
const unlockedSkinIds = loadUnlockedSkins();
const PLAYER_SKINS = {
  default: {
    name: 'VANGUARD',
    image: './assets/player/player_default.png',
    unlocked: true,
    hint: ''
  },

  stealth: {
    name: 'PHANTOM',
    image: './assets/player/stealth_sheet.PNG',
    unlocked: unlockedSkinIds.includes('stealth'),
    hint: 'SCORE ATTACKで35,000点以上を獲得する'
  },

  experimental: {
    name: 'GENESIS',
    image: './assets/player/04_experimental.PNG',
    unlocked: unlockedSkinIds.includes('experimental'),
    hint: 'SCORE ATTACKで200,000点以上を獲得する'
  },

  organic: {
    name: 'CHIMERA',
    image: './assets/player/05_organic.PNG',
    unlocked: unlockedSkinIds.includes('organic'),
    hint: 'SCORE ATTACKで100,000点以上を獲得する'
  },

  special: {
    name: 'ECLIPSE',
    image: './assets/player/06_special.PNG',
    unlocked: unlockedSkinIds.includes('special'),
    hint: 'SCORE ATTACKで140,000点以上を獲得する'
  },

  saucer: {
    name: 'ORBITER',
    image: './assets/player/07_saucer.PNG',
    unlocked: unlockedSkinIds.includes('saucer'),
    hint: 'SCORE ATTACKで70,000点以上を獲得する'
  },
  
  heavyArmor: {
    name: 'AEGIS',
    image: './assets/player/01_heavy_armor.PNG',
    unlocked: unlockedSkinIds.includes('heavyArmor'),
    hint: 'SCORE ATTACKで20,000点以上を獲得する'
  },

  highMobility: {
    name: 'FALCON',
    image: './assets/player/02_high_mobility.PNG',
    unlocked: unlockedSkinIds.includes('highMobility'),
    hint: 'SCORE ATTACKで10,000点以上を獲得する'
  },

  heavyArmed: {
    name: 'ARSENAL',
    image: './assets/player/03_heavy_armed.PNG',
    unlocked: unlockedSkinIds.includes('heavyArmed'),
    hint: 'SCORE ATTACKで50,000点以上を獲得する'
  }
};

let selectedSkin = 'default';
let previewSkinId = selectedSkin;
const playerImage = new Image();
playerImage.src = PLAYER_SKINS[selectedSkin].image;
const stealthImage = new Image();
stealthImage.src = './assets/player/stealth_sheet.PNG';
function changePlayerSkin(skinId) {
  if (!PLAYER_SKINS[skinId]) return;

  selectedSkin = skinId;
  playerImage.src = PLAYER_SKINS[skinId].image;
}

const skinList = document.getElementById('skinList');
function renderSkinList() {
  skinList.innerHTML = '';

  const previewImage = document.getElementById('skinPreviewImage');
  const previewName = document.getElementById('skinPreviewName');
  const previewHint = document.getElementById('skinPreviewHint');
  const previewStatus =
    document.getElementById('skinPreviewStatus');
  const equipButton =
    document.getElementById('skinEquipButton');

    // プレビュー中の機体
  const skin = PLAYER_SKINS[previewSkinId];

  // 装備状態と装備ボタンの表示
  if (!skin.unlocked) {
    previewStatus.textContent = '未入手';
    equipButton.disabled = true;
    equipButton.textContent = 'EQUIP';
  } else if (previewSkinId === selectedSkin) {
    previewStatus.textContent = '装備中';
    equipButton.disabled = true;
    equipButton.textContent = 'EQUIPPED';
  } else {
    previewStatus.textContent = '未装備';
    equipButton.disabled = false;
    equipButton.textContent = 'EQUIP';
  }

  // プレビュー中の機体を上部に表示
  previewImage.innerHTML = '';

previewImage.innerHTML = '';

if (previewSkinId === 'stealth') {
  const canvas = document.createElement('canvas');
  canvas.width = 238;
  canvas.height = 290;

  const ctxPreview = canvas.getContext('2d');

  if (stealthImage.complete && stealthImage.naturalWidth > 0) {
    ctxPreview.save();
ctxPreview.translate(238, 290);
ctxPreview.rotate(Math.PI);

ctxPreview.drawImage(
  stealthImage,
  48, 26, 238, 290,
  0, 0, 238, 290
);

ctxPreview.restore();
  }

  if (!skin.unlocked) {
    canvas.style.filter = 'brightness(0)';
    previewName.textContent = '？？？';
    previewHint.textContent = skin.hint || '入手条件不明';
  } else {
    previewName.textContent = skin.name;
    previewHint.textContent = '';
  }

  canvas.style.width = 'auto';
  canvas.style.height = '100%';
  canvas.style.maxWidth = '100%';
  canvas.style.objectFit = 'contain';

  previewImage.appendChild(canvas);

} else {
  const img = document.createElement('img');
  img.src = skin.image;
  img.alt = skin.name;
  if (!skin.unlocked) img.style.filter = 'brightness(0)';
  previewName.textContent = skin.unlocked ? skin.name : '？？？';
  previewHint.textContent = skin.unlocked
    ? '' : (skin.hint || '入手条件不明');

  previewImage.appendChild(img);
}

  // 機体一覧を生成
  const SKIN_ORDER = ['default', 'highMobility', 'heavyArmor',
    'stealth', 'heavyArmed', 'saucer', 'organic', 'special',
    'experimental'];
  const entries = Object.entries(PLAYER_SKINS).sort(
    (a, b) => SKIN_ORDER.indexOf(a[0]) - SKIN_ORDER.indexOf(b[0]));
  for (const [id, skin] of entries) {
    const button = document.createElement('button');
    button.type = 'button';

 const visual = document.createElement('div');

if (skin.unlocked) {
  if (id === 'stealth') {
    const canvas = document.createElement('canvas');
    canvas.width = 238;
    canvas.height = 290;

    const ctxIcon = canvas.getContext('2d');

    if (stealthImage.complete && stealthImage.naturalWidth > 0) {
      ctxIcon.save();
      ctxIcon.translate(238, 290);
      ctxIcon.rotate(Math.PI);

      ctxIcon.drawImage(
        stealthImage,
        48, 26, 238, 290,
        0, 0, 238, 290
      );

      ctxIcon.restore();
    }

    canvas.style.width = '84px';
    canvas.style.height = '84px';
    canvas.style.objectFit = 'contain';

    visual.appendChild(canvas);
  } else {
    const img = document.createElement('img');
    img.src = skin.image;
    img.alt = skin.name;
    img.width = 84;
    visual.appendChild(img);
  }
} else {
  visual.textContent = '？';
  visual.style.width = '100%';
  visual.style.height = '84px';
  visual.style.display = 'flex';
  visual.style.alignItems = 'center';
  visual.style.justifyContent = 'center';
  visual.style.fontSize = '36px';
  visual.style.fontWeight = 'bold';
}

const name = document.createElement('div');
name.textContent = skin.unlocked ? skin.name : '？？？';

const status = document.createElement('div');

if (!skin.unlocked) {
  status.textContent = '未入手';
} else {
  status.textContent = id === selectedSkin ? '装備中' : '';
}

button.append(visual, name, status);

    button.addEventListener('click', () => {
  // 一覧タップはプレビューのみ。装備はEQUIPボタンで行う
  previewSkinId = id;
  renderSkinList();
});

    skinList.appendChild(button);
  }
}

// 装備ボタン：プレビュー中の機体を装備する
document.getElementById('skinEquipButton')
  .addEventListener('click', () => {
    const skin = PLAYER_SKINS[previewSkinId];
    if (!skin || !skin.unlocked) return;
    changePlayerSkin(previewSkinId);
    renderSkinList();
  });
