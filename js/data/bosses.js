
// ボスデータ
const BOSS_DATA = [
  {
    id: 'taint',
    name: 'HELIX',
    description:
      '異星から侵入した、正体不明の生物。' +
      'らせん星雲のように巨大な単眼と無数の小さな眼を持ち、' +
      '無数の触手を伸ばして周囲の環境を侵食し、異質なものへと変えていく。' +
      '人類にとって、極めて危険な侵略生命体である。',
    difficulties: [
      'EASY',
      'NORMAL',
      'HARD',
      'EXPERT'
    ]
  },
  {
    id: 'dreadnought',
    name: 'MAGNETAR',
    description:
      'かつて宇宙を航行していた巨大戦艦。' +
      'その船体は正体不明の異星生命体に侵食され、' +
      '今や意思を持つ異形の戦闘兵器と化している。' +
      '主砲から放たれる光条は、中性子星のジェットのようにすべてを貫く。',
    difficulties: [
      'EASY',
      'NORMAL',
      'HARD',
      'EXPERT'
    ]
  },
  {
    id: 'bastion',
    name: 'ACCRETION',
    description:
      '荒廃した惑星で稼働し続ける旧文明の機械生命体。' +
      '巨大な伸縮式アームと誘導ミサイルを備え、' +
      '降着円盤のように回転する自己再生装甲によって本体を守る。',
    difficulties: [
      'EASY',
      'NORMAL',
      'HARD',
      'EXPERT'
    ]
  },
  {
    id: 'photon',
    name: 'PHOTON',
    description:
      '純粋な光エネルギーで構成された異星生命体。' +
      '3種類の結晶核を持ち、瞬間移動とともに形態を変化させる。' +
      '形態ごとに異なる光エネルギー攻撃を繰り出す。',
    difficulties: [
      'EASY',
      'NORMAL',
      'HARD',
      'EXPERT'
    ]
  },
  {
    id: 'prism',
    name: 'PRISM',
    description:
      '異星文明によって生み出された一対の無人戦闘機。' +
      '完全に同期した動きと左右対称の弾幕を特徴とする。' +
      '2機は連動し、まるで一つの生命体のように行動する。',
    difficulties: [
      'EASY',
      'NORMAL',
      'HARD',
      'EXPERT'
    ]
  },
  {
    id: 'nova',
    name: 'NOVA',
    description:
      '恒星そのものが意思を持ったかのような天体生命体。' +
      '人類への敵意はないが、その活動が生む膨大なエネルギーは' +
      '周囲のすべてを焼き尽くす。' +
      '周囲を公転する惑星を盾とし、時に弾丸として射出する。',
    difficulties: [
      'EASY',
      'NORMAL',
      'HARD',
      'EXPERT'
    ]
  },
  {
    id: 'void',
    name: 'VOID',
    description:
      '空間の裂け目そのものが意思を持ったかのような存在。' +
      '漆黒の球体に浮かぶ単眼は、開いている間だけ実体を持ち、' +
      '閉じればあらゆる攻撃を虚空へ受け流す。' +
      '空間を歪めて瞬時に位置を変える。',
    difficulties: [
      'EASY',
      'NORMAL',
      'HARD',
      'EXPERT'
    ]
  },
  {
    id: 'singularity',
    name: 'SINGULARITY',
    description:
      '光と影が入り交じる、規格外の宇宙的存在。' +
      '透明な球体の中で光の玉と影の玉が回り続け、' +
      '善悪の概念を持たない圧倒的な力が交互に降り注ぐ。',
    difficulties: [
      'EASY',
      'NORMAL',
      'HARD',
      'EXPERT'
    ]
  }
];

// PRISM 難易度別設定
const PRISM_DIFFICULTY = {
  EASY: {
    hp: 100,
    attackCooldown: 3,
    fanVolleys: 3,
    crossingCount: 2
  },
  NORMAL: {
    hp: 150,
    attackCooldown: 2,
    fanVolleys: 4,
    crossingCount: 3
  },
  HARD: {
    hp: 200,
    attackCooldown: 1,
    fanVolleys: 5,
    crossingCount: 4
  },
  EXPERT: {
    hp: 350,
    attackCooldown: 0.3,
    fanVolleys: 6,
    crossingCount: 5
  }
};

// PRISM 共通設定
const PRISM_CONFIG = {
  introDuration: 3,
  hitRadius: 20,
  hitFlashDuration: 0.15,

  // 通常移動
  orbitCenterY: 0.25,
  orbitRadiusX: 0.4,
  orbitRadiusY: 0.15,
  orbitPeriod: 3,

  // 位置調整・軌道復帰
  transitionSpeed: 0.8,

  // 共通弾設定
  bulletRadius: 4,
  bulletColor: '#ff3333',

  // 扇状弾幕
  fanBulletCount: 5,
  fanBulletSpeed: 600,
  fanInterval: 0.8,
  fanSpread: Math.PI / 2,
  fanSwing: Math.PI / 6,
  fanMoveSpeed: 0.4,

  // 回転連射弾幕
  sweepDuration: 3,
  sweepAngle: Math.PI * 5 / 6,
  sweepBulletSpeed: 300,
  sweepInterval: 0.2,
  sweepPositionX: 0.25,

  // 交差移動弾幕
  crossingMoveSpeed: 0.8,
  crossingBulletSpeed: 250,
  crossingInterval: 0.25,

  // 攻撃時の移動範囲
  attackY: 0.2,
  minX: 0.1,
  maxX: 0.9
};

// TAINT 難易度別設定
const TAINT_DIFFICULTY = {
  EASY: {
    hp: 100
  },
  NORMAL: {
    hp: 150
  },
  HARD: {
    hp: 200
  },
  EXPERT: {
    hp: 350
  }
};

// DREADNOUGHT 難易度別設定
const DREADNOUGHT_DIFFICULTY = {
  EASY: {
    hp: 100
  },
  NORMAL: {
    hp: 150
  },
  HARD: {
    hp: 200
  },
  EXPERT: {
    hp: 350
  }
};

// BASTION 難易度別設定
const BASTION_DIFFICULTY = {
  EASY: {
    hp: 100,
    armorHp: 10,
    armorRegenTime: 30,
    armCooldown: 3,
    missileCount: 2,
    missileSpeed: 150
  },
  NORMAL: {
    hp: 150,
    armorHp: 15,
    armorRegenTime: 25,
    armCooldown: 2,
    missileCount: 2,
    missileSpeed: 150
  },
  HARD: {
    hp: 200,
    armorHp: 20,
    armorRegenTime: 20,
    armCooldown: 1,
    missileCount: 4,
    missileSpeed: 180
  },
  EXPERT: {
    hp: 350,
    armorHp: 35,
    armorRegenTime: 15,
    armCooldown: 0,
    missileCount: 6,
    missileSpeed: 200
  }
};

// PHOTON 難易度別設定
const PHOTON_DIFFICULTY = {
  EASY: {
    hp: 100,
    attackCooldown: 3,
    chargeTime: 3.0
  },
  NORMAL: {
    hp: 150,
    attackCooldown: 2,
    chargeTime: 2.5
  },
  HARD: {
    hp: 200,
    attackCooldown: 1,
    chargeTime: 2.0
  },
  EXPERT: {
    hp: 350,
    attackCooldown: 0.3,
    chargeTime: 1.5
  }
};

const NOVA_DIFFICULTY = {
  EASY: {
    hp: 150,
    planetHp: 20,
    launchCooldown: 20,
    explosionInterval: 35,
    pillarIntervalMin: 5,
    pillarIntervalMax: 7,
    fragmentLaunchInterval: 26,
    energyInterval: 7,
    pulseWaitTime: 20,
    pulseChance: 0.1
  },
  NORMAL: {
    hp: 225,
    planetHp: 40,
    launchCooldown: 14,
    explosionInterval: 24,
    pillarIntervalMin: 3,
    pillarIntervalMax: 4.5,
    fragmentLaunchInterval: 16,
    energyInterval: 4.5,
    pulseWaitTime: 12,
    pulseChance: 0.2
  },
  HARD: {
    hp: 300,
    planetHp: 60,
    launchCooldown: 10,
    explosionInterval: 17,
    pillarIntervalMin: 2,
    pillarIntervalMax: 3,
    fragmentLaunchInterval: 11,
    energyInterval: 3.2,
    pulseWaitTime: 8,
    pulseChance: 0.3
  },
  EXPERT: {
    hp: 525,
    planetHp: 80,
    launchCooldown: 6,
    explosionInterval: 12,
    pillarIntervalMin: 1.2,
    pillarIntervalMax: 2,
    fragmentLaunchInterval: 7,
    energyInterval: 2.2,
    pulseWaitTime: 5,
    pulseChance: 0.4
  }
};

// VOID 難易度別設定（HPは仮値。難易度別数値は今後調整）
const VOID_DIFFICULTY = {
  EASY: { hp: 150 },
  NORMAL: { hp: 225 },
  HARD: { hp: 300 },
  EXPERT: { hp: 525 }
};
