'use strict';

// =========================
// VOID 設定（数値は仮値。テストプレイで調整）
// =========================
const VOID_CONFIG = {
  // 本体
  sizeRatio: 0.5,            // 直径（画面幅に対する割合）

  // 通常移動（画面上部の狭い範囲を漂う）
  areaXMinRatio: 0.25,
  areaXMaxRatio: 0.75,
  areaYMinRatio: 0.13,
  areaYMaxRatio: 0.30,
  driftSpeed: 42,             // px/秒
  turnRate: 0.55,             // 方向転換の滑らかさ（rad/秒の上限目安）
  enterSpeed: 90,             // 登場時の降下速度

  // 目の開閉（開眼：閉眼 = 3：1）
  eyeOpenTime: 3,             // 開眼時間（開く動作を含む）
  eyeClosedTime: 1,           // 閉眼時間（閉じる動作を含む）
  eyeTransitionTime: 0.4,     // 開く／閉じる動作の時間

  // 通常ワープ
  warpIntervalMin: 8,
  warpIntervalMax: 14,
  warpStopTime: 0.3,          // ワープ前後の停止
  warpVanishTime: 0.4,        // 吸い込まれて消える時間
  warpAppearTime: 0.4,        // 再形成する時間

  // 技発動時の移動制御
  skillWarpWaitTime: 0.6,     // 定位置ワープ後、技発動までの間

  skillEndStopTime: 0.3,      // 技3・4終了後、その場で一瞬停止

  // 仮の技発動スケジューラ（攻撃実装時に差し替え）
  // 技1〜4の動作だけを順に確認するためのもの
  provisionalSkillInterval: 11,
  provisionalSkillDuration: 5
};

// 技ごとの移動方式
// movement: 'normal' = 通常移動・開閉継続 / 'stay' = その場で停止 /
//           'warp' = 定位置へ専用ワープ
const VOID_SKILLS = {
  // 技1：時空の裂け目（通常移動・開閉継続、ランダムワープ禁止）
  skill1: { movement: 'normal', duration: 8 },
  // 技2：黒球ビーム（通常移動・開閉継続、ランダムワープ禁止）
  skill2: { movement: 'normal', duration: 0 }, // 発射数で決まる
  // 技3：三方向ビーム照射（画面中央へワープ、照射中5秒停止）
  skill3: {
    movement: 'warp',
    targetXRatio: 0.5,
    targetYRatio: 0.21,
    duration: 0.6, // ビームが伸びきるまでの時間。伸びきったら即終了
    eyeDirections: ['left', 'center', 'right']
  },
  // 技4：虚空の落石（画面中央へワープ、黒いモヤを強める）
  skill4: {
    movement: 'warp',
    targetXRatio: 0.5,
    targetYRatio: 0.21,
    duration: 10,
    haze: true
  }
};

// =========================
// VOID 攻撃設定（承認済み提案値）
// =========================
const VOID_ATTACK_CONFIG = {
  // 技1 時空の裂け目
  riftLife: 8,
  riftGrowTime: 1,
  riftShrinkTime: 1,
  riftWidthRatio: 0.22,
  lightningIntervalMin: 1.2,
  lightningIntervalMax: 2.5,
  lightningWidth: 24,
  lightningTime: 0.15,

  // 技2 黒球ビーム
  orbSizeRatio: 0.36,
  orbYRatio: 0.4,
  orbBeamWidth: 36,
  orbBeamHitDist: 18,
  orbBeamTime: 0.25,
  orbBeamInterval: 0.5,
  burstSpeedMin: 120,
  burstSpeedMax: 300,
  burstBulletRadius: 6,

  // 技3 三方向ビーム照射
  beamWidth: 60,
  beamHitDist: 27,
  beamAngles: { left: -35, center: 0, right: 35 },

  // 技4 虚空の落石
  rockSpeed: 620,
  rockDiameter: 84,
  holeSizeRatio: 0.28,
  holeWaitTime: 0.7
};

const VOID_ATTACK_DIFFICULTY = {
  EASY: {
    skillInterval: 14,
    riftCountMin: 1, riftCountMax: 2,
    orbBeamShots: 3, burstCount: 16,
    holeIntervalMin: 0.8, holeIntervalMax: 1.4
  },
  NORMAL: {
    skillInterval: 11,
    riftCountMin: 1, riftCountMax: 3,
    orbBeamShots: 4, burstCount: 24,
    holeIntervalMin: 0.5, holeIntervalMax: 1.1
  },
  HARD: {
    skillInterval: 9,
    riftCountMin: 2, riftCountMax: 4,
    orbBeamShots: 5, burstCount: 32,
    holeIntervalMin: 0.45, holeIntervalMax: 0.95
  },
  EXPERT: {
    skillInterval: 7,
    riftCountMin: 3, riftCountMax: 5,
    orbBeamShots: 6, burstCount: 40,
    holeIntervalMin: 0.35, holeIntervalMax: 0.8
  }
};
