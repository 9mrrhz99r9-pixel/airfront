'use strict';

window.createTaintSystem = function () {
  function spawnBossTentacles(side, context) {
    const { bossTentacles, player, W, H, boss } = context;

    // プレイヤーを狙う触手
    bossTentacles.push({
      x: player.x + side * 12,
      length: 0,
      maxLength: H + 50,
      speed: 900,
      retracting: false,
      alive: true
    });

    // ランダム位置を狙う触手
    const randomX = side === -1
      ? Math.random() * (W / 2)
      : W / 2 + Math.random() * (W / 2);

    bossTentacles.push({
      x: randomX,
      y: boss.y + 40,
      length: 0,
      maxLength: H,
      speed: 900,
      retracting: false,
      alive: true
    });
  }

  function spawnBossThirdTentacle(side, context) {
    const { bossTentacles, W, H, boss } = context;

    const randomX = side === -1
      ? Math.random() * (W / 2)
      : W / 2 + Math.random() * (W / 2);

    bossTentacles.push({
      x: randomX,
      y: boss.y + 40,
      length: 0,
      maxLength: H,
      speed: 900,
      retracting: false,
      alive: true
    });
  }

  function updateTentacles(dt, bossTentacles) {
    for (const t of bossTentacles) {
      if (!t.retracting) {
        t.length += t.speed * dt;

        if (t.length >= t.maxLength) {
          t.length = t.maxLength;
          t.retracting = true;
        }
      } else {
        t.length -= t.speed * dt;

        if (t.length <= 0) {
          t.alive = false;
        }
      }
    }

    return bossTentacles.filter(t => t.alive);
  }
  
    function updateBeamAttack(dt, context) {
    let {
      gameMode,
      boss,
      player,
      selectedBossDifficulty,
      bossBeamWarning,
      bossBeamTimer,
      bossBeams
    } = context;

    if (gameMode === 'boss' && boss && boss.active && boss.id === 'taint') {
      if (!bossBeamWarning) {
        bossBeamTimer -= dt;

        if (bossBeamTimer <= 0) {
          bossBeamWarning = {
            timer: 0.5,
            shotsFired: 0,
            firing: false,
            shotTimer: 0
          };
        }
      }

      if (bossBeamWarning) {
        if (!bossBeamWarning.firing) {
          bossBeamWarning.timer -= dt;

          if (bossBeamWarning.timer <= 0) {
            bossBeamWarning.firing = true;
            bossBeamWarning.shotTimer = 0;
          }
        }

        if (bossBeamWarning.firing) {
          bossBeamWarning.shotTimer -= dt;

          if (bossBeamWarning.shotTimer <= 0) {
            const dx = player.x - boss.x;
            const dy = player.y - (boss.y + 45);
            const distance = Math.hypot(dx, dy);
            const speed = 700;

            bossBeams.push({
              x: boss.x,
              y: boss.y + 45,
              vx: (dx / distance) * speed,
              vy: (dy / distance) * speed,
              length: 70,
              alive: true
            });

            bossBeamWarning.shotsFired++;

            if (
              bossBeamWarning.shotsFired >=
              (selectedBossDifficulty === 'EXPERT' ? 5 : 3)
            ) {
              bossBeamWarning = null;
              bossBeamTimer = 3 + Math.random() * 3;
            } else {
              bossBeamWarning.shotTimer = 0.5;
            }
          }
        }
      }
    }

    return {
      bossBeamWarning,
      bossBeamTimer,
      bossBeams
    };
  }
  
    function updateBeamMovement(dt, bossBeams, W, H) {
    for (const b of bossBeams) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;

      if (
        b.x < -100 || b.x > W + 100 ||
        b.y < -100 || b.y > H + 100
      ) {
        b.alive = false;
      }
    }

    return bossBeams.filter(b => b.alive);
  }
  
    function checkBeamCollision(player, bossBeams, shieldHp) {
    for (const b of bossBeams) {
      const length = Math.hypot(b.vx, b.vy);
      const dx = b.vx / length;
      const dy = b.vy / length;

      const px = player.x - b.x;
      const py = player.y - b.y;

      const projection = Math.max(
        0,
        Math.min(
          b.length,
          px * dx + py * dy
        )
      );

      const closestX = b.x + dx * projection;
      const closestY = b.y + dy * projection;

      if (
        Math.hypot(
          player.x - closestX,
          player.y - closestY
        ) < (shieldHp > 0 ? 26 : 19)
      ) {
        return true;
      }
    }

    return false;
  }
  
    function checkTentacleCollision(player, bossTentacles, shieldHp) {
    for (const t of bossTentacles) {
      if (
        Math.abs(player.x - t.x) < (shieldHp > 0 ? 21 : 14) &&
        player.y >= 0 &&
        player.y <= t.length
      ) {
        return true;
      }
    }

    return false;
  }
  
    function updateTentacleAttack(dt, context) {
    let {
      gameMode,
      boss,
      selectedBossDifficulty,
      leftTentacleTimer,
      rightTentacleTimer,
      leftThirdTentacleTimer,
      rightThirdTentacleTimer,
      bossTentacles,
      player,
      W,
      H
    } = context;

    if (gameMode === 'boss' && boss && boss.active && boss.id === 'taint') {
      leftTentacleTimer -= dt;
      rightTentacleTimer -= dt;

      if (leftTentacleTimer <= 0) {
        spawnBossTentacles(-1, { bossTentacles, player, W, H, boss });
        leftTentacleTimer = 3 + Math.random() * 2;
      }

      if (rightTentacleTimer <= 0) {
        spawnBossTentacles(1, { bossTentacles, player, W, H, boss });
        rightTentacleTimer = 3 + Math.random() * 2;
      }

      if (
        selectedBossDifficulty === 'HARD' ||
        selectedBossDifficulty === 'EXPERT'
      ) {
        leftThirdTentacleTimer -= dt;
        rightThirdTentacleTimer -= dt;

        if (leftThirdTentacleTimer <= 0) {
          spawnBossThirdTentacle(-1, { bossTentacles, W, H, boss });
          leftThirdTentacleTimer = 3 + Math.random() * 2;
        }

        if (rightThirdTentacleTimer <= 0) {
          spawnBossThirdTentacle(1, { bossTentacles, W, H, boss });
          rightThirdTentacleTimer = 3 + Math.random() * 2;
        }
      }
    }

    return {
      bossTentacles,
      leftTentacleTimer,
      rightTentacleTimer,
      leftThirdTentacleTimer,
      rightThirdTentacleTimer
    };
  }
  
    function resetTaintState() {
    return {
      bossTentacles: [],
      bossBeams: [],
      bossBeamWarning: null,
      bossBeamTimer: 5,
      leftTentacleTimer: 3,
      rightTentacleTimer: 4.5,
      leftThirdTentacleTimer: 6.5,
      rightThirdTentacleTimer: 6.5
    };
  }

  function resetTaintTentacleTimers() {
    return {
      leftTentacleTimer: 3,
      rightTentacleTimer: 4.5,
      leftThirdTentacleTimer: 6.5,
      rightThirdTentacleTimer: 6.5
    };
  }
  
    return {
    spawnBossTentacles,
    spawnBossThirdTentacle,
    updateTentacles,
    updateTentacleAttack,
    updateBeamAttack,
    updateBeamMovement,
    checkBeamCollision,
    checkTentacleCollision,
    resetTaintState,
    resetTaintTentacleTimers
  };
};
