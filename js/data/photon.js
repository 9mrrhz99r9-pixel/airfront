'use strict';

// =========================
// PHOTON 状態管理
// =========================
let photonForm = 'single';
let photonState = 'intro';

let photonIntroTimer = 0;
let photonWarpTimer = 0;
let photonWarpPhaseTimer = 0;

let photonMoveAngle = 0;

let photonAttack = null;
let photonAttackTimer = 0;
let photonAttackCooldown = 0;

let photonPillars = [];
let photonBullets = [];
let photonOrbs = [];
let photonParticles = [];

let photonFlashTimer = 0;
let photonHitTimer = 0;
