'use strict';
// スコアアタック中ボス（重装甲型）
window.createMinibossSystem = function () {
  let minibosses = [], missiles = [], explosions = [];
  let spawnTimer = 180, cycle = 0, warningTimer = 0;
  function reset() {
    minibosses = []; missiles = []; explosions = [];
    spawnTimer = 180; cycle = 0; warningTimer = 0;
  }
  function spawn(W) {
    cycle++;
    minibosses.push({
      x: W / 2, y: -50, w: 62, hp: 20 * cycle,
      scoreValue: 1000 * cycle, missileCount: cycle + 1,
      state: 'enter', dir: 1, fireTimer: 4.5, flash: 0
    });
  }
  function update(dt, ctx) {
    const { W, H, player } = ctx;
    if (warningTimer > 0) {
      warningTimer -= dt;
      if (warningTimer <= 0) spawn(W);
    } else {
      spawnTimer -= dt;
      if (spawnTimer <= 0) {
        spawnTimer = 180;
        warningTimer = 2;
      }
    }
    for (const m of minibosses) {
      if (m.flash > 0) m.flash -= dt;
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
              state: 'scatter', wait: 0.35, speed: 80,
              angle: a
            });
          }
        }
      }
    }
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
        ms.speed += 25 * dt;
        ms.x += Math.cos(ms.angle) * ms.speed * dt;
        ms.y += Math.sin(ms.angle) * ms.speed * dt;
        if (ms.y >= player.y) {
          ms.dead = true;
          explosions.push({ x: ms.x, y: ms.y, r: 42, t: 0.35, hit: false });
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
    getRenderState: () => ({ minibosses, missiles, explosions, warningTimer }),
    getMinibosses: () => minibosses,
    getExplosions: () => explosions
  };
};
