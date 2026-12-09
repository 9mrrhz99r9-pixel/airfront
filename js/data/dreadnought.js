
'use strict';

// =========================
// DREADNOUGHT 状態管理
// =========================
let dreadnoughtGuardTimer = 8;
let dreadnoughtRainTimer = 0.4;

let dreadnoughtLaser = {
  chargeTimer: 0,
  firingTimer: 0,
  reloadTimer: 0,
  targetX: 0,
  targetY: 0,
  directionX: 0,
  directionY: 0,
  charging: false,
  firing: false
};

function resetDreadnoughtState() {
  dreadnoughtGuardTimer = 8;
  dreadnoughtRainTimer = 0.4;

  dreadnoughtLaser = {
    chargeTimer: 0,
    firingTimer: 0,
    reloadTimer: 0,
    targetX: 0,
    targetY: 0,
    directionX: 0,
    directionY: 0,
    charging: false,
    firing: false
  };
}
