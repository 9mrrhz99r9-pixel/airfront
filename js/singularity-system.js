'use strict';

// =========================
// SINGULARITY 第1形態システム
// 光/影交互サイクル、小60%/中30%/大10%、隕石は独立並行管理
// 第2形態は切り替えの仕組みのみ（内容未決定）
// =========================
window.createSingularitySystem = function createSingularitySystem() {
  const cfg = SINGULARITY_CONFIG;
  let state = null;

  function rand(min, max) { return min + Math.random() * (max - min); }

  function reset(context) {
    state = {
      W: context.W, H: context.H,
      phase: 1,
      mode: 'wait',          // wait / attack / transition / phase2
      timer: 1.2,            // 初回攻撃までの待機（仮値）
      nextAttribute: 'light',
      attack: null,          // { attribute, size, ... }
      angle: 0,
      pillars: [], homingBullets: [], worldBeams: [],
      shadowBalls: [], meteors: [], rifts: [],
      meteorTimeLeft: 0, meteorTimer: 0,
      transitionTimer: 0,
      difficulty: 'EASY'
    };
  }

  function diff() {
    return SINGULARITY_DIFFICULTY[state.difficulty] ||
      SINGULARITY_DIFFICULTY.EASY;
  }

  function pickSize() {
    const r = Math.random();
    return r < 0.6 ? 'small' : r < 0.9 ? 'medium' : 'large';
  }

  function startAttack(context) {
    const attribute = state.nextAttribute;
    const size = pickSize();
    const d = diff();
    state.attack = { attribute, size, timer: 0, count: 0, spawnTimer: 0 };
    state.mode = 'attack';
    if (attribute === 'light' && size === 'small') {
      state.attack.timer = cfg.pillarAttackTime;
    } else if (attribute === 'light' && size === 'medium') {
      state.attack.remaining = d.homingCount;
    } else if (attribute === 'light' && size === 'large') {
      state.attack.remaining = cfg.worldBeamCount;
    } else if (attribute === 'shadow' && size === 'small') {
      state.attack.remaining = d.summonCount;
    } else if (attribute === 'shadow' && size === 'medium') {
      spawnShadowBalls(d.shadowBallCount);
      state.attack.stage = 'wait';
      state.attack.timer = cfg.shadowBallWaitTime;
    } else if (attribute === 'shadow' && size === 'large') {
      // 隕石降下: 独立管理を開始し、通常サイクルは即再開
      state.meteorTimeLeft = cfg.meteorDuration;
      state.meteorTimer = 0;
      endAttack();
    }
  }

  function endAttack() {
    if (state.attack) {
      state.nextAttribute =
        state.attack.attribute === 'light' ? 'shadow' : 'light';
    }
    state.attack = null;
    state.mode = 'wait';
    state.timer = diff().waitTime;
  }

  function spawnShadowBalls(count) {
    const xs = [];
    let guard = 0;
    while (xs.length < count && guard++ < 200) {
      const x = rand(40, state.W - 40);
      if (xs.every(o => Math.abs(o - x) >= cfg.shadowBallDiameter)) {
        xs.push(x);
      }
    }
    state.shadowBalls = xs.map(x => ({
      x, y: state.H * 0.12, falling: false
    }));
  }

  function updateAttack(dt, context) {
    const a = state.attack;
    if (!a) return;
    const boss = context.boss;
    if (a.attribute === 'light' && a.size === 'small') {
      a.timer -= dt;
      a.spawnTimer -= dt;
      if (a.spawnTimer <= 0 && state.pillars.length < cfg.pillarMax) {
        state.pillars.push({ x: rand(20, state.W - 20), len: 0 });
        a.spawnTimer = rand(cfg.pillarIntervalMin, cfg.pillarIntervalMax);
      }
      if (a.timer <= 0 && state.pillars.length === 0) endAttack();
    } else if (a.attribute === 'light' && a.size === 'medium') {
      a.spawnTimer -= dt;
      if (a.remaining > 0 && a.spawnTimer <= 0) {
        const origin = orbPositions(boss)[0]; // 光の玉から発射
        const dx = context.player.x - origin.x;
        const dy = context.player.y - origin.y;
        const ang = Math.atan2(dy, dx);
        state.homingBullets.push({
          x: origin.x, y: origin.y,
          vx: Math.cos(ang) * cfg.homingSpeed,
          vy: Math.sin(ang) * cfg.homingSpeed
        });
        a.remaining--;
        a.spawnTimer = cfg.homingInterval;
      }
      if (a.remaining <= 0 && state.homingBullets.length === 0) endAttack();
    } else if (a.attribute === 'light' && a.size === 'large') {
      a.spawnTimer -= dt;
      if (a.remaining > 0 && a.spawnTimer <= 0) {
        const origin = orbPositions(boss)[0]; // 光の玉から照射
        state.worldBeams.push({
          x: origin.x, y: origin.y,
          angle: rand(0, Math.PI * 2), time: cfg.worldBeamTime
        });
        a.remaining--;
        a.spawnTimer = cfg.worldBeamInterval;
      }
      if (a.remaining <= 0 && state.worldBeams.length === 0) endAttack();
    } else if (a.attribute === 'shadow' && a.size === 'small') {
      a.spawnTimer -= dt;
      const aliveCount = context.enemies
        ? context.enemies.filter(e => e.alive).length : 0;
      if (a.remaining > 0 && a.spawnTimer <= 0 &&
          aliveCount < diff().summonCap) {
        const x = rand(40, state.W - 40);
        const y = rand(state.H * 0.08, state.H * 0.2);
        state.rifts.push({ x, y, time: 0.6 });
        if (context.enemies && context.enemySystem) {
          const type = cfg.summonTypes[
            Math.floor(Math.random() * cfg.summonTypes.length)];
          const enemy = context.enemySystem.makeEnemy(type, x);
          enemy.y = y;
          context.enemies.push(enemy);
        }
        a.remaining--;
        a.spawnTimer = cfg.summonInterval;
      }
      if (a.remaining <= 0) endAttack();
    } else if (a.attribute === 'shadow' && a.size === 'medium') {
      if (a.stage === 'wait') {
        a.timer -= dt;
        if (a.timer <= 0) {
          a.stage = 'fall';
          for (const b of state.shadowBalls) b.falling = true;
        }
      } else if (state.shadowBalls.length === 0) {
        endAttack();
      }
    }
  }

  function updateObjects(dt, context) {
    for (const p of state.pillars) p.len += cfg.pillarSpeed * dt;
    state.pillars = state.pillars.filter(p => p.len < state.H);
    for (const b of state.homingBullets) {
      const cur = Math.atan2(b.vy, b.vx);
      const target = Math.atan2(
        context.player.y - b.y, context.player.x - b.x);
      let turn = target - cur;
      while (turn > Math.PI) turn -= Math.PI * 2;
      while (turn < -Math.PI) turn += Math.PI * 2;
      const maxTurn = cfg.homingTurnRate * dt;
      const ang = cur + Math.max(-maxTurn, Math.min(maxTurn, turn));
      b.vx = Math.cos(ang) * cfg.homingSpeed;
      b.vy = Math.sin(ang) * cfg.homingSpeed;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
    }
    state.homingBullets = state.homingBullets.filter(b =>
      b.x > -40 && b.x < state.W + 40 && b.y > -40 && b.y < state.H + 40);
    for (const beam of state.worldBeams) beam.time -= dt;
    state.worldBeams = state.worldBeams.filter(b => b.time > 0);
    for (const b of state.shadowBalls) {
      if (b.falling) b.y += cfg.shadowBallSpeed * dt;
    }
    state.shadowBalls = state.shadowBalls.filter(
      b => b.y - cfg.shadowBallDiameter / 2 < state.H);
    for (const r of state.rifts) r.time -= dt;
    state.rifts = state.rifts.filter(r => r.time > 0);
    // 隕石（独立管理）
    if (state.meteorTimeLeft > 0) {
      state.meteorTimeLeft -= dt;
      state.meteorTimer -= dt;
      if (state.meteorTimer <= 0) {
        state.meteors.push({
          x: rand(30, state.W - 30),
          y: -cfg.meteorDiameter / 2,
          seed: Math.random() * Math.PI * 2
        });
        const mean = diff().meteorIntervalMean;
        state.meteorTimer = mean * rand(0.5, 1.5);
      }
    }
    for (const m of state.meteors) m.y += cfg.meteorSpeed * dt;
    state.meteors = state.meteors.filter(
      m => m.y - cfg.meteorDiameter / 2 < state.H);
  }

  function update(dt, context) {
    if (!state) reset(context);
    state.W = context.W;
    state.H = context.H;
    state.difficulty = context.selectedBossDifficulty || 'EASY';
    const boss = context.boss;
    boss.x = state.W / 2;
    boss.y = state.H * cfg.targetYRatio;
    boss.active = true;
    state.angle += (Math.PI * 2 / cfg.rotationPeriod) * dt;

    if (state.mode === 'transition') {
      state.transitionTimer -= dt;
      if (state.transitionTimer <= 0) {
        state.phase = 2;
        state.mode = 'phase2';
        boss.hp = diff().phase2Hp;
        boss.maxHp = diff().phase2Hp;
      }
      return;
    }
    if (state.mode === 'phase2') {
      // 第2形態の内容は未決定。仕組みのみ（攻撃なし）
      updateObjects(dt, context);
      return;
    }
    updateObjects(dt, context);
    if (state.mode === 'wait') {
      state.timer -= dt;
      if (state.timer <= 0) startAttack(context);
    } else if (state.mode === 'attack') {
      updateAttack(dt, context);
    }
  }

  // 第1形態HP0時に呼ばれる。移行を開始したらtrue
  function handleDefeat(boss) {
    if (!state || state.phase !== 1 || state.mode === 'transition') {
      return false;
    }
    state.mode = 'transition';
    state.transitionTimer = cfg.transitionTime;
    state.attack = null;
    state.pillars = [];
    state.homingBullets = [];
    state.worldBeams = [];
    state.shadowBalls = [];
    state.meteors = [];
    state.meteorTimeLeft = 0;
    boss.hp = 1;
    return true;
  }

  function isInvincible() {
    return !!state && state.mode === 'transition';
  }

  function checkPlayerCollision(shieldHp, context) {
    if (!state || state.mode === 'transition') return false;
    const player = context.player;
    const boss = context.boss;
    const pr = shieldHp > 0 ? 24 : 17;
    for (const p of state.pillars) {
      if (player.y < p.len &&
          Math.abs(player.x - p.x) < cfg.pillarWidth / 2 + pr * 0.5) {
        return true;
      }
    }
    for (const b of state.homingBullets) {
      if (Math.hypot(player.x - b.x, player.y - b.y) <
          cfg.homingRadius + pr * 0.5) return true;
    }
    for (const beam of state.worldBeams) {
      const dx = Math.cos(beam.angle);
      const dy = Math.sin(beam.angle);
      const px = player.x - beam.x;
      const py = player.y - beam.y;
      const along = px * dx + py * dy;
      if (along < 0) continue;
      const dist = Math.abs(px * dy - py * dx);
      if (dist < cfg.worldBeamWidth / 2 + pr * 0.5) return true;
    }
    for (const b of state.shadowBalls) {
      if (b.falling &&
          Math.hypot(player.x - b.x, player.y - b.y) <
          cfg.shadowBallDiameter / 2 + pr * 0.5) return true;
    }
    for (const m of state.meteors) {
      // 接触しても消滅しない
      if (Math.hypot(player.x - m.x, player.y - m.y) <
          cfg.meteorDiameter / 2 + pr * 0.5) return true;
    }
    return false;
  }

  // 中の玉の位置（光・影）。当たり判定はこの玉のみ、HPは共有
  function orbPositions(boss) {
    const r = boss.w / 2;
    const orbitR = r * cfg.orbitRadiusRatio;
    const orbR = r * cfg.orbSizeRatio / 2;
    return [
      { x: boss.x + Math.cos(state.angle) * orbitR,
        y: boss.y + Math.sin(state.angle) * orbitR, r: orbR },
      { x: boss.x + Math.cos(-state.angle + Math.PI) * orbitR,
        y: boss.y + Math.sin(-state.angle + Math.PI) * orbitR, r: orbR }
    ];
  }

  function checkBulletHit(bx, by, boss) {
    if (!state) return false;
    return orbPositions(boss).some(o =>
      Math.hypot(bx - o.x, by - o.y) < o.r + 5);
  }

  function getRenderState() {
    if (!state) return null;
    return {
      phase: state.phase,
      mode: state.mode,
      angle: state.angle,
      attack: state.attack,
      meteorActive: state.meteorTimeLeft > 0,
      transitionProgress: state.mode === 'transition'
        ? 1 - state.transitionTimer / cfg.transitionTime : 0,
      pillars: state.pillars,
      homingBullets: state.homingBullets,
      worldBeams: state.worldBeams,
      shadowBalls: state.shadowBalls,
      meteors: state.meteors,
      rifts: state.rifts
    };
  }

  return {
    reset, update, handleDefeat, isInvincible,
    checkPlayerCollision, checkBulletHit, getRenderState
  };
};
