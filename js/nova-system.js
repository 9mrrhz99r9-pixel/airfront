'use strict';

// NOVA専用システム（PHASE 1：天体）
window.createNovaSystem = function () {

  // game.js側の状態を受け取る
  let W = 0;
  let H = 0;
  let boss = null;
  let player = null;
  let selectedBossDifficulty = null;
  let novaShieldHpForBeam = 0;

  function sync(context) {
    W = context.W;
    H = context.H;
    boss = context.boss;
    player = context.player;
    selectedBossDifficulty = context.selectedBossDifficulty;
    if (context.shieldHp !== undefined) {
      novaShieldHpForBeam = context.shieldHp;
    }
  }

  function difficulty() {
    return NOVA_DIFFICULTY[selectedBossDifficulty] ||
      NOVA_DIFFICULTY.EASY;
  }

  function nextExplosionInterval() {
    const base = difficulty().explosionInterval;
    const variation = NOVA_CONFIG.explosionIntervalVariation;

    return randomRange(
      base - variation,
      base + variation
    );
  }

  function nextPillarInterval() {
    const d = difficulty();

    return randomRange(
      d.pillarIntervalMin,
      d.pillarIntervalMax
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
      launchDrawAngle: 0,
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
    novaPillarTimer = nextPillarInterval();

    novaGlowLevel = 0;
    novaFlashTimer = 0;
    novaHitTimer = 0;
    novaExplosionHitPending = false;

    novaPhase = 1;
    novaPhaseState = 'battle';
    novaPhaseTimer = 0;
    novaWhiteoutAlpha = 0;
    novaCoreScale = 0;
    novaRocks = [];
    novaRockAngle = 0;
    novaPulsationTime = 0;
    novaBeam = null;
    novaBeamTimer = 0;
    novaExpandTimer = 0;
    novaBeamHitPending = false;
  }

  function orbitPosition(planet) {
  const mainRadius = boss.w / 2;
  const orbitRadius =
    mainRadius + planet.r + mainRadius * 0.5;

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
        novaPillarTimer = nextPillarInterval();
        const launchSpeed = randomRange(
  NOVA_CONFIG.launchSpeedMin,
  NOVA_CONFIG.launchSpeedMax
);

planet.vx = Math.cos(angle) * launchSpeed;
planet.vy = Math.sin(angle) * launchSpeed;
        planet.launchDrawAngle = planet.angle - Math.PI / 2;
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
          novaPillarTimer = nextPillarInterval();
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


  // =========================
  // フェーズ2
  // =========================

  // 岩石の生成（形状・亀裂・色に個体差をつける）
  function createRock(index) {
    const vertexCount = 9 + Math.floor(Math.random() * 4);
    const vertices = [];
    for (let i = 0; i < vertexCount; i++) {
      vertices.push({
        angle: i / vertexCount * Math.PI * 2,
        radiusRatio: randomRange(0.72, 1.05)
      });
    }
    const cracks = [];
    const crackCount = 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < crackCount; i++) {
      const startAngle = Math.random() * Math.PI * 2;
      cracks.push({
        startAngle,
        midAngle: startAngle + randomRange(-0.4, 0.4),
        endAngle: startAngle + randomRange(-0.7, 0.7),
        lengthRatio: randomRange(0.45, 0.9)
      });
    }
    return {
      angleOffset: index / NOVA_CONFIG.rockCount * Math.PI * 2 +
        randomRange(-0.18, 0.18),
      sizeRatio: randomRange(
        NOVA_CONFIG.rockSizeRatioMin,
        NOVA_CONFIG.rockSizeRatioMax
      ),
      r: 0,
      x: 0,
      y: 0,
      gatherFromRadius: 0,
      vertices,
      cracks,
      lightness: randomRange(9, 16),
      imageIndex: index
    };
  }

  // フェーズ2移行の開始
  function startTransition() {
    novaPhaseState = 'transition';
    novaPhaseTimer = 0;
    novaAttack = null;
    novaPillars = [];
    novaBeam = null;
    novaExplosionHitPending = false;
    novaBeamHitPending = false;
  }

  // 岩石の集合開始（本体と惑星が消えた時点）
  function startRockGathering() {
    novaPlanets = [];
    novaRocks = [];
    for (let i = 0; i < NOVA_CONFIG.rockCount; i++) {
      const rock = createRock(i);
      rock.gatherFromRadius = W * randomRange(0.65, 0.85);
      novaRocks.push(rock);
    }
    novaRockAngle = 0;
    novaCoreScale = 0.25;
  }

  // 岩石の位置更新
  function updateRocks(dt) {
    const expanding =
      novaAttack && novaAttack.type === 'expand';
    if (novaPhaseState === 'battle' && novaPhase === 2 && !expanding) {
      novaRockAngle += NOVA_CONFIG.rockRotateSpeed * dt;
    }
    novaPulsationTime += dt;

    const pulsation = Math.sin(
      novaPulsationTime / NOVA_CONFIG.rockPulsationPeriod *
      Math.PI * 2
    ) * NOVA_CONFIG.rockPulsationAmp;
    const baseOrbitRadius = W * NOVA_CONFIG.rockOrbitRatio + pulsation;

    for (const rock of novaRocks) {
      rock.r = W * rock.sizeRatio / 2;
      const angle = rock.angleOffset + novaRockAngle;
      let orbitRadius = baseOrbitRadius;

      if (novaPhaseState === 'transition') {
        // 集合中は外側から軌道位置へ近づく
        const formStart =
          NOVA_CONFIG.transitionGlowTime +
          NOVA_CONFIG.transitionWhiteoutTime;
        const progress = Math.max(0, Math.min(1,
          (novaPhaseTimer - formStart) /
          NOVA_CONFIG.transitionFormTime
        ));
        const eased = 1 - Math.pow(1 - progress, 3);
        orbitRadius = rock.gatherFromRadius +
          (baseOrbitRadius - rock.gatherFromRadius) * eased;
      } else if (expanding) {
        orbitRadius = novaAttack.currentRadius;
      }

      rock.x = boss.x + Math.cos(angle) * orbitRadius;
      rock.y = boss.y + Math.sin(angle) * orbitRadius;
      rock.angle = angle;
    }
  }

  // 移行演出の更新（全体5秒）
  function updateTransition(dt) {
    novaPhaseTimer += dt;
    const glowTime = NOVA_CONFIG.transitionGlowTime;
    const whiteoutEnd = glowTime + NOVA_CONFIG.transitionWhiteoutTime;
    const totalTime = whiteoutEnd + NOVA_CONFIG.transitionFormTime;

    if (novaPhaseTimer < glowTime) {
      // 発光が段階的に強まる
      novaGlowLevel = novaPhaseTimer / glowTime;
      novaWhiteoutAlpha = 0;
      updatePlanets(dt);
    } else if (novaPhaseTimer < whiteoutEnd) {
      // 最大輝度で画面を覆う
      novaGlowLevel = 1;
      novaWhiteoutAlpha = Math.min(1,
        (novaPhaseTimer - glowTime) /
        NOVA_CONFIG.transitionWhiteoutTime * 2
      );
      updatePlanets(dt);
    } else {
      if (novaPhase === 1) {
        // 本体と惑星が消え、小さなコアと岩石が現れる
        novaPhase = 2;
        novaGlowLevel = 0;
        startRockGathering();
      }
      novaWhiteoutAlpha = Math.max(0,
        1 - (novaPhaseTimer - whiteoutEnd) / 0.5
      );
      novaCoreScale = Math.min(1,
        0.25 + (novaPhaseTimer - whiteoutEnd) /
        NOVA_CONFIG.transitionFormTime * 0.75
      );
      updateRocks(dt);
    }

    if (novaPhaseTimer >= totalTime) {
      novaPhaseState = 'wait';
      novaPhaseTimer = 0;
      novaWhiteoutAlpha = 0;
      novaCoreScale = 1;
    }
  }

  // 待機の更新（形成完了後2秒、攻撃なし）
  function updateWait(dt) {
    novaPhaseTimer += dt;
    updateRocks(dt);
    if (novaPhaseTimer >= NOVA_CONFIG.phase2WaitTime) {
      novaPhaseState = 'battle';
      novaPhaseTimer = 0;
      novaAttack = null;
      novaAttackGapTimer = 0;
      novaBeamTimer = 0; // 最初の攻撃はコアビーム
      novaExpandTimer = difficulty().expandInterval;
    }
  }

  // コアビーム攻撃の開始
  function startBeamAttack() {
    novaBeam = {
      shotsLeft: difficulty().beamCount,
      phase: 'charge',
      timer: NOVA_CONFIG.beamChargeFirstTime,
      targetX: player.x,
      targetY: player.y
    };
    novaAttack = { type: 'beam' };
  }

  // コアビームの発射判定
  function fireBeam() {
    const dx = novaBeam.targetX - boss.x;
    const dy = novaBeam.targetY - boss.y;
    const length = Math.hypot(dx, dy) || 1;
    const ux = dx / length;
    const uy = dy / length;
    // コアから記録位置を越えて画面端まで伸びる線分との距離
    const px = player.x - boss.x;
    const py = player.y - boss.y;
    const projection = Math.max(0, px * ux + py * uy);
    const closestX = boss.x + ux * projection;
    const closestY = boss.y + uy * projection;
    const distance = Math.hypot(
      player.x - closestX,
      player.y - closestY
    );
    // 防壁展開中は当たり判定を少し大きくする（既存仕様）
    const shieldHp = novaShieldHpForBeam;
    const playerRadius = shieldHp > 0 ? 24 : 17;
    if (distance < playerRadius + NOVA_CONFIG.beamHalfWidth) {
      novaBeamHitPending = true;
    }
  }

  // 岩石の拡張攻撃の開始
  function startExpandAttack() {
    const playerLineY = H - 140;
    novaAttack = {
      type: 'expand',
      phase: 'stop',
      timer: NOVA_CONFIG.expandStopTime,
      baseRadius: W * NOVA_CONFIG.rockOrbitRatio,
      expandRadius: (playerLineY - boss.y) +
        NOVA_CONFIG.expandMargin,
      currentRadius: W * NOVA_CONFIG.rockOrbitRatio
    };
  }

  // フェーズ2攻撃の更新
  function updatePhase2Attack(dt) {
    if (!novaAttack) return;

    if (novaAttack.type === 'beam') {
      novaBeam.timer -= dt;
      if (novaBeam.timer <= 0) {
        if (novaBeam.phase === 'charge') {
          fireBeam();
          novaBeam.phase = 'flash';
          novaBeam.timer = NOVA_CONFIG.beamFlashTime;
        } else {
          novaBeam.shotsLeft--;
          if (novaBeam.shotsLeft > 0) {
            novaBeam.phase = 'charge';
            novaBeam.timer = NOVA_CONFIG.beamChargeTime;
            novaBeam.targetX = player.x;
            novaBeam.targetY = player.y;
          } else {
            novaBeam = null;
            novaBeamTimer = difficulty().beamInterval;
            finishAttack();
          }
        }
      }
    } else if (novaAttack.type === 'expand') {
      novaAttack.timer -= dt;
      const attack = novaAttack;
      if (attack.phase === 'expand') {
        const progress = Math.max(0, Math.min(1,
          1 - attack.timer / NOVA_CONFIG.expandTime
        ));
        const eased = 1 - Math.pow(1 - progress, 2);
        attack.currentRadius = attack.baseRadius +
          (attack.expandRadius - attack.baseRadius) * eased;
      } else if (attack.phase === 'retract') {
        const progress = Math.max(0, Math.min(1,
          1 - attack.timer / NOVA_CONFIG.retractTime
        ));
        const eased = progress * progress;
        attack.currentRadius = attack.expandRadius +
          (attack.baseRadius - attack.expandRadius) * eased;
      }
      if (attack.timer <= 0) {
        if (attack.phase === 'stop') {
          attack.phase = 'expand';
          attack.timer = NOVA_CONFIG.expandTime;
        } else if (attack.phase === 'expand') {
          attack.currentRadius = attack.expandRadius;
          attack.phase = 'hold';
          attack.timer = NOVA_CONFIG.expandHoldTime;
        } else if (attack.phase === 'hold') {
          attack.phase = 'retract';
          attack.timer = NOVA_CONFIG.retractTime;
        } else {
          novaExpandTimer = difficulty().expandInterval;
          finishAttack();
        }
      }
    }
  }

  // フェーズ2次攻撃の開始判定（優先順位：拡張 ＞ コアビーム）
  function tryStartPhase2Attack(dt) {
    if (novaAttackGapTimer > 0) {
      novaAttackGapTimer -= dt;
      return;
    }
    if (novaExpandTimer <= 0) {
      startExpandAttack();
    } else if (novaBeamTimer <= 0) {
      startBeamAttack();
    }
  }

  // フェーズ2戦闘の更新
  function updatePhase2Battle(dt) {
    novaBeamTimer -= dt;
    novaExpandTimer -= dt;
    if (novaAttack) {
      updatePhase2Attack(dt);
    } else {
      tryStartPhase2Attack(dt);
    }
    updateRocks(dt);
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

    if (novaPhaseState === 'transition') {
      updateTransition(dt);
      return;
    }
    if (novaPhaseState === 'wait') {
      updateWait(dt);
      return;
    }
    if (novaPhase === 2) {
      updatePhase2Battle(dt);
      return;
    }

    // HPが最大HPの2/3に到達したらフェーズ2へ移行
    if (boss.hp <= boss.maxHp * 2 / 3) {
      startTransition();
      updateTransition(dt);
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

    if (novaPhase === 2) {
      // 岩石は破壊できないが弾を遮断する
      for (const rock of novaRocks) {
        if (hit(bullet.x, bullet.y, 5, rock.x, rock.y, rock.r)) {
          bullet.dead = true;
          return true;
        }
      }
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

    if (novaPhaseState === 'transition') {
      return false;
    }

    if (novaPhase === 2) {
      // 岩石との接触（形成中は移行状態のため判定なし）
      for (const rock of novaRocks) {
        if (
          hit(
            rock.x, rock.y, rock.r,
            player.x, player.y, playerRadius
          )
        ) {
          return true;
        }
      }
      return false;
    }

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

  // コアビームのダメージ判定を取り出す
  function consumeBeamHit() {
    const pending = novaBeamHitPending;
    novaBeamHitPending = false;
    return pending;
  }

  // 移行中・待機中は無敵
  function isInvincible() {
    return novaPhaseState === 'transition' ||
      novaPhaseState === 'wait';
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
    consumeExplosionHit,
    consumeBeamHit,
    isInvincible
  };
};
