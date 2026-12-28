'use strict';

// 新規アタッチメント効果（サポートドローン／自動修復／
// ミサイルランチャー／セーフゾーン展開装置）
window.createAttachmentSystem = function (getState, setState) {
  const DRONE_INTERVAL = { common: 1.2, rare: 1.0, epic: 0.8, legendary: 0.6 };
  const REPAIR_TIME = { common: 45, rare: 38, epic: 32, legendary: 26 };
  const MISSILE = {
    common: { chance: 0.04, blastRatio: 0.28 },
    rare: { chance: 0.06, blastRatio: 0.36 },
    epic: { chance: 0.08, blastRatio: 0.44 },
    legendary: { chance: 0.10, blastRatio: 0.52 }
  };
  const SAFE_ZONE = {
    common: { interval: 16, duration: 3, diameterRatio: 0.18 },
    rare: { interval: 13, duration: 3.5, diameterRatio: 0.22 },
    epic: { interval: 10, duration: 4, diameterRatio: 0.26 },
    legendary: { interval: 7, duration: 4.5, diameterRatio: 0.30 }
  };

  let drone = null;
  let droneTimer = 0;
  let repairTimer = 0;
  let battleMaxHp = 3;
  let safeZone = null;
  let safeZoneTimer = 16;
  let explosions = [];

  function reset(maxHp) {
    drone = null;
    droneTimer = 0;
    repairTimer = 0;
    battleMaxHp = maxHp;
    safeZone = null;
    safeZoneTimer = 16;
    explosions = [];
  }

  function onPlayerDamaged() {
    repairTimer = 0;
  }

  function isPlayerSafe(player) {
    return !!safeZone &&
      Math.hypot(player.x - safeZone.x, player.y - safeZone.y) <=
        safeZone.r;
  }

  function targets(state) {
    const list = [];
    for (const e of state.enemies) if (e.alive) list.push(e);
    for (const g of state.guardGroups) {
      for (const m of g.members) if (m.alive) list.push(m);
    }
    if (state.gameMode === 'boss' && state.boss && state.boss.active) {
      list.push(state.boss);
    }
    return list;
  }

  function nearestTarget(state, x, y) {
    let best = null;
    let bestDist = Infinity;
    for (const t of targets(state)) {
      const d = Math.hypot(t.x - x, t.y - y);
      if (d < bestDist) { bestDist = d; best = t; }
    }
    return best;
  }

  function update(dt) {
    const state = getState();
    const { player, playerBullets, battleAttachment, W } = state;
    const id = battleAttachment?.id;
    const rarity = battleAttachment?.rarity;

    // サポートドローン
    if (id === 'support_drone') {
      if (!drone) drone = { x: player.x - 46, y: player.y - 6 };
      const tx = player.x - 46;
      const ty = player.y - 6;
      drone.x += (tx - drone.x) * Math.min(1, dt * 6);
      drone.y += (ty - drone.y) * Math.min(1, dt * 6);
      droneTimer -= dt;
      if (droneTimer <= 0) {
        const target = nearestTarget(state, drone.x, drone.y);
        if (target) {
          const ang = Math.atan2(target.y - drone.y, target.x - drone.x);
          playerBullets.push({
            x: drone.x, y: drone.y - 10, r: 4,
            vx: Math.cos(ang), vy: Math.sin(ang),
            speed: 520, drone: true
          });
          droneTimer = DRONE_INTERVAL[rarity] ?? 1.2;
        } else {
          droneTimer = 0.1;
        }
      }
    } else {
      drone = null;
    }

    // 自動修復システム
    if (id === 'auto_repair') {
      if (player.hp < battleMaxHp) {
        repairTimer += dt;
        if (repairTimer >= (REPAIR_TIME[rarity] ?? 45)) {
          player.hp = Math.min(battleMaxHp, player.hp + 1);
          repairTimer = 0;
        }
      } else {
        repairTimer = 0;
      }
    }

    // ミサイルのホーミング
    for (const b of playerBullets) {
      if (!b.missile || b.dead) continue;
      const target = nearestTarget(state, b.x, b.y);
      if (!target) continue;
      const current = Math.atan2(b.vy, b.vx);
      const desired = Math.atan2(target.y - b.y, target.x - b.x);
      let diff = desired - current;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      const turn = Math.max(-2.2 * dt, Math.min(2.2 * dt, diff));
      const ang = current + turn;
      b.vx = Math.cos(ang);
      b.vy = Math.sin(ang);
    }

    // セーフゾーン展開装置
    if (id === 'safe_zone') {
      if (safeZone) {
        safeZone.remaining -= dt;
        if (safeZone.remaining <= 0) safeZone = null;
      } else {
        const cfg0 = SAFE_ZONE[rarity] ?? SAFE_ZONE.common;
        if (safeZoneTimer > cfg0.interval) safeZoneTimer = cfg0.interval;
        safeZoneTimer -= dt;
        if (safeZoneTimer <= 0) {
          const cfg = SAFE_ZONE[rarity] ?? SAFE_ZONE.common;
          const r = W * cfg.diameterRatio / 2;
          safeZone = {
            x: r + Math.random() * (W - r * 2),
            y: player.y,
            r,
            remaining: cfg.duration,
            duration: cfg.duration
          };
          safeZoneTimer = 16;
        }
      }
    } else {
      safeZone = null;
    }

    for (const ex of explosions) ex.age += dt;
    explosions = explosions.filter(ex => ex.age < ex.duration);

    setState({ playerBullets });
  }

  // ミサイル発射判定（通常弾1発ごと）
  function rollMissile(player, playerBullets) {
    const { battleAttachment } = getState();
    if (battleAttachment?.id !== 'missile_launcher') return;
    const cfg = MISSILE[battleAttachment.rarity] ?? MISSILE.common;
    if (Math.random() < cfg.chance) {
      playerBullets.push({
        x: player.x, y: player.y - 25, r: 5,
        vx: 0, vy: -1, speed: 380,
        missile: true, blastRatio: cfg.blastRatio
      });
    }
  }

  function addExplosion(x, y, r) {
    explosions.push({ x, y, r, age: 0, duration: 0.35 });
  }

  function getRenderState() {
    return { drone, safeZone, explosions };
  }

  return { reset, update, rollMissile, onPlayerDamaged, isPlayerSafe,
    addExplosion,
    getRenderState };
};
