
'use strict';

// 描画機能
window.createRenderer = function (getState) {

  // game.jsから受け取る描画状態
  let
    ctx, W, H, elapsed,
    gameMode, selectedBossDifficulty,
    player, playerBullets, enemyBullets,
    enemies, guardGroups, score,
    boss, bossTentacles, bossBeams,
    bossBeamWarning, dreadnoughtLaser,
    invincibleTimer, selectedSkin,
    playerImage, stealthImage, enemyImages,
    bossImage, dreadnoughtBossImage,
    bastionBossImage, bastionArmorImage,
    bastionArmImage, bastionMissileImage,
    tentacleImageA, tentacleImageB,
    photonSingleImage, photonClusterImage,
    photonRoughImage, prismImage,
    bastionMissiles, bastionArms,
    bastionArmorParticles, bastionArmors,
    bastionArmorAngle,
    prismBullets, prismParticles, prismUnits,
    photonState, photonForm,
    photonIntroTimer, photonWarpPhaseTimer,
    photonFlashTimer, photonHitTimer,
    photonParticles, photonPillars,
    photonBullets, photonOrbs,
    shieldHp, shieldFlashTimer, shieldParticles,
    BASTION_ARM_WIDTH_RATIO,
    BASTION_ARM_SPRITES, BASTION_ARMOR_COUNT,
    PRISM_CONFIG, getBastionArmBase, formatTime;

  // 毎回最新の状態を受け取る
  function syncState() {
    ({
      ctx, W, H, elapsed,
      gameMode, selectedBossDifficulty,
      player, playerBullets, enemyBullets,
      enemies, guardGroups, score,
      boss, bossTentacles, bossBeams,
      bossBeamWarning, dreadnoughtLaser,
      invincibleTimer, selectedSkin,
      playerImage, stealthImage, enemyImages,
      bossImage, dreadnoughtBossImage,
      bastionBossImage, bastionArmorImage,
      bastionArmImage, bastionMissileImage,
      tentacleImageA, tentacleImageB,
      photonSingleImage, photonClusterImage,
      photonRoughImage, prismImage,
      bastionMissiles, bastionArms,
      bastionArmorParticles, bastionArmors,
      bastionArmorAngle,
      prismBullets, prismParticles, prismUnits,
      photonState, photonForm,
      photonIntroTimer, photonWarpPhaseTimer,
      photonFlashTimer, photonHitTimer,
      photonParticles, photonPillars,
      photonBullets, photonOrbs,
      shieldHp, shieldFlashTimer, shieldParticles,
      BASTION_ARM_WIDTH_RATIO,
      BASTION_ARM_SPRITES, BASTION_ARMOR_COUNT,
      PRISM_CONFIG, getBastionArmBase, formatTime
    } = getState());
  };
