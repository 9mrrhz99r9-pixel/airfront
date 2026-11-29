'use strict';
// =========================
// アタッチメント基本データ
// =========================
const ATTACHMENT_DATA = [
  {
    id: 'bullet_accelerator',
    name: '弾体加速モジュール',
    image: 'assets/attachments/bullet_accelerator.PNG',
    effects: ['弾速+10%', '弾速+20%', '弾速+30%', '弾速+50%']
  },
  {
    id: 'rapid_loader',
    name: '高速装填機構',
    image: 'assets/attachments/rapid_loader.PNG',
    effects: ['発射間隔0.45秒', '発射間隔0.40秒', '発射間隔0.30秒', '発射間隔0.20秒']
  },
  {
    id: 'spread_unit',
    name: '拡散射撃ユニット',
    image: 'assets/attachments/spread_unit.PNG',
    effects: ['2方向射撃', '3方向射撃', '4方向射撃', '5方向射撃']
  },
  {
    id: 'armor_module',
    name: '複合装甲モジュール',
    image: 'assets/attachments/armor_module.PNG',
    effects: ['最大HP4', '最大HP5', '最大HP6', '最大HP8']
  },
  {
    id: 'shield_generator',
    name: '電磁防壁発生器',
    image: 'assets/attachments/shield_generator.PNG',
    effects: [
      '防壁HP1・再展開20秒',
      '防壁HP1・再展開16秒',
      '防壁HP1・再展開12秒',
      '防壁HP2・再展開10秒'
    ]
  },
  {
    id: 'evasion_system',
    name: '緊急回避システム',
    image: 'assets/attachments/evasion_system.PNG',
    effects: ['ダメージ無効化5%', 'ダメージ無効化10%', 'ダメージ無効化15%', 'ダメージ無効化25%']
  }
];

const ATTACHMENT_RARITIES = [
  { id: 'common', name: 'COMMON', color: '#ffffff' },
  { id: 'rare', name: 'RARE', color: '#3498ff' },
  { id: 'epic', name: 'EPIC', color: '#ad63ff' },
  { id: 'legendary', name: 'LEGENDARY', color: '#ffcc33' }
];

// =========================
// アタッチメント所持・装備データ
// =========================
// 指定した種類・レアリティの所持数
function getAttachmentCount(id, rarity) {
  return attachmentInventory[id]?.[rarity] ?? 0;
}

// アタッチメントを所持品に追加
function addAttachment(id, rarity, amount = 1) {
  if (!ATTACHMENT_DATA.some(item => item.id === id)) return;
  if (!ATTACHMENT_RARITIES.some(item => item.id === rarity)) return;
  if (!Number.isInteger(amount) || amount <= 0) return;

  if (!attachmentInventory[id]) {
    attachmentInventory[id] = {};
  }

  attachmentInventory[id][rarity] =
    getAttachmentCount(id, rarity) + amount;

  saveAttachmentData();
}

// 保存済みデータを読み込む
loadAttachmentData();

// =========================
// アタッチメント動作確認用
// =========================
function grantTestAttachments() {
  const testIds = [
    'bullet_accelerator',
    'rapid_loader',
    'spread_unit',
    'armor_module',
    'shield_generator',
    'evasion_system'
  ];

  const rarities = [
    'common',
    'rare',
    'epic',
    'legendary'
  ];

  for (const id of testIds) {
    for (const rarity of rarities) {
      if (getAttachmentCount(id, rarity) === 0) {
        addAttachment(id, rarity, 1);
      }
    }
  }
}

// =========================
// ボス別アタッチメントドロップ候補
// =========================
const BOSS_ATTACHMENT_DROPS = {
  taint: ['bullet_accelerator', 'shield_generator', 'evasion_system'],
  dreadnought: ['rapid_loader', 'armor_module', 'bullet_accelerator'],
  bastion: ['spread_unit', 'armor_module', 'shield_generator']
};

// =========================
// ボス撃破時のドロップ抽選
// =========================
function rollBossAttachmentDrop(difficulty, dropIds) {
  const dropRates = {
  EASY: 0.20,
  NORMAL: 0.35,
  HARD: 0.50,
  EXPERT: 0.65
};

  const dropRate = dropRates[difficulty] ?? 0;

  // ドロップしなかった場合
  if (Math.random() >= dropRate) {
    return null;
  }

  // レアリティ抽選
  const roll = Math.random();

  let rarity;

  if (roll < 0.50) {
    rarity = 'common';
  } else if (roll < 0.80) {
    rarity = 'rare';
  } else if (roll < 0.95) {
    rarity = 'epic';
  } else {
    rarity = 'legendary';
  }

  // ボス固有のドロップ候補から1種類選ぶ
  if (!Array.isArray(dropIds) || dropIds.length === 0) {
    return null;
  }

  const id = dropIds[
    Math.floor(Math.random() * dropIds.length)
  ];

  return { id, rarity };
}

// =========================
// アタッチメント画面のHTML要素
// =========================
const attachmentList = document.getElementById('attachmentList');
const attachmentInfoName = document.getElementById('attachmentInfoName');
const attachmentInfoRarity = document.getElementById('attachmentInfoRarity');
const attachmentInfoEffect = document.getElementById('attachmentInfoEffect');
const attachmentInfoCount = document.getElementById('attachmentInfoCount');
const attachmentInfoStatus = document.getElementById('attachmentInfoStatus');
const attachmentEquipButton = document.getElementById('attachmentEquipButton');
const attachmentSynthesizeButton = document.getElementById('attachmentSynthesizeButton');
const attachmentSynthesizeHint = document.getElementById('attachmentSynthesizeHint');