
'use strict';

// 敵の生成・出現管理
window.createEnemySystem = function (getState) {
  let CONFIG, enemies, guardGroups, enemyBullets, elapsed, W, H;

  function syncState() {
    ({
      CONFIG,
      enemies,
      guardGroups,
      enemyBullets,
      elapsed,
      W,
      H
    } = getState());
  }

  function activeEnemyCount() {
    syncState();
    return enemies.length + guardGroups.reduce(
      (sum, group) =>
        sum + group.members.filter(m => m.alive).length,
      0
    );
  }

  function currentEnemyLimit() {
    syncState();
    return CONFIG.enemyInitialLimit +
      Math.floor(elapsed / CONFIG.enemyLimitInterval) *
      CONFIG.enemyLimitIncrease;
  }

  function currentSpawnInterval() {
    syncState();
    return Math.max(
      CONFIG.enemySpawnMin,
      CONFIG.enemySpawnInterval -
      Math.floor(elapsed / CONFIG.enemyLimitInterval) *
      CONFIG.enemySpawnShorten
    );
  }

  function spawnEnemy() {
    syncState();
    const roll = Math.random();

    if (roll < 0.43) {
      enemies.push(makeEnemy('shooter', Math.random() * (W - 50) + 25));
    } else if (roll < 0.70) {
      enemies.push(makeEnemy('charger', Math.random() * (W - 50) + 25));
    } else if (roll < 0.85) {
      spawnGuardGroup();
    } else if (roll < 0.925) {
      enemies.push(makeEnemy('bomber', Math.random() * (W - 50) + 25));
    } else {
      enemies.push(makeEnemy('splitter', Math.random() * (W - 50) + 25));
    }
  }

  function makeEnemy(type, x) {
    syncState();
    const size = type === 'guard' ? 25 : 30;

    return {
      type, x, y: -35, w: size, h: size,
      hp: CONFIG.enemyHp[type],
      fireTimer: CONFIG.shooterFireInterval,
      age: 0,
      rushing: false,
      vx: 0,
      direction: Math.random() < 0.5 ? -1 : 1,

      stopY: type === 'bomber'
        ? H * 0.5
        : type === 'splitter'
          ? H * (0.2 + Math.random() * 0.3)
          : H * (0.25 + Math.random() * 0.15),

      isSplitterChild: false,
      splitPhase: 0,
      targetX: 0,
      targetY: 0,

      alive: true
    };
  }

  function spawnGuardGroup() {
    syncState();
    const count = Math.min(
      CONFIG.guardGroupSize,
      currentEnemyLimit() - activeEnemyCount()
    );

    if (count <= 0) return;

    const spacing = 34;
    const totalWidth = (count - 1) * spacing;
    const startX = Math.max(
      20,
      Math.min(W - totalWidth - 20, W / 2 - totalWidth / 2)
    );

    const members = [];

    for (let i = 0; i < count; i++) {
      members.push({
        x: startX + i * spacing,
        y: -30 - Math.floor(i / 5) * 30,
        w: 24,
        h: 24,
        hp: CONFIG.enemyHp.guard,
        alive: true
      });
    }

    guardGroups.push({
      members,
      direction: 1,
      stopped: false,
      stopY: H * 0.5
    });
  }

  function spawnDreadnoughtGuards() {
    syncState();
    for (const side of [-1, 1]) {
      const count = 3 + Math.floor(Math.random() * 3);
      const spacing = 34;

      const startX = side === -1
        ? 20
        : W - 20 - (count - 1) * spacing;

      const members = [];

      for (let i = 0; i < count; i++) {
        members.push({
          x: startX + i * spacing,
          y: -30 - Math.random() * 80,
          w: 24,
          h: 24,
          hp: CONFIG.enemyHp.guard,
          alive: true
        });
      }

      guardGroups.push({
        members,
        direction: side === -1 ? 1 : -1,
        stopped: false,
        stopY: H * (0.3 + Math.random() * 0.2)
      });
    }
  }

  // 通常敵と防御型集団の移動
  function updateMovement(dt, player) {
    syncState();

    for (const e of enemies) {
      e.age += dt;

      if (e.type === 'shooter') {
        const stopY = e.stopY;

        if (e.y < stopY) {
          e.y = Math.min(
            e.y + CONFIG.enemySpeed.shooter * dt,
            stopY
          );
        } else {
          const moveSpeed = 90;
          e.x += e.direction * moveSpeed * dt;

          if (e.x <= 25) {
            e.x = 25;
            e.direction = 1;
          }

          if (e.x >= W - 25) {
            e.x = W - 25;
            e.direction = -1;
          }
        }

        e.fireTimer -= dt;
        if (e.fireTimer <= 0) {
          getState().enemyBullets.push({
            x: e.x,
            y: e.y + 15,
            r: 5
          });
          e.fireTimer = CONFIG.shooterFireInterval;
        }

      } else if (e.type === 'charger') {
        if (!e.rushing && e.age >= CONFIG.chargerRushDelay) {
          e.rushing = true;
          e.vx = (player.x >= e.x ? 1 : -1) *
            CONFIG.chargerRushSpeed * 0.25;
        }

        if (e.rushing) {
          e.y += CONFIG.chargerRushSpeed * dt;
          e.x += e.vx * dt;
        } else {
          e.y += CONFIG.enemySpeed.charger * dt;
        }

      } else if (e.type === 'guard') {
        // 単体召喚された防御型（集団外）も動くようにする
        if (e.y < e.stopY) {
          e.y = Math.min(
            e.y + CONFIG.enemySpeed.guard * dt,
            e.stopY
          );
        } else {
          e.x += e.direction * CONFIG.guardSideSpeed * dt;
          if (e.x <= 25) {
            e.x = 25;
            e.direction = 1;
          }
          if (e.x >= W - 25) {
            e.x = W - 25;
            e.direction = -1;
          }
        }

      } else if (e.type === 'bomber') {
        if (e.y < e.stopY) {
          e.y = Math.min(
            e.y + CONFIG.enemySpeed.guard * dt,
            e.stopY
          );
        } else {
          e.x += e.direction * CONFIG.guardSideSpeed * dt;

          if (e.x <= 25) {
            e.x = 25;
            e.direction = 1;
          }

          if (e.x >= W - 25) {
            e.x = W - 25;
            e.direction = -1;
          }
        }

      } else if (e.type === 'splitter' && !e.isSplitterChild) {
        if (e.y < e.stopY) {
          e.y = Math.min(
            e.y + CONFIG.enemySpeed.guard * dt,
            e.stopY
          );
        } else {
          e.x += e.direction * CONFIG.guardSideSpeed * 1.5 * dt;

          if (e.x <= 25) {
            e.x = 25;
            e.direction = 1;
          }

          if (e.x >= W - 25) {
            e.x = W - 25;
            e.direction = -1;
          }
        }

      } else if (e.type === 'splitter' && e.isSplitterChild) {
        if (e.splitPhase === 0) {
          const splitSpeed = W * 0.2;
          e.x += e.direction * splitSpeed * dt;

          if (
            (e.direction === -1 && e.x <= e.targetX) ||
            (e.direction === 1 && e.x >= e.targetX)
          ) {
            e.x = e.targetX;

            e.targetX = player.x;
            e.targetY = player.y;

            const dx = e.targetX - e.x;
            const dy = e.targetY - e.y;
            const length = Math.hypot(dx, dy) || 1;
            const speed = CONFIG.chargerRushSpeed * 2;

            e.vx = dx / length * speed;
            e.vy = dy / length * speed;

            e.splitPhase = 1;
          }
        } else if (e.splitPhase === 1) {
          e.x += e.vx * dt;
          e.y += e.vy * dt;
        }
      }

      if (e.y > H + 50 || e.x < -60 || e.x > W + 60) {
        e.alive = false;
      }
    }

    // 移動後の画面外・撃破済み敵を除外
    const updatedEnemies = enemies.filter(e => e.alive);

    // 防御型集団の移動
    for (const group of guardGroups) {
      const lowest = Math.max(
        ...group.members.filter(m => m.alive).map(m => m.y),
        -999
      );

      if (!group.stopped && lowest >= group.stopY) {
        group.stopped = true;
      }

      for (const m of group.members) {
        if (!m.alive) continue;

        if (!group.stopped) {
          m.y += CONFIG.enemySpeed.guard * dt;
        } else {
          m.x += group.direction * CONFIG.guardSideSpeed * dt;
        }
      }

      if (group.stopped) {
        const alive = group.members.filter(m => m.alive);

        if (alive.length) {
          const left = Math.min(...alive.map(m => m.x - m.w / 2));
          const right = Math.max(...alive.map(m => m.x + m.w / 2));

          if (right >= W - 8) group.direction = -1;
          if (left <= 8) group.direction = 1;
        }
      }
    }

    return { enemies: updatedEnemies };
  }

  // 敵弾の移動と画面外削除
  function updateEnemyBullets(dt) {
    syncState();

    for (const b of enemyBullets) {
      if (b.vx !== undefined && b.vy !== undefined) {
        b.x += b.vx * dt;
        b.y += b.vy * dt;
      } else {
        b.y += (b.speed || CONFIG.enemyBulletSpeed) * dt;
      }
    }

    return enemyBullets.filter(b =>
      b.x > -30 && b.x < W + 30 &&
      b.y > -30 && b.y < H + 30
    );
  }

  return {
    activeEnemyCount,
    currentEnemyLimit,
    currentSpawnInterval,
    spawnEnemy,
    makeEnemy,
    spawnDreadnoughtGuards,
    updateMovement,
    updateEnemyBullets
  };
};
