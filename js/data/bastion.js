
'use strict';

// =========================
// BASTION 誘導ミサイル
// =========================
let bastionMissiles = [];
let bastionMissileTimer = 5;
let bastionMissilesRemaining = 0;
let bastionMissileShotTimer = 0;
let bastionMissileSide = -1;

const BASTION_MISSILE_INTERVAL = 0.3;
const BASTION_MISSILE_COOLDOWN = 8;

// =========================
// BASTION 伸縮式アーム
// =========================
let bastionArms = [];
let bastionArmTimer = 3;
let bastionNextArm = 0;

const BASTION_ARM_WIDTH_RATIO = 0.15;
const BASTION_ARM_EXTEND_TIME = 3;
const BASTION_ARM_RETRACT_TIME = 2;

// =========================
// BASTION アーム画像の切り出し範囲
// =========================
const BASTION_ARM_SPRITES = {
  base: {
    x: 0, y: 0,
    w: 512, h: 594
  },
  segment: {
    x: 96, y: 594,
    w: 320, h: 474
  },
  tip: {
    x: 96, y: 1068,
    w: 320, h: 468
  }
};

// =========================
// BASTION 回転装甲
// =========================
let bastionArmors = [];
let bastionArmorAngle = 0;
let bastionArmorParticles = [];

const BASTION_ARMOR_COUNT = 6;
const BASTION_ARMOR_ROTATION_SPEED = Math.PI * 2 / 20;

// BASTION アームの基部座標
function getBastionArmBase(arm, width) {
  const armWidth = width * BASTION_ARM_WIDTH_RATIO;

  return {
    x: arm.side === -1
      ? armWidth / 2
      : width - armWidth / 2,
    y: armWidth / 2
  };
}