'use strict';

// =========================
// DREADNOUGHT 攻撃更新
// =========================
const dreadnoughtSystem = {
    update(dt, context) {
    const {
      gameMode,
      boss,
      selectedBossDifficulty,
      enemyBullets,
      W,
      CONFIG,
      player,
      enemySystem
    } = context;
    if (gameMode !== 'boss' || !boss || !boss.active || boss.id !== 'dreadnought') {
      return;
    }

    const laser = dreadnoughtLaser;

    const reloadDelay = {
      EASY: 5,
      NORMAL: 3,
      HARD: 0,
      EXPERT: 0
    }[selectedBossDifficulty] ?? 0;

    const rainMultiplier = {
      EASY: 1,
      NORMAL: 1,
      HARD: 1.5,
      EXPERT: 3
    }[selectedBossDifficulty] ?? 1;

    if (laser.reloadTimer > 0) {
      laser.reloadTimer -= dt;
    }

    dreadnoughtGuardTimer -= dt;

    if (dreadnoughtGuardTimer <= 0) {
      enemySystem.spawnDreadnoughtGuards();
      dreadnoughtGuardTimer = 8;
    }

    dreadnoughtRainTimer -= dt;

    if (dreadnoughtRainTimer <= 0) {
      enemyBullets.push({
        x: 20 + Math.random() * (W - 40),
        y: -10,
        r: 5,
        speed: CONFIG.enemyBulletSpeed * 1.25
      });

      dreadnoughtRainTimer = 0.4 / rainMultiplier;
    }

    if (!laser.charging && !laser.firing && laser.reloadTimer <= 0) {
      laser.charging = true;
      laser.chargeTimer = 2;
      laser.targetX = player.x;
      laser.targetY = player.y;
    }

    if (laser.charging) {
      laser.chargeTimer -= dt;

      if (laser.chargeTimer <= 0) {
        const dx = laser.targetX - boss.x;
        const dy = laser.targetY - (boss.y + 55);
        const distance = Math.hypot(dx, dy) || 1;

        laser.directionX = dx / distance;
        laser.directionY = dy / distance;

        laser.charging = false;
        laser.firing = true;
        laser.firingTimer = 3;
      }
    }

    if (laser.firing) {
      laser.firingTimer -= dt;

      if (laser.firingTimer <= 0) {
        laser.firing = false;
        laser.reloadTimer = reloadDelay;
      }
    }
  },
    checkLaserCollision(player, boss, shieldHp, W, H) {
    if (!boss || boss.id !== 'dreadnought' || !dreadnoughtLaser.firing) {
      return false;
    }

    const laser = dreadnoughtLaser;
    const startX = boss.x;
    const startY = boss.y + 55;
    const length = Math.hypot(W, H) * 1.5;

    const px = player.x - startX;
    const py = player.y - startY;

    const projection = Math.max(
      0,
      Math.min(
        length,
        px * laser.directionX + py * laser.directionY
      )
    );

    const closestX = startX + laser.directionX * projection;
    const closestY = startY + laser.directionY * projection;

    return Math.hypot(
      player.x - closestX,
      player.y - closestY
    ) < (shieldHp > 0 ? 34 : 27);
  },
};
