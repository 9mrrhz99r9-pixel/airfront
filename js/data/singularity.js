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
    hp: 200, phase2Hp: 200,
    waitTime: 4.0,
    homingCount: 5, summonCount: 10, summonCap: 6, shadowBallCount: 3,
    meteorIntervalMean: 3.0
  },
  NORMAL: {
    hp: 300, phase2Hp: 300,
    waitTime: 3.0,
    homingCount: 6, summonCount: 15, summonCap: 8, shadowBallCount: 4,
    meteorIntervalMean: 2.3
  },
  HARD: {
    hp: 400, phase2Hp: 400,
    waitTime: 2.5,
    homingCount: 7, summonCount: 20, summonCap: 10, shadowBallCount: 5,
    meteorIntervalMean: 1.7
  },
  EXPERT: {
    hp: 700, phase2Hp: 700,
    waitTime: 0.3,
    homingCount: 9, summonCount: 30, summonCap: 14, shadowBallCount: 7,
    meteorIntervalMean: 1.2
  }
};
