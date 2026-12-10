'use strict';

// =========================
// NOVA 設定
// =========================
const NOVA_CONFIG = {
  // 本体
  targetYRatio: 0.22,          // 停止位置（画面高さに対する割合）

  // 惑星
  planetMax: 5,
  planetSizeRatios: [0.2, 0.3, 0.4], // 小・中・大（直径・画面幅に対する割合）
  orbitRadiusOffsetMin: 45,    // 公転半径 = 本体半径 + この範囲
  orbitRadiusOffsetMax: 115,
  orbitSpeedMin: 0.175,        // rad/秒
  orbitSpeedMax: 0.45,
  launchStopTime: 0.5,         // 射出前の停止時間（秒）
  launchSpeedMin: 520,         // px/秒
  launchSpeedMax: 840,
  respawnTime: 5,              // 破壊から復活までの時間（秒）
  enterDuration: 1.5,          // 復活時の軌道合流時間（秒）

  // 恒星爆発
  explosionChargeTime: 2,      // 光が強くなる時間（秒）
  explosionPlanetDamage: 3,    // 爆発時に惑星が失う耐久値
  safeZoneWidthRatio: 1.5,     // 安全地帯の横幅 = 惑星の横幅 × この値

  // エネルギー柱
  pillarCountMin: 2,
  pillarCountMax: 5,
  pillarWarningTime: 1,        // 予告線の表示時間（秒）
  pillarActiveTime: 0.3,       // 柱の持続時間（秒）
  pillarIntervalMin: 5,        // 発動間隔（秒・ランダム）
  pillarIntervalMax: 10,
  pillarWidthRatio: 0.1,       // 柱の幅（画面幅に対する割合）
  pillarMinSpacingRatio: 0.14, // 線同士の最低中心間隔（画面幅に対する割合）

  // 攻撃管理
  attackGapTime: 0.2           // 攻撃終了から次開始までの最低間隔（秒）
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
