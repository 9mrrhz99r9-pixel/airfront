'use strict';

// =========================
// VOID 基本動作・移動システム
// 通常移動 / 目の開閉 / 通常ワープ / 技発動時の移動制御
// 攻撃の弾幕処理は未実装（技は移動制御のみ）
// =========================
window.createVoidSystem = function () {
  let state = null;

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  function reset(context) {
    const { W, H } = context;
    state = {
      mode: 'enter', // enter / normal / warp / skill
      phase: null,   // warp・skill内の段階
      timer: 0,
      heading: rand(0, Math.PI * 2),
      turnSeed: rand(0, Math.PI * 2),
      elapsed: 0,
      // 目の開閉
      eyeOpen: 1,        // 0=閉眼 1=開眼
      eyeCycleTimer: 0,  // 開閉サイクル内の経過
      eyeDirection: 'down',
      // ワープ
      warpTimer: rand(VOID_CONFIG.warpIntervalMin, VOID_CONFIG.warpIntervalMax),
      warpFromX: 0,
      warpFromY: 0,
      warpToX: 0,
      warpToY: 0,
      warpScale: 1,      // 消失・再形成の縮小率（描画用）
      // 技
      skillId: null,
      skillTimer: VOID_CONFIG.provisionalSkillInterval,
      lastSkillId: null,
      difficulty: 'NORMAL',
      player: null,
      // 攻撃オブジェクト（本体と独立して管理）
      rifts: [],
      orb: null,
      beams: [],
      holes: [],
      rocks: [],
      burstBullets: [],
      attackTimer: 0,
      hazeLevel: 0,      // 黒いモヤの強さ 0〜1（描画用）
      W,
      H
    };
  }

  // 開閉サイクルから eyeOpen を求める（開眼3：閉眼1、開閉は滑らか）
  function updateEye(dt) {
    const open = VOID_CONFIG.eyeOpenTime;
    const closed = VOID_CONFIG.eyeClosedTime;
    const trans = VOID_CONFIG.eyeTransitionTime;
    state.eyeCycleTimer =
      (state.eyeCycleTimer + dt) % (open + closed);
    const t = state.eyeCycleTimer;
    if (t < trans) {
      // 開く動作
      state.eyeOpen = smooth(t / trans);
    } else if (t < open) {
      state.eyeOpen = 1;
    } else if (t < open + trans) {
      // 閉じる動作
      state.eyeOpen = 1 - smooth((t - open) / trans);
    } else {
      state.eyeOpen = 0;
    }
  }

  function smooth(v) {
    const x = Math.max(0, Math.min(1, v));
    return x * x * (3 - 2 * x);
  }

  // 通常移動：狭い範囲を漂い、端では滑らかに折り返す
  function updateDrift(dt, boss) {
    const { W, H } = state;
    state.elapsed += dt;
    // ゆっくりうねる方向転換
    state.heading +=
      Math.sin(state.elapsed * 0.35 + state.turnSeed) *
      VOID_CONFIG.turnRate * dt;

    // 範囲の端に近づいたら中心方向へ滑らかに曲げる
    const minX = W * VOID_CONFIG.areaXMinRatio;
    const maxX = W * VOID_CONFIG.areaXMaxRatio;
    const minY = H * VOID_CONFIG.areaYMinRatio;
    const maxY = H * VOID_CONFIG.areaYMaxRatio;
    const margin = W * 0.12;
    let steerX = 0;
    let steerY = 0;
    if (boss.x < minX + margin) steerX += (minX + margin - boss.x) / margin;
    if (boss.x > maxX - margin) steerX -= (boss.x - (maxX - margin)) / margin;
    if (boss.y < minY + margin) steerY += (minY + margin - boss.y) / margin;
    if (boss.y > maxY - margin) steerY -= (boss.y - (maxY - margin)) / margin;

    let vx = Math.cos(state.heading);
    let vy = Math.sin(state.heading);
    vx += steerX * 1.6;
    vy += steerY * 1.6;
    const len = Math.hypot(vx, vy) || 1;
    vx /= len;
    vy /= len;
    // 実際の進行方向へ heading を寄せて急転換を防ぐ
    const targetHeading = Math.atan2(vy, vx);
    let diff = targetHeading - state.heading;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    state.heading += diff * Math.min(1, dt * 1.5);

    boss.x += Math.cos(state.heading) * VOID_CONFIG.driftSpeed * dt;
    boss.y += Math.sin(state.heading) * VOID_CONFIG.driftSpeed * dt;
    boss.x = Math.max(minX, Math.min(maxX, boss.x));
    boss.y = Math.max(minY, Math.min(maxY, boss.y));
  }

  // ワープ開始（通常ワープ・技専用ワープ共通の演出）
  function startWarp(toX, toY, nextMode) {
    state.mode = nextMode; // 'warp' or 'skill'
    state.phase = 'warpStop';
    state.timer = VOID_CONFIG.warpStopTime;
    state.warpToX = toX;
    state.warpToY = toY;
    state.warpScale = 1;
  }

  // ワープ演出の進行。完了したら true
  function updateWarp(dt, boss) {
    state.timer -= dt;
    if (state.phase === 'warpStop') {
      if (state.timer <= 0) {
        state.phase = 'vanish';
        state.timer = VOID_CONFIG.warpVanishTime;
        state.warpFromX = boss.x;
        state.warpFromY = boss.y;
      }
    } else if (state.phase === 'vanish') {
      const p = 1 - Math.max(0, state.timer) / VOID_CONFIG.warpVanishTime;
      state.warpScale = 1 - smooth(p);
      if (state.timer <= 0) {
        boss.x = state.warpToX;
        boss.y = state.warpToY;
        state.phase = 'appear';
        state.timer = VOID_CONFIG.warpAppearTime;
        state.warpScale = 0;
        // 再出現時は必ず開眼
        state.eyeOpen = 1;
        state.eyeCycleTimer = VOID_CONFIG.eyeTransitionTime;
      }
    } else if (state.phase === 'appear') {
      const p = 1 - Math.max(0, state.timer) / VOID_CONFIG.warpAppearTime;
      state.warpScale = smooth(p);
      state.eyeOpen = 1;
      if (state.timer <= 0) {
        state.warpScale = 1;
        state.phase = 'warpEndStop';
        state.timer = VOID_CONFIG.warpStopTime;
      }
    } else if (state.phase === 'warpEndStop') {
      state.eyeOpen = 1;
      if (state.timer <= 0) return true;
    }
    return false;
  }

  function finishToNormal(afterSkill, eyeRestart) {
    state.mode = 'normal';
    state.phase = null;
    state.skillId = null;
    state.eyeDirection = 'down';
    if (eyeRestart === 'cycleStart') {
      // 開閉サイクルを最初から再開（技3・4終了後）
      state.eyeCycleTimer = 0;
      state.eyeOpen = 0;
    } else if (eyeRestart !== 'keep') {
      state.eyeCycleTimer = VOID_CONFIG.eyeTransitionTime;
      state.eyeOpen = 1;
    }
    // eyeRestart === 'keep' は開閉サイクルをそのまま継続（技1・2終了後）
    state.warpTimer = rand(
      VOID_CONFIG.warpIntervalMin, VOID_CONFIG.warpIntervalMax);
    if (afterSkill) {
      state.skillTimer = difficultyConfig().skillInterval;
    }
  }

  // 技の開始（移動制御のみ。攻撃は今後ここへ接続）
  function startSkill(skillId, boss) {
    const skill = VOID_SKILLS[skillId];
    if (!skill || !skill.movement) return false;
    state.skillId = skillId;
    if (skill.movement !== 'normal') {
      state.eyeOpen = 1; // 技3・4は発動中開眼維持
    }
    if (skill.eyeDirections) {
      state.eyeDirection =
        skill.eyeDirections[
          Math.floor(Math.random() * skill.eyeDirections.length)];
    }
    if (skill.movement === 'normal') {
      // 技1・2：通常移動・目の開閉を継続したまま発動
      state.mode = 'skill';
      state.phase = 'skillActive';
      state.timer = skillId === 'skill2'
        ? difficultyConfig().orbBeamShots *
            VOID_ATTACK_CONFIG.orbBeamInterval + 0.9
        : skill.duration || VOID_CONFIG.provisionalSkillDuration;
      beginAttack(skillId, boss);
    } else if (skill.movement === 'warp') {
      // B. 定位置へ専用ワープ
      startWarp(
        state.W * skill.targetXRatio,
        state.H * skill.targetYRatio,
        'skill'
      );
    } else {
      // A. その場で発動
      state.mode = 'skill';
      state.phase = 'skillWait';
      state.timer = VOID_CONFIG.skillWarpWaitTime;
    }
    return true;
  }

  function difficultyConfig() {
    return VOID_ATTACK_DIFFICULTY[state.difficulty] ||
      VOID_ATTACK_DIFFICULTY.NORMAL;
  }

  // 技開始時の攻撃オブジェクト生成
  function beginAttack(skillId, boss) {
    const cfg = VOID_ATTACK_CONFIG;
    const diff = difficultyConfig();
    if (skillId === 'skill1') {
      const count = Math.floor(rand(
        diff.riftCountMin, diff.riftCountMax + 1));
      for (let i = 0; i < count; i++) {
        state.rifts.push({
          x: rand(state.W * 0.12, state.W * 0.88),
          y: rand(state.H * 0.12, state.H * 0.45),
          age: 0,
          strikeTimer: rand(cfg.lightningIntervalMin,
            cfg.lightningIntervalMax),
          strikeTime: 0,
          strikePattern: 0,
          seed: rand(0, Math.PI * 2)
        });
      }
    } else if (skillId === 'skill2') {
      state.orb = {
        x: state.W / 2,
        y: state.H * cfg.orbYRatio,
        shotsLeft: diff.orbBeamShots,
        shotTimer: 0.4,
        age: 0
      };
    } else if (skillId === 'skill4') {
      state.attackTimer = 0;
    }
  }

  // 攻撃オブジェクトの更新（技終了後も残存分は完了させる）
  function updateAttacks(dt, boss) {
    const cfg = VOID_ATTACK_CONFIG;
    const diff = difficultyConfig();

    // 技1 裂け目と黒い雷
    for (const rift of state.rifts) {
      rift.age += dt;
      if (rift.strikeTime > 0) rift.strikeTime -= dt;
      const active = rift.age > cfg.riftGrowTime &&
        rift.age < cfg.riftLife - cfg.riftShrinkTime;
      if (active) {
        rift.strikeTimer -= dt;
        if (rift.strikeTimer <= 0) {
          rift.strikeTime = cfg.lightningTime;
          rift.strikePattern = Math.random() < 0.5 ? 0 : 1;
          rift.strikeTimer = rand(cfg.lightningIntervalMin,
            cfg.lightningIntervalMax);
        }
      }
    }
    state.rifts = state.rifts.filter(r => r.age < cfg.riftLife);

    // 技2 黒球ビームと爆散
    if (state.orb) {
      const orb = state.orb;
      orb.age += dt;
      orb.shotTimer -= dt;
      if (orb.shotTimer <= 0 && orb.shotsLeft > 0) {
        orb.shotsLeft--;
        orb.shotTimer = cfg.orbBeamInterval;
        // 下半分へランダム方向（真下基準 ±80°）
        const angle = Math.PI / 2 + rand(-80, 80) * Math.PI / 180;
        state.beams.push({
          x: orb.x, y: orb.y, angle,
          width: cfg.orbBeamWidth, hitDist: cfg.orbBeamHitDist,
          time: cfg.orbBeamTime, maxTime: cfg.orbBeamTime
        });
        if (orb.shotsLeft <= 0) {
          // 爆散
          for (let i = 0; i < diff.burstCount; i++) {
            const a = rand(0, Math.PI * 2);
            const speed = rand(cfg.burstSpeedMin, cfg.burstSpeedMax);
            state.burstBullets.push({
              x: orb.x, y: orb.y,
              vx: Math.cos(a) * speed,
              vy: Math.sin(a) * speed,
              r: cfg.burstBulletRadius
            });
          }
          state.orb = null;
        }
      }
    }
    for (const beam of state.beams) beam.time -= dt;
    state.beams = state.beams.filter(b => b.time > 0);

    for (const b of state.burstBullets) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
    }
    state.burstBullets = state.burstBullets.filter(b =>
      b.x > -30 && b.x < state.W + 30 &&
      b.y > -30 && b.y < state.H + 30);

    // 技4 ワープホールと岩（召喚は技発動中のみ）
    if (state.mode === 'skill' && state.skillId === 'skill4' &&
        state.phase === 'skillActive') {
      state.attackTimer -= dt;
      if (state.attackTimer <= 0) {
        state.attackTimer = rand(diff.holeIntervalMin,
          diff.holeIntervalMax);
        state.holes.push({
          x: rand(state.W * 0.1, state.W * 0.9),
          y: rand(state.H * 0.08, state.H * 0.3),
          timer: cfg.holeWaitTime,
          seed: rand(0, Math.PI * 2)
        });
      }
    }
    for (const hole of state.holes) {
      hole.timer -= dt;
      if (hole.timer <= 0 && !hole.dropped) {
        hole.dropped = true;
        state.rocks.push({
          x: hole.x, y: hole.y,
          r: cfg.rockDiameter / 2,
          seed: rand(0, Math.PI * 2)
        });
      }
    }
    state.holes = state.holes.filter(h => !h.dropped);
    for (const rock of state.rocks) rock.y += cfg.rockSpeed * dt;
    state.rocks = state.rocks.filter(r => r.y - r.r < state.H + 40);
  }

  function updateSkill(dt, boss) {
    const skill = VOID_SKILLS[state.skillId];

    if (skill.movement === 'normal') {
      // 技1・2：通常移動と目の開閉を継続。
      // 通常ランダムワープのタイマーは進めない（割り込み禁止）
      updateDrift(dt, boss);
      updateEye(dt);
      state.timer -= dt;
      if (state.timer <= 0) finishToNormal(true, 'keep');
      return;
    }

    // 技3・4は発動中開眼を維持
    state.eyeOpen = 1;

    if (state.phase === 'warpStop' || state.phase === 'vanish' ||
        state.phase === 'appear' || state.phase === 'warpEndStop') {
      if (updateWarp(dt, boss)) {
        state.phase = 'skillWait';
        state.timer = VOID_CONFIG.skillWarpWaitTime;
      }
      return;
    }
    if (state.phase === 'skillWait') {
      state.timer -= dt;
      if (state.timer <= 0) {
        state.phase = 'skillActive';
        state.timer = skill.duration ||
          VOID_CONFIG.provisionalSkillDuration;
        beginAttack(state.skillId, boss);
      }
      return;
    }
    if (state.phase === 'skillActive') {
      state.timer -= dt;
      if (skill.haze) {
        state.hazeLevel = Math.min(1, state.hazeLevel + dt * 0.8);
      }
      if (state.timer <= 0) {
        state.phase = 'skillEnd';
      }
      return;
    }
    if (state.phase === 'skillEnd') {
      // 黒いモヤを徐々に弱める
      if (state.hazeLevel > 0) {
        state.hazeLevel = Math.max(0, state.hazeLevel - dt * 0.5);
        return;
      }
      // その場で一瞬停止してから通常移動を再開
      state.phase = 'skillEndStop';
      state.timer = VOID_CONFIG.skillEndStopTime;
      return;
    }
    if (state.phase === 'skillEndStop') {
      state.timer -= dt;
      if (state.timer <= 0) finishToNormal(true, 'cycleStart');
    }
  }

  function update(dt, context) {
    if (!state) return;
    const { W, H, boss } = context;
    state.W = W;
    state.H = H;
    if (context.player) state.player = context.player;
    if (context.selectedBossDifficulty) {
      state.difficulty = context.selectedBossDifficulty;
    }
    if (!boss) return;
    state.bossPos = { x: boss.x, y: boss.y };
    updateAttacks(dt, boss);

    if (state.mode === 'enter') {
      const targetY = H * (VOID_CONFIG.areaYMinRatio +
        VOID_CONFIG.areaYMaxRatio) / 2;
      boss.y += VOID_CONFIG.enterSpeed * dt;
      updateEye(dt);
      if (boss.y >= targetY) {
        boss.y = targetY;
        boss.active = true;
        finishToNormal();
      }
      return;
    }

    if (state.mode === 'normal') {
      updateDrift(dt, boss);
      updateEye(dt);

      state.warpTimer -= dt;
      state.skillTimer -= dt;
      if (state.skillTimer <= 0) {
        // 同じ技の連続を避けて均等抽選
        const ids = ['skill1', 'skill2', 'skill3', 'skill4']
          .filter(id => id !== state.lastSkillId);
        const id = ids[Math.floor(Math.random() * ids.length)];
        state.lastSkillId = id;
        startSkill(id, boss);
      } else if (state.warpTimer <= 0) {
        // 左右反転した対称位置へ
        startWarp(W - boss.x, boss.y, 'warp');
      }
      return;
    }

    if (state.mode === 'warp') {
      if (updateWarp(dt, boss)) finishToNormal();
      return;
    }

    if (state.mode === 'skill') {
      updateSkill(dt, boss);
    }
  }

  // 閉眼中は無敵。ワープ中は当たり判定なし、
  // 再出現後の停止中も一瞬無敵
  function isInvincible() {
    if (!state) return false;
    if (state.mode === 'warp') return true;
    if (state.mode === 'skill') {
      const skill = VOID_SKILLS[state.skillId];
      if (skill && skill.movement === 'normal') {
        return state.eyeOpen < 0.5;
      }
      return state.phase === 'warpStop' ||
        state.phase === 'vanish' ||
        state.phase === 'appear' ||
        state.phase === 'warpEndStop';
    }
    return state.eyeOpen < 0.5;
  }

  function getRenderState() {
    if (!state) return null;
    return {
      mode: state.mode,
      phase: state.phase,
      eyeOpen: state.eyeOpen,
      eyeDirection: state.eyeDirection,
      warpScale: state.warpScale,
      hazeLevel: state.hazeLevel,
      skillId: state.skillId,
      rifts: state.rifts,
      orb: state.orb,
      beams: state.beams,
      holes: state.holes,
      rocks: state.rocks,
      burstBullets: state.burstBullets,
      sustainedBeam: (state.mode === 'skill' &&
        state.skillId === 'skill3' && state.phase === 'skillActive')
        ? {
            angle: Math.PI / 2 +
              VOID_ATTACK_CONFIG.beamAngles[state.eyeDirection] *
              Math.PI / 180,
            width: VOID_ATTACK_CONFIG.beamWidth,
            progress: Math.min(1, Math.max(0,
              1 - state.timer / VOID_SKILLS.skill3.duration))
          }
        : null
    };
  }

  // 攻撃との当たり判定（ダメージ1、既存被弾処理へ接続）
  function checkPlayerCollision(shieldHp) {
    if (!state || !state.player) return false;
    const player = state.player;
    const playerRadius = shieldHp > 0 ? 24 : 17;
    const cfg = VOID_ATTACK_CONFIG;

    // 黒い雷（縦ライン）
    for (const rift of state.rifts) {
      if (rift.strikeTime > 0 && player.y > rift.y &&
          Math.abs(player.x - rift.x) <=
            cfg.lightningWidth / 2 + playerRadius) {
        return true;
      }
    }
    // ビーム（黒球ビーム・三方向ビーム共通の線分判定）
    const beams = state.beams.map(b => ({
      x: b.x, y: b.y, angle: b.angle, hitDist: b.hitDist
    }));
    if (state.mode === 'skill' && state.skillId === 'skill3' &&
        state.phase === 'skillActive' && state.bossPos) {
      beams.push({
        x: state.bossPos.x, y: state.bossPos.y,
        angle: Math.PI / 2 +
          cfg.beamAngles[state.eyeDirection] * Math.PI / 180,
        hitDist: cfg.beamHitDist,
        maxAlong: Math.hypot(state.W, state.H) * Math.min(1,
          Math.max(0, 1 - state.timer / VOID_SKILLS.skill3.duration))
      });
    }
    for (const beam of beams) {
      const dx = Math.cos(beam.angle);
      const dy = Math.sin(beam.angle);
      const px = player.x - beam.x;
      const py = player.y - beam.y;
      const along = px * dx + py * dy;
      if (along < 0) continue;
      if (beam.maxAlong !== undefined && along > beam.maxAlong) continue;
      const perp = Math.abs(px * dy - py * dx);
      if (perp <= beam.hitDist + playerRadius * 0.5) return true;
    }
    // 爆散弾
    for (const b of state.burstBullets) {
      if (Math.hypot(player.x - b.x, player.y - b.y) <=
          b.r + playerRadius) {
        b.x = -9999;
        return true;
      }
    }
    // 岩
    for (const rock of state.rocks) {
      if (Math.hypot(player.x - rock.x, player.y - rock.y) <=
          rock.r + playerRadius) {
        rock.y = state.H + 9999;
        return true;
      }
    }
    return false;
  }

  return {
    reset, update, isInvincible, getRenderState, startSkill,
    checkPlayerCollision
  };
};
