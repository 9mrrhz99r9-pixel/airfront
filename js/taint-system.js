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

  return {
    spawnBossTentacles,
    spawnBossThirdTentacle
  };
};
