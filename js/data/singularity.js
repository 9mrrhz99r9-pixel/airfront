'use strict';

// =========================
// SINGULARITY 設定（第1形態）
// 確定仕様: 光/影交互、待機時間、選択確率60/30/10、各攻撃の数値表
// その他は仮値（テストプレイで調整）
// =========================
const SINGULARITY_CONFIG = {
  sizeRatio: 0.6,            // 本体直径（画面幅に対する割合、仮値）
  targetYRatio: 0.22,        // 中心位置（画面高さに対する割合、仮値）
  orbitRadiusRatio: 0.55,    // 玉の軌道半径（本体半径に対する割合、仮値）
  orbSizeRatio: 0.42,        // 玉直径（本体半径に対する割合、仮値）
  rotationPeriod: 12,        // 玉の回転周期（秒、仮値）

  // 光・小 光の柱（仮値）
  pillarSpeed: 1400,         // 伸びる速度 px/秒
  pillarIntervalMin: 0.4,
  pillarIntervalMax: 0.9,
  pillarMax: 5,              // 同時最大数（確定仕様）
  pillarWidth: 10,
  pillarAttackTime: 6,       // 攻撃時間（秒、仮値）

  // 光・中 追尾光弾（仮値）
  homingInterval: 0.7,       // 発射間隔
  homingSpeed: 170,          // 弾速 px/秒
  homingTurnRate: 0.6,       // 追尾旋回上限 rad/秒
  homingRadius: 9,

  // 光・大 光の世界（仮値）
  worldBeamCount: 5,
  worldBeamInterval: 0.8,
  worldBeamWidth: 70,
  worldBeamTime: 0.45,       // 1本の照射時間

  // 影・小 時空召喚（仮値）
  summonInterval: 0.5,       // 1体ごとの召喚間隔
  summonTypes: ['shooter', 'charger', 'guard', 'bomber', 'splitter'],

  // 影・中 影球落下（仮値）
  shadowBallDiameter: 56,
  shadowBallWaitTime: 1,     // 出現後の待機（確定仕様）
  shadowBallSpeed: 650,      // 落下速度 px/秒

  // 影・大 隕石降下
  meteorDuration: 25,        // 継続時間（確定仕様・全難易度）
  meteorDiameter: 72,        // 仮値
  meteorSpeed: 230,          // 通常の敵弾と同程度（確定仕様）

  // 形態移行（仮値）
  transitionTime: 2.5
};

const SINGULARITY_DIFFICULTY = {
  EASY: {
    hp: 200, phase2Hp: 250,
    waitTime: 4.0,
    homingCount: 5, summonCount: 10, summonCap: 6, shadowBallCount: 3,
    meteorIntervalMean: 3.0
  },
  NORMAL: {
    hp: 300, phase2Hp: 375,
    waitTime: 3.0,
    homingCount: 6, summonCount: 15, summonCap: 8, shadowBallCount: 4,
    meteorIntervalMean: 2.3
  },
  HARD: {
    hp: 400, phase2Hp: 500,
    waitTime: 2.5,
    homingCount: 7, summonCount: 20, summonCap: 10, shadowBallCount: 5,
    meteorIntervalMean: 1.7
  },
  EXPERT: {
    hp: 700, phase2Hp: 875,
    waitTime: 0.3,
    homingCount: 9, summonCount: 30, summonCap: 14, shadowBallCount: 7,
    meteorIntervalMean: 1.2
  }
};

// 第2形態設定（仮値含む）
const SINGULARITY_PHASE2 = {
  hitRadiusRatio: 0.35,       // 判定半径（本体幅に対する割合）
  frameTime: 0.14,            // 待機アニメ 140ms
  waitTimes: { EASY: 3.5, NORMAL: 2.8, HARD: 2.2, EXPERT: 1.2 },
  // 大技（存在崩壊）クールタイム。時間加速中は25%
  collapseCooldown: { EASY: 45, NORMAL: 40, HARD: 35, EXPERT: 30 },
  timeAccelCycle: 60,         // 30秒加速 / 30秒通常
  // 生命変換の対象攻撃
  ballisticReversalAttacks: ['orbBurst', 'dimensionReflect'],
  ballisticReversalLimit: 10,
  ballisticReversalSpeed: 300,
  lightning: { counts: { EASY: 3, NORMAL: 4, HARD: 5, EXPERT: 7 },
    interval: 0.7, fallTime: 0.35, width: 14 },
  orbBurst: {
    orbs: { EASY: 3, NORMAL: 4, HARD: 6, EXPERT: 8 },
    bullets: { EASY: 16, NORMAL: 24, HARD: 32, EXPERT: 40 },
    bulletSpeed: 200, orbDiameter: 44
  },
  dimensionReflect: {
    holes: { EASY: 4, NORMAL: 5, HARD: 6, EXPERT: 7 },
    shots: { EASY: 8, NORMAL: 12, HARD: 16, EXPERT: 20 },
    interval: 1, warpDelay: 0.5, bulletSpeed: 320
  },
  collapse: {
    spaceLock: { time: 8, interval: 0.5, speedRatio: 0.8 },
    judgment: { lockTime: 0.8, warnTime: 0.5, beamWidth: 46, beamSpeed: 900 },
    siege: { time: 10, interval: 1.2, speedRatio: 1.2, warnTime: 0.5 },
    doom: { chargeTime: 3, radiusRatio: 0.22 }
  }
};
