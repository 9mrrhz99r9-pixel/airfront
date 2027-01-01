'use strict'; 

// 敵画像
const enemyImages = {
  shooter: new Image(),
  charger: new Image(),
  guard: new Image(),
  bomber: new Image(),
  splitter: new Image()
};

enemyImages.shooter.src = './assets/enemy/shooter.PNG';
enemyImages.charger.src = './assets/enemy/charger.PNG';
enemyImages.guard.src = './assets/enemy/guard.PNG';
enemyImages.bomber.src = './assets/enemy/bomber.PNG';
enemyImages.splitter.src = './assets/enemy/splitter.PNG';

// ボス画像
const bossImage = new Image();
bossImage.src = './assets/boss/boss1.PNG';
const taintIdleSheetImage = new Image();
taintIdleSheetImage.src =
  './assets/boss/taint_idle_spritesheet_4x4.png';

// DREADNOUGHT画像
const dreadnoughtBossImage = new Image();
dreadnoughtBossImage.src = './assets/boss/boss2.PNG';

// BASTION画像
const bastionBossImage = new Image();
bastionBossImage.src = './assets/boss/boss3.PNG';

// BASTION回転装甲画像
const bastionArmorImage = new Image();
bastionArmorImage.src = './assets/boss/bastion_armor.PNG';

// BASTIONアーム画像
const bastionArmImage = new Image();
bastionArmImage.src = './assets/boss/bastion_arm.PNG';

// BASTION誘導ミサイル画像
const bastionMissileImage = new Image();
bastionMissileImage.src = './assets/boss/bastion_missile.PNG';

// ボス触手画像
const tentacleImageA = new Image();
tentacleImageA.src = './assets/boss/tentacle_a.png';

const tentacleImageB = new Image();
tentacleImageB.src = './assets/boss/tentacle_b.png';

// PHOTON 結晶核画像
const photonSingleImage = new Image();
photonSingleImage.src = 'assets/boss/photon_single.PNG';

const photonClusterImage = new Image();
photonClusterImage.src = 'assets/boss/photon_cluster.PNG';

const photonRoughImage = new Image();
photonRoughImage.src = 'assets/boss/photon_rough.PNG';

// PRISM 機体画像
const prismImage = new Image();
prismImage.src = 'assets/boss/prism.PNG';

// NOVA 本体画像
const novaImage = new Image();
novaImage.src = 'assets/boss/nova.PNG';

// NOVA 惑星画像（a〜e。未追加のものは読み込みに失敗し、候補から外れる）
const novaPlanetImages = ['a', 'b', 'c', 'd', 'e'].map(suffix => {
  const image = new Image();
  image.src = `assets/boss/nova_planet_${suffix}.PNG`;
  return image;
});

// NOVA エネルギー弾画像（読み込めない場合はcanvas描画で代替）
const novaEnergyBulletImage = new Image();
novaEnergyBulletImage.src = 'assets/boss/nova_energy_bullet.PNG';

// NOVA マグネティック・パルス ビーム画像（横向き。読み込めない場合はcanvas描画で代替）
const novaPulseBeamImage = new Image();
novaPulseBeamImage.src = 'assets/boss/nova_pulse_beam.PNG';
const magnetarCannonImage = new Image();
magnetarCannonImage.src = 'assets/boss/magnetar_main_cannon.PNG';

// NOVA 破片画像（a〜e。読み込めないものはcanvas描画で代替）
const novaFragmentImages = ['a', 'b', 'c', 'd', 'e'].map(suffix => {
  const image = new Image();
  image.src = `assets/boss/nova_fragment_${suffix}.PNG`;
  return image;
});

// VOID 本体画像（目なし。目の開閉・視線はcanvasで上に重ねる）
const voidImage = new Image();
voidImage.src = 'assets/boss/void.PNG';

// VOID 落石（岩）画像（読み込めない場合はcanvas描画で代替）
const voidRockImage = new Image();
voidRockImage.src = 'assets/boss/void_rock.PNG';

// VOID 目画像（未追加の間はcanvas描画で代替。開閉は縦縮小で表現）
const voidEyeImage = new Image();
voidEyeImage.src = 'assets/boss/void_eye.PNG';

// VOID 攻撃素材（未追加の間はcanvas描画で代替）
const voidOrbImage = new Image();
voidOrbImage.src = 'assets/boss/void_orb.PNG';
const voidRiftImage = new Image();
voidRiftImage.src = 'assets/boss/void_rift.PNG';
const voidHoleImage = new Image();
voidHoleImage.src = 'assets/boss/void_hole.PNG';
const voidBeamImage = new Image();
voidBeamImage.src = 'assets/boss/void_beam.PNG';
const voidBulletImage = new Image();
voidBulletImage.src = 'assets/boss/void_bullet.PNG';
const singularityShellImage = new Image();
singularityShellImage.src = 'assets/boss/singularity_shell.PNG';
const singularityLightOrbImage = new Image();
singularityLightOrbImage.src = 'assets/boss/singularity_light_orb.PNG';
const singularityShadowOrbImage = new Image();
singularityShadowOrbImage.src = 'assets/boss/singularity_shadow_orb.PNG';
const voidLightningImages = ['a', 'b'].map((suffix) => {
  const img = new Image();
  img.src = `assets/boss/void_lightning_${suffix}.PNG`;
  return img;
});
const singularityPillarImage = new Image();
singularityPillarImage.src = 'assets/boss/singularity_pillar.PNG';
const singularityHomingImage = new Image();
singularityHomingImage.src = 'assets/boss/singularity_homing_bullet.PNG';
const singularityWorldBeamImage = new Image();
singularityWorldBeamImage.src = 'assets/boss/singularity_world_beam.PNG';
const singularityRiftImage = new Image();
singularityRiftImage.src = 'assets/boss/singularity_rift.PNG';
const singularityShadowBallImage = new Image();
singularityShadowBallImage.src = 'assets/boss/singularity_shadow_ball.PNG';
const singularityMeteorImages = ['a', 'b'].map((suffix) => {
  const img = new Image();
  img.src = `assets/boss/singularity_meteor_${suffix}.PNG`;
  return img;
});
const singularityLightningImage = new Image();
singularityLightningImage.src = 'assets/boss/singularity_lightning.PNG';
const singularityWarpBulletImage = new Image();
singularityWarpBulletImage.src = 'assets/boss/singularity_warp_bullet.PNG';
const singularityJudgmentBeamImage = new Image();
singularityJudgmentBeamImage.src = 'assets/boss/singularity_judgment_beam.PNG';
const singularityPortalImage = new Image();
singularityPortalImage.src = 'assets/boss/singularity_portal.PNG';
const singularityReversalBulletImage = new Image();
singularityReversalBulletImage.src = 'assets/boss/singularity_reversal_bull.PNG';
const singularityOrbImage = new Image();
singularityOrbImage.src = 'assets/boss/singularity_orb.PNG';
const singularityWarpHoleImage = new Image();
singularityWarpHoleImage.src = 'assets/boss/singularity_warp_hole.PNG';
const droneImage = new Image();
droneImage.src = 'assets/attachments/drone.PNG';
const missileImage = new Image();
missileImage.src = 'assets/attachments/missile.PNG';
const heavyArmorMinibossImage = new Image();
heavyArmorMinibossImage.src = 'assets/boss/heavy_armor_miniboss.PNG';
const heavyArmorMissileImage = new Image();
heavyArmorMissileImage.src = 'assets/boss/heavy_armor_missile.PNG';
const highMobilityMinibossImage = new Image();
highMobilityMinibossImage.src = 'assets/boss/high_mobility_miniboss.PNG';
const insectMinibossImage = new Image();
insectMinibossImage.src = 'assets/boss/insect_miniboss.PNG';
const insectSwarmImage = new Image();
insectSwarmImage.src = 'assets/boss/insect_miniboss_swarm.PNG';
const splitterMinibossImage = new Image();
splitterMinibossImage.src = 'assets/boss/splitter_miniboss.PNG';
const singularityPhase2Image = new Image();
singularityPhase2Image.src =
  'assets/boss/singularity_phase2_idle_4x4.png';
