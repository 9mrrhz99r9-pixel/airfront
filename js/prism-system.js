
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
  let W, H, boss, selectedBossDifficulty;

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
// PRISM 初期化
function resetPrism() {
  prismUnits = [
    {
      x: W / 2,
      y: -30,
      angle: 0,
      hitTimer: 0,
      mirrored: false
    },
    {
      x: W / 2,
      y: -30,
      angle: 0,
      hitTimer: 0,
      mirrored: true
    }
  ];

  prismState = 'intro';
  prismIntroTimer = PRISM_CONFIG.introDuration;
  prismOrbitAngle = 0;

  prismAttack = null;
  prismLastAttack = null;
  prismAttackTimer = 0;
  prismAttackCooldown = 0;

  prismMoveDirection = 1;
  prismTransition = null;

  prismVolleyCount = 0;
  prismCrossingCount = 0;
  prismFireTimer = 0;

  prismBullets = [];
  prismParticles = [];
}

// PRISM 左右対称の座標・角度設定
function setPrismPosition(x, y, angle = 0) {
  if (prismUnits.length !== 2) return;

  prismUnits[0].x = x;
  prismUnits[0].y = y;
  prismUnits[0].angle = angle;

  prismUnits[1].x = W - x;
  prismUnits[1].y = y;
  prismUnits[1].angle = -angle;
}

// PRISM 通常移動
function updatePrismOrbit(dt) {
  prismOrbitAngle +=
    Math.PI * 2 / PRISM_CONFIG.orbitPeriod * dt;

  prismOrbitAngle %= Math.PI * 2;

  const position =
    getPrismOrbitPosition(prismOrbitAngle, W, H, PRISM_CONFIG);

  setPrismPosition(position.x, position.y);
}

// PRISM 登場演出
function updatePrismIntro(dt) {
  prismIntroTimer = Math.max(
    0,
    prismIntroTimer - dt
  );

  const progress =
    1 - prismIntroTimer / PRISM_CONFIG.introDuration;

  const eased =
    progress * progress * (3 - 2 * progress);

  const target = getPrismOrbitPosition(0, W, H, PRISM_CONFIG);

  const x = W / 2 + (target.x - W / 2) * eased;
  const y = -30 + (target.y + 30) * eased;

  setPrismPosition(x, y);

  if (prismIntroTimer <= 0) {
    prismOrbitAngle = 0;
    prismState = 'orbit';
    boss.active = true;

    const config =
      PRISM_DIFFICULTY[selectedBossDifficulty] ||
      PRISM_DIFFICULTY.EASY;

    prismAttackCooldown = config.attackCooldown;
  }
}

// PRISM 更新処理
function updatePrism(dt) {
  updatePrismParticles(dt);
  updatePrismBullets(dt);

  for (const unit of prismUnits) {
    unit.hitTimer = Math.max(
      0,
      unit.hitTimer - dt
    );
  }

  // 登場演出
  if (prismState === 'intro') {
    updatePrismIntro(dt);
    return;
  }

  // 通常移動
  if (prismState === 'orbit') {
    updatePrismOrbit(dt);

    prismAttackCooldown = Math.max(
      0,
      prismAttackCooldown - dt
    );

    if (prismAttackCooldown <= 0) {
      preparePrismAttack();
    }

    return;
  }

  // 攻撃開始位置への移動
  if (prismState === 'positioning') {
    updatePrismPositioning(dt);
    return;
  }

  // 攻撃中
  if (prismState === 'attack') {
    updatePrismAttack(dt);
    return;
  }

  // 楕円軌道への復帰
  if (prismState === 'return') {
    updatePrismReturn(dt);
  }
}

// PRISM 指定座標への移動
function movePrismTo(targetX, targetY, dt) {
  const unit = prismUnits[0];

  const dx = targetX - unit.x;
  const dy = targetY - unit.y;
  const distance = Math.hypot(dx, dy);

  const speed = W * PRISM_CONFIG.transitionSpeed;
  const step = speed * dt;

  if (distance <= step) {
    setPrismPosition(targetX, targetY);
    return true;
  }

  setPrismPosition(
    unit.x + dx / distance * step,
    unit.y + dy / distance * step
  );

  return false;
}

// PRISM 攻撃開始準備
function preparePrismAttack() {
  prismAttack = selectPrismAttack();

  let targetX = prismUnits[0].x;
  const targetY = H * PRISM_CONFIG.attackY;

  if (prismAttack === 'fan') {
    targetX = Math.max(
      W * PRISM_CONFIG.minX,
      Math.min(W * PRISM_CONFIG.maxX, targetX)
    );

  } else if (prismAttack === 'sweep') {
    targetX = W * PRISM_CONFIG.sweepPositionX;

  } else if (prismAttack === 'crossing') {
    targetX = W * PRISM_CONFIG.minX;
  }

  prismTransition = {
    x: targetX,
    y: targetY
  };

  prismState = 'positioning';
}

// PRISM 攻撃開始
function startPrismAttack() {
  prismState = 'attack';

  prismAttackTimer = 0;
  prismFireTimer = 0;
  prismVolleyCount = 0;
  prismCrossingCount = 0;

  prismTransition = null;

  if (prismAttack === 'fan') {
  prismMoveDirection =
    prismUnits[0].x < W / 2 ? 1 : -1;

  prismFanStartSide =
    prismUnits[0].x < W / 2 ? 1 : -1;

  updatePrismFanAngle(0);

} else if (prismAttack === 'sweep') {
    setPrismPosition(
      prismUnits[0].x,
      prismUnits[0].y,
      -PRISM_CONFIG.sweepAngle / 2
    );

  } else if (prismAttack === 'crossing') {
    prismMoveDirection = 1;
  }
}

// PRISM 最も近い軌道位置の計算
function findPrismNearestOrbitAngle() {
  const unit = prismUnits[0];

  let nearestAngle = 0;
  let nearestDistance = Infinity;

  for (let i = 0; i < 360; i++) {
    const angle = i * Math.PI / 180;
    const position = getPrismOrbitPosition(angle, W, H, PRISM_CONFIG);

    const distance = Math.hypot(
      position.x - unit.x,
      position.y - unit.y
    );

    if (distance < nearestDistance) {
      nearestDistance = distance;
      nearestAngle = angle;
    }
  }

  return nearestAngle;
}

// PRISM 攻撃終了
function finishPrismAttack() {
  const config =
    PRISM_DIFFICULTY[selectedBossDifficulty] ||
    PRISM_DIFFICULTY.EASY;

  prismLastAttack = prismAttack;
  prismAttack = null;
  prismAttackTimer = 0;
  prismAttackCooldown = config.attackCooldown;

  prismOrbitAngle = findPrismNearestOrbitAngle();

  const target =
    getPrismOrbitPosition(prismOrbitAngle, W, H, PRISM_CONFIG);

  prismTransition = {
    x: target.x,
    y: target.y
  };

  prismState = 'return';
}

// PRISM 軌道復帰処理
function updatePrismReturn(dt) {
  prismAttackCooldown = Math.max(
    0,
    prismAttackCooldown - dt
  );

  // 次の攻撃を優先
  if (prismAttackCooldown <= 0) {
    preparePrismAttack();
    return;
  }

  const arrived = movePrismTo(
    prismTransition.x,
    prismTransition.y,
    dt
  );

  // 軌道への復帰完了
  if (arrived) {
    prismTransition = null;
    prismState = 'orbit';
  }
}

// PRISM 攻撃開始位置への移動
function updatePrismPositioning(dt) {
  const arrived = movePrismTo(
    prismTransition.x,
    prismTransition.y,
    dt
  );

  if (arrived) {
    startPrismAttack();
  }
}

// PRISM 扇状弾幕の発射
function firePrismFan() {
  const count = PRISM_CONFIG.fanBulletCount;
  const spread = PRISM_CONFIG.fanSpread;

  for (const unit of prismUnits) {
    for (let i = 0; i < count; i++) {
      const offset =
        -spread / 2 + spread * i / (count - 1);

      spawnPrismBullet(
        unit.x,
        unit.y,
        unit.angle + offset,
        PRISM_CONFIG.fanBulletSpeed
      );
    }
  }
}

// PRISM 扇状弾幕中の移動
function updatePrismFanMovement(dt) {
  const unit = prismUnits[0];

  const minX = W * PRISM_CONFIG.minX;
  const maxX = W * PRISM_CONFIG.maxX;
  const speed = W * PRISM_CONFIG.fanMoveSpeed;

  let x = unit.x +
    prismMoveDirection * speed * dt;

  if (x <= minX) {
    x = minX;
    prismMoveDirection = 1;
  } else if (x >= maxX) {
    x = maxX;
    prismMoveDirection = -1;
  }

  setPrismPosition(
    x,
    H * PRISM_CONFIG.attackY,
    unit.angle
  );
}

// PRISM 扇状弾幕の角度更新
function updatePrismFanAngle(progress) {
  const swing = PRISM_CONFIG.fanSwing;

  progress = Math.max(0, Math.min(1, progress));

  const wave =
    2 * Math.abs(progress * 2 - 1) - 1;

  const angle =
    -prismFanStartSide * swing * wave;

  setPrismPosition(
    prismUnits[0].x,
    prismUnits[0].y,
    angle
  );
}

// PRISM 扇状弾幕の更新
function updatePrismFanAttack(dt) {
  const config =
    PRISM_DIFFICULTY[selectedBossDifficulty] ||
    PRISM_DIFFICULTY.EASY;

  const interval = PRISM_CONFIG.fanInterval;
  const duration =
    (config.fanVolleys - 1) * interval;

  prismAttackTimer += dt;
  prismFireTimer -= dt;

  updatePrismFanMovement(dt);

  updatePrismFanAngle(
    prismAttackTimer / duration
  );

  while (
    prismFireTimer <= 0 &&
    prismVolleyCount < config.fanVolleys
  ) {
    updatePrismFanAngle(
      prismVolleyCount / (config.fanVolleys - 1)
    );

    firePrismFan();

    prismVolleyCount++;
    prismFireTimer += interval;
  }

  if (prismVolleyCount >= config.fanVolleys) {
    finishPrismAttack();
  }
}

// PRISM 回転連射弾幕の更新
function updatePrismSweepAttack(dt) {
  const duration = PRISM_CONFIG.sweepDuration;
  const interval = PRISM_CONFIG.sweepInterval;
  const sweep = PRISM_CONFIG.sweepAngle;

  prismAttackTimer += dt;

  const progress = Math.min(
    1,
    prismAttackTimer / duration
  );

  const angle = -sweep / 2 + sweep * progress;

  setPrismPosition(
    prismUnits[0].x,
    prismUnits[0].y,
    angle
  );

  prismFireTimer -= dt;

  while (
    prismFireTimer <= 0 &&
    prismVolleyCount < Math.round(duration / interval)
  ) {
    const shotAngle =
      -sweep / 2 +
      sweep * prismVolleyCount * interval / duration;

    for (let i = 0; i < prismUnits.length; i++) {
      const unit = prismUnits[i];

      spawnPrismBullet(
        unit.x,
        unit.y,
        i === 0 ? shotAngle : -shotAngle,
        PRISM_CONFIG.sweepBulletSpeed
      );
    }

    prismVolleyCount++;
    prismFireTimer += interval;
  }

  if (prismAttackTimer >= duration) {
    finishPrismAttack();
  }
}

// PRISM 交差移動弾幕中の移動
function updatePrismCrossingMovement(dt) {
  const minX = W * PRISM_CONFIG.minX;
  const maxX = W * PRISM_CONFIG.maxX;
  const speed = W * PRISM_CONFIG.crossingMoveSpeed;

  let x = prismUnits[0].x +
    prismMoveDirection * speed * dt;

  if (x >= maxX && prismMoveDirection === 1) {
    x = maxX;
    prismMoveDirection = -1;
    prismCrossingCount++;

  } else if (x <= minX && prismMoveDirection === -1) {
    x = minX;
    prismMoveDirection = 1;
    prismCrossingCount++;
  }

  setPrismPosition(
    x,
    H * PRISM_CONFIG.attackY,
    0
  );
}

// PRISM 交差移動弾幕の更新
function updatePrismCrossingAttack(dt) {
  const config =
    PRISM_DIFFICULTY[selectedBossDifficulty] ||
    PRISM_DIFFICULTY.EASY;

  updatePrismCrossingMovement(dt);

  prismFireTimer -= dt;

  while (prismFireTimer <= 0) {
    for (const unit of prismUnits) {
      spawnPrismBullet(
        unit.x,
        unit.y,
        0,
        PRISM_CONFIG.crossingBulletSpeed
      );
    }

    prismFireTimer += PRISM_CONFIG.crossingInterval;
  }

  if (prismCrossingCount >= config.crossingCount) {
    finishPrismAttack();
  }
}

// PRISM 攻撃更新
function updatePrismAttack(dt) {
  switch (prismAttack) {
    case 'fan':
      updatePrismFanAttack(dt);
      break;

    case 'sweep':
      updatePrismSweepAttack(dt);
      break;

    case 'crossing':
      updatePrismCrossingAttack(dt);
      break;
  }
}

// PRISM 攻撃パターン抽選
function selectPrismAttack() {
  const attacks = [
    'fan',
    'sweep',
    'crossing'
  ];

  const candidates = attacks.filter(
    attack => attack !== prismLastAttack
  );

  return candidates[
    Math.floor(Math.random() * candidates.length)
  ];
}

// PRISM 弾幕生成
function spawnPrismBullet(x, y, angle, speed) {
  prismBullets.push({
    x: x,
    y: y,
    vx: -Math.sin(angle) * speed,
    vy: Math.cos(angle) * speed,
    r: PRISM_CONFIG.bulletRadius,
    dead: false
  });
}

// PRISM 弾幕更新
function updatePrismBullets(dt) {
  for (const b of prismBullets) {
    if (b.dead) continue;

    b.x += b.vx * dt;
    b.y += b.vy * dt;

    if (
      b.x < -b.r ||
      b.x > W + b.r ||
      b.y < -b.r ||
      b.y > H + b.r
    ) {
      b.dead = true;
    }
  }

  prismBullets = prismBullets.filter(
    b => !b.dead
  );
}

// PRISM 被弾パーティクル生成
function spawnPrismHitParticles(x, y) {
  for (let i = 0; i < 12; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 40 + Math.random() * 100;
    const life = 0.3 + Math.random() * 0.3;

    prismParticles.push({
      x: x,
      y: y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: 1 + Math.random() * 2,
      life: life,
      maxLife: life
    });
  }
}

// PRISM パーティクル更新
function updatePrismParticles(dt) {
  for (const p of prismParticles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
  }

  prismParticles = prismParticles.filter(
    p => p.life > 0
  );
}
  return {
    reset,
    update,
    spawnHitParticles
  };
};
