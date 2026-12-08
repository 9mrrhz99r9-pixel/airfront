(() => {
'use strict';

// =========================
// DOM・Canvas
// =========================
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const photonSystem = window.createPhotonSystem();

const titleScreen = document.getElementById('titleScreen');
const modeScreen = document.getElementById('modeScreen');
const bossButton = document.getElementById('bossButton');
const bossSelectScreen = document.getElementById('bossSelectScreen');
const taintButton = document.getElementById('taintButton');
const bossInfoName = document.getElementById('bossInfoName');
const bossInfoText = document.getElementById('bossInfoText');
const bossRecordList = document.getElementById('bossRecordList');
const bossDifficultyList = document.getElementById('bossDifficultyList');
const bossList = document.getElementById('bossList');
const bossBackButton = document.getElementById('bossBackButton');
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
let dreadnoughtGuardTimer = 8;
let dreadnoughtRainTimer = 0.4;

// DREADNOUGHT 主砲レーザー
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

let invincibleTimer = 0, lastTime = 0;
let pointerActive = false, firing = false;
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

  boss = null;
  bossTentacles = [];
  bossBeams = [];
  bossBeamWarning = null;
  bossBeamTimer = 5;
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

  leftTentacleTimer = 3;
  rightTentacleTimer = 4.5;
  leftThirdTentacleTimer = 6.5;
  rightThirdTentacleTimer = 6.5;

if (gameMode === 'boss') {
    const difficultyTable =
    selectedBoss.id === 'prism'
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

  bastionArmors = [];
  bastionArmorAngle = 0;
  bastionArmorParticles = [];
  
  // BASTION ミサイルの初期化
bastionMissiles = [];
bastionMissileTimer = 5;
bastionMissilesRemaining = 0;
bastionMissileShotTimer = 0;
bastionMissileSide = -1;

    // BASTION アームの初期化
  bastionArmTimer = 3;
  bastionNextArm = 0;

  bastionArms = [
    {
      side: -1,
      phase: 'idle',
      angle: 0,
      length: 0,
      maxLength: 0,
      timer: 0
    },
    {
      side: 1,
      phase: 'idle',
      angle: 0,
      length: 0,
      maxLength: 0,
      timer: 0
    }
  ];

  if (selectedBoss.id === 'bastion') {
    for (let i = 0; i < BASTION_ARMOR_COUNT; i++) {
      bastionArmors.push({
        index: i,
        hp: difficultyConfig.armorHp,
        maxHp: difficultyConfig.armorHp,
        destroyed: false,
        regenTimer: 0
      });
    }
  }
  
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

boss = {
    id: selectedBoss.id,
    name: selectedBoss.name,
       x: W / 2,
        y: selectedBoss.id === 'photon'
      ? H * 0.2
      : selectedBoss.id === 'bastion'
        ? H * 0.18
        : -80,

    w: selectedBoss.id === 'photon'
      ? W * 0.2
      : selectedBoss.id === 'bastion'
        ? Math.min(W * 0.45, H * 0.25)
        : 120,

    h: selectedBoss.id === 'photon'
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

function startGame() {
  resize();
  resetGame();
  state = 'playing';
  titleScreen.classList.add('hidden');
  gameOverScreen.classList.add('hidden');
  lastTime = performance.now();
  requestAnimationFrame(loop);
}

// 難易度別クリアタイム上位3件
function renderBossRecords(difficulty) {
  const bossRecordId =
  selectedBoss.id === 'prism' ? 'boss5' :
  selectedBoss.id === 'photon' ? 'boss4' :
  selectedBoss.id === 'bastion' ? 'boss3' :
  selectedBoss.id === 'dreadnought' ? 'boss2' :
  'boss1';
  const recordKey = `sky_defender_${bossRecordId}_records_${difficulty}`;
  const records = loadBossRecords(recordKey);

  records.sort((a, b) => a - b);

  const topRecords = records.slice(0, 3);

  bossRecordList.innerHTML = `
    <h3>BEST TIME</h3>
    ${
      topRecords.length > 0
        ? topRecords.map((time, index) =>
            `<p>${index + 1}位：${formatBossTime(time)}</p>`
          ).join('')
        : '<p>記録なし</p>'
    }
  `;
}

function endGame(isClear = false) {
  if (state !== 'playing') return;
  state = 'gameover';
  
  // 低被探知型迎撃機の解放判定
if (
  score >= 10000 &&
  PLAYER_SKINS.stealth &&
  !PLAYER_SKINS.stealth.unlocked
) {
  PLAYER_SKINS.stealth.unlocked = true;
  saveStealthUnlocked();
}
  firing = false;
  
  resultTitle.textContent =
  gameMode === 'boss' && isClear
    ? 'BOSS CLEAR!'
    : 'GAME OVER';
    
  if (gameMode === 'boss' && isClear) {
    // ボス固有のドロップ候補
  const dropIds = BOSS_ATTACHMENT_DROPS[boss.id] ?? [];

  // 難易度に応じてドロップ抽選
  const attachmentDrop = rollBossAttachmentDrop(
    selectedBossDifficulty,
    dropIds
  );

  // ドロップした場合は所持品に追加して保存
  if (attachmentDrop) {
    addAttachment(
      attachmentDrop.id,
      attachmentDrop.rarity,
      1
    );
  }
  const bossRecordId =
  boss.id === 'prism' ? 'boss5' :
  boss.id === 'photon' ? 'boss4' :
  boss.id === 'bastion' ? 'boss3' :
  boss.id === 'dreadnought' ? 'boss2' :
  'boss1';
const recordKey = `sky_defender_${bossRecordId}_records_${selectedBossDifficulty}`;
  const topRecords = saveBossRecords(recordKey, elapsed);

    // 獲得アタッチメントの表示情報
  let dropHtml = '';

  if (attachmentDrop) {
    const attachment = ATTACHMENT_DATA.find(
      item => item.id === attachmentDrop.id
    );

    const rarity = ATTACHMENT_RARITIES.find(
      item => item.id === attachmentDrop.rarity
    );

    if (attachment && rarity) {
      dropHtml = `
        <div class="attachment-drop-result">
          <strong>獲得アタッチメント</strong>
          <div>${attachment.name}</div>
          <div style="color: ${rarity.color}">
            ${rarity.name}
          </div>
        </div>
      `;
    }
  }

  resultEl.innerHTML = `
    <strong>${boss.name} CLEAR!</strong><br>
    難易度：${selectedBossDifficulty}<br>
    討伐タイム：${formatBossTime(elapsed)}<br>
    最速討伐タイム：${formatBossTime(topRecords[0])}
    ${dropHtml}
  `;
} else {
  const isNewBest = score > bestScore;

 if (isNewBest) {
    bestScore = score;
    saveLocalBestScore(bestScore);
    saveBestScore(score);
}

  resultEl.innerHTML = `今回のスコア：<strong>${score}</strong><br>自己ベスト：<strong>${bestScore}</strong>${isNewBest ? '<br>NEW RECORD!' : ''}`;
}
  gameOverScreen.classList.remove('hidden');
}
  
// =========================
// 入力
// =========================
let movePointerId = null;
let firePointerId = null;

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

  moveDeltaX += diffX * (W / rect.width);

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

// ボス触手の生成
function spawnBossTentacles(side) {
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

// 3本目の触手
function spawnBossThirdTentacle(side) {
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
  
    // BASTION 装甲破壊パーティクルの更新
  for (const p of bastionArmorParticles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 80 * dt;
    p.life -= dt;
  }

  bastionArmorParticles =
    bastionArmorParticles.filter(p => p.life > 0);
  
    // 電磁防壁の再展開タイマーを更新
  shieldSystem.updateShield(dt);
  
  // 防壁破壊エフェクトを更新
  shieldSystem.updateShieldParticles(dt);
  
  elapsed += dt;
  if (invincibleTimer > 0) invincibleTimer -= dt;

  // プレイヤー左右移動
player.x += moveDeltaX;
moveDeltaX = 0;

player.x = Math.max(
  player.w / 2,
  Math.min(W - player.w / 2, player.x)
);

  // 発砲
fireTimer -= dt;

if (firing && fireTimer <= 0) {
  // 拡散射撃ユニット
const spreadAngles = {
  common: [-5, 5],
  rare: [-10, 0, 10],
  epic: [-15, -5, 5, 15],
  legendary: [-20, -10, 0, 10, 20]
};

const angles =
  battleAttachment?.id === 'spread_unit'
    ? spreadAngles[battleAttachment.rarity] ?? [0]
    : [0];

// 角度ごとに弾を生成
for (const angle of angles) {
  const rad = angle * Math.PI / 180;

  playerBullets.push({
    x: player.x,
    y: player.y - 25,
    r: 4,
    vx: Math.sin(rad),
    vy: -Math.cos(rad)
  });
}

  // 基本発射間隔
  let fireInterval = CONFIG.playerFireInterval;

  // 高速装填機構の効果
  if (battleAttachment?.id === 'rapid_loader') {
    const fireIntervals = {
      common: 0.45,
      rare: 0.40,
      epic: 0.30,
      legendary: 0.20
    };

    fireInterval =
      fireIntervals[battleAttachment.rarity] ?? fireInterval;
  }

  fireTimer = fireInterval;
}

  // 難易度に応じた敵出現
if (gameMode === 'score') {
  spawnTimer -= dt;
  if (spawnTimer <= 0 &&
    enemySystem.activeEnemyCount() < enemySystem.currentEnemyLimit()) {
  enemySystem.spawnEnemy();
  spawnTimer = enemySystem.currentSpawnInterval();
}
}

  // プレイヤー弾
let bulletSpeed = CONFIG.playerBulletSpeed;

// 弾体加速モジュールの効果
if (battleAttachment?.id === 'bullet_accelerator') {
  const speedMultiplier = {
    common: 1.10,
    rare: 1.20,
    epic: 1.30,
    legendary: 1.50
  };

  bulletSpeed *= speedMultiplier[battleAttachment.rarity] ?? 1;
}

// 弾の移動
for (const b of playerBullets) {
  // 横方向の移動
  b.x += (b.vx ?? 0) * bulletSpeed * dt;

  // 縦方向の移動
  b.y += (b.vy ?? -1) * bulletSpeed * dt;
}

// 画面外に出た弾を削除
playerBullets = playerBullets.filter(
  b =>
    b.y > -20 &&
    b.x > -20 &&
    b.x < W + 20
);

// 敵弾
for (const b of enemyBullets) {
  if (b.vx !== undefined && b.vy !== undefined) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
  } else {
    b.y += (b.speed || CONFIG.enemyBulletSpeed) * dt;
  }
}

enemyBullets = enemyBullets.filter(b =>
  b.x > -30 && b.x < W + 30 &&
  b.y > -30 && b.y < H + 30
);

  // 通常敵
  for (const e of enemies) {
    e.age += dt;
    if (e.type === 'shooter') {
  const stopY = e.stopY;

// 停止位置まで降下
if (e.y < stopY) {
  e.y = Math.min(
    e.y + CONFIG.enemySpeed.shooter * dt,
    stopY
  );
} else {
  // 停止後は左右に往復移動
  const moveSpeed = 90;

  e.x += e.direction * moveSpeed * dt;

  // 左右の端で反転
  if (e.x <= 25) {
    e.x = 25;
    e.direction = 1;
  }

  if (e.x >= W - 25) {
    e.x = W - 25;
    e.direction = -1;
  }
}

  e.fireTimer -= dt;
      if (e.fireTimer <= 0) {
        enemyBullets.push({ x: e.x, y: e.y + 15, r: 5 });
        e.fireTimer = CONFIG.shooterFireInterval;
      }
        } else if (e.type === 'charger') {
      if (!e.rushing && e.age >= CONFIG.chargerRushDelay) {
        e.rushing = true;
        e.vx = (player.x >= e.x ? 1 : -1) * CONFIG.chargerRushSpeed * 0.25;
      }

      if (e.rushing) {
        e.y += CONFIG.chargerRushSpeed * dt;
        e.x += e.vx * dt;
      } else {
        e.y += CONFIG.enemySpeed.charger * dt;
      }

    } else if (e.type === 'bomber') {
      if (e.y < e.stopY) {
        e.y = Math.min(
          e.y + CONFIG.enemySpeed.guard * dt,
          e.stopY
        );
      } else {
        e.x += e.direction * CONFIG.guardSideSpeed * dt;

        if (e.x <= 25) {
          e.x = 25;
          e.direction = 1;
        }

        if (e.x >= W - 25) {
          e.x = W - 25;
          e.direction = -1;
        }
      }

    }
    
     else if (e.type === 'splitter' && !e.isSplitterChild) {
  if (e.y < e.stopY) {
    e.y = Math.min(
      e.y + CONFIG.enemySpeed.guard * dt,
      e.stopY
    );
  } else {
    e.x += e.direction * CONFIG.guardSideSpeed * 1.5 * dt;

    if (e.x <= 25) {
      e.x = 25;
      e.direction = 1;
    }

    if (e.x >= W - 25) {
      e.x = W - 25;
      e.direction = -1;
    }
  }

} else if (e.type === 'splitter' && e.isSplitterChild) {
  if (e.splitPhase === 0) {
    const splitSpeed = W * 0.2;

    e.x += e.direction * splitSpeed * dt;

    if (
      (e.direction === -1 && e.x <= e.targetX) ||
      (e.direction === 1 && e.x >= e.targetX)
    ) {
      e.x = e.targetX;

      e.targetX = player.x;
      e.targetY = player.y;

      const dx = e.targetX - e.x;
      const dy = e.targetY - e.y;
      const length = Math.hypot(dx, dy) || 1;
      const speed = CONFIG.chargerRushSpeed * 2;

      e.vx = dx / length * speed;
      e.vy = dy / length * speed;

      e.splitPhase = 1;
    }
  } else if (e.splitPhase === 1) {
    e.x += e.vx * dt;
    e.y += e.vy * dt;
  }
}

    if (e.y > H + 50 || e.x < -60 || e.x > W + 60) {
      e.alive = false;
    }
  }

  enemies = enemies.filter(e => e.alive);

  // 防御型集団：所定位置まで進んだら横移動
  for (const group of guardGroups) {
    let lowest = Math.max(...group.members.filter(m => m.alive).map(m => m.y), -999);
    if (!group.stopped && lowest >= group.stopY) group.stopped = true;
    for (const m of group.members) {
      if (!m.alive) continue;
      if (!group.stopped) m.y += CONFIG.enemySpeed.guard * dt;
      else m.x += group.direction * CONFIG.guardSideSpeed * dt;
    }
    if (group.stopped) {
      const alive = group.members.filter(m => m.alive);
      if (alive.length) {
        const left = Math.min(...alive.map(m => m.x - m.w / 2));
        const right = Math.max(...alive.map(m => m.x + m.w / 2));
        if (right >= W - 8) group.direction = -1;
        if (left <= 8) group.direction = 1;
      }
    }
  }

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

    } else if (boss.id === 'bastion') {
      boss.x = W / 2;
      boss.y = H * 0.18;
      boss.active = true;
      bastionSystem.updateArms(dt);
      bastionSystem.updateMissileAttack(dt);
      bastionSystem.updateMissiles(dt);

      // 回転装甲の角度更新
      bastionArmorAngle += BASTION_ARMOR_ROTATION_SPEED * dt;
      bastionArmorAngle %= Math.PI * 2;
      
            // 破壊された装甲の再生処理
      for (const armor of bastionArmors) {
        if (!armor.destroyed) continue;
        
        armor.regenTimer -= dt;

        if (armor.regenTimer <= 0) {
          armor.hp = armor.maxHp;
          armor.destroyed = false;
          armor.regenTimer = 0;
        }
      }
    } else if (!boss.active) {
      boss.y += boss.speed * dt;

      if (boss.y >= 100) {
        boss.y = 100;
        dreadnoughtGuardTimer = 8;
        boss.active = true;
      leftTentacleTimer = 3;
      rightTentacleTimer = 4.5;
      leftThirdTentacleTimer = 6.5;
      rightThirdTentacleTimer = 6.5;
      }
    }
  }
  
  // DREADNOUGHT 主砲レーザー
if (gameMode === 'boss' && boss && boss.active && boss.id === 'dreadnought') {
  const laser = dreadnoughtLaser;
  const reloadDelay = {
  EASY: 5,
  NORMAL: 3,
  HARD: 0,
  EXPERT: 0
}[selectedBossDifficulty] ?? 0;
  
  const rainMultiplier = {
  EASY: 1,
  NORMAL: 1,
  HARD: 1.5,
  EXPERT: 3
}[selectedBossDifficulty] ?? 1;

  if (laser.reloadTimer > 0) {
  laser.reloadTimer -= dt;
}

  dreadnoughtGuardTimer -= dt;

if (dreadnoughtGuardTimer <= 0) {
  enemySystem.spawnDreadnoughtGuards();
  dreadnoughtGuardTimer = 8;
}

dreadnoughtRainTimer -= dt;

if (dreadnoughtRainTimer <= 0) {
  enemyBullets.push({
    x: 20 + Math.random() * (W - 40),
    y: -10,
    r: 5,
    speed: CONFIG.enemyBulletSpeed * 1.25
  });

  dreadnoughtRainTimer = 0.4 / rainMultiplier;
}

  if (!laser.charging && !laser.firing && laser.reloadTimer <= 0) {
  laser.charging = true;
  laser.chargeTimer = 2;
  laser.targetX = player.x;
  laser.targetY = player.y;
}

  if (laser.charging) {
    laser.chargeTimer -= dt;

    if (laser.chargeTimer <= 0) {
      const dx = laser.targetX - boss.x;
      const dy = laser.targetY - (boss.y + 55);
      const distance = Math.hypot(dx, dy) || 1;

      laser.directionX = dx / distance;
      laser.directionY = dy / distance;

      laser.charging = false;
      laser.firing = true;
      laser.firingTimer = 3;
    }
  }

  if (laser.firing) {
    laser.firingTimer -= dt;

    if (laser.firingTimer <= 0) {
  laser.firing = false;
  laser.reloadTimer = reloadDelay;
}
  }
}
  
      // ボスの触手攻撃
  if (gameMode === 'boss' && boss && boss.active && boss.id === 'taint') {
    leftTentacleTimer -= dt;
    rightTentacleTimer -= dt;

    // 左側
    if (leftTentacleTimer <= 0) {
      taintSystem.spawnBossTentacles(-1, {
  bossTentacles, player, W, H, boss
});
      leftTentacleTimer = 3 + Math.random() * 2;
    }

    // 右側
    if (rightTentacleTimer <= 0) {
      taintSystem.spawnBossTentacles(1, {
  bossTentacles, player, W, H, boss
});
      rightTentacleTimer = 3 + Math.random() * 2;
    }
    // HARD・EXPERT専用の3本目
if (
  selectedBossDifficulty === 'HARD' ||
  selectedBossDifficulty === 'EXPERT'
) {
  leftThirdTentacleTimer -= dt;
  rightThirdTentacleTimer -= dt;

  if (leftThirdTentacleTimer <= 0) {
    taintSystem.spawnBossThirdTentacle(-1, {
  bossTentacles, W, H, boss
});
    leftThirdTentacleTimer = 3 + Math.random() * 2;
  }

  if (rightThirdTentacleTimer <= 0) {
    taintSystem.spawnBossThirdTentacle(1, {
  bossTentacles, W, H, boss
});
    rightThirdTentacleTimer = 3 + Math.random() * 2;
  }
}
  }

    // ボスのビーム攻撃
  if (gameMode === 'boss' && boss && boss.active && boss.id === 'taint') {
    if (!bossBeamWarning) {
      bossBeamTimer -= dt;

      if (bossBeamTimer <= 0) {
        bossBeamWarning = {
          timer: 0.5,
          shotsFired: 0,
          firing: false,
          shotTimer: 0
        };
      }
    }

    if (bossBeamWarning) {
      if (!bossBeamWarning.firing) {
        bossBeamWarning.timer -= dt;

        if (bossBeamWarning.timer <= 0) {
          bossBeamWarning.firing = true;
          bossBeamWarning.shotTimer = 0;
        }
      }

      if (bossBeamWarning.firing) {
        bossBeamWarning.shotTimer -= dt;

        if (bossBeamWarning.shotTimer <= 0) {
          const dx = player.x - boss.x;
          const dy = player.y - (boss.y + 45);
          const distance = Math.hypot(dx, dy);
          const speed = 700;

          bossBeams.push({
            x: boss.x,
            y: boss.y + 45,
            vx: (dx / distance) * speed,
            vy: (dy / distance) * speed,
            length: 70,
            alive: true
          });

          bossBeamWarning.shotsFired++;

          if (
          bossBeamWarning.shotsFired >=
          (selectedBossDifficulty === 'EXPERT' ? 5 : 3)
         ) {bossBeamWarning = null;
            bossBeamTimer = 3 + Math.random() * 3;
          } else {
            bossBeamWarning.shotTimer = 0.5;
          }
        }
      }
    }
  }
  
    // ボスビームの移動
  for (const b of bossBeams) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;

    if (
      b.x < -100 || b.x > W + 100 ||
      b.y < -100 || b.y > H + 100
    ) {
      b.alive = false;
    }
  }

  bossBeams = bossBeams.filter(b => b.alive);
  
  // 触手の伸縮
for (const t of bossTentacles) {
  if (!t.retracting) {
    t.length += t.speed * dt;

    if (t.length >= t.maxLength) {
      t.length = t.maxLength;
      t.retracting = true;
    }
  } else {
    t.length -= t.speed * dt;

    if (t.length <= 0) {
      t.alive = false;
    }
  }
}

bossTentacles = bossTentacles.filter(t => t.alive);
  for (const b of playerBullets) {
    if (b.dead) continue;
    for (const e of enemies) {
      if (e.alive && hit(b.x, b.y, 5, e.x, e.y, e.w / 2)) {
        e.hp--; b.dead = true;
        if (e.hp <= 0) {
  e.alive = false;
  score += CONFIG.enemyScore[e.type];

  if (e.type === 'bomber') {
    for (let i = 0; i < 8; i++) {
      const angle = (Math.PI * 2 / 8) * i;

      enemyBullets.push({
        x: e.x,
        y: e.y,
        vx: Math.cos(angle) * CONFIG.enemyBulletSpeed,
        vy: Math.sin(angle) * CONFIG.enemyBulletSpeed,
        r: 5
      });
    }
  } else if (e.type === 'splitter' && !e.isSplitterChild) {
    for (const direction of [-1, 1]) {
      const child = enemySystem.makeEnemy('splitter', e.x);

      child.x = e.x;
      child.y = e.y;
      child.hp = 1;
      child.w = 22;
      child.h = 22;
      child.isSplitterChild = true;
      child.splitPhase = 0;
      child.direction = direction;

      child.targetX = Math.max(
        25,
        Math.min(W - 25, e.x + direction * W * 0.2)
      );

      enemies.push(child);
    }
  }
}
        break;
      }
    }
    if (b.dead) continue;
    for (const group of guardGroups) {
      for (const m of group.members) {
        if (m.alive && hit(b.x, b.y, 5, m.x, m.y, m.w / 2)) {
          m.hp--; b.dead = true;
          if (m.hp <= 0) { m.alive = false; score += CONFIG.enemyScore.guard; }
          break;
        }
      }
      if (b.dead) break;
    }
    
    // BASTION 回転装甲との衝突
    if (
      !b.dead &&
      gameMode === 'boss' &&
      boss &&
      boss.active &&
      boss.id === 'bastion'
    ) {
      const orbitRadius = boss.w * 0.65;
      const armorRadius = orbitRadius * 0.55;

      for (const armor of bastionArmors) {
        if (armor.destroyed) continue;

        const angle =
          bastionArmorAngle +
          armor.index * Math.PI * 2 / BASTION_ARMOR_COUNT;

        const x = boss.x + Math.cos(angle) * orbitRadius;
        const y = boss.y + Math.sin(angle) * orbitRadius;

        if (hit(b.x, b.y, 5, x, y, armorRadius)) {
          armor.hp--;
          b.dead = true;

          if (armor.hp <= 0) {
            armor.hp = 0;
            armor.destroyed = true;
            bastionSystem.spawnArmorParticles(armor);
            armor.regenTimer =
              BASTION_DIFFICULTY[selectedBossDifficulty].armorRegenTime;
          }

          break;
        }
      }
    }
    
         // ボスとの衝突
    if (!b.dead && gameMode === 'boss' && boss && boss.active) {

  const prismHitUnit = boss.id === 'prism'
    ? prismUnits.find(unit =>
        hit(
          b.x, b.y, 5,
          unit.x, unit.y,
          PRISM_CONFIG.hitRadius
        )
      )
    : null;

  const bossHit = boss.id === 'prism'
    ? Boolean(prismHitUnit)
    : boss.id === 'dreadnought'
  ? (() => {
      const isSide = Math.abs(b.x - boss.x) > boss.w / 2;
      const hitboxY = boss.y - (isSide ? 25 : 0);

      return (
        b.y + 5 >= hitboxY - boss.h / 2 &&
        b.y - 5 <= hitboxY + boss.h / 2
      );
    })()
  : hit(b.x, b.y, 5, boss.x, boss.y, boss.w / 2);

if (bossHit) {
    // BASTIONの回転装甲による防御判定
  if (boss.id === 'bastion') {
    const hitAngle = Math.atan2(
      b.y - boss.y,
      b.x - boss.x
    );

    const sectorSize = Math.PI * 2 / BASTION_ARMOR_COUNT;

    const relativeAngle =
      ((hitAngle - bastionArmorAngle + sectorSize / 2)
      % (Math.PI * 2) + Math.PI * 2)
      % (Math.PI * 2);

    const armorIndex = Math.floor(relativeAngle / sectorSize);
    const armor = bastionArmors[armorIndex];

    if (armor && !armor.destroyed) {
      armor.hp--;
      b.dead = true;

      if (armor.hp <= 0) {
        armor.hp = 0;
        armor.destroyed = true;
        bastionSystem.spawnArmorParticles(armor);
        armor.regenTimer =
          BASTION_DIFFICULTY[selectedBossDifficulty].armorRegenTime;
      }

      continue;
    }
  }

    boss.hp--;

// PRISM 被弾演出
if (boss.id === 'prism' && prismHitUnit) {
  prismHitUnit.hitTimer =
    PRISM_CONFIG.hitFlashDuration;

  prismSystem.spawnHitParticles(b.x, b.y);
}

// PHOTON 被弾演出
  if (boss.id === 'photon') {
    photonHitTimer = 0.15;
    photonSystem.spawnHitParticles(b.x, b.y, {
  W,
  H,
  boss,
  player,
  selectedBossDifficulty
});
  }
        b.dead = true;

        if (boss.hp <= 0) {
          boss.hp = 0;
          endGame(true);
        }
      }
    }
  }
  playerBullets = playerBullets.filter(b => !b.dead);
  enemies = enemies.filter(e => e.alive);
  guardGroups = guardGroups.filter(g => g.members.some(m => m.alive));

  // PHOTON 収束光柱との衝突判定
let photonPillarHit = false;

if (gameMode === 'boss' && boss && boss.id === 'photon') {
  const playerRadius = shieldHp > 0 ? 24 : 17;

    for (const p of photonPillars) {

    // 移動光柱との衝突判定
    if (p.type === 'moving') {
      if (p.damageActive) {
        const left =
          Math.min(p.previousX, p.x) - p.width / 2;

        const right =
          Math.max(p.previousX, p.x) + p.width / 2;

        if (
          player.x + playerRadius >= left &&
          player.x - playerRadius <= right
        ) {
          photonPillarHit = true;
        }
      }

      continue;
    }

    if (!p.damagePending) continue;

    p.damagePending = false;

    if (
      Math.abs(player.x - p.x) <=
      p.width / 2 + playerRadius
    ) {
      photonPillarHit = true;
    }
  }
}

// 被弾判定
if (invincibleTimer <= 0 || shieldHp > 0) {
  let damaged = photonPillarHit;
  
  // PRISM 弾幕との衝突判定
if (
  !damaged &&
  gameMode === 'boss' &&
  boss &&
  boss.id === 'prism'
) {
  const playerRadius = shieldHp > 0 ? 24 : 17;

  for (const b of prismBullets) {
    if (b.dead) continue;

    if (
      hit(
        b.x, b.y, b.r,
        player.x, player.y, playerRadius
      )
    ) {
      b.dead = true;
      damaged = true;
      break;
    }
  }
}

// PHOTON 光球との衝突判定
if (
  !damaged &&
  gameMode === 'boss' &&
  boss &&
  boss.id === 'photon'
) {
  const playerRadius = shieldHp > 0 ? 24 : 17;

  for (const orb of photonOrbs) {
    if (orb.dead || orb.phase !== 'flying') continue;

    if (
      hit(
        orb.x, orb.y, orb.r,
        player.x, player.y, playerRadius
      )
    ) {
      orb.dead = true;
      damaged = true;
      break;
    }
  }
}

  // PHOTON 光弾との衝突判定
  if (
    !damaged &&
    gameMode === 'boss' &&
    boss &&
    boss.id === 'photon'
  ) {
    const playerRadius = shieldHp > 0 ? 24 : 17;

    for (const b of photonBullets) {
      if (b.dead) continue;

      if (
        hit(
          b.x, b.y, b.r,
          player.x, player.y, playerRadius
        )
      ) {
        b.dead = true;
        damaged = true;
        break;
      }
    }
  }
  
  // BASTION ミサイルとの接触判定
if (
  gameMode === 'boss' &&
  boss &&
  boss.id === 'bastion'
) {
  const missileRadius = W * 0.055 / 2;
  const playerRadius = shieldHp > 0 ? 24 : 17;

  for (const missile of bastionMissiles) {
    if (missile.dead) continue;

    if (
      hit(
        missile.x,
        missile.y,
        missileRadius,
        player.x,
        player.y,
        playerRadius
      )
    ) {
      missile.dead = true;
      damaged = true;
      break;
    }
  }
}

    // BASTION アームとの接触判定
  if (
    gameMode === 'boss' &&
    boss &&
    boss.active &&
    boss.id === 'bastion'
  ) {
    const armWidth = W * BASTION_ARM_WIDTH_RATIO;
    const playerRadius = shieldHp > 0 ? 24 : 17;

    for (const arm of bastionArms) {
      if (arm.phase === 'idle') continue;

      const base = getBastionArmBase(arm, W);
      const dx = player.x - base.x;
      const dy = player.y - base.y;

      const cos = Math.cos(arm.angle);
      const sin = Math.sin(arm.angle);

      const forward = dx * cos + dy * sin;
      const sideways = -dx * sin + dy * cos;

      const totalLength =
        arm.length + armWidth * 468 / 320;

      if (
        forward >= -playerRadius &&
        forward <= totalLength + playerRadius &&
        Math.abs(sideways) <= armWidth / 2 + playerRadius
      ) {
        damaged = true;
        break;
      }
    }
  }
    for (const b of enemyBullets) {
  // 防壁展開中は当たり判定を少し大きくする
  const hitRadius = shieldHp > 0 ? 24 : 17;

  if (hit(b.x, b.y, b.r, player.x, player.y, hitRadius)) {
    b.dead = true;
    damaged = true;
    break;
  }
}
        // ボスの触手との衝突
if (
  !damaged &&
  gameMode === 'boss' &&
  boss &&
  boss.id === 'taint'
) {
  for (const t of bossTentacles) {
    if (
      Math.abs(player.x - t.x) < (shieldHp > 0 ? 21 : 14) &&
      player.y >= 0 &&
      player.y <= t.length
    ) {
      damaged = true;
      break;
    }
  }
}
        // ボスビームとの衝突
    if (
  !damaged &&
  gameMode === 'boss' &&
  boss &&
  boss.id === 'taint'
) {
      for (const b of bossBeams) {
        const length = Math.hypot(b.vx, b.vy);
        const dx = b.vx / length;
        const dy = b.vy / length;

        const endX = b.x + dx * b.length;
        const endY = b.y + dy * b.length;

        const px = player.x - b.x;
        const py = player.y - b.y;

        const projection = Math.max(
          0,
          Math.min(
            b.length,
            px * dx + py * dy
          )
        );

        const closestX = b.x + dx * projection;
        const closestY = b.y + dy * projection;

        if (
          Math.hypot(
            player.x - closestX,
            player.y - closestY
          ) < (shieldHp > 0 ? 26 : 19)
        ) {
          damaged = true;
          break;
        }
      }
    }
    
    // DREADNOUGHT 主砲レーザーとの衝突
    if (!damaged && boss && boss.id === 'dreadnought' && dreadnoughtLaser.firing) {
      const laser = dreadnoughtLaser;
      const startX = boss.x;
      const startY = boss.y + 55;
      const length = Math.hypot(W, H) * 1.5;

      const endX = startX + laser.directionX * length;
      const endY = startY + laser.directionY * length;

      const px = player.x - startX;
      const py = player.y - startY;

      const projection = Math.max(
        0,
        Math.min(
          length,
          px * laser.directionX + py * laser.directionY
        )
      );

      const closestX = startX + laser.directionX * projection;
      const closestY = startY + laser.directionY * projection;

      if (
        Math.hypot(
          player.x - closestX,
          player.y - closestY
        ) < (shieldHp > 0 ? 34 : 27)
      ) {
        damaged = true;
      }
    }
    
    if (!damaged) {
  const hitRadius = shieldHp > 0 ? 24 : 18;

  for (const e of enemies) {
    if (
      e.alive &&
      hit(e.x, e.y, e.w / 2, player.x, player.y, hitRadius)
    ) {
      e.alive = false;
      damaged = true;
      break;
    }
  }
}
    if (!damaged) {
  // 防壁展開中は当たり判定を拡大
  const hitRadius = shieldHp > 0 ? 24 : 18;

  for (const g of guardGroups) {
    for (const m of g.members) {
      if (
        m.alive &&
        hit(m.x, m.y, m.w / 2, player.x, player.y, hitRadius)
      ) {
        m.alive = false;
        damaged = true;
        break;
      }
    }

    if (damaged) break;
  }
}
    if (damaged) {
  if (shieldHp > 0) {
    // 電磁防壁でダメージを吸収
    shieldSystem.absorbShieldDamage();

  } else if (invincibleTimer <= 0) {
    // 緊急回避システムの判定
    const evaded = shieldSystem.tryEmergencyEvasion();

    // 回避失敗時のみHP減少
    if (!evaded) {
      player.hp--;
    }

    // 回避成功・失敗に関係なく通常の被弾演出
    invincibleTimer = CONFIG.invincibleTime;

    if (player.hp <= 0) {
      endGame();
    }
  }
}
  }
  enemyBullets = enemyBullets.filter(b => !b.dead);
  enemies = enemies.filter(e => e.alive);
  guardGroups = guardGroups.filter(g => g.members.some(m => m.alive));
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
    bastionArmorParticles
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
    if (values.bastionArmorParticles !== undefined) {
      bastionArmorParticles = values.bastionArmorParticles;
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
  shieldHp, shieldFlashTimer,
shieldParticles: shieldSystem.getParticles(),
  BASTION_ARM_WIDTH_RATIO,
  BASTION_ARM_SPRITES, BASTION_ARMOR_COUNT,
  PRISM_CONFIG, getBastionArmBase, formatTime
}));

// 敵生成システムの初期化
const enemySystem = window.createEnemySystem(() => ({
  CONFIG,
  enemies,
  guardGroups,
  elapsed,
  W,
  H
}));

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
// 自己ベスト保存
// SupabaseのURLとAnon Keyを設定するとクラウド保存処理を追加できます。
// 現段階ではローカル保存のみ。
// =========================
async function saveBestScore(newScore) {
  // TODO: Supabase接続設定後に実装
  // DB接続に失敗してもゲーム本体には影響させない。
}

// START → モード選択画面
startButton.addEventListener('click', () => {
  titleScreen.classList.add('hidden');
  modeScreen.classList.remove('hidden');
});

// SCORE ATTACK選択
scoreButton.addEventListener('click', () => {
  gameMode = 'score';
  modeScreen.classList.add('hidden');
  startGame();
});

// BOSS BATTLE選択
bossButton.addEventListener('click', () => {
  renderBossList({
  bossList,
  bossInfoName,
  bossInfoText,
  bossStartButton,
  bossData: BOSS_DATA,
  getSelectedBoss: () => selectedBoss,
  setSelectedBoss: boss => {
    selectedBoss = boss;
  },
  setSelectedBossDifficulty: difficulty => {
    selectedBossDifficulty = difficulty;
  },
  renderBossRecords
});
  modeScreen.classList.add('hidden');
  bossSelectScreen.classList.remove('hidden');
  bossInfoName.textContent = '未選択';
  bossInfoText.textContent = 'ボスを選択してください。';
  bossStartButton.disabled = true;
});

// BATTLE START
bossStartButton.addEventListener('click', () => {
  gameMode = 'boss';
  bossSelectScreen.classList.add('hidden');
  startGame();
});

// ボス選択から戻る
bossBackButton.addEventListener('click', () => {
  bossSelectScreen.classList.add('hidden');
  modeScreen.classList.remove('hidden');
});

// リトライ
retryButton.addEventListener('click', startGame);

// 機体選択画面
skinButton.addEventListener('click', () => {
  renderSkinList();
  modeScreen.classList.add('hidden');
  skinScreen.classList.remove('hidden');
});

skinBackButton.addEventListener('click', () => {
  skinScreen.classList.add('hidden');
  titleScreen.classList.remove('hidden');
});

titleButton.addEventListener('click', () => {
  state = 'title';
  gameOverScreen.classList.add('hidden');
  titleScreen.classList.remove('hidden');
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

})();
