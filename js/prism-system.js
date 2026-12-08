
'use strict';

// PRISM専用システム
window.createPrismSystem = function (getState, setState) {

  // PRISMの状態
  let prismUnits;
  let prismState;
  let prismIntroTimer;
  let prismOrbitAngle;
  let prismAttack;
  let prismLastAttack;
  let prismAttackTimer;
  let prismAttackCooldown;
  let prismMoveDirection;
  let prismFanStartSide;
  let prismTransition;
  let prismVolleyCount;
  let prismCrossingCount;
  let prismFireTimer;
  let prismBullets;
  let prismParticles;

  // 外部状態の取得
  function syncFromState() {
    const s = getState();

    prismUnits = s.prismUnits;
    prismState = s.prismState;
    prismIntroTimer = s.prismIntroTimer;
    prismOrbitAngle = s.prismOrbitAngle;
    prismAttack = s.prismAttack;
    prismLastAttack = s.prismLastAttack;
    prismAttackTimer = s.prismAttackTimer;
    prismAttackCooldown = s.prismAttackCooldown;
    prismMoveDirection = s.prismMoveDirection;
    prismFanStartSide = s.prismFanStartSide;
    prismTransition = s.prismTransition;
    prismVolleyCount = s.prismVolleyCount;
    prismCrossingCount = s.prismCrossingCount;
    prismFireTimer = s.prismFireTimer;
    prismBullets = s.prismBullets;
    prismParticles = s.prismParticles;

    W = s.W;
    H = s.H;
    boss = s.boss;
    selectedBossDifficulty = s.selectedBossDifficulty;
  }

  // 外部状態への反映
  function syncToState() {
    setState({
      prismUnits,
      prismState,
      prismIntroTimer,
      prismOrbitAngle,
      prismAttack,
      prismLastAttack,
      prismAttackTimer,
      prismAttackCooldown,
      prismMoveDirection,
      prismFanStartSide,
      prismTransition,
      prismVolleyCount,
      prismCrossingCount,
      prismFireTimer,
      prismBullets,
      prismParticles
    });
  }

  // 初期化
  function reset() {
    syncFromState();
    resetPrism();
    syncToState();
  }

  // 戦闘更新
  function update(dt) {
    syncFromState();
    updatePrism(dt);
    syncToState();
  }

  // 被弾エフェクト
  function spawnHitParticles(x, y) {
    syncFromState();
    spawnPrismHitParticles(x, y);
    syncToState();
  }

  // ここに既存のPRISM処理を移動する

  return {
    reset,
    update,
    spawnHitParticles
  };
};
