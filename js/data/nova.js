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
  launchSpeedMin: 520,         // px/秒
  launchSpeedMax: 840,
  respawnTime: 5,              // 破壊から復活までの時間（秒）
  enterDuration: 1.5,          // 復活時の軌道合流時間（秒）

  // 恒星爆発
  explosionChargeTime: 3,
  explosionIntervalVariation: 3,
  explosionPlanetDamage: 3,
  safeZoneWidthRatio: 1.5,

  // エネルギー柱
  pillarCountMin: 2,
  pillarCountMax: 5,
  pillarWarningTime: 1,        // 予告線の表示時間（秒）
  pillarActiveTime: 0.3,       // 柱の持続時間（秒）
  pillarWidthRatio: 0.1,       // 柱の幅（画面幅に対する割合）
  pillarMinSpacingRatio: 0.14, // 線同士の最低中心間隔（画面幅に対する割合）

  // 攻撃管理
  attackGapTime: 0.2,          // 攻撃終了から次開始までの最低間隔（秒）

  // フェーズ2移行
  transitionGlowTime: 2,       // 発光が強まる時間（秒）
  transitionWhiteoutTime: 0.5, // 最大輝度で画面を覆う時間（秒）
  transitionFormTime: 2.5,     // 岩石が集合して球体を形成する時間（秒）
  phase2WaitTime: 2,           // 形成完了後の待機時間（秒）

  // フェーズ2 岩石・コア
  rockCount: 6,
  coreSizeRatio: 0.22,         // コア直径（画面幅に対する割合）
  rockOrbitRatio: 0.19,        // 岩石の軌道半径（画面幅に対する割合）
  rockSizeRatioMin: 0.14,      // 岩石直径（画面幅に対する割合）
  rockSizeRatioMax: 0.2,
  rockRotateSpeed: 0.15,       // rad/秒
  rockPulsationAmp: 6,         // 脈動の振幅（px）
  rockPulsationPeriod: 4,      // 脈動の周期（秒）

  // フェーズ2 コアビーム
  beamChargeFirstTime: 1,      // 初回チャージ時間（秒）
  beamChargeTime: 0.5,         // 2発目以降のチャージ時間（秒）
  beamFlashTime: 0.12,         // ビーム表示時間（秒）
  beamHalfWidth: 4,            // ビーム判定の半幅（px）

  // フェーズ2 岩石の拡張攻撃
  expandStopTime: 0.4,         // 回転停止（予告）時間（秒）
  expandTime: 0.6,             // 拡張にかける時間（秒）
  expandHoldTime: 0.5,         // 外側での停止時間（秒）
  retractTime: 0.6,            // 収縮にかける時間（秒）
  expandMargin: 40             // プレイヤーラインを越える余白（px）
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
let novaPhaseState = 'battle'; // battle / transition / wait
let novaPhaseTimer = 0;
let novaWhiteoutAlpha = 0;     // 移行時の白い光の強さ（0〜1）
let novaCoreScale = 0;         // コアの大きさの割合（形成中 0〜1）
let novaRocks = [];
let novaRockAngle = 0;
let novaPulsationTime = 0;
let novaBeam = null;
let novaBeamTimer = 0;
let novaExpandTimer = 0;
let novaBeamHitPending = false;
