'use strict';

// NOVA専用システム（PHASE 1：天体）
window.createNovaSystem = function () {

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

  function difficulty() {
    return NOVA_DIFFICULTY[selectedBossDifficulty] ||
      NOVA_DIFFICULTY.EASY;
  }

function nextExplosionInterval()
 function nextPillarInterval() {
  const d = difficulty();

  return randomRange(
    d.pillarIntervalMin,
    d.pillarIntervalMax
  );
}
{
  const base = difficulty().explosionInterval;
  const variation = NOVA_CONFIG.explosionIntervalVariation;

  return randomRange(
    base - variation,
    base + variation
  );
}

  function randomRange(min, max) {
    return min + Math.random() * (max - min);
  }

  // 惑星のパラメータを抽選する
  function rollPlanetParams(planet) {
    planet.sizeRatio = NOVA_CONFIG.planetSizeRatios[
      Math.floor(Math.random() * NOVA_CONFIG.planetSizeRatios.length)
    ];
    planet.r = W * planet.sizeRatio / 2;
    planet.orbitOffset = randomRange(
      NOVA_CONFIG.orbitRadiusOffsetMin,
      NOVA_CONFIG.orbitRadiusOffsetMax
    );
    planet.orbitSpeed = randomRange(
      NOVA_CONFIG.orbitSpeedMin,
      NOVA_CONFIG.orbitSpeedMax
    ) * (Math.random() < 0.5 ? -1 : 1);
    planet.imageIndex = Math.floor(Math.random() * 5);
    planet.maxHp = difficulty().planetHp;
    planet.hp = planet.maxHp;
  }

  function createPlanet(index) {
    const planet = {
      state: 'orbit',
      angle: index * Math.PI * 2 / NOVA_CONFIG.planetMax +
        Math.random() * 0.6,
      orbitOffset: 0,
      orbitSpeed: 0,
      sizeRatio: 0,
      r: 0,
      hp: 0,
      maxHp: 0,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      respawnTimer: 0,
      enterTimer: 0,
      enterFromX: 0,
      enterFromY: 0,
      imageIndex: 0,
      hitTimer: 0
    };
    rollPlanetParams(planet);
    return planet;
  }

  // NOVA 初期化
  function resetNova() {
    novaPlanets = [];
    for (let i = 0; i < NOVA_CONFIG.planetMax; i++) {
      novaPlanets.push(createPlanet(i));
    }
    novaPillars = [];

    novaAttack = null;
    novaAttackGapTimer = 0;

    novaLaunchTimer = difficulty().launchCooldown;
    novaExplosionTimer = nextExplosionInterval();
    novaPillarTimer = randomRange(
      difficulty().pillarIntervalMin,
      difficulty().pillarIntervalMax
    );

    novaGlowLevel = 0;
    novaFlashTimer = 0;
    novaHitTimer = 0;
    novaExplosionHitPending = false;
  }

  function orbitPosition(planet) {
    const orbitRadius = boss.w / 2 + planet.orbitOffset;
    return {
      x: boss.x + Math.cos(planet.angle) * orbitRadius,
      y: boss.y + Math.sin(planet.angle) * orbitRadius
    };
  }

  // 惑星を破壊状態にして復活タイマーを開始する
  function destroyPlanet(planet) {
    planet.state = 'destroyed';
    planet.respawnTimer = NOVA_CONFIG.respawnTime;

    // 射出準備中の惑星が壊れたら攻撃を中止する
    if (
      novaAttack &&
      novaAttack.type === 'launch' &&
      novaAttack.planet === planet
    ) {
      novaAttack = null;
      novaAttackGapTimer = NOVA_CONFIG.attackGapTime;
    }
  }

  function damagePlanet(planet, damage) {
    planet.hp -= damage;
    planet.hitTimer = 0.12;
    if (planet.hp <= 0) {
      destroyPlanet(planet);
    }
  }

  // 破壊された惑星を画面横から復活させる
  function respawnPlanet(planet) {
    rollPlanetParams(planet);
    planet.angle = Math.random() * Math.PI * 2;
    planet.state = 'entering';
    planet.enterTimer = NOVA_CONFIG.enterDuration;
    planet.enterFromX = Math.random() < 0.5
      ? -planet.r
      : W + planet.r;
    planet.enterFromY = boss.y;
    planet.x = planet.enterFromX;
    planet.y = planet.enterFromY;
  }

  // 惑星の更新
  function updatePlanets(dt) {
    for (const planet of novaPlanets) {
      planet.r = W * planet.sizeRatio / 2;
      if (planet.hitTimer > 0) {
        planet.hitTimer = Math.max(0, planet.hitTimer - dt);
      }

      if (planet.state === 'orbit') {
        planet.angle += planet.orbitSpeed * dt;
        const pos = orbitPosition(planet);
        planet.x = pos.x;
        planet.y = pos.y;

      } else if (planet.state === 'stopping') {
        // 射出前停止中は位置を固定する

      } else if (planet.state === 'entering') {
        planet.angle += planet.orbitSpeed * dt;
        planet.enterTimer -= dt;
        const progress = Math.max(
          0,
          Math.min(1, 1 - planet.enterTimer / NOVA_CONFIG.enterDuration)
        );
        const target = orbitPosition(planet);
        planet.x = planet.enterFromX +
          (target.x - planet.enterFromX) * progress;
        planet.y = planet.enterFromY +
          (target.y - planet.enterFromY) * progress;
        if (planet.enterTimer <= 0) {
          planet.state = 'orbit';
        }

      } else if (planet.state === 'launched') {
        planet.x += planet.vx * dt;
        planet.y += planet.vy * dt;
        const margin = 80;
        if (
          planet.x < -margin || planet.x > W + margin ||
          planet.y < -margin || planet.y > H + margin
        ) {
          destroyPlanet(planet);
        }

      } else if (planet.state === 'destroyed') {
        planet.respawnTimer -= dt;
        if (planet.respawnTimer <= 0) {
          respawnPlanet(planet);
        }
      }
    }
  }

  // 攻撃終了（次攻撃まで最低間隔を空ける）
  function finishAttack() {
    novaAttack = null;
    novaAttackGapTimer = NOVA_CONFIG.attackGapTime;
  }

  // 惑星射出攻撃の開始
  function startLaunchAttack() {
    const candidates = novaPlanets.filter(
      planet => planet.state === 'orbit'
    );
    if (candidates.length === 0) return false;

    const planet = candidates[
      Math.floor(Math.random() * candidates.length)
    ];
    planet.state = 'stopping';
    novaAttack = {
      type: 'launch',
      planet,
      timer: NOVA_CONFIG.launchStopTime
    };
    return true;
  }

  // 恒星爆発攻撃の開始
  function startExplosionAttack() {
    novaAttack = {
      type: 'explosion',
      timer: NOVA_CONFIG.explosionChargeTime
    };
  }

  // エネルギー柱攻撃の開始
  function startPillarAttack() {
    const count = NOVA_CONFIG.pillarCountMin + Math.floor(
      Math.random() *
      (NOVA_CONFIG.pillarCountMax - NOVA_CONFIG.pillarCountMin + 1)
    );
    const width = W * NOVA_CONFIG.pillarWidthRatio;
    const minSpacing = W * NOVA_CONFIG.pillarMinSpacingRatio;

    novaPillars = [];
    for (let i = 0; i < count; i++) {
      let x = null;
      for (let attempt = 0; attempt < 50; attempt++) {
        const candidate = width / 2 + 4 +
          Math.random() * (W - width - 8);
        if (
          novaPillars.every(
            pillar => Math.abs(pillar.x - candidate) >= minSpacing
          )
        ) {
          x = candidate;
          break;
        }
      }
      if (x === null) break;
      novaPillars.push({ x, width });
    }

    novaAttack = {
      type: 'pillar',
      phase: 'warning',
      timer: NOVA_CONFIG.pillarWarningTime
    };
  }

  // 恒星爆発の実行
  function detonateExplosion() {
    // 安全地帯の判定（惑星が壊れてもこの爆発中は維持される）
    const shields = novaPlanets.filter(
      planet =>
        planet.state === 'orbit' ||
        planet.state === 'stopping' ||
        planet.state === 'entering'
    );
    const safe = shields.some(planet =>
      player.y > planet.y &&
      Math.abs(player.x - planet.x) <=
        planet.r * NOVA_CONFIG.safeZoneWidthRatio
    );
    if (!safe) {
      novaExplosionHitPending = true;
    }

    // 惑星は耐久値を失う
    for (const planet of shields) {
      damagePlanet(planet, NOVA_CONFIG.explosionPlanetDamage);
    }

    novaGlowLevel = 0;
    novaFlashTimer = 0.35;
    novaExplosionTimer = nextExplosionInterval();
    finishAttack();
  }

  // 実行中攻撃の更新
  function updateAttack(dt) {
    if (!novaAttack) return;

    if (novaAttack.type === 'launch') {
      novaAttack.timer -= dt;
      if (novaAttack.timer <= 0) {
        const planet = novaAttack.planet;
        const angle = Math.atan2(
          player.y - planet.y,
          player.x - planet.x
        );
        novaPillarTimer = randomRange(
          difficulty().pillarIntervalMin,
          difficulty().pillarIntervalMax
        );
        planet.vx = Math.cos(angle) * speed;
        planet.vy = Math.sin(angle) * speed;
        planet.state = 'launched';
        novaLaunchTimer = difficulty().launchCooldown;
        finishAttack();
      }

    } else if (novaAttack.type === 'explosion') {
      novaAttack.timer -= dt;
      novaGlowLevel = Math.max(
        0,
        Math.min(
          1,
          1 - novaAttack.timer / NOVA_CONFIG.explosionChargeTime
        )
      );
      if (novaAttack.timer <= 0) {
        detonateExplosion();
      }

    } else if (novaAttack.type === 'pillar') {
      novaAttack.timer -= dt;
      if (novaAttack.timer <= 0) {
        if (novaAttack.phase === 'warning') {
          novaAttack.phase = 'active';
          novaAttack.timer = NOVA_CONFIG.pillarActiveTime;
        } else {
          novaPillars = [];
          novaPillarTimer = randomRange(
            NOVA_CONFIG.pillarIntervalMin,
            NOVA_CONFIG.pillarIntervalMax
          );
          finishAttack();
        }
      }
    }
  }

  // 次攻撃の開始判定（優先順位：恒星爆発 ＞ エネルギー柱 ＞ 惑星射出）
  function tryStartAttack(dt) {
    if (novaAttackGapTimer > 0) {
      novaAttackGapTimer -= dt;
      return;
    }

    if (novaExplosionTimer <= 0) {
      startExplosionAttack();
    } else if (novaPillarTimer <= 0) {
      startPillarAttack();
    } else if (novaLaunchTimer <= 0) {
      startLaunchAttack();
    }
  }

  // NOVA 更新処理
  function updateNova(dt) {
    if (!boss || boss.id !== 'nova') return;

    if (novaHitTimer > 0) {
      novaHitTimer = Math.max(0, novaHitTimer - dt);
    }
    if (novaFlashTimer > 0) {
      novaFlashTimer = Math.max(0, novaFlashTimer - dt);
    }

    // 登場中は降下のみ（攻撃タイマーは登場完了から計測）
    if (!boss.active) {
      boss.y += boss.speed * 2 * dt;
      const targetY = H * NOVA_CONFIG.targetYRatio;
      if (boss.y >= targetY) {
        boss.y = targetY;
        boss.active = true;
      }
      updatePlanets(dt);
      return;
    }

    novaLaunchTimer -= dt;
    novaExplosionTimer -= dt;
    novaPillarTimer -= dt;

    updatePlanets(dt);

    if (novaAttack) {
      updateAttack(dt);
    } else {
      tryStartAttack(dt);
    }
  }

  // プレイヤー弾を惑星が遮断する判定
  function checkPlanetBulletCollision(bullet) {
    if (!boss || !boss.active || boss.id !== 'nova') {
      return false;
    }

    for (const planet of novaPlanets) {
      if (planet.state === 'destroyed') continue;
      if (hit(bullet.x, bullet.y, 5, planet.x, planet.y, planet.r)) {
        bullet.dead = true;
        damagePlanet(planet, 1);
        return true;
      }
    }
    return false;
  }

  // 惑星・エネルギー柱とプレイヤーの接触判定
  function checkPlayerCollision(shieldHp) {
    if (!boss || !boss.active || boss.id !== 'nova') {
      return false;
    }

    const playerRadius = shieldHp > 0 ? 24 : 17;

    // エネルギー柱との接触
    if (
      novaAttack &&
      novaAttack.type === 'pillar' &&
      novaAttack.phase === 'active'
    ) {
      for (const pillar of novaPillars) {
        if (
          Math.abs(player.x - pillar.x) <=
          pillar.width / 2 + playerRadius
        ) {
          return true;
        }
      }
    }

    // 惑星との接触
    for (const planet of novaPlanets) {
      if (planet.state === 'destroyed') continue;
      if (
        hit(
          planet.x, planet.y, planet.r,
          player.x, player.y, playerRadius
        )
      ) {
        // 射出された惑星はプレイヤーに当たると消滅する
        if (planet.state === 'launched') {
          destroyPlanet(planet);
        }
        return true;
      }
    }

    return false;
  }

  // 恒星爆発のダメージ判定を取り出す
  function consumeExplosionHit() {
    const pending = novaExplosionHitPending;
    novaExplosionHitPending = false;
    return pending;
  }

  return {
    reset(context) {
      sync(context);
      resetNova();
    },

    update(dt, context) {
      sync(context);
      updateNova(dt);
    },

    checkPlanetBulletCollision,
    checkPlayerCollision,
    consumeExplosionHit
  };
};
