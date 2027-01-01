(() => {
'use strict';

// =========================
// DOM・Canvas
// =========================
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const photonSystem = window.createPhotonSystem();
const novaSystem = window.createNovaSystem();
const voidSystem = window.createVoidSystem();
const singularitySystem = window.createSingularitySystem();

const titleScreen = document.getElementById('titleScreen');
const modeScreen = document.getElementById('modeScreen');
const bossButton = document.getElementById('bossButton');
const bossSelectScreen = document.getElementById('bossSelectScreen');
const bossInfoName = document.getElementById('bossInfoName');
const bossInfoText = document.getElementById('bossInfoText');
const bossRecordList = document.getElementById('bossRecordList');
const bossList = document.getElementById('bossList');
const bossBackButton = document.getElementById('bossBackButton');
const bossInfoImage = document.getElementById('bossInfoImage');
const bossDifficultyLeft =
  document.getElementById('bossDifficultyLeft');
const bossDifficultyRight =
  document.getElementById('bossDifficultyRight');
const bossDifficultyText =
  document.getElementById('bossDifficultyText');
const bossStartButton = document.getElementById('bossStartButton');
const scoreButton = document.getElementById('scoreButton');
const skinScreen = document.getElementById('skinScreen');
const skinButton = document.getElementById('skinButton');
const skinBackButton = document.getElementById('skinBackButton');

const gameOverScreen = document.getElementById('gameOverScreen');
const resultTitle = document.getElementById('resultTitle');
const resultEl = document.getElementById('result');
const startButton = document.getElementById('startButton');
const retryButton = document.getElementById('retryButton');
const titleButton = document.getElementById('titleButton');
const modeBackButton = document.getElementById('modeBackButton');
const resultModeButton = document.getElementById('resultModeButton');
const resultBossButton = document.getElementById('resultBossButton');

// ボスデータ
let selectedBoss = null;
let selectedBossDifficulty = null;

let W = 0, H = 0, dpr = 1;
function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  W = window.innerWidth;
  H = window.innerHeight;
  canvas.width = Math.floor(W * dpr);
  canvas.height = Math.floor(H * dpr);
  canvas.style.width = W + 'px';
  canvas.style.height = H + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

// =========================
// ゲーム状態
// =========================
let state = 'title';
let gameMode = 'score';
let player, playerBullets, enemyBullets, enemies, guardGroups;
let score = 0, elapsed = 0, spawnTimer = 0, fireTimer = 0;
let boss = null;

let invincibleTimer = 0, lastTime = 0;
let firing = false;
let bestScore = loadLocalBestScore();

// =========================
// 電磁防壁発生器
// =========================
let shieldHp = 0;
let shieldMaxHp = 0;
let shieldCooldown = 0;
let shieldCooldownTime = 0;

// 防壁展開時の発光演出
let shieldFlashTimer = 0;

// 戦闘開始時のアタッチメント情報
let battleAttachment = null;

function resetGame() {
  // 戦闘開始時の装備を固定
  battleAttachment = equippedAttachment
    ? { ...equippedAttachment }
    : null;

  // 基本最大HP
  let maxHp = CONFIG.playerMaxHp;

  // 複合装甲モジュールの効果
  if (battleAttachment?.id === 'armor_module') {
    const armorHp = {
      common: 4,
      rare: 5,
      epic: 6,
      legendary: 8
    };

    maxHp = armorHp[battleAttachment.rarity] ?? maxHp;
  }

  // プレイヤー初期化
  player = {
    x: W / 2,
    y: H - 140,
    w: 34,
    h: 42,
    hp: maxHp
  };
  playerBullets = [];
  enemyBullets = [];
  enemies = [];
  guardGroups = [];
  score = 0;
  elapsed = 0;
  spawnTimer = 0;
  fireTimer = 0;
  invincibleTimer = 0;
  firing = false;

  // 電磁防壁発生器を初期化
shieldSystem.resetShield();
  attachmentSystem.reset(maxHp);
  minibossSystem.reset();

  boss = null;
  const taintResetState = taintSystem.resetTaintState();

bossTentacles = taintResetState.bossTentacles;
bossBeams = taintResetState.bossBeams;
bossBeamWarning = taintResetState.bossBeamWarning;
bossBeamTimer = taintResetState.bossBeamTimer;

resetDreadnoughtState();

  const taintTimerState = taintSystem.resetTaintTentacleTimers();

leftTentacleTimer = taintTimerState.leftTentacleTimer;
rightTentacleTimer = taintTimerState.rightTentacleTimer;
leftThirdTentacleTimer = taintTimerState.leftThirdTentacleTimer;
rightThirdTentacleTimer = taintTimerState.rightThirdTentacleTimer;

if (gameMode === 'boss') {
    const difficultyTable =
    selectedBoss.id === 'singularity'
      ? SINGULARITY_DIFFICULTY
      : selectedBoss.id === 'void'
      ? VOID_DIFFICULTY
      : selectedBoss.id === 'nova'
      ? NOVA_DIFFICULTY
      : selectedBoss.id === 'prism'
      ? PRISM_DIFFICULTY
      : selectedBoss.id === 'photon'
        ? PHOTON_DIFFICULTY
        : selectedBoss.id === 'bastion'
          ? BASTION_DIFFICULTY
          : selectedBoss.id === 'dreadnought'
            ? DREADNOUGHT_DIFFICULTY
            : TAINT_DIFFICULTY;

  const difficultyConfig =
    difficultyTable[selectedBossDifficulty] || difficultyTable.EASY;

    bastionSystem.initialize(selectedBoss.id, difficultyConfig);
  
    // PHOTONの初期化
if (selectedBoss.id === 'photon') {
  photonSystem.reset({
  W,
  H,
  boss,
  player,
  selectedBossDifficulty
});
}

// PRISMの初期化
if (selectedBoss.id === 'prism') {
  prismSystem.reset();
}

// VOIDの初期化
if (selectedBoss.id === 'void') {
  voidSystem.reset({ W, H });
}

// SINGULARITYの初期化
if (selectedBoss.id === 'singularity') {
  singularitySystem.reset({ W, H });
}

// NOVAの初期化
if (selectedBoss.id === 'nova') {
  novaSystem.reset({
  W,
  H,
  boss,
  player,
  selectedBossDifficulty
});
}

boss = {
    id: selectedBoss.id,
    name: selectedBoss.name,
       x: W / 2,
        y: selectedBoss.id === 'photon'
      ? H * 0.2
      : selectedBoss.id === 'bastion'
        ? H * 0.18
        : -80,

     w: selectedBoss.id === 'singularity'
      ? W * SINGULARITY_CONFIG.sizeRatio
      : selectedBoss.id === 'void'
      ? W * VOID_CONFIG.sizeRatio
      : selectedBoss.id === 'nova'
      ? W * 0.6
      : selectedBoss.id === 'photon'
      ? W * 0.2
      : selectedBoss.id === 'bastion'
        ? Math.min(W * 0.45, H * 0.25)
        : 120,

    h: selectedBoss.id === 'singularity'
      ? W * SINGULARITY_CONFIG.sizeRatio
      : selectedBoss.id === 'void'
      ? W * VOID_CONFIG.sizeRatio
      : selectedBoss.id === 'nova'
      ? W * 0.6
      : selectedBoss.id === 'photon'
      ? W * 0.2
      : selectedBoss.id === 'bastion'
        ? Math.min(W * 0.45, H * 0.25)
        : 120,
    hp: difficultyConfig.hp,
    maxHp: difficultyConfig.hp,
    speed: CONFIG.bossSpeed,
    active: false
  };
}
}




  
// =========================
// 入力
// =========================
let movePointerId = null;

let lastPointerX = 0;
let moveDeltaX = 0;

canvas.addEventListener('pointerdown', e => {
  if (state !== 'playing') return;

  if (movePointerId !== null) return;

  movePointerId = e.pointerId;
  lastPointerX = e.clientX;
  moveDeltaX = 0;

  firing = true;

  canvas.setPointerCapture(e.pointerId);
});

canvas.addEventListener('pointermove', e => {
  if (e.pointerId !== movePointerId || state !== 'playing') return;

  const diffX = e.clientX - lastPointerX;
  const rect = canvas.getBoundingClientRect();

  moveDeltaX += diffX * (W / rect.width) *
    (gameSettings.sensitivity / 100);

  lastPointerX = e.clientX;
});

function stopPointer(e) {
  if (e.pointerId !== movePointerId) return;

  movePointerId = null;
  moveDeltaX = 0;
  firing = false;
}

canvas.addEventListener('pointerup', stopPointer);
canvas.addEventListener('pointercancel', stopPointer);

// =========================
// 更新処理
// =========================
// BASTIONのサイズ更新
function updateBastionBossSize() {
  if (!boss || boss.id !== 'bastion') return;

  if (
    !bastionBossImage.complete ||
    bastionBossImage.naturalWidth === 0
  ) return;

  const aspectRatio =
    bastionBossImage.naturalHeight /
    bastionBossImage.naturalWidth;

  boss.w = Math.min(
    W * 0.45,
    H * 0.25 / aspectRatio
  );

  boss.h = boss.w * aspectRatio;
}

function update(dt) {
  updateBastionBossSize();
  
      bastionSystem.updateArmorParticles(dt);
  
    // 電磁防壁の再展開タイマーを更新
  shieldSystem.updateShield(dt);
  
  // 防壁破壊エフェクトを更新
  shieldSystem.updateShieldParticles(dt);
  
  elapsed += dt;
  if (invincibleTimer > 0) invincibleTimer -= dt;

  // 新規アタッチメント効果
  attachmentSystem.update(dt);
  if (gameMode === 'score') {
    minibossSystem.update(dt, { W, H, player, enemyBullets, playerBulletSpeed: CONFIG.playerBulletSpeed });
  }

  // プレイヤー移動・射撃
  playerSystem.updatePlayer(dt);

   // プレイヤー弾の移動
  playerSystem.updateBullets(dt);

    // 難易度に応じた敵出現
  if (gameMode === 'score') {
    spawnTimer -= dt;
    if (
      spawnTimer <= 0 &&
      enemySystem.activeEnemyCount() < enemySystem.currentEnemyLimit()
    ) {
      enemySystem.spawnEnemy();
      spawnTimer = enemySystem.currentSpawnInterval();
    }
  }

  // 敵弾の移動
  enemyBullets = enemySystem.updateEnemyBullets(dt);

  // 通常敵・防御型集団の移動
const movementResult = enemySystem.updateMovement(dt, player);
enemies = movementResult.enemies;

  // プレイヤー弾と敵の衝突
    // ボスの登場
  if (gameMode === 'boss' && boss) {
    if (boss.id === 'prism') {
      prismSystem.update(dt);
    } else if (boss.id === 'photon') {
      photonSystem.update(dt, {
  W,
  H,
  boss,
  player,
  selectedBossDifficulty
});

    } else if (boss.id === 'singularity') {
      singularitySystem.update(dt, {
        W, H, boss, player, selectedBossDifficulty,
        enemies, enemySystem, playerBullets, enemyBullets,
        playerBulletSpeed: CONFIG.playerBulletSpeed
      });
    } else if (boss.id === 'void') {
      voidSystem.update(dt, { W, H, boss, player, selectedBossDifficulty });
    } else if (boss.id === 'nova') {
      novaSystem.update(dt, {
  W,
  H,
  boss,
  player,
  selectedBossDifficulty,
  shieldHp,
  enemyBullets
});
    } else if (boss.id === 'bastion') {
      bastionSystem.updateBossPosition();
      bastionSystem.updateArms(dt);
      bastionSystem.updateMissileAttack(dt);
      bastionSystem.updateMissiles(dt);
      bastionSystem.updateArmorAngle(dt);
      bastionSystem.updateArmorRegeneration(dt);
      
    } else if (!boss.active) {
      boss.y += boss.speed * dt;

      if (boss.y >= 100) {
        boss.y = 100;
        dreadnoughtGuardTimer = 8;
        boss.active = true;
      const taintTimerState = taintSystem.resetTaintTentacleTimers();

leftTentacleTimer = taintTimerState.leftTentacleTimer;
rightTentacleTimer = taintTimerState.rightTentacleTimer;
leftThirdTentacleTimer = taintTimerState.leftThirdTentacleTimer;
rightThirdTentacleTimer = taintTimerState.rightThirdTentacleTimer;
      }
    }
  }
  
 dreadnoughtSystem.update(dt, {
  gameMode,
  boss,
  selectedBossDifficulty,
  enemyBullets,
  W,
  CONFIG,
  player,
  enemySystem
});
  
            // ボスの触手攻撃
      const taintTentacleState = taintSystem.updateTentacleAttack(dt, {
        gameMode,
        boss,
        selectedBossDifficulty,
        leftTentacleTimer,
        rightTentacleTimer,
        leftThirdTentacleTimer,
        rightThirdTentacleTimer,
        bossTentacles,
        player,
        W,
        H
      });

      bossTentacles = taintTentacleState.bossTentacles;
      leftTentacleTimer = taintTentacleState.leftTentacleTimer;
      rightTentacleTimer = taintTentacleState.rightTentacleTimer;
      leftThirdTentacleTimer = taintTentacleState.leftThirdTentacleTimer;
      rightThirdTentacleTimer = taintTentacleState.rightThirdTentacleTimer;

    // ボスのビーム攻撃
const taintBeamState = taintSystem.updateBeamAttack(dt, {
  gameMode,
  boss,
  player,
  selectedBossDifficulty,
  bossBeamWarning,
  bossBeamTimer,
  bossBeams
});

bossBeamWarning = taintBeamState.bossBeamWarning;
bossBeamTimer = taintBeamState.bossBeamTimer;
bossBeams = taintBeamState.bossBeams;
  
    // ボスビームの移動
bossBeams = taintSystem.updateBeamMovement(dt, bossBeams, W, H);

  // 触手の伸縮
bossTentacles = taintSystem.updateTentacles(dt, bossTentacles);
  combatSystem.checkPlayerBullets();


  combatSystem.checkPlayerDamage();

}

const taintSystem = window.createTaintSystem();

// 電磁防壁・緊急回避システムの初期化
const shieldSystem = window.createShieldSystem(
  () => ({
    battleAttachment,
    player,
    shieldHp,
    shieldMaxHp,
    shieldCooldown,
    shieldCooldownTime,
    shieldFlashTimer
  }),
  values => {
    if (values.shieldHp !== undefined) shieldHp = values.shieldHp;
    if (values.shieldMaxHp !== undefined) shieldMaxHp = values.shieldMaxHp;
    if (values.shieldCooldown !== undefined) shieldCooldown = values.shieldCooldown;
    if (values.shieldCooldownTime !== undefined) shieldCooldownTime = values.shieldCooldownTime;
    if (values.shieldFlashTimer !== undefined) shieldFlashTimer = values.shieldFlashTimer;
  }
);


// BASTION 専用システムの初期化
const bastionSystem = window.createBastionSystem(
  () => ({
    boss,
    player,
    W,
    H,
    selectedBossDifficulty,
    bastionMissiles,
    bastionMissileTimer,
    bastionMissilesRemaining,
    bastionMissileShotTimer,
    bastionMissileSide,
    bastionArms,
    bastionArmTimer,
    bastionNextArm,
    bastionArmorAngle,
    bastionArmorParticles,
    bastionArmors
  }),
  values => {
    if (values.bastionMissiles !== undefined) {
      bastionMissiles = values.bastionMissiles;
    }
    if (values.bastionMissileTimer !== undefined) {
      bastionMissileTimer = values.bastionMissileTimer;
    }
    if (values.bastionMissilesRemaining !== undefined) {
      bastionMissilesRemaining = values.bastionMissilesRemaining;
    }
    if (values.bastionMissileShotTimer !== undefined) {
      bastionMissileShotTimer = values.bastionMissileShotTimer;
    }
    if (values.bastionMissileSide !== undefined) {
      bastionMissileSide = values.bastionMissileSide;
    }
    if (values.bastionArms !== undefined) {
      bastionArms = values.bastionArms;
    }
    if (values.bastionArmTimer !== undefined) {
      bastionArmTimer = values.bastionArmTimer;
    }
    if (values.bastionNextArm !== undefined) {
      bastionNextArm = values.bastionNextArm;
    }
    if (values.bastionArmorAngle !== undefined) {
      bastionArmorAngle = values.bastionArmorAngle;
    }
    if (values.bastionArmorParticles !== undefined) {
      bastionArmorParticles = values.bastionArmorParticles;
    }
    if (values.bastionArmors !== undefined) {
      bastionArmors = values.bastionArmors;
    }
  }
);

// PRISM専用システムの初期化
const prismSystem = window.createPrismSystem(
  () => ({
    prismUnits,
    prismState,
    prismIntroTimer,
    prismOrbitAngle,
    prismAttack,
    prismLastAttack,
    prismAttackTimer,
    prismAttackCooldown,
    prismMoveDirection,
    prismFanStartSide,
    prismTransition,
    prismVolleyCount,
    prismCrossingCount,
    prismFireTimer,
    prismBullets,
    prismParticles,
    W,
    H,
    boss,
    selectedBossDifficulty
  }),
  values => {
    if (values.prismUnits !== undefined) prismUnits = values.prismUnits;
    if (values.prismState !== undefined) prismState = values.prismState;
    if (values.prismIntroTimer !== undefined) prismIntroTimer = values.prismIntroTimer;
    if (values.prismOrbitAngle !== undefined) prismOrbitAngle = values.prismOrbitAngle;
    if (values.prismAttack !== undefined) prismAttack = values.prismAttack;
    if (values.prismLastAttack !== undefined) prismLastAttack = values.prismLastAttack;
    if (values.prismAttackTimer !== undefined) prismAttackTimer = values.prismAttackTimer;
    if (values.prismAttackCooldown !== undefined) prismAttackCooldown = values.prismAttackCooldown;
    if (values.prismMoveDirection !== undefined) prismMoveDirection = values.prismMoveDirection;
    if (values.prismFanStartSide !== undefined) prismFanStartSide = values.prismFanStartSide;
    if (values.prismTransition !== undefined) prismTransition = values.prismTransition;
    if (values.prismVolleyCount !== undefined) prismVolleyCount = values.prismVolleyCount;
    if (values.prismCrossingCount !== undefined) prismCrossingCount = values.prismCrossingCount;
    if (values.prismFireTimer !== undefined) prismFireTimer = values.prismFireTimer;
    if (values.prismBullets !== undefined) prismBullets = values.prismBullets;
    if (values.prismParticles !== undefined) prismParticles = values.prismParticles;
  }
);

// 描画機能の初期化
const renderer = window.createRenderer(() => ({
  ctx, W, H, elapsed,
  gameMode, selectedBossDifficulty,
  player, playerBullets, enemyBullets,
  enemies, guardGroups, score,
  boss, bossTentacles, bossBeams,
  bossBeamWarning, dreadnoughtLaser,
  invincibleTimer, selectedSkin,
  playerImage, stealthImage, enemyImages,
  bossImage, taintIdleSheetImage, dreadnoughtBossImage,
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
  novaImage, novaPlanetImages, novaFragmentImages,
  novaPlanets, novaPillars,
  novaGlowLevel, novaFlashTimer, novaHitTimer, novaAttack,
  novaPhase, novaPhaseState, novaWhiteoutAlpha, novaCoreScale,
  novaFragments, novaPulseBeam, novaCoreGlowLevel,
  voidImage, voidRockImage, voidEyeImage, voidOrbImage,
  voidRiftImage, voidHoleImage, voidBeamImage, voidBulletImage,
  voidLightningImages,
  voidSystem,
  singularityShellImage, singularityLightOrbImage,
  singularityShadowOrbImage, singularitySystem,
  singularityPillarImage, singularityHomingImage,
  singularityWorldBeamImage, singularityRiftImage,
  singularityShadowBallImage, singularityMeteorImages,
  singularityLightningImage, singularityWarpBulletImage, singularityJudgmentBeamImage, singularityPortalImage, singularityReversalBulletImage, singularityOrbImage, singularityWarpHoleImage,
  droneImage, missileImage,
  singularityPhase2Image,
  shieldHp, shieldFlashTimer,
shieldParticles: shieldSystem.getParticles(),
  attachmentFx: attachmentSystem.getRenderState(),
  minibossFx: minibossSystem.getRenderState(),
  heavyArmorMinibossImage, heavyArmorMissileImage, highMobilityMinibossImage, insectMinibossImage, insectSwarmImage, splitterMinibossImage,
  BASTION_ARM_WIDTH_RATIO,
  BASTION_ARM_SPRITES, BASTION_ARMOR_COUNT,
  PRISM_CONFIG, getBastionArmBase, formatTime
}));

// 敵生成システムの初期化
const enemySystem = window.createEnemySystem(() => ({
  CONFIG,
  enemies,
  guardGroups,
  enemyBullets,
  elapsed,
  W,
  H
}));

const minibossSystem = window.createMinibossSystem();
const attachmentSystem = window.createAttachmentSystem(
  () => ({
    player,
    playerBullets,
    enemies,
    guardGroups,
    boss,
    gameMode,
    W,
    H,
    battleAttachment
  }),
  values => {
    if (values.playerBullets !== undefined) {
      playerBullets = values.playerBullets;
    }
  }
);

  // プレイヤーシステムの初期化
const playerSystem = window.createPlayerSystem(
  () => ({
    player,
    playerBullets,
    moveDeltaX,
    firing,
    fireTimer,
    W,
    CONFIG,
    battleAttachment,
    attachmentSystem
  }),
  values => {
    if (values.moveDeltaX !== undefined) {
      moveDeltaX = values.moveDeltaX;
    }
    if (values.fireTimer !== undefined) {
      fireTimer = values.fireTimer;
    }
    if (values.playerBullets !== undefined) {
      playerBullets = values.playerBullets;
    }
  }
);

  // 画面処理システムの初期化
const screensSystem = window.createScreensSystem(
  () => ({
    titleScreen,
    modeScreen,
    bossSelectScreen,
    gameOverScreen,
    bossRecordList,
    resultTitle,
    resultEl,
    startButton,
    scoreButton,
    bossButton,
    bossStartButton,
    bossBackButton,
    retryButton,
    titleButton,
    modeBackButton,
    resultModeButton,
    resultBossButton,
    bossList,
    bossInfoName,
    bossInfoText,
    bossInfoImage,
    bossDifficultyLeft,
    bossDifficultyRight,
    bossDifficultyText,
    state,
    gameMode,
    score,
    bestScore,
    boss,
    selectedBoss,
    selectedBossDifficulty,
    elapsed,
    resize,
    resetGame,
    loop,
    saveBestScore,
    saveBossRecord
  }),
  values => {
    if (values.state !== undefined) {
      state = values.state;
    }
    if (values.gameMode !== undefined) {
      gameMode = values.gameMode;
    }
    if (values.firing !== undefined) {
      firing = values.firing;
    }
    if (values.bestScore !== undefined) {
      bestScore = values.bestScore;
    }
    if (values.lastTime !== undefined) {
      lastTime = values.lastTime;
    }
    if (values.selectedBoss !== undefined) {
      selectedBoss = values.selectedBoss;
    }
    if (values.selectedBossDifficulty !== undefined) {
      selectedBossDifficulty = values.selectedBossDifficulty;
    }
  }
);

  // 戦闘判定システムの初期化
const combatSystem = window.createCombatSystem(
  () => ({
    player,
    playerBullets,
    enemies,
    guardGroups,
    enemyBullets,
    boss,
    gameMode,
    W,
    H,
    CONFIG,
    score,
    photonHitTimer,
    invincibleTimer,
    shieldHp,
    selectedBossDifficulty,
    prismUnits,
    prismBullets,
    photonPillars,
    photonOrbs,
    photonBullets,
    bossTentacles,
    bossBeams,
    PRISM_CONFIG,
    enemySystem,
    bastionSystem,
    prismSystem,
    photonSystem,
    novaSystem,
    novaHitTimer,
    novaPhase,
    voidSystem,
    singularitySystem,
    taintSystem,
    dreadnoughtSystem,
    shieldSystem,
    attachmentSystem,
    minibossSystem,
    endGame: clear => screensSystem.endGame(clear)
  }),
  values => {
    if (values.score !== undefined) {
      score = values.score;
    }
    if (values.photonHitTimer !== undefined) {
      photonHitTimer = values.photonHitTimer;
    }
    if (values.novaHitTimer !== undefined) {
      novaHitTimer = values.novaHitTimer;
    }
    if (values.invincibleTimer !== undefined) {
      invincibleTimer = values.invincibleTimer;
    }
    if (values.playerBullets !== undefined) {
      playerBullets = values.playerBullets;
    }
    if (values.enemies !== undefined) {
      enemies = values.enemies;
    }
    if (values.guardGroups !== undefined) {
      guardGroups = values.guardGroups;
    }
    if (values.enemyBullets !== undefined) {
      enemyBullets = values.enemyBullets;
    }
  }
);
  
// =========================
// メインループ
// =========================
function loop(now) {
  if (state !== 'playing') return;
  const dt = Math.min((now - lastTime) / 1000, 0.04);
  lastTime = now;
  update(dt);
  renderer.draw();
  if (state === 'playing') requestAnimationFrame(loop);
}

// =========================
// 自己ベストのオンライン保存
// =========================
async function saveBestScore(newScore) {
  try {
    const { data: userData, error: userError } =
      await window.supabaseClient.auth.getUser();

    if (userError) throw userError;

    const user = userData.user;

    // ゲストの場合はオンライン保存しない
    if (!user) return;

    const { data: existing, error: selectError } =
      await window.supabaseClient
        .from('score_records')
        .select('score')
        .eq('user_id', user.id)
        .maybeSingle();

    if (selectError) throw selectError;

    // 既存のオンライン記録より高い場合だけ更新
    const best = Math.max(
      Number(existing?.score || 0),
      Number(newScore)
    );

    // =========================
// ボスクリア記録のオンライン保存
// =========================
async function saveBossRecord(bossId, difficulty, elapsedTime) {
  try {
    const { data: userData, error: userError } =
      await window.supabaseClient.auth.getUser();

    if (userError) throw userError;

    const user = userData.user;

    // ゲストの場合は保存しない
    if (!user) return;

    const { data: existing, error: selectError } =
      await window.supabaseClient
        .from('boss_records')
        .select('best_time')
        .eq('user_id', user.id)
        .eq('boss_id', bossId)
        .eq('difficulty', difficulty)
        .maybeSingle();

    if (selectError) throw selectError;

    // 既存記録より速いタイムだけを残す
    const bestTime = existing
      ? Math.min(Number(existing.best_time), Number(elapsedTime))
      : Number(elapsedTime);

    const { error: saveError } =
      await window.supabaseClient
        .from('boss_records')
        .upsert({
          user_id: user.id,
          boss_id: bossId,
          difficulty: difficulty,
          best_time: bestTime
        }, {
          onConflict: 'user_id,boss_id,difficulty'
        });

    if (saveError) throw saveError;

  } catch (error) {
    console.error('オンラインボス記録保存エラー:', error);
  }
}
    const { error: saveError } =
      await window.supabaseClient
        .from('score_records')
        .upsert({
          user_id: user.id,
          score: best,
          updated_at: new Date().toISOString()
        });

    if (saveError) throw saveError;

  } catch (error) {
    console.error('オンラインスコア保存エラー:', error);
  }
}

// 画面遷移ボタンの登録（タイトル／モード選択／ボス選択／リトライ／タイトル復帰）
screensSystem.setupScreenListeners();

// 未実装画面への入口（実装時に遷移へ差し替え）
const titleNotice = document.getElementById('titleNotice');
const modeNotice = document.getElementById('modeNotice');
document.getElementById('settingsButton')
  .addEventListener('click', () => {
    titleNotice.textContent = '';
    titleScreen.classList.add('hidden');
    document.getElementById('settingsScreen')
      .classList.remove('hidden');
  });

// 機体選択画面
skinButton.addEventListener('click', () => {
  renderSkinList();
  modeScreen.classList.add('hidden');
  skinScreen.classList.remove('hidden');
});

skinBackButton.addEventListener('click', () => {
  skinScreen.classList.add('hidden');
  modeScreen.classList.remove('hidden');
});



// 機体選択 → アタッチメント選択
attachmentSelectButton.addEventListener('click', () => {
  skinScreen.classList.add('hidden');
  attachmentScreen.classList.remove('hidden');

  // 選択状態を初期化
  selectedAttachment = null;

  // 一覧を生成
  renderAttachmentList();

  // 装備中のアタッチメントがある場合
  if (equippedAttachment) {
    const attachment = ATTACHMENT_DATA.find(
      item => item.id === equippedAttachment.id
    );

    const rarity = ATTACHMENT_RARITIES.find(
      item => item.id === equippedAttachment.rarity
    );

    if (
      attachment &&
      rarity &&
      getAttachmentCount(attachment.id, rarity.id) > 0
    ) {
      selectedAttachment = {
        id: attachment.id,
        rarity: rarity.id
      };

      showAttachmentInfo(attachment, rarity);
      return;
    }
  }

  // 未装備の場合
  attachmentInfoName.textContent = '未装備';
  attachmentInfoRarity.textContent = '';
  attachmentInfoEffect.textContent = '';
  attachmentInfoCount.textContent = '';
  attachmentInfoStatus.textContent = '';

  attachmentEquipButton.classList.add('hidden');
  attachmentSynthesizeButton.classList.add('hidden');
  attachmentSynthesizeHint.textContent = '';
});

// アタッチメント選択 → 機体選択
attachmentBackButton.addEventListener('click', () => {
  attachmentScreen.classList.add('hidden');
  skinScreen.classList.remove('hidden');
});


// 一時停止
const pauseButtonEl = document.getElementById('pauseButton');
const pauseMenuEl = document.getElementById('pauseMenu');
pauseButtonEl.addEventListener('click', () => {
  if (state !== 'playing') return;
  state = 'paused';
  stopBgm();
  pauseMenuEl.classList.remove('hidden');
});
document.getElementById('pauseResumeButton')
  .addEventListener('click', () => {
    if (state !== 'paused') return;
    pauseMenuEl.classList.add('hidden');
    state = 'playing';
    startBgm(selectedBoss?.id === 'singularity' &&
      gameMode === 'boss' ? 'lastBoss' : 'normal');
    lastTime = performance.now();
    requestAnimationFrame(loop);
  });
document.getElementById('pauseSettingsButton')
  .addEventListener('click', () => {
    pauseMenuEl.classList.add('hidden');
    window.settingsReturnToPause = true;
    document.getElementById('settingsScreen')
      .classList.remove('hidden');
  });
document.getElementById('pauseRetireButton')
  .addEventListener('click', () => {
    if (state !== 'paused') return;
    pauseMenuEl.classList.add('hidden');
    state = 'playing';
    screensSystem.endGame(false);
  });

})();
