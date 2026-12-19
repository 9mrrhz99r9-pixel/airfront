'use strict';

// =========================
// NOVA 設定
// =========================
const NOVA_CONFIG = {
  // 本体
  targetYRatio: 0.22,          // 停止位置（画面高さに対する割合）

  // 惑星
  planetMax: 7,
  planetSizeRatios: [0.2, 0.3, 0.4], // 小・中・大（直径・画面幅に対する割合）
  orbitSpeedMin: 0.1225,
  orbitSpeedMax: 0.315,
  launchStopTime: 0.5,         // 射出前の停止時間（秒）
  launchSpeedMin: 600,         // px/秒
  launchSpeedMax: 950,
  respawnTime: 5,              // 破壊から復活までの時間（秒）
  enterDuration: 1.5,          // 復活時の軌道合流時間（秒）

  // 恒星爆発
  explosionChargeTime: 3,
  explosionIntervalVariation: 3,
  explosionPlanetDamage: 3,
  safeZoneWidthRatio: 1.5,

  // エネルギー柱
  pillarCountMin: 3,
  pillarCountMax: 6,
  pillarWarningTime: 1,        // 予告線の表示時間（秒）
  pillarActiveTime: 0.3,       // 柱の持続時間（秒）
  pillarWidthRatio: 0.12,       // 柱の幅（画面幅に対する割合）
  pillarMinSpacingRatio: 0.14, // 線同士の最低中心間隔（画面幅に対する割合）

  // 攻撃管理
  attackGapTime: 0.2,          // 攻撃終了から次開始までの最低間隔（秒）

  // フェーズ2移行
  transitionGlowTime: 2,       // 発光が強まる時間（秒）
  transitionWhiteoutTime: 0.5, // 最大輝度で画面を覆う時間（秒）

  // フェーズ2 コア・岩石破片（仮値、テストプレイで調整）
  coreSizeRatio: 0.16,         // コア直径（画面幅に対する割合）
  fragmentSizes: [8, 12, 18, 26, 36], // 破片直径5段階（px）
  fragmentCounts: [24, 18, 10, 6, 2], // 段階ごとの個数
  fragmentDefenseTier: 3,      // この段階以上が弾を遮る（0始まり）
  fragmentOrbitRxMinRatio: 0.14, // 軌道横半径の最小（画面幅に対する割合）
  fragmentOrbitRxMaxRatio: 0.38, // 軌道横半径の最大（画面幅に対する割合）
  fragmentOrbitRyRatio: 0.38,  // 軌道縦半径（横半径に対する割合）
  fragmentOrbitSpeedInner: 0.9,  // 内側の公転速度（rad/秒）
  fragmentOrbitSpeedOuter: 0.35, // 外側の公転速度（rad/秒）
  fragmentWobbleAmp: 4,        // 軌道の揺らぎ（px）
  fragmentGatherTimeMin: 2.5,  // 集合にかける時間（秒）
  fragmentGatherTimeMax: 4,
  fragmentGatherDelayMax: 0.8, // 集合開始の遅延（秒）

  // フェーズ2 破片射出（仮値、テストプレイで調整）
  fragmentLaunchFanHalfAngle: 65, // 扇の半角（度、真下基準）
  fragmentLaunchGapMin: 0.05,  // 射出間隔の最小（秒）
  fragmentLaunchGapMax: 0.12,   // 射出間隔の最大（秒）
  fragmentLaunchSpeedMin: 380, // 射出速度（px/秒）
  fragmentLaunchSpeedMax: 520,
  fragmentRespawnWaitTime: 1.5, // 全射出後の待機時間（秒）

  // フェーズ2 エネルギー弾（仮値、テストプレイで調整）
  energyBulletCountMin: 8,
  energyBulletCountMax: 10,
  energyFanHalfAngle: 35,      // 扇の半角（度）
  energyCenterAngleRange: 30,  // 中心方向のランダム範囲（度、真下基準）
  energyBulletSpeed: 300,      // 弾速（px/秒）
  energyBulletRadius: 6,
  energyDeferTime: 1.5,        // 破片射出終了から延期実行までの時間（秒）

  // フェーズ2 マグネティック・パルス
  pulseLotteryInterval: 1,     // 抽選間隔（秒）
  pulseStageChargeTime: 1,     // 1段階のチャージ時間（秒）
  pulseMaxSpeedMultiplier: 4,  // 破片回転速度の最大倍率
  pulseShotCount: 3,           // 照射回数（段階数）
  pulseBeamExtendTime: 0.15,   // ビームが伸びきる時間（秒、仮値）
  pulseBeamShiftTime: 0.5,     // ビームをずらす時間（秒、仮値）
  pulseBeamShiftMaxAngle: 14,  // ずらし量の上限（度、仮値）
  pulseBeamHoldTime: 0.3,      // ずらした後の保持時間（秒、仮値）
  pulseDecelTime: 3,           // 減速時間（秒）
  pulseRayOuterWidth: 60,      // ビーム外側の太さ（px）
  pulseRayInnerWidth: 16       // ビーム内側の太さ（px）
};

// =========================
// NOVA 状態管理
// =========================
let novaPlanets = [];
let novaPillars = [];

let novaAttack = null;
let novaAttackGapTimer = 0;

let novaLaunchTimer = 0;
let novaExplosionTimer = 0;
let novaPillarTimer = 0;

let novaGlowLevel = 0;         // 本体の発光の強さ（0〜1）
let novaFlashTimer = 0;        // 爆発時の閃光
let novaHitTimer = 0;          // 本体の被弾演出
let novaExplosionHitPending = false;

// フェーズ2状態
let novaPhase = 1;
let novaPhaseState = 'battle'; // battle / transition
let novaPhaseTimer = 0;
let novaWhiteoutAlpha = 0;     // 移行時の白い光の強さ（0〜1）
let novaCoreScale = 0;         // コアの大きさの割合（形成中 0〜1）
let novaFragments = [];
let novaFragmentLaunchTimer = 0;
let novaFragmentAttack = null; // 破片射出攻撃の状態
let novaEnergyTimer = 0;
let novaEnergyDeferred = false; // 破片射出中に延期されたエネルギー弾
let novaPulse = null;          // マグネティック・パルスの状態
let novaPulseWaitTimer = 0;    // 抽選開始までの待機
let novaPulseLotteryTimer = 0; // 次回抽選までの時間
let novaPulseBeam = null;      // 照射中の持続ビーム
let novaFragmentSpeedMultiplier = 1; // 破片回転速度の倍率
let novaCoreGlowLevel = 0;     // コア発光の強さ（0〜1）
