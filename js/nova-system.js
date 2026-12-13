'use strict';

// NOVA専用システム（PHASE 1：天体）
window.createNovaSystem = function () {

  // game.js側の状態を受け取る
  let W = 0;
  let H = 0;
  let boss = null;
  let player = null;
  let selectedBossDifficulty = null;
  let enemyBullets = [];

  function sync(context) {
    W = context.W;
    H = context.H;
    boss = context.boss;
    player = context.player;
    selectedBossDifficulty = context.selectedBossDifficulty;
    if (context.enemyBullets) enemyBullets = context.enemyBullets;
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
    novaFragments = [];
    novaFragmentLaunchTimer = 0;
    novaFragmentAttack = null;
    novaEnergyTimer = 0;
    novaEnergyDeferred = false;
    novaPulse = null;
    novaPulseWaitTimer = 0;
    novaPulseLotteryTimer = 0;
    novaPulseBeam = null;
    novaFragmentSpeedMultiplier = 1;
    novaCoreGlowLevel = 0;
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
  // フェーズ2（コア＋岩石破片リング）
  // =========================

  // 破片の生成（サイズ5段階、内側ほど密集）
  function createFragments() {
    novaFragments = [];
    NOVA_CONFIG.fragmentSizes.forEach((size, tier) => {
      for (let i = 0; i < NOVA_CONFIG.fragmentCounts[tier]; i++) {
        const rxRatio = NOVA_CONFIG.fragmentOrbitRxMinRatio +
          (NOVA_CONFIG.fragmentOrbitRxMaxRatio -
            NOVA_CONFIG.fragmentOrbitRxMinRatio) *
          Math.pow(Math.random(), 1.6);
        const rxT = (rxRatio - NOVA_CONFIG.fragmentOrbitRxMinRatio) /
          (NOVA_CONFIG.fragmentOrbitRxMaxRatio -
            NOVA_CONFIG.fragmentOrbitRxMinRatio);
        const vertexCount = 6 + Math.floor(Math.random() * 4);
        const vertices = [];
        for (let v = 0; v < vertexCount; v++) {
          vertices.push({
            angle: v / vertexCount * Math.PI * 2,
            radiusRatio: randomRange(0.65, 1.05)
          });
        }
        const fromLeft = Math.random() < 0.5;
        novaFragments.push({
          tier,
          r: size / 2,
          rxRatio,
          angle: Math.random() * Math.PI * 2,
          angularSpeed: NOVA_CONFIG.fragmentOrbitSpeedInner +
            (NOVA_CONFIG.fragmentOrbitSpeedOuter -
              NOVA_CONFIG.fragmentOrbitSpeedInner) * rxT,
          wobblePhase: Math.random() * Math.PI * 2,
          wobbleSpeed: randomRange(0.5, 1.2),
          rotation: Math.random() * Math.PI * 2,
          vertices,
          lightness: randomRange(9, 17),
          imageIndex: Math.floor(Math.random() * 5),
          state: 'gather',
          gatherFromX: fromLeft ? -30 : W + 30,
          gatherFromY: boss.y + randomRange(-90, 90),
          gatherDelay: Math.random() *
            NOVA_CONFIG.fragmentGatherDelayMax,
          gatherDuration: randomRange(
            NOVA_CONFIG.fragmentGatherTimeMin,
            NOVA_CONFIG.fragmentGatherTimeMax
          ),
          gatherTimer: 0,
          vx: 0,
          vy: 0,
          x: fromLeft ? -30 : W + 30,
          y: boss.y
        });
      }
    });
  }

  // 破片の公転位置
  function fragmentOrbitPosition(fragment, time) {
    const wobble = Math.sin(
      fragment.wobblePhase + time * fragment.wobbleSpeed
    ) * NOVA_CONFIG.fragmentWobbleAmp;
    const rx = W * fragment.rxRatio + wobble;
    const ry = rx * NOVA_CONFIG.fragmentOrbitRyRatio;
    return {
      x: boss.x + Math.cos(fragment.angle) * rx,
      y: boss.y + Math.sin(fragment.angle) * ry
    };
  }

  // 破片の更新（集合・公転）
  function updateFragments(dt) {
    const time = novaPhaseTimer;
    for (const fragment of novaFragments) {
      if (fragment.state === 'launched') {
        fragment.x += fragment.vx * dt;
        fragment.y += fragment.vy * dt;
        if (
          fragment.y > H + 40 ||
          fragment.x < -60 ||
          fragment.x > W + 60
        ) {
          fragment.state = 'gone';
        }
        continue;
      }
      if (fragment.state === 'gone') continue;
      fragment.angle += fragment.angularSpeed *
        novaFragmentSpeedMultiplier * dt;
      const orbit = fragmentOrbitPosition(fragment, time);
      if (fragment.state === 'gather') {
        fragment.gatherTimer += dt;
        const progress = Math.max(0, Math.min(1,
          (fragment.gatherTimer - fragment.gatherDelay) /
          fragment.gatherDuration
        ));
        const eased = 1 - Math.pow(1 - progress, 3);
        fragment.x = fragment.gatherFromX +
          (orbit.x - fragment.gatherFromX) * eased;
        fragment.y = fragment.gatherFromY +
          (orbit.y - fragment.gatherFromY) * eased;
        if (progress >= 1) {
          fragment.state = 'orbit';
        }
      } else {
        fragment.x = orbit.x;
        fragment.y = orbit.y;
      }
    }
  }

  // フェーズ2移行の開始
  function startTransition() {
    novaPhaseState = 'transition';
    novaPhaseTimer = 0;
    novaAttack = null;
    novaPillars = [];
    novaExplosionHitPending = false;
  }

  // 移行演出の更新（発光・白画面は既存維持、その後破片が集合）
  function updateTransition(dt) {
    novaPhaseTimer += dt;
    const glowTime = NOVA_CONFIG.transitionGlowTime;
    const whiteoutEnd = glowTime + NOVA_CONFIG.transitionWhiteoutTime;

    if (novaPhaseTimer < glowTime) {
      novaGlowLevel = novaPhaseTimer / glowTime;
      novaWhiteoutAlpha = 0;
      updatePlanets(dt);
    } else if (novaPhaseTimer < whiteoutEnd) {
      novaGlowLevel = 1;
      novaWhiteoutAlpha = Math.min(1,
        (novaPhaseTimer - glowTime) /
        NOVA_CONFIG.transitionWhiteoutTime * 2
      );
      updatePlanets(dt);
    } else {
      if (novaPhase === 1) {
        // 本体と惑星が消え、小さなコアが出現し破片が集まり始める
        novaPhase = 2;
        novaGlowLevel = 0;
        novaPlanets = [];
        novaCoreScale = 0.3;
        createFragments();
      }
      novaWhiteoutAlpha = Math.max(0,
        1 - (novaPhaseTimer - whiteoutEnd) / 0.5
      );
      novaCoreScale = Math.min(1, novaCoreScale + dt / 1.5);
      updateFragments(dt);
      if (novaFragments.every(f => f.state === 'orbit')) {
        novaPhaseState = 'battle';
        novaPhaseTimer = 0;
        novaWhiteoutAlpha = 0;
        novaCoreScale = 1;
        novaFragmentLaunchTimer = difficulty().fragmentLaunchInterval;
        novaEnergyTimer = difficulty().energyInterval;
        novaEnergyDeferred = false;
        novaPulseWaitTimer = difficulty().pulseWaitTime;
        novaPulseLotteryTimer = 0;
      }
    }
  }

  // 破片射出攻撃の開始
  function startFragmentLaunch() {
    const queue = novaFragments.filter(f => f.state === 'orbit');
    // 射出順序をランダム化
    for (let i = queue.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [queue[i], queue[j]] = [queue[j], queue[i]];
    }
    // 扇の角度を均等配置し、割り当てをランダム化（隙間を残す）
    const angles = queue.map((_, i) =>
      queue.length === 1
        ? 0
        : -NOVA_CONFIG.fragmentLaunchFanHalfAngle +
          NOVA_CONFIG.fragmentLaunchFanHalfAngle * 2 *
          i / (queue.length - 1)
    );
    for (let i = angles.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [angles[i], angles[j]] = [angles[j], angles[i]];
    }
    queue.forEach((fragment, i) => {
      fragment.launchAngle = angles[i] * Math.PI / 180;
    });
    novaFragmentAttack = {
      phase: 'launching',
      queue,
      timer: 0
    };
  }

  // 破片の再出現（左右両端から集合し直す）
  function respawnFragments() {
    for (const fragment of novaFragments) {
      const fromLeft = Math.random() < 0.5;
      fragment.state = 'gather';
      fragment.gatherFromX = fromLeft ? -30 : W + 30;
      fragment.gatherFromY = boss.y + randomRange(-90, 90);
      fragment.gatherDelay = Math.random() *
        NOVA_CONFIG.fragmentGatherDelayMax;
      fragment.gatherDuration = randomRange(
        NOVA_CONFIG.fragmentGatherTimeMin,
        NOVA_CONFIG.fragmentGatherTimeMax
      );
      fragment.gatherTimer = 0;
      fragment.x = fragment.gatherFromX;
      fragment.y = fragment.gatherFromY;
    }
  }

  // 破片射出攻撃の更新
  function updateFragmentAttack(dt) {
    const attack = novaFragmentAttack;
    if (!attack) return;

    if (attack.phase === 'launching') {
      attack.timer -= dt;
      if (attack.timer <= 0 && attack.queue.length > 0) {
        const fragment = attack.queue.shift();
        const speed = randomRange(
          NOVA_CONFIG.fragmentLaunchSpeedMin,
          NOVA_CONFIG.fragmentLaunchSpeedMax
        );
        fragment.state = 'launched';
        fragment.vx = Math.sin(fragment.launchAngle) * speed;
        fragment.vy = Math.cos(fragment.launchAngle) * speed;
        attack.timer = randomRange(
          NOVA_CONFIG.fragmentLaunchGapMin,
          NOVA_CONFIG.fragmentLaunchGapMax
        );
      }
      if (
        attack.queue.length === 0 &&
        novaFragments.every(f => f.state === 'gone')
      ) {
        attack.phase = 'waiting';
        attack.timer = NOVA_CONFIG.fragmentRespawnWaitTime;
        // 延期していたエネルギー弾は射出終了1.5秒後に実行
        if (novaEnergyDeferred) {
          novaEnergyDeferred = false;
          novaEnergyTimer = NOVA_CONFIG.energyDeferTime;
        }
      }
    } else if (attack.phase === 'waiting') {
      attack.timer -= dt;
      if (attack.timer <= 0) {
        respawnFragments();
        attack.phase = 'regather';
      }
    } else if (attack.phase === 'regather') {
      if (novaFragments.every(f => f.state === 'orbit')) {
        novaFragmentAttack = null;
        novaFragmentLaunchTimer =
          difficulty().fragmentLaunchInterval;
      }
    }
  }

  // エネルギー弾の発射
  function fireEnergyBullets() {
    const count = NOVA_CONFIG.energyBulletCountMin + Math.floor(
      Math.random() *
      (NOVA_CONFIG.energyBulletCountMax -
        NOVA_CONFIG.energyBulletCountMin + 1)
    );
    const centerAngle = randomRange(
      -NOVA_CONFIG.energyCenterAngleRange,
      NOVA_CONFIG.energyCenterAngleRange
    );
    for (let i = 0; i < count; i++) {
      const angleDeg = centerAngle +
        (count === 1
          ? 0
          : -NOVA_CONFIG.energyFanHalfAngle +
            NOVA_CONFIG.energyFanHalfAngle * 2 * i / (count - 1));
      const angle = angleDeg * Math.PI / 180;
      enemyBullets.push({
        x: boss.x,
        y: boss.y,
        r: NOVA_CONFIG.energyBulletRadius,
        vx: Math.sin(angle) * NOVA_CONFIG.energyBulletSpeed,
        vy: Math.cos(angle) * NOVA_CONFIG.energyBulletSpeed,
        novaEnergy: true
      });
    }
  }

  // エネルギー弾タイマーの更新（破片射出中は延期）
  function updateEnergyTimer(dt) {
    novaEnergyTimer -= dt;
    if (novaEnergyTimer > 0) return;
    if (
      novaFragmentAttack &&
      novaFragmentAttack.phase === 'launching'
    ) {
      novaEnergyDeferred = true;
      return;
    }
    fireEnergyBullets();
    novaEnergyTimer = difficulty().energyInterval;
  }

  // マグネティック・パルスの開始
  function startPulse() {
    novaPulse = {
      phase: 'charge',
      stage: 1,
      timer: NOVA_CONFIG.pulseStageChargeTime,
      angle: Math.atan2(player.y - boss.y, player.x - boss.x)
    };
  }

  // 次段階のチャージ開始（その時点のプレイヤー位置を狙う）
  function startPulseStage() {
    novaPulse.phase = 'charge';
    novaPulse.timer = NOVA_CONFIG.pulseStageChargeTime;
    novaPulse.angle = Math.atan2(
      player.y - boss.y,
      player.x - boss.x
    );
    novaPulseBeam = null;
  }

  // マグネティック・パルスの更新
  function updatePulse(dt) {
    const pulse = novaPulse;
    pulse.timer -= dt;

    if (pulse.phase === 'charge') {
      const progress = Math.max(0, Math.min(1,
        1 - pulse.timer / NOVA_CONFIG.pulseStageChargeTime
      ));
      novaFragmentSpeedMultiplier = pulse.stage + progress;
      novaCoreGlowLevel =
        (pulse.stage - 1 + progress) / NOVA_CONFIG.pulseShotCount;
      if (pulse.timer <= 0) {
        novaFragmentSpeedMultiplier = pulse.stage + 1;
        novaCoreGlowLevel = pulse.stage / NOVA_CONFIG.pulseShotCount;
        novaPulseBeam = {
          angle: pulse.angle,
          lengthRatio: 0
        };
        pulse.phase = 'extend';
        pulse.timer = NOVA_CONFIG.pulseBeamExtendTime;
      }
    } else if (pulse.phase === 'extend') {
      novaPulseBeam.lengthRatio = Math.max(0, Math.min(1,
        1 - pulse.timer / NOVA_CONFIG.pulseBeamExtendTime
      ));
      if (pulse.timer <= 0) {
        novaPulseBeam.lengthRatio = 1;
        // 現在のプレイヤー方向へ一定角度までずらす
        const targetAngle = Math.atan2(
          player.y - boss.y,
          player.x - boss.x
        );
        let delta = targetAngle - novaPulseBeam.angle;
        while (delta > Math.PI) delta -= Math.PI * 2;
        while (delta < -Math.PI) delta += Math.PI * 2;
        const maxShift = NOVA_CONFIG.pulseBeamShiftMaxAngle *
          Math.PI / 180;
        pulse.shiftFromAngle = novaPulseBeam.angle;
        pulse.shiftToAngle = novaPulseBeam.angle +
          Math.max(-maxShift, Math.min(maxShift, delta));
        pulse.phase = 'shift';
        pulse.timer = NOVA_CONFIG.pulseBeamShiftTime;
      }
    } else if (pulse.phase === 'shift') {
      const progress = Math.max(0, Math.min(1,
        1 - pulse.timer / NOVA_CONFIG.pulseBeamShiftTime
      ));
      novaPulseBeam.angle = pulse.shiftFromAngle +
        (pulse.shiftToAngle - pulse.shiftFromAngle) * progress;
      if (pulse.timer <= 0) {
        novaPulseBeam.angle = pulse.shiftToAngle;
        pulse.phase = 'hold';
        pulse.timer = NOVA_CONFIG.pulseBeamHoldTime;
      }
    } else if (pulse.phase === 'hold') {
      if (pulse.timer <= 0) {
        novaPulseBeam = null;
        if (pulse.stage >= NOVA_CONFIG.pulseShotCount) {
          pulse.phase = 'decel';
          pulse.timer = NOVA_CONFIG.pulseDecelTime;
        } else {
          pulse.stage++;
          startPulseStage();
        }
      }
    } else if (pulse.phase === 'decel') {
      const progress = Math.max(0, Math.min(1,
        1 - pulse.timer / NOVA_CONFIG.pulseDecelTime
      ));
      novaFragmentSpeedMultiplier =
        NOVA_CONFIG.pulseMaxSpeedMultiplier -
        (NOVA_CONFIG.pulseMaxSpeedMultiplier - 1) * progress;
      novaCoreGlowLevel = 1 - progress;
      if (pulse.timer <= 0) {
        novaPulse = null;
        novaPulseBeam = null;
        novaFragmentSpeedMultiplier = 1;
        novaCoreGlowLevel = 0;
        novaPulseWaitTimer = difficulty().pulseWaitTime;
        novaPulseLotteryTimer = 0;
      }
    }
  }

  // 抽選の更新（リングが揃っているときのみ）
  function updatePulseLottery(dt) {
    if (novaFragmentAttack) return;
    if (novaPulseWaitTimer > 0) {
      novaPulseWaitTimer -= dt;
      return;
    }
    novaPulseLotteryTimer -= dt;
    if (novaPulseLotteryTimer <= 0) {
      novaPulseLotteryTimer = NOVA_CONFIG.pulseLotteryInterval;
      if (Math.random() < difficulty().pulseChance) {
        startPulse();
      }
    }
  }

  // フェーズ2戦闘の更新
  function updatePhase2Battle(dt) {
    novaPhaseTimer += dt;
    if (novaPulse) {
      // パルス中は他の攻撃タイマーを停止
      updatePulse(dt);
    } else {
      if (novaFragmentAttack) {
        updateFragmentAttack(dt);
      } else {
        novaFragmentLaunchTimer -= dt;
        if (novaFragmentLaunchTimer <= 0) {
          startFragmentLaunch();
        }
      }
      updateEnergyTimer(dt);
      updatePulseLottery(dt);
    }
    updateFragments(dt);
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
    if (novaPhase === 2) {
      updatePhase2Battle(dt);
      return;
    }

    // HPが最大HPの50%に到達したらフェーズ2へ移行
    if (boss.hp <= boss.maxHp / 2) {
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
      // 大きい破片だけが弾を遮る（破壊不可）
      for (const fragment of novaFragments) {
        if (fragment.tier < NOVA_CONFIG.fragmentDefenseTier) continue;
        if (fragment.state === 'launched' ||
            fragment.state === 'gone') continue;
        if (
          hit(bullet.x, bullet.y, 5, fragment.x, fragment.y, fragment.r)
        ) {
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
      // ビームとの接触（DREADNOUGHT主砲と同じ判定基準）
      if (novaPulseBeam) {
        const beamLength = Math.hypot(W, H) * 1.5 *
          novaPulseBeam.lengthRatio;
        const dirX = Math.cos(novaPulseBeam.angle);
        const dirY = Math.sin(novaPulseBeam.angle);
        const px = player.x - boss.x;
        const py = player.y - boss.y;
        const projection = Math.max(0, Math.min(
          beamLength,
          px * dirX + py * dirY
        ));
        const closestX = boss.x + dirX * projection;
        const closestY = boss.y + dirY * projection;
        if (
          Math.hypot(player.x - closestX, player.y - closestY) <
          (shieldHp > 0 ? 34 : 27)
        ) {
          return true;
        }
      }
      // 破片との接触（集合中は移行状態のため判定なし）
      for (const fragment of novaFragments) {
        if (fragment.state === 'gone') continue;
        if (
          hit(
            fragment.x, fragment.y, fragment.r,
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

  // 移行中は無敵
  function isInvincible() {
    return novaPhaseState === 'transition';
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
    isInvincible
  };
};
