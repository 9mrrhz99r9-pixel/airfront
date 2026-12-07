
'use strict';

// 敵の生成・出現管理
window.createEnemySystem = function (getState) {
  let CONFIG, enemies, guardGroups, elapsed, W, H;

  function syncState() {
    ({
      CONFIG,
      enemies,
      guardGroups,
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

  return {
    activeEnemyCount,
    currentEnemyLimit,
    currentSpawnInterval,
    spawnEnemy,
    makeEnemy,
    spawnDreadnoughtGuards
  };
};
