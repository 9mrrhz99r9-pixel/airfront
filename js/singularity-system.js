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
      difficulty: 'EASY',
      // 第2形態
      p2: null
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
        const origin = orbPositions(context.boss)[0]; // 光の玉から発射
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
        const origin = orbPositions(context.boss)[0]; // 光の玉から照射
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
    // 光の世界ビームは光の玉の現在位置から照射し続ける
    if (state.worldBeams.length > 0) {
      const origin = orbPositions(context.boss)[0];
      for (const beam of state.worldBeams) {
        beam.x = origin.x;
        beam.y = origin.y;
        beam.time -= dt;
      }
    }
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
    state.enemyBullets = context.enemyBullets;
    state.playerY = context.player ? context.player.y : state.H - 140;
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
        initPhase2();
        boss.hp = diff().phase2Hp;
        boss.maxHp = diff().phase2Hp;
      }
      return;
    }
    if (state.mode === 'phase2') {
      updatePhase2(dt, context);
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


  // ===== 第2形態 =====
  function initPhase2() {
    state.p2 = {
      mode: 'wait', timer: 1.5, attack: null, lastAttack: null,
      collapseTimer: 20, elapsed: 0,
      lightnings: [], orbs: [], holes: [], warpBullets: [],
      bullets: [], portals: [], doomSpheres: [], judgment: null,
      trackedBullets: new Map()
    };
  }

  function timeAccelerated() {
    return (state.p2.elapsed % SINGULARITY_PHASE2.timeAccelCycle) < 30;
  }

  function isBallisticReversalActive() {
    return !!state && state.phase === 2 && state.p2 && state.p2.attack &&
      SINGULARITY_PHASE2.ballisticReversalAttacks
        .includes(state.p2.attack.type);
  }

  // 弾道反転: 命中弾を吸収し、10発で一斉放出
  function absorbBullet(boss) {
    if (!isBallisticReversalActive()) return false;
    const p2 = state.p2;
    p2.absorbed = (p2.absorbed || 0) + 1;
    p2.absorbFlash = 0.25;
    if (p2.absorbed >= SINGULARITY_PHASE2.ballisticReversalLimit) {
      p2.absorbed = 0;
      p2.releaseFlash = 0.4;
      if (state.enemyBullets) {
        const speed = SINGULARITY_PHASE2.ballisticReversalSpeed;
        for (let i = 0; i < 10; i++) {
          // 真下を中心に±75°の範囲でランダムな方向へ
          const ang = Math.PI / 2 + rand(-1.31, 1.31);
          state.enemyBullets.push({
            x: boss.x, y: boss.y,
            vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed,
            r: 6, reversal: true
          });
        }
      }
    }
    return true;
  }

  function scatter(count, minDist, yMin, yMax) {
    const pts = [];
    let guard = 0;
    while (pts.length < count && guard++ < 300) {
      const x = rand(40, state.W - 40);
      const y = rand(yMin, yMax);
      if (pts.every(o => Math.hypot(o.x - x, o.y - y) >= minDist)) {
        pts.push({ x, y });
      }
    }
    return pts;
  }

  function startPhase2Attack(context) {
    const p2 = state.p2;
    const P = SINGULARITY_PHASE2;
    const d = state.difficulty;
    let type;
    if (p2.collapseTimer <= 0) {
      type = 'collapse';
      const cd = P.collapseCooldown[d];
      p2.collapseTimer = timeAccelerated() ? cd * 0.25 : cd;
    } else {
      const types = ['lightning', 'orbBurst', 'dimensionReflect']
        .filter(t => t !== p2.lastAttack);
      type = types[Math.floor(Math.random() * types.length)];
    }
    p2.lastAttack = type;
    p2.mode = 'attack';
    p2.attack = { type, timer: 0, spawnTimer: 0, remaining: 0 };
    const a = p2.attack;
    if (type === 'lightning') {
      a.remaining = P.lightning.counts[d];
    } else if (type === 'orbBurst') {
      p2.orbs = scatter(P.orbBurst.orbs[d], 70,
        state.H * 0.1, state.H * 0.75)
        .map(o => ({ ...o, fuse: rand(1, 3) }));
    } else if (type === 'dimensionReflect') {
      p2.holes = scatter(P.dimensionReflect.holes[d], 80,
        state.H * 0.08, state.H * 0.65);
      a.remaining = P.dimensionReflect.shots[d];
    } else if (type === 'collapse') {
      const patterns = ['spaceLock', 'judgment', 'siege', 'doom'];
      const shuffled = patterns.sort(() => Math.random() - 0.5);
      a.patterns = shuffled.slice(0, Math.random() < 0.5 ? 2 : 3);
      a.sub = {};
      for (const pat of a.patterns) {
        if (pat === 'spaceLock') {
          a.sub.spaceLock = { timer: P.collapse.spaceLock.time, spawn: 0 };
        } else if (pat === 'judgment') {
          a.sub.judgment = { stage: 'lock', timer: P.collapse.judgment.lockTime,
            x: context.player.x, y: context.player.y };
        } else if (pat === 'siege') {
          const n = 3 + Math.floor(Math.random() * 3);
          p2.portals = scatter(n, 90, state.H * 0.1, state.H * 0.6)
            .map(o => ({ ...o, timer: P.collapse.siege.warnTime + rand(0, 1) }));
          a.sub.siege = { timer: P.collapse.siege.time };
        } else if (pat === 'doom') {
          // 終焉の刻: 縦長の安全エリア1つ（画面幅25%）、左右が危険エリア
          const safeWidth = state.W * 0.25;
          const safeX = rand(0, state.W - safeWidth);
          p2.doomSpheres = [{
            safeX, safeWidth,
            fuse: P.collapse.doom.chargeTime,
            fired: false, flash: 0
          }];
          a.sub.doom = {};
        }
      }
    }
  }

  function endPhase2Attack() {
    const p2 = state.p2;
    p2.attack = null;
    p2.mode = 'wait';
    p2.timer = SINGULARITY_PHASE2.waitTimes[state.difficulty];
    p2.holes = [];
    p2.portals = [];
  }

  function updatePhase2(dt, context) {
    const p2state = state.p2;
    if (p2state.absorbFlash > 0) p2state.absorbFlash -= dt;
    if (p2state.releaseFlash > 0) p2state.releaseFlash -= dt;
    if (!isBallisticReversalActive()) p2state.absorbed = 0;
    const p2 = state.p2;
    const P = SINGULARITY_PHASE2;
    const d = state.difficulty;
    const boss = context.boss;
    p2.elapsed += dt;
    if (p2.collapseTimer > 0) p2.collapseTimer -= dt;

    // 攻撃反転: 上端から出たプレイヤー弾を敵弾として再出現
    if (context.playerBullets && context.enemyBullets) {
      const current = new Set(context.playerBullets);
      for (const [bullet, pos] of p2.trackedBullets) {
        if (!current.has(bullet) && !bullet.dead && pos.y < 40) {
          context.enemyBullets.push({
            x: pos.x, y: -10, r: 6, vx: 0,
            vy: context.playerBulletSpeed || 520
          });
        }
      }
      p2.trackedBullets.clear();
      for (const b of context.playerBullets) {
        p2.trackedBullets.set(b, { x: b.x, y: b.y });
      }
    }

    // 共通オブジェクト更新
    for (const l of p2.lightnings) l.time -= dt;
    p2.lightnings = p2.lightnings.filter(l => l.time > 0);
    for (const b of p2.bullets) { b.x += b.vx * dt; b.y += b.vy * dt; }
    p2.bullets = p2.bullets.filter(b =>
      b.x > -40 && b.x < state.W + 40 && b.y > -40 && b.y < state.H + 40);
    for (const wb of p2.warpBullets) {
      if (wb.stage === 'toHole') {
        wb.x += wb.vx * dt; wb.y += wb.vy * dt;
        if (Math.hypot(wb.x - wb.hole.x, wb.y - wb.hole.y) < 18) {
          wb.stage = 'warp';
          wb.timer = P.dimensionReflect.warpDelay;
          wb.hole = p2.holes[Math.floor(Math.random() * p2.holes.length)];
          wb.x = wb.hole.x; wb.y = wb.hole.y;
        }
      } else if (wb.stage === 'warp') {
        wb.timer -= dt;
        if (wb.timer <= 0) {
          const ang = Math.atan2(context.player.y - wb.y,
            context.player.x - wb.x);
          wb.vx = Math.cos(ang) * P.dimensionReflect.bulletSpeed;
          wb.vy = Math.sin(ang) * P.dimensionReflect.bulletSpeed;
          wb.stage = 'fly';
        }
      } else {
        wb.x += wb.vx * dt; wb.y += wb.vy * dt;
      }
    }
    p2.warpBullets = p2.warpBullets.filter(b =>
      b.stage !== 'fly' ||
      (b.x > -40 && b.x < state.W + 40 && b.y > -40 && b.y < state.H + 40));
    if (p2.judgment && p2.judgment.stage === 'beam') {
      p2.judgment.len += P.collapse.judgment.beamSpeed * dt;
      if (p2.judgment.len > Math.hypot(state.W, state.H)) {
        p2.judgment = null;
      }
    }

    if (p2.mode === 'wait') {
      p2.timer -= dt;
      if (p2.timer <= 0) startPhase2Attack(context);
      return;
    }
    const a = p2.attack;
    if (!a) { endPhase2Attack(); return; }
    a.spawnTimer -= dt;
    if (a.type === 'lightning') {
      if (a.remaining > 0 && a.spawnTimer <= 0) {
        const n = 1 + Math.floor(Math.random() * 3);
        for (let i = 0; i < n; i++) {
          p2.lightnings.push({
            x: rand(20, state.W - 20),
            y: rand(state.H * 0.05, state.H * 0.5),
            len: 0, time: P.lightning.fallTime + 0.15
          });
        }
        a.remaining--;
        a.spawnTimer = P.lightning.interval;
      }
      for (const l of p2.lightnings) {
        l.len = Math.min(state.H - l.y,
          l.len + (state.H / P.lightning.fallTime) * dt);
      }
      if (a.remaining <= 0 && p2.lightnings.length === 0) endPhase2Attack();
    } else if (a.type === 'orbBurst') {
      for (const orb of p2.orbs) {
        orb.fuse -= dt;
        if (orb.fuse <= 0 && !orb.done) {
          orb.done = true;
          const count = P.orbBurst.bullets[d];
          const offset = Math.random() * Math.PI * 2;
          for (let i = 0; i < count; i++) {
            const ang = offset + i / count * Math.PI * 2;
            p2.bullets.push({
              x: orb.x, y: orb.y, r: 6,
              vx: Math.cos(ang) * P.orbBurst.bulletSpeed,
              vy: Math.sin(ang) * P.orbBurst.bulletSpeed
            });
          }
        }
      }
      p2.orbs = p2.orbs.filter(o => !o.done);
      if (p2.orbs.length === 0 && p2.bullets.length === 0) endPhase2Attack();
    } else if (a.type === 'dimensionReflect') {
      if (a.remaining > 0 && a.spawnTimer <= 0) {
        const hole = p2.holes[Math.floor(Math.random() * p2.holes.length)];
        const ang = Math.atan2(hole.y - boss.y, hole.x - boss.x);
        p2.warpBullets.push({
          x: boss.x, y: boss.y, r: 7, hole, stage: 'toHole', timer: 0,
          vx: Math.cos(ang) * P.dimensionReflect.bulletSpeed,
          vy: Math.sin(ang) * P.dimensionReflect.bulletSpeed
        });
        a.remaining--;
        a.spawnTimer = P.dimensionReflect.interval;
      }
      if (a.remaining <= 0 && p2.warpBullets.length === 0) endPhase2Attack();
    } else if (a.type === 'collapse') {
      let active = false;
      const sub = a.sub;
      if (sub.spaceLock) {
        if (sub.spaceLock.timer > 0) {
          active = true;
          sub.spaceLock.timer -= dt;
          sub.spaceLock.spawn -= dt;
          if (sub.spaceLock.spawn <= 0) {
            const n = 2 + Math.floor(Math.random() * 3);
            const gapX = rand(60, state.W - 60);
            for (let i = 0; i < n; i++) {
              let x = rand(20, state.W - 20);
              if (Math.abs(x - gapX) < 70) x = gapX + (x < gapX ? -90 : 90);
              p2.bullets.push({ x, y: -10, r: 6, vx: 0,
                vy: 230 * P.collapse.spaceLock.speedRatio });
            }
            sub.spaceLock.spawn = P.collapse.spaceLock.interval;
          }
        }
      }
      if (sub.judgment) {
        const j = sub.judgment;
        if (j.stage === 'lock') {
          active = true;
          j.x = context.player.x; j.y = context.player.y;
          j.timer -= dt;
          if (j.timer <= 0) {
            j.stage = 'warn';
            j.timer = P.collapse.judgment.warnTime;
            j.angle = Math.atan2(j.y - boss.y, j.x - boss.x);
          }
        } else if (j.stage === 'warn') {
          active = true;
          j.timer -= dt;
          if (j.timer <= 0) {
            j.stage = 'done';
            p2.judgment = { stage: 'beam', x: boss.x, y: boss.y,
              angle: j.angle, len: 0 };
          }
        }
      }
      if (p2.judgment) active = true;
      if (sub.siege) {
        if (sub.siege.timer > 0) {
          active = true;
          sub.siege.timer -= dt;
          for (const portal of p2.portals) {
            portal.timer -= dt;
            if (portal.timer <= 0) {
              const n = 3 + Math.floor(Math.random() * 3);
              for (let i = 0; i < n; i++) {
                const ang = Math.random() * Math.PI * 2;
                const speed = 230 * P.collapse.siege.speedRatio;
                p2.bullets.push({ x: portal.x, y: portal.y, r: 6,
                  vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed });
              }
              portal.timer = P.collapse.siege.interval;
            }
          }
        }
      }
      if (sub.doom) {
        for (const sphere of p2.doomSpheres) {
          if (!sphere.fired) {
            active = true;
            sphere.fuse -= dt;
            if (sphere.fuse <= 0) {
              sphere.fired = true;
              sphere.flash = 0.3;
            }
          } else if (sphere.flash > 0) {
            active = true;
            sphere.flash -= dt;
          }
        }
      }
      if (!active && p2.bullets.length === 0) {
        p2.doomSpheres = [];
        endPhase2Attack();
      }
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
    if (state.phase === 2 && state.p2) {
      const player = context.player;
      const pr = shieldHp > 0 ? 24 : 17;
      const p2 = state.p2;
      for (const l of p2.lightnings) {
        if (player.y > l.y && player.y < l.y + l.len &&
            Math.abs(player.x - l.x) <
            SINGULARITY_PHASE2.lightning.width / 2 + pr * 0.5) return true;
      }
      for (const b of p2.bullets) {
        if (Math.hypot(player.x - b.x, player.y - b.y) <
            b.r + pr * 0.5) return true;
      }
      for (const b of p2.warpBullets) {
        if (b.stage !== 'warp' &&
            Math.hypot(player.x - b.x, player.y - b.y) <
            b.r + pr * 0.5) return true;
      }
      if (p2.judgment && p2.judgment.stage === 'beam') {
        const j = p2.judgment;
        const px = player.x - j.x;
        const py = player.y - j.y;
        const along = px * Math.cos(j.angle) + py * Math.sin(j.angle);
        const dist = Math.abs(px * Math.sin(j.angle) -
          py * Math.cos(j.angle));
        if (along > 0 && along < j.len &&
            dist < SINGULARITY_PHASE2.collapse.judgment.beamWidth / 2 +
            pr * 0.5) return true;
      }
      for (const sphere of p2.doomSpheres) {
        if (sphere.fired && sphere.flash > 0.15 &&
            (player.x < sphere.safeX ||
             player.x > sphere.safeX + sphere.safeWidth)) {
          return true;
        }
      }
      return false;
    }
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
    if (state.phase === 2) {
      return Math.hypot(bx - boss.x, by - boss.y) <
        boss.w * SINGULARITY_PHASE2.hitRadiusRatio + 5;
    }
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
      rifts: state.rifts,
      p2: state.p2 ? {
        attack: state.p2.attack,
        lightnings: state.p2.lightnings,
        orbs: state.p2.orbs,
        holes: state.p2.holes,
        warpBullets: state.p2.warpBullets,
        bullets: state.p2.bullets,
        portals: state.p2.portals,
        doomSpheres: state.p2.doomSpheres,
        judgment: state.p2.judgment,
        ballisticReversal: isBallisticReversalActive(),
        absorbed: state.p2.absorbed || 0,
        absorbFlash: state.p2.absorbFlash || 0,
        releaseFlash: state.p2.releaseFlash || 0,
        timeAccelerated: timeAccelerated(),
        elapsed: state.p2.elapsed
      } : null
    };
  }

  return {
    reset, update, handleDefeat, isInvincible,
    checkPlayerCollision, checkBulletHit, getRenderState,
    isBallisticReversalActive, absorbBullet
  };
};
