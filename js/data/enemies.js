
'use strict';

// =========================
// 敵関連設定
// =========================
const ENEMY_CONFIG = {
  enemyInitialLimit: 8,
  enemyLimitIncrease: 2,
  enemyLimitInterval: 30,
  enemySpawnInterval: 1.35,
  enemySpawnShorten: 0.08,
  enemySpawnMin: 0.35,

  enemySpeed: {
    shooter: 75,
    charger: 62,
    guard: 48
  },

  enemyHp: {
    shooter: 2,
    charger: 3,
    guard: 1,
    bomber: 1,
    splitter: 3
  },

  enemyScore: {
    shooter: 120,
    charger: 200,
    guard: 40,
    bomber: 100,
    splitter: 200
  },

  shooterFireInterval: 3,
  enemyBulletSpeed: 230,
  chargerRushDelay: 2.8,
  chargerRushSpeed: 180,
  guardGroupSize: 5,
  guardSideSpeed: 38
};
