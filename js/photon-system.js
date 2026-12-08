'use strict';

// PHOTON専用システム
window.createPhotonSystem = function () {

  // game.js側の状態を受け取る
  let W = 0;
  let H = 0;
  let boss = null;
  let player = null;
  let selectedBossDifficulty = null;

  function sync(context) {
    W = context.W;
    H = context.H;
    boss = context.boss;
    player = context.player;
    selectedBossDifficulty = context.selectedBossDifficulty;
  }

  // ここに既存のPHOTON処理を移動する
// PHOTON 初期化
function resetPhoton() {
  const forms = ['single', 'cluster', 'rough'];

  photonForm =
    forms[Math.floor(Math.random() * forms.length)];

  photonState = 'intro';

  photonIntroTimer = 3;
  photonWarpTimer = 15 + Math.random() * 5;
  photonWarpPhaseTimer = 0;

  photonMoveAngle = Math.random() * Math.PI * 2;

  photonAttack = null;
  photonAttackTimer = 0;
  photonAttackCooldown = 0;

  photonPillars = [];
  photonBullets = [];
  photonOrbs = [];
  photonParticles = [];

  photonFlashTimer = 0;
  photonHitTimer = 0;
}

// PHOTON 更新処理
function updatePhoton(dt) {
  if (!boss || boss.id !== 'photon') return;

// 攻撃開始時の閃光タイマー
if (photonFlashTimer > 0) {
  photonFlashTimer = Math.max(
    0,
    photonFlashTimer - dt
  );
}

    // 被弾演出タイマーの更新
  if (photonHitTimer > 0) {
    photonHitTimer = Math.max(0, photonHitTimer - dt);
  }

  // 光粒子の移動と寿命の更新
  for (const p of photonParticles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
  }

  // 寿命が尽きた光粒子を削除
  photonParticles = photonParticles.filter(
    p => p.life > 0
  );

  // 出現状態
  if (photonState === 'intro') {
    boss.active = false;
    photonIntroTimer -= dt;

    if (photonIntroTimer <= 0) {
      photonIntroTimer = 0;
      photonState = 'normal';
      boss.active = true;
    }

    return;
  }

      // 瞬間移動中
  if (
    photonState === 'warp_pre' ||
    photonState === 'warp_hidden' ||
    photonState === 'warp_post'
  ) {
    updatePhotonWarp(dt);
    return;
  }

  // 通常戦闘状態
  if (photonState === 'normal') {
    boss.active = true;

    photonWarpTimer -= dt;

    // 攻撃終了後に瞬間移動を開始
    if (photonWarpTimer <= 1 && photonAttack === null) {
      photonState = 'warp_pre';
      photonWarpPhaseTimer = 1;
      return;
    }

            if (photonForm === 'single') {
      updatePhotonSingleMovement(dt);

    } else if (photonForm === 'rough') {
      updatePhotonRoughMovement(dt);
    }

    // 攻撃状態の更新
    updatePhotonAttack(dt);
  }
}

// PHOTON 単結晶型の移動
function updatePhotonSingleMovement(dt) {
  const speed = W * 0.15;
  const radius = boss.w / 2;

  const minX = W * 0.05 + radius;
  const maxX = W * 0.95 - radius;
  const minY = H * 0.03 + radius;
  const maxY = Math.max(minY, H * 0.38 - radius);

  boss.x += Math.cos(photonMoveAngle) * speed * dt;
  boss.y += Math.sin(photonMoveAngle) * speed * dt;

  // 左右の境界で反射
  if (boss.x < minX || boss.x > maxX) {
    boss.x = Math.max(minX, Math.min(maxX, boss.x));
    photonMoveAngle = Math.PI - photonMoveAngle;
  }

  // 上下の境界で反射
  if (boss.y < minY || boss.y > maxY) {
    boss.y = Math.max(minY, Math.min(maxY, boss.y));
    photonMoveAngle = -photonMoveAngle;
  }
}

// PHOTON 原石型の移動
function updatePhotonRoughMovement(dt) {
  const speed = W * 0.1;
  const radius = boss.w / 2;

  const minX = W * 0.05 + radius;
  const maxX = W * 0.95 - radius;

  // 高さを固定
  boss.y = H * 0.2;

  // プレイヤーから離れる方向へ移動
  if (player.x < boss.x) {
    boss.x += speed * dt;
  } else if (player.x > boss.x) {
    boss.x -= speed * dt;
  }

  // 移動範囲を制限
  boss.x = Math.max(minX, Math.min(maxX, boss.x));
}

// PHOTON 瞬間移動先と形態の決定
function changePhotonForm() {
  const forms = ['single', 'cluster', 'rough']
    .filter(form => form !== photonForm);

  photonForm =
    forms[Math.floor(Math.random() * forms.length)];

  const radius = boss.w / 2;

  const minX = W * 0.05 + radius;
  const maxX = W * 0.95 - radius;
  const minY = H * 0.03 + radius;
  const maxY = Math.max(minY, H * 0.38 - radius);

  if (photonForm === 'cluster') {
    boss.x = W / 2;
    boss.y = H * 0.2;

  } else {
    const oldX = boss.x;
    const oldY = boss.y;

    for (let i = 0; i < 20; i++) {
      boss.x = minX + Math.random() * (maxX - minX);

      boss.y = photonForm === 'single'
        ? minY + Math.random() * (maxY - minY)
        : H * 0.2;

      const distance = Math.hypot(
        boss.x - oldX,
        boss.y - oldY
      );

      if (distance >= W * 0.25) break;
    }
  }

  photonMoveAngle = Math.random() * Math.PI * 2;
}

// PHOTON 瞬間移動の更新
function updatePhotonWarp(dt) {
  if (photonState === 'warp_pre') {
    photonWarpPhaseTimer -= dt;

    if (photonWarpPhaseTimer <= 0) {
      photonState = 'warp_hidden';
      photonWarpPhaseTimer = 0.5;
      boss.active = false;
    }

  } else if (photonState === 'warp_hidden') {
    photonWarpPhaseTimer -= dt;

    if (photonWarpPhaseTimer <= 0) {
      changePhotonForm();

      photonState = 'warp_post';
      photonWarpPhaseTimer = 1;
      boss.active = true;
    }

  } else if (photonState === 'warp_post') {
    photonWarpPhaseTimer -= dt;

    if (photonWarpPhaseTimer <= 0) {
      photonState = 'normal';
      photonWarpTimer = 15 + Math.random() * 5;
    }
  }
}

// PHOTON 被弾時の光粒子生成
function spawnPhotonHitParticles(x, y) {
  for (let i = 0; i < 12; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 40 + Math.random() * 100;

    photonParticles.push({
      x: x,
      y: y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: 1 + Math.random() * 2,
      life: 0.3 + Math.random() * 0.3
    });
  }
}

// PHOTON 攻撃終了処理
function finishPhotonAttack() {
  const config =
    PHOTON_DIFFICULTY[selectedBossDifficulty]
    || PHOTON_DIFFICULTY.EASY;

  photonAttack = null;
  photonAttackTimer = 0;
  photonAttackCooldown = config.attackCooldown;
}

// PHOTON 攻撃管理
function updatePhotonAttack(dt) {
  
    // 光柱の状態更新
  updatePhotonPillars(dt);
  
  // 光弾の状態更新
updatePhotonBullets(dt);

 // 光球の状態更新
updatePhotonOrbs(dt);

  // 攻撃中の処理
  if (photonAttack !== null) {

        if (photonAttack.type === 'converging') {
      updatePhotonConvergingAttack(dt);

    } else if (photonAttack.type === 'moving') {
  updatePhotonMovingAttack();
} else if (photonAttack.type === 'fan') {
  updatePhotonFanAttack(dt);
} else if (photonAttack.type === 'spiral') {
  updatePhotonSpiralAttack(dt);
} else if (photonAttack.type === 'wave') {
  updatePhotonWaveAttack(dt);
} else if (photonAttack.type === 'split') {
  updatePhotonSplitAttack(dt);
} else if (photonAttack.type === 'stagnant') {
  updatePhotonStagnantAttack();
} else if (photonAttack.type === 'falling') {
  updatePhotonFallingAttack();
} else if (photonAttack.type === 'single_orb') {
  updatePhotonSingleOrbAttack();
} else if (photonAttack.type === 'triple_orb') {
  updatePhotonTripleOrbAttack();
}

    return;
  }

  // 攻撃間隔のカウントダウン
  photonAttackCooldown = Math.max(
    0, photonAttackCooldown - dt
  );

  // 瞬間移動が近い場合は新しい攻撃を開始しない
  if (photonWarpTimer <= 1) return;

    // 攻撃開始条件
  if (photonAttackCooldown <= 0) {
  photonFlashTimer = 0.2;

  if (photonForm === 'single') {
    if (Math.random() < 0.5) {
      startPhotonConvergingAttack();
    } else {
      startPhotonMovingAttack();
    }
  } else if (photonForm === 'cluster') {
  const attacks = [
    startPhotonFanAttack,
    startPhotonSpiralAttack,
    startPhotonWaveAttack,
    startPhotonSplitAttack,
    startPhotonStagnantAttack
  ];

  const attack = attacks[
    Math.floor(Math.random() * attacks.length)
  ];

      attack();
  } else if (photonForm === 'rough') {
    const attacks = [
      startPhotonFallingAttack,
      startPhotonSingleOrbAttack,
      startPhotonTripleOrbAttack
    ];

    const attack = attacks[
      Math.floor(Math.random() * attacks.length)
    ];

    attack();
  }
}
}

// PHOTON 収束光柱の生成
function spawnPhotonConvergingPillar() {
  photonPillars.push({
    type: 'converging',
    x: player.x,
    width: W * 0.3,
    startWidth: W * 0.3,
    endWidth: W * 0.05,
    phase: 'converging',
    timer: 1.5,
    alpha: 0.2,
    damagePending: false,
    dead: false
  });
}

// PHOTON 収束光柱の攻撃開始
function startPhotonConvergingAttack() {
  const count = 1 + Math.floor(Math.random() * 3);

  photonAttack = {
    type: 'converging',
    remaining: count - 1
  };

  photonAttackTimer = 1;

  // 最初の光柱を即座に生成
  spawnPhotonConvergingPillar();
}

// PHOTON 収束光柱の攻撃更新
function updatePhotonConvergingAttack(dt) {
  if (photonAttack?.type !== 'converging') return;

  if (photonAttack.remaining > 0) {
    photonAttackTimer -= dt;

    if (photonAttackTimer <= 0) {
      spawnPhotonConvergingPillar();

      photonAttack.remaining--;
      photonAttackTimer += 1;
    }
  }

  // 全光柱が消滅したら攻撃終了
  if (
    photonAttack.remaining === 0 &&
    photonPillars.length === 0
  ) {
    finishPhotonAttack();
  }
}

// PHOTON 光柱の更新
function updatePhotonPillars(dt) {
    for (const p of photonPillars) {

    // 移動光柱の更新
        if (p.type === 'moving') {
      p.previousX = p.x;
      p.damageActive = p.phase === 'moving';

      p.timer -= dt;

      if (p.phase === 'extending') {
        const progress = Math.max(
          0, Math.min(1, 1 - p.timer / 0.8)
        );

        p.height = H * progress;

        if (p.timer <= 0) {
          p.height = H;
          p.phase = 'moving';
          p.timer = 0.4;
        }

      } else if (p.phase === 'moving') {
        const progress = Math.max(
          0, Math.min(1, 1 - p.timer / 0.4)
        );

        p.x = p.startX +
          (p.targetX - p.startX) * progress;

        if (p.timer <= 0) {
          p.x = p.targetX;
          p.phase = 'fade';
          p.timer = 0.3;
        }

      } else if (p.phase === 'fade') {
        p.alpha = Math.max(0, p.timer / 0.3);

        if (p.timer <= 0) {
          p.dead = true;
        }
      }

      continue;
    }

    if (p.type !== 'converging') continue;

    p.timer -= dt;

    if (p.phase === 'converging') {
      const progress = Math.max(
        0, Math.min(1, 1 - p.timer / 1.5)
      );

      // 光柱の幅を縮小
      p.width =
        p.startWidth +
        (p.endWidth - p.startWidth) * progress;

      // 徐々に不透明にする
      p.alpha = 0.2 + 0.8 * progress;

      // 収束完了
      if (p.timer <= 0) {
        p.width = p.endWidth;
        p.alpha = 1;
        p.damagePending = true;
        p.phase = 'fade';
        p.timer = 0.3;
      }

    } else if (p.phase === 'fade') {
      p.alpha = Math.max(0, p.timer / 0.3);

      if (p.timer <= 0) {
        p.dead = true;
      }
    }
  }

  photonPillars = photonPillars.filter(p => !p.dead);
}



// PHOTON 移動光柱の生成
function spawnPhotonMovingPillar() {
  const width = W * 0.02;
  const x = width / 2 + Math.random() * (W - width);

  const direction = x < W / 2 ? 1 : -1;

  photonPillars.push({
    type: 'moving',
    x: x,
    startX: x,
    targetX: x + direction * W * 0.3,
    width: width,
    height: 0,
    phase: 'extending',
    timer: 0.8,
    alpha: 1,
    dead: false
  });
}

// PHOTON 移動光柱の攻撃開始
function startPhotonMovingAttack() {
  photonAttack = {
    type: 'moving'
  };

  spawnPhotonMovingPillar();
}

// PHOTON 移動光柱の攻撃更新
function updatePhotonMovingAttack() {
  if (photonAttack?.type !== 'moving') return;

  // 光柱が完全に消滅したら攻撃終了
  if (photonPillars.length === 0) {
    finishPhotonAttack();
  }
}

// PHOTON 光弾の生成
function spawnPhotonBullet(x, y, angle, speed) {
  const bullet = {
    x: x,
    y: y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    r: 5,
    type: 'normal',
    dead: false
  };

  photonBullets.push(bullet);

  return bullet;
}

// PHOTON 光弾の更新
function updatePhotonBullets(dt) {
  for (const b of [...photonBullets]) {
    if (b.dead) continue;

    // 停滞型光弾の処理
if (b.type === 'stagnant' && !b.released) {
  b.waitTimer -= dt;

  if (b.waitTimer <= 0) {
    b.waitTimer = 0;
    b.released = true;
    b.vx = 0;
    b.vy = 250;
  } else {
    continue;
  }
}

// 光弾の移動
if (b.type === 'wave') {
  b.waveTime += dt;

  b.x = b.baseX + Math.sin(
    b.waveTime * Math.PI * 2 / b.period
  ) * b.amplitude;

  b.y += b.vy * dt;

  // 波状弾は画面下に出たときのみ削除
  if (b.y > H + b.r) {
    b.dead = true;
  }

  continue;
}

b.x += b.vx * dt;
b.y += b.vy * dt;

// 分裂型光弾の処理
if (b.type === 'split' && b.splitRemaining > 0) {
  b.splitTimer -= dt;

  if (b.splitTimer <= 0) {
    for (const direction of [-1, 1]) {
      const angle =
        b.angle + direction * Math.PI / 6;

      const child = spawnPhotonBullet(
        b.x,
        b.y,
        angle,
        140
      );

      child.type = 'split';
      child.angle = angle;
      child.splitRemaining = b.splitRemaining - 1;
      child.splitTimer = 0.5;
    }

    b.dead = true;
    continue;
  }
}

    // 画面外に出た光弾を削除
    if (
      b.x < -b.r ||
      b.x > W + b.r ||
      b.y < -b.r ||
      b.y > H + b.r
    ) {
      b.dead = true;
    }
  }

  photonBullets = photonBullets.filter(b => !b.dead);
}

// PHOTON 扇状弾幕の生成
function spawnPhotonFanVolley(volleyIndex) {
  const bulletCounts = {
    EASY: 5,
    NORMAL: 7,
    HARD: 9,
    EXPERT: 13
  };

  const count = bulletCounts[selectedBossDifficulty] ?? 5;

  const spread = Math.PI * 2 / 3;
  const spacing = spread / (count - 1);

  // 交互に発射角度を半間隔ずらす
  const offset = volleyIndex % 2 === 0
    ? 0
    : spacing / 2;

  for (let i = 0; i < count; i++) {
    const angle =
      Math.PI / 2 - spread / 2 +
      spacing * i + offset;

    spawnPhotonBullet(
      boss.x,
      boss.y,
      angle,
      200
    );
  }
}

// PHOTON 扇状弾幕の開始
function startPhotonFanAttack() {
  photonAttack = {
    type: 'fan',
    volleyIndex: 1,
    totalVolleys: 5
  };

  photonAttackTimer = 0.4;

  // 1回目の弾幕を即座に発射
  spawnPhotonFanVolley(0);
}

// PHOTON 扇状弾幕の更新
function updatePhotonFanAttack(dt) {
  if (photonAttack?.type !== 'fan') return;

  // 残りの弾幕を発射
  if (photonAttack.volleyIndex < photonAttack.totalVolleys) {
    photonAttackTimer -= dt;

    if (photonAttackTimer <= 0) {
      spawnPhotonFanVolley(photonAttack.volleyIndex);

      photonAttack.volleyIndex++;
      photonAttackTimer += 0.4;
    }
  }

  // 全ての光弾が消滅したら攻撃終了
  if (
    photonAttack.volleyIndex >= photonAttack.totalVolleys &&
    photonBullets.length === 0
  ) {
    finishPhotonAttack();
  }
}

// PHOTON 螺旋状弾幕の生成
function spawnPhotonSpiralVolley(angle) {
  const armCounts = {
    EASY: 2,
    NORMAL: 3,
    HARD: 4,
    EXPERT: 5
  };

  const count = armCounts[selectedBossDifficulty] ?? 2;

  for (let i = 0; i < count; i++) {
    const bulletAngle =
      angle + Math.PI * 2 * i / count;

    spawnPhotonBullet(
      boss.x,
      boss.y,
      bulletAngle,
      160
    );
  }
}

// PHOTON 螺旋状弾幕の開始
function startPhotonSpiralAttack() {
  photonAttack = {
    type: 'spiral',
    elapsed: 0,
    duration: 4,
    angle: 0
  };

  photonAttackTimer = 0.15;

  // 最初の光弾を発射
  spawnPhotonSpiralVolley(photonAttack.angle);
}

// PHOTON 螺旋状弾幕の更新
function updatePhotonSpiralAttack(dt) {
  if (photonAttack?.type !== 'spiral') return;

  photonAttack.elapsed += dt;

  // 4秒間の連続発射
  if (photonAttack.elapsed < photonAttack.duration) {
    photonAttackTimer -= dt;

    while (photonAttackTimer <= 0) {
      // 発射角度を27度ずつ回転
      photonAttack.angle += Math.PI * 0.15;

      spawnPhotonSpiralVolley(photonAttack.angle);

      photonAttackTimer += 0.15;
    }
  }

  // 全ての光弾が消滅したら攻撃終了
  if (
    photonAttack.elapsed >= photonAttack.duration &&
    photonBullets.length === 0
  ) {
    finishPhotonAttack();
  }
}

// PHOTON 波状弾幕の生成
function spawnPhotonWaveRow() {
  const bulletCounts = {
    EASY: 4,
    NORMAL: 5,
    HARD: 6,
    EXPERT: 6
  };

  const count = bulletCounts[selectedBossDifficulty] ?? 4;

  for (let i = 0; i < count; i++) {
    const x = W * (i + 0.5) / count;

    const b = spawnPhotonBullet(
      x,
      0,
      Math.PI / 2,
      180
    );

    b.type = 'wave';
    b.baseX = x;
    b.waveTime = 0;
    b.amplitude = W * 0.1;
    b.period = 2;
  }
}

// PHOTON 波状弾幕の開始
function startPhotonWaveAttack() {
  photonAttack = {
    type: 'wave',
    rowsFired: 1,
    totalRows: 6
  };

  photonAttackTimer = 0.5;

  spawnPhotonWaveRow();
}

// PHOTON 波状弾幕の更新
function updatePhotonWaveAttack(dt) {
  if (photonAttack?.type !== 'wave') return;

  if (photonAttack.rowsFired < photonAttack.totalRows) {
    photonAttackTimer -= dt;

    if (photonAttackTimer <= 0) {
      spawnPhotonWaveRow();

      photonAttack.rowsFired++;
      photonAttackTimer += 0.5;
    }
  }

  // 全ての光弾が消滅したら攻撃終了
  if (
    photonAttack.rowsFired >= photonAttack.totalRows &&
    photonBullets.length === 0
  ) {
    finishPhotonAttack();
  }
}

// PHOTON 分裂型弾幕の生成
function spawnPhotonSplitBullet() {
  const splitCounts = {
    EASY: 1,
    NORMAL: 2,
    HARD: 3,
    EXPERT: 4
  };

  const angle =
    Math.PI / 2 +
    (Math.random() - 0.5) * Math.PI / 3;

  const b = spawnPhotonBullet(
    boss.x,
    boss.y,
    angle,
    140
  );

  b.type = 'split';
  b.angle = angle;
  b.splitRemaining =
    splitCounts[selectedBossDifficulty] ?? 1;
  b.splitTimer = 0.5;
}

// PHOTON 分裂型弾幕の開始
function startPhotonSplitAttack() {
  photonAttack = {
    type: 'split',
    shotsFired: 1,
    totalShots: 3
  };

  photonAttackTimer = 0.8;

  spawnPhotonSplitBullet();
}

// PHOTON 分裂型弾幕の更新
function updatePhotonSplitAttack(dt) {
  if (photonAttack?.type !== 'split') return;

  if (photonAttack.shotsFired < photonAttack.totalShots) {
    photonAttackTimer -= dt;

    if (photonAttackTimer <= 0) {
      spawnPhotonSplitBullet();

      photonAttack.shotsFired++;
      photonAttackTimer += 0.8;
    }
  }

  // 全ての光弾が消滅したら攻撃終了
  if (
    photonAttack.shotsFired >= photonAttack.totalShots &&
    photonBullets.length === 0
  ) {
    finishPhotonAttack();
  }
}

// PHOTON 停滞型弾幕の生成
function spawnPhotonStagnantBullets() {
  const bulletCounts = {
    EASY: 12,
    NORMAL: 18,
    HARD: 24,
    EXPERT: 36
  };

  const count = bulletCounts[selectedBossDifficulty] ?? 12;

  // 回避可能な安全地帯を設定
  const safeX = W * (0.2 + Math.random() * 0.6);
  const safeRadius = 35;

  for (let i = 0; i < count; i++) {
    let x;

    do {
      x = W * (0.05 + Math.random() * 0.9);
    } while (Math.abs(x - safeX) < safeRadius);

    const y = H * (0.1 + Math.random() * 0.3);

    const b = spawnPhotonBullet(x, y, Math.PI / 2, 0);

    b.type = 'stagnant';
    b.waitTimer = 1.5;
    b.released = false;
  }
}

// PHOTON 停滞型弾幕の開始
function startPhotonStagnantAttack() {
  photonAttack = {
    type: 'stagnant'
  };

  spawnPhotonStagnantBullets();
}

// PHOTON 停滞型弾幕の更新
function updatePhotonStagnantAttack() {
  if (photonAttack?.type !== 'stagnant') return;

  // 全ての光弾が消滅したら攻撃終了
  if (photonBullets.length === 0) {
    finishPhotonAttack();
  }
}

// PHOTON 光球の生成
function spawnPhotonOrb(x, y, diameter, angle) {
  const config =
    PHOTON_DIFFICULTY[selectedBossDifficulty] ||
    PHOTON_DIFFICULTY.EASY;

  const orb = {
    x: x,
    y: y,
    r: diameter / 2,
    angle: angle,
    speed: 600,
    vx: 0,
    vy: 0,
    phase: 'charging',
    chargeTime: config.chargeTime,
    chargeTimer: config.chargeTime,
    particles: [],
    trail: [],
    flashTimer: 0,
    dead: false
  };

  photonOrbs.push(orb);

  return orb;
}

// PHOTON 光球の更新
function updatePhotonOrbs(dt) {
  for (const orb of [...photonOrbs]) {
  if (orb.dead) continue;

    // チャージ中
if (orb.phase === 'charging') {
  updatePhotonOrbParticles(orb, dt);

  orb.chargeTimer -= dt;

      if (orb.chargeTimer <= 0) {

  // 三連光球の1・2回目の発射
  if (orb.isTripleSource && orb.shotsRemaining > 1) {
    releasePhotonTripleOrb(orb);
    continue;
  }

  orb.chargeTimer = 0;
        orb.phase = 'flying';
        orb.particles = [];
        orb.flashTimer = 0.15;

        orb.vx = Math.cos(orb.angle) * orb.speed;
        orb.vy = Math.sin(orb.angle) * orb.speed;
      }

      continue;
    }

    // 発射後の移動
    if (orb.phase === 'flying') {
      
      // 発射時の閃光タイマー
orb.flashTimer = Math.max(
  0,
  orb.flashTimer - dt
);
      // 移動前の位置を残光として記録
orb.trail.push({
  x: orb.x,
  y: orb.y,
  life: 0.2
});

// 光球の移動
orb.x += orb.vx * dt;
orb.y += orb.vy * dt;

// 残光の寿命を更新
for (const t of orb.trail) {
  t.life -= dt;
}

// 消滅した残光を削除
orb.trail = orb.trail.filter(t => t.life > 0);

      // 画面外に出た光球を削除
      if (
        orb.x < -orb.r ||
        orb.x > W + orb.r ||
        orb.y < -orb.r ||
        orb.y > H + orb.r
      ) {
        orb.dead = true;
      }
    }
  }

  photonOrbs = photonOrbs.filter(orb => !orb.dead);
}

// PHOTON 光球の集束粒子生成
function spawnPhotonOrbParticle(orb) {
  const angle = Math.random() * Math.PI * 2;
  const distance = orb.r * (1.3 + Math.random() * 0.7);

  orb.particles.push({
    x: orb.x + Math.cos(angle) * distance,
    y: orb.y + Math.sin(angle) * distance,
    speed: orb.r * (1.5 + Math.random()),
    size: 1 + Math.random() * 2
  });
}

// PHOTON 光球の集束粒子更新
function updatePhotonOrbParticles(orb, dt) {
  // チャージ中に粒子を生成
  if (orb.phase === 'charging') {
    if (Math.random() < dt * 40) {
      spawnPhotonOrbParticle(orb);
    }
  }

  for (const p of orb.particles) {
    const dx = orb.x - p.x;
    const dy = orb.y - p.y;
    const distance = Math.hypot(dx, dy);

    const move = p.speed * dt;

    if (distance <= orb.r * 0.2 + move) {
      p.dead = true;
      continue;
    }

    p.x += dx / distance * move;
    p.y += dy / distance * move;
  }

  orb.particles = orb.particles.filter(p => !p.dead);
}

// PHOTON 落下光球の生成
function spawnPhotonFallingOrbs() {
  const diameter = W * 0.3;
  const y = H * 0.2;

  const safePositions = [0.1, 0.5, 0.9];

  const safeX = W * safePositions[
    Math.floor(Math.random() * safePositions.length)
  ];

  const safeDistance = diameter / 2 + 29;

  const positions = [];

  for (let side = 0; side < 2; side++) {
    const minX = W * (side === 0 ? 0.15 : 0.5);
    const maxX = W * (side === 0 ? 0.5 : 0.85);

    const candidates = [];

    for (let i = 0; i <= 100; i++) {
      const x = minX + (maxX - minX) * i / 100;

      if (Math.abs(x - safeX) >= safeDistance) {
        candidates.push(x);
      }
    }

    if (candidates.length === 0) return;

    positions.push(candidates[
      Math.floor(Math.random() * candidates.length)
    ]);
  }

  for (const x of positions) {
    spawnPhotonOrb(x, y, diameter, Math.PI / 2);
  }
}

// PHOTON 落下光球の開始
function startPhotonFallingAttack() {
  photonAttack = {
    type: 'falling'
  };

  spawnPhotonFallingOrbs();
}

// PHOTON 落下光球の更新
function updatePhotonFallingAttack() {
  if (photonAttack?.type !== 'falling') return;

  // 全ての光球が消滅したら攻撃終了
  if (photonOrbs.length === 0) {
    finishPhotonAttack();
  }
}

// PHOTON 単発光球の生成
function spawnPhotonSingleOrb() {
  const x = W * 0.5;
  const y = H * 0.35;
  const diameter = W * 0.4;

  // チャージ開始時のプレイヤー位置を狙う
  const angle = Math.atan2(
    player.y - y,
    player.x - x
  );

  spawnPhotonOrb(x, y, diameter, angle);
}

// PHOTON 単発光球の開始
function startPhotonSingleOrbAttack() {
  photonAttack = {
    type: 'single_orb'
  };

  spawnPhotonSingleOrb();
}

// PHOTON 単発光球の更新
function updatePhotonSingleOrbAttack() {
  if (photonAttack?.type !== 'single_orb') return;

  // 光球が消滅したら攻撃終了
  if (photonOrbs.length === 0) {
    finishPhotonAttack();
  }
}

// PHOTON 三連光球の開始
function startPhotonTripleOrbAttack() {
  const x = W * 0.5;
  const y = H * 0.35;
  const diameter = W * 0.2;

  const angle = Math.atan2(
    player.y - y,
    player.x - x
  );

  const orb = spawnPhotonOrb(
    x, y, diameter, angle
  );

  orb.isTripleSource = true;
  orb.shotsRemaining = 3;

  photonAttack = {
    type: 'triple_orb'
  };
}

// PHOTON 三連光球の複製発射
function releasePhotonTripleOrb(orb) {
  const shot = spawnPhotonOrb(
    orb.x,
    orb.y,
    orb.r * 2,
    orb.angle
  );

  // 複製した光球を即座に発射
  shot.phase = 'flying';
  shot.chargeTimer = 0;
  shot.flashTimer = 0.15;

  shot.vx = Math.cos(shot.angle) * shot.speed;
  shot.vy = Math.sin(shot.angle) * shot.speed;

  // 元の光球を再チャージ
  orb.shotsRemaining--;
  orb.chargeTimer = orb.chargeTime;
  orb.particles = [];

  // 次の発射方向を決定
  orb.angle = Math.atan2(
    player.y - orb.y,
    player.x - orb.x
  );
}

// PHOTON 三連光球の更新
function updatePhotonTripleOrbAttack() {
  if (photonAttack?.type !== 'triple_orb') return;

  // 全ての光球が消滅したら攻撃終了
  if (photonOrbs.length === 0) {
    finishPhotonAttack();
  }
}
  return {
    reset(context) {
      sync(context);
      resetPhoton();
    },

    update(dt, context) {
      sync(context);
      updatePhoton(dt);
    },

    spawnHitParticles(x, y, context) {
      sync(context);
      spawnPhotonHitParticles(x, y);
    }
  };
};
