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
    id: 'support_drone',
    name: 'サポートドローン',
    image: 'assets/attachments/support_drone.PNG',
    effects: ['射撃間隔1.2秒', '射撃間隔1.0秒', '射撃間隔0.8秒', '射撃間隔0.6秒']
  },
  {
    id: 'auto_repair',
    name: '自動修復システム',
    image: 'assets/attachments/auto_repair.PNG',
    effects: ['無傷45秒でHP1回復', '無傷38秒でHP1回復', '無傷32秒でHP1回復', '無傷26秒でHP1回復']
  },
  {
    id: 'missile_launcher',
    name: 'ミサイルランチャー',
    image: 'assets/attachments/missile_launcher.PNG',
    effects: ['発射確率4%・爆発直径28%', '発射確率6%・爆発直径36%', '発射確率8%・爆発直径44%', '発射確率10%・爆発直径52%']
  },
  {
    id: 'safe_zone',
    name: 'セーフゾーン展開装置',
    image: 'assets/attachments/safe_zone.PNG',
    effects: ['20秒毎・3秒・直径18%', '20秒毎・3.5秒・直径22%', '20秒毎・4秒・直径26%', '20秒毎・4.5秒・直径30%']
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
    'evasion_system',
    'support_drone',
    'auto_repair',
    'missile_launcher',
    'safe_zone'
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

// テスト用: 全アタッチメント・全レアリティを最低1個所持
grantTestAttachments();

// =========================
// ボス別アタッチメントドロップ候補
// =========================
const BOSS_ATTACHMENT_DROPS = {
  taint: [
    'auto_repair',
    'shield_generator',
    'safe_zone'
  ],
  dreadnought: [
    'missile_launcher',
    'rapid_loader',
    'armor_module'
  ],
  bastion: [
    'shield_generator',
    'evasion_system',
    'safe_zone'
  ],
  photon: [
    'bullet_accelerator',
    'spread_unit',
    'support_drone'
  ],
  prism: [
    'spread_unit',
    'evasion_system',
    'auto_repair'
  ],
  nova: [
    'support_drone',
    'missile_launcher',
    'bullet_accelerator'
  ],
  void: [
    'rapid_loader',
    'armor_module',
    'shield_generator'
  ],
  singularity: [
    'bullet_accelerator',
    'rapid_loader',
    'spread_unit',
    'armor_module',
    'shield_generator',
    'evasion_system',
    'support_drone',
    'auto_repair',
    'missile_launcher',
    'safe_zone'
  ]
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
const attachmentInfoImage = document.getElementById('attachmentInfoImage');
const attachmentInfoRarity = document.getElementById('attachmentInfoRarity');
const attachmentInfoEffect = document.getElementById('attachmentInfoEffect');
const attachmentInfoCount = document.getElementById('attachmentInfoCount');
const attachmentInfoStatus = document.getElementById('attachmentInfoStatus');
const attachmentEquipButton = document.getElementById('attachmentEquipButton');
const attachmentSynthesizeButton = document.getElementById('attachmentSynthesizeButton');
const attachmentSynthesizeHint = document.getElementById('attachmentSynthesizeHint');

// アタッチメント選択画面
const attachmentScreen = document.getElementById('attachmentScreen');
const attachmentSelectButton = document.getElementById('attachmentSelectButton');
const attachmentBackButton = document.getElementById('attachmentBackButton');

// =========================
// 選択中のアタッチメント
// =========================
let selectedAttachment = null;

// =========================
// アタッチメント合成
// =========================
attachmentSynthesizeButton.addEventListener('click', () => {
  if (!selectedAttachment) return;

  const { id, rarity } = selectedAttachment;

  const rarityIndex = ATTACHMENT_RARITIES.findIndex(
    item => item.id === rarity
  );

  // 最高レアリティは合成不可
  if (
    rarityIndex < 0 ||
    rarityIndex >= ATTACHMENT_RARITIES.length - 1
  ) return;

  // 同種・同レアリティが3個必要
  if (getAttachmentCount(id, rarity) < 3) return;

  const attachment = ATTACHMENT_DATA.find(
    item => item.id === id
  );

  const nextRarity = ATTACHMENT_RARITIES[rarityIndex + 1];

  if (!attachment) return;

  // 合成前の確認
  const confirmed = confirm(
    `${attachment.name}\n` +
    `${ATTACHMENT_RARITIES[rarityIndex].name} ×3\n` +
    `↓\n` +
    `${nextRarity.name} ×1\n\n` +
    `合成しますか？`
  );

  if (!confirmed) return;

  // 素材を3個消費
  attachmentInventory[id][rarity] -= 3;

  // 素材が0個になった場合、装備を解除
  if (
    attachmentInventory[id][rarity] === 0 &&
    equippedAttachment?.id === id &&
    equippedAttachment?.rarity === rarity
  ) {
    equippedAttachment = null;
  }

  // 上位レアリティを1個獲得
  addAttachment(id, nextRarity.id, 1);

  // 保存
  saveAttachmentData();

  // 一覧と詳細を更新
  renderAttachmentList();

  const rarityData = ATTACHMENT_RARITIES[rarityIndex];
  showAttachmentInfo(attachment, rarityData);

  alert(
    `合成成功！\n` +
    `${attachment.name}\n` +
    `${nextRarity.name} ×1 を獲得しました`
  );
});
  // =========================
// アタッチメント装備・解除
// =========================

attachmentEquipButton.addEventListener('click', () => {
  if (!selectedAttachment) return;

  const { id, rarity } = selectedAttachment;

  // 未所持なら操作できない
  if (getAttachmentCount(id, rarity) <= 0) return;

  const isEquipped =
    equippedAttachment?.id === id &&
    equippedAttachment?.rarity === rarity;

  // 装備中なら解除、それ以外なら装備
  equippedAttachment = isEquipped
    ? null
    : { id, rarity };

  saveAttachmentData();

  // 一覧と詳細を更新
  renderAttachmentList();

  const attachment = ATTACHMENT_DATA.find(
    item => item.id === id
  );

  const rarityData = ATTACHMENT_RARITIES.find(
    item => item.id === rarity
  );

  showAttachmentInfo(attachment, rarityData);
});
  // =========================
// アタッチメント詳細表示
// =========================
function showAttachmentInfo(attachment, rarity) {
  const count = getAttachmentCount(
    attachment.id,
    rarity.id
  );

  attachmentInfoImage.src = attachment.image;
  attachmentInfoImage.alt = attachment.name;
  attachmentInfoName.textContent = attachment.name;
  attachmentInfoRarity.textContent = rarity.name;
  attachmentInfoRarity.style.color = rarity.color;

  // 未所持
  if (count <= 0) {
    attachmentInfoEffect.textContent = '未所持';
    attachmentInfoCount.textContent = '';
    attachmentInfoStatus.textContent = '';

    attachmentEquipButton.classList.add('hidden');
    attachmentSynthesizeButton.classList.add('hidden');
    attachmentSynthesizeHint.textContent = '';
    return;
  }

  const rarityIndex = ATTACHMENT_RARITIES.findIndex(
    item => item.id === rarity.id
  );

  attachmentInfoEffect.textContent =
    attachment.effects[rarityIndex];

  attachmentInfoCount.textContent = `所持数：${count}`;

  const isEquipped =
    equippedAttachment?.id === attachment.id &&
    equippedAttachment?.rarity === rarity.id;

  attachmentInfoStatus.textContent =
    isEquipped ? '装備中' : '未装備';

  attachmentEquipButton.textContent =
    isEquipped ? '装備解除' : '装備';

  attachmentEquipButton.classList.remove('hidden');

  // 合成条件
  const isMaxRarity = rarity.id === 'legendary';
  const canSynthesize = count >= 3 && !isMaxRarity;

  attachmentSynthesizeButton.classList.remove('hidden');
  attachmentSynthesizeButton.disabled = !canSynthesize;

  attachmentSynthesizeHint.textContent = isMaxRarity
    ? '最高レアリティ'
    : canSynthesize
      ? '合成可能'
      : `合成まであと${3 - count}個`;
}
// =========================
// アタッチメント一覧表示
// =========================
function renderAttachmentList() {
  attachmentList.innerHTML = '';

  // 種類ごと → レアリティ順（1行=1種類の4レアリティ）
  for (const attachment of ATTACHMENT_DATA) {
    for (const rarity of ATTACHMENT_RARITIES) {
      const count = getAttachmentCount(
        attachment.id,
        rarity.id
      );

      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'attachment-item';

      // レアリティごとの枠（画像＋色フォールバック）
      button.style.borderColor = rarity.color;
      button.classList.add(`rarity-${rarity.id}`);

      // 未所持は暗く表示
      if (count === 0) {
        button.classList.add('unowned');
      }

      const img = document.createElement('img');
      img.src = attachment.image;
      img.alt = attachment.name;
      img.className = 'attachment-icon';

      button.appendChild(img);

      // 所持数を右下に表示
      if (count > 0) {
        const countLabel = document.createElement('span');
        countLabel.className = 'attachment-count';
        countLabel.textContent = `×${count}`;
        button.appendChild(countLabel);
      }

      // 装備中のアタッチメントを強調
      if (
        equippedAttachment?.id === attachment.id &&
        equippedAttachment?.rarity === rarity.id
      ) {
        button.classList.add('equipped');
      }

      button.addEventListener('click', () => {
  // 選択中のアタッチメントを記録
  selectedAttachment = {
    id: attachment.id,
    rarity: rarity.id
  };

  // 詳細情報を更新
  showAttachmentInfo(attachment, rarity);
});

      attachmentList.appendChild(button);
    }
  }
}