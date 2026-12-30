'use strict';
// スコアアタック中ボス（重装甲型）
window.createMinibossSystem = function () {
  let minibosses = [], missiles = [], explosions = [], swarm = [];
  let spawnTimer = 60, cycle = 0, warningTimer = 0;
  let spawnCount = 0, heavyCycle = 0, mobilityCycle = 0, insectCycle = 0;
  function reset() {
    minibosses = []; missiles = []; explosions = []; swarm = [];
    spawnTimer = 60; cycle = 0; warningTimer = 0;
    spawnCount = 0; heavyCycle = 0; mobilityCycle = 0; insectCycle = 0;
  }
  function spawn(W) {
    spawnCount++;
    if (spawnCount % 3 === 0) {
      insectCycle++;
      minibosses.push({
        type: 'insect',
        x: W / 2, y: -50, w: 62, hp: 30 * insectCycle,
        scoreValue: 1000 * insectCycle,
        cycle: insectCycle,
        state: 'enter', flash: 0, spawnTimer: 0
      });
      return;
    }
    if (spawnCount % 3 === 2) {
      mobilityCycle++;
      minibosses.push({
        type: 'mobility',
        x: W / 2, y: -50, w: 56, hp: 20 * mobilityCycle,
        scoreValue: 1000 * mobilityCycle,
        cooldown: Math.max(0, 3 - 0.25 * (mobilityCycle - 1)),
        state: 'enter', waitTimer: 0.5, flash: 0,
        moveAngle: 0, moveSpeed: 400, turnTimer: 0,
        burstLeft: 0, burstTimer: 0, coolTimer: 0
      });
      return;
    }
    heavyCycle++;
    cycle = heavyCycle;
    minibosses.push({
      type: 'heavy',
      x: W / 2, y: -50, w: 62, hp: 40 * cycle,
      scoreValue: 1000 * cycle, missileCount: cycle + 1,
      state: 'enter', dir: 1, fireTimer: 4.5, flash: 0
    });
  }
  function update(dt, ctx) {
    const { W, H, player } = ctx;
    spawnTimer -= dt;
    if (spawnTimer <= 0) {
      spawnTimer = 60;
      spawn(W);
    }
    for (const m of minibosses) {
      if (m.flash > 0) m.flash -= dt;
      if (m.type === 'insect') {
        if (m.state === 'enter') {
          m.y += 70 * dt;
          if (m.y >= 110) { m.y = 110; m.state = 'stay'; }
        } else {
          m.spawnTimer -= dt;
          if (m.spawnTimer <= 0) {
            const cyc = Math.min(m.cycle, 10);
            const base = 1.0 - (0.75 * (cyc - 1) / 9);
            m.spawnTimer = base * (0.85 + Math.random() * 0.3);
            const count = 1 + Math.floor(Math.random() * 4);
            for (let i = 0; i < count; i++) {
              swarm.push({
                x: Math.random() * W, y: -20, w: 32, hp: 1
              });
            }
          }
        }
        continue;
      }
      if (m.type === 'mobility') {
        if (m.state === 'enter') {
          m.y += 700 * dt;
          if (m.y >= 110) { m.y = 110; m.state = 'wait'; }
        } else if (m.state === 'wait') {
          m.waitTimer -= dt;
          if (m.waitTimer <= 0) {
            m.state = 'move';
            m.turnTimer = 0;
            m.burstLeft = 5; m.burstTimer = 0;
          }
        } else {
          m.turnTimer -= dt;
          if (m.turnTimer <= 0) {
            m.moveAngle = Math.random() * Math.PI * 2;
            m.moveSpeed = 300 + Math.random() * 200;
            m.turnTimer = 0.5 + Math.random() * 1.5;
          }
          m.x += Math.cos(m.moveAngle) * m.moveSpeed * dt;
          m.y += Math.sin(m.moveAngle) * m.moveSpeed * dt;
          const minX = m.w / 2, maxX = W - m.w / 2;
          const minY = m.w / 2, maxY = H / 3;
          if (m.x < minX || m.x > maxX || m.y < minY || m.y > maxY) {
            m.x = Math.max(minX, Math.min(maxX, m.x));
            m.y = Math.max(minY, Math.min(maxY, m.y));
            m.moveAngle = Math.random() * Math.PI * 2;
            m.moveSpeed = 300 + Math.random() * 200;
            m.turnTimer = 0.5 + Math.random() * 1.5;
          }
          if (m.burstLeft > 0) {
            m.burstTimer -= dt;
            if (m.burstTimer <= 0) {
              m.burstTimer = 0.3;
              m.burstLeft--;
              const a = Math.atan2(player.y - m.y, player.x - m.x);
              const sp = 300;
              ctx.enemyBullets.push({
                x: m.x, y: m.y,
                vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 6, round: true
              });
              if (m.burstLeft === 0) m.coolTimer = m.cooldown;
            }
          } else {
            m.coolTimer -= dt;
            if (m.coolTimer <= 0) {
              m.burstLeft = 5; m.burstTimer = 0;
            }
          }
        }
        continue;
      }
      if (m.state === 'enter') {
        m.y += 70 * dt;
        if (m.y >= 110) { m.y = 110; m.state = 'move'; }
      } else {
        m.x += m.dir * 45 * dt;
        if (m.x < m.w / 2 + 4) { m.x = m.w / 2 + 4; m.dir = 1; }
        if (m.x > W - m.w / 2 - 4) { m.x = W - m.w / 2 - 4; m.dir = -1; }
        m.fireTimer -= dt;
        if (m.fireTimer <= 0) {
          m.fireTimer = 4.5;
          for (let i = 0; i < m.missileCount; i++) {
            const a = Math.random() * Math.PI * 2;
            missiles.push({
              x: m.x, y: m.y, vx: Math.cos(a) * 160,
              vy: Math.sin(a) * 160, dist: 0,
              state: 'scatter', wait: 0.35, speed: 150,
              angle: a
            });
          }
        }
      }
    }
    for (const sw of swarm) sw.y += 230 * dt;
    swarm = swarm.filter(sw => sw.hp > 0 && sw.y < H + 30);
    for (const ms of missiles) {
      if (ms.state === 'scatter') {
        const step = 160 * dt;
        ms.x += ms.vx * dt; ms.y += ms.vy * dt;
        ms.dist += step;
        if (ms.dist >= 55) ms.state = 'wait';
      } else if (ms.state === 'wait') {
        ms.wait -= dt;
        if (ms.wait <= 0) {
          ms.angle = Math.atan2(player.y - ms.y, player.x - ms.x);
          ms.state = 'fly';
        }
      } else {
        ms.speed += 70 * dt;
        ms.x += Math.cos(ms.angle) * ms.speed * dt;
        ms.y += Math.sin(ms.angle) * ms.speed * dt;
        if (ms.y >= player.y) {
          ms.dead = true;
          explosions.push({ x: ms.x, y: ms.y, r: 72, t: 0.35, hit: false });
        }
      }
      if (ms.x < -60 || ms.x > W + 60 || ms.y < -80 || ms.y > H + 60) {
        ms.dead = true;
      }
    }
    missiles = missiles.filter(ms => !ms.dead);
    for (const e of explosions) e.t -= dt;
    explosions = explosions.filter(e => e.t > 0);
    minibosses = minibosses.filter(m => m.hp > 0);
  }
  return {
    reset, update,
    getRenderState: () => ({ minibosses, missiles, explosions, warningTimer, swarm }),
    getMinibosses: () => minibosses,
    getExplosions: () => explosions,
    getSwarm: () => swarm
  };
};
