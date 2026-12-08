'use strict';

// PHOTON専用システム
window.createPhotonSystem = function () {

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

  // ここに既存のPHOTON処理を移動する

  return {
    reset(context) {
      sync(context);
      resetPhoton();
    },

    update(dt, context) {
      sync(context);
      updatePhoton(dt);
    },

    spawnHitParticles(x, y, context) {
      sync(context);
      spawnPhotonHitParticles(x, y);
    }
  };
};
