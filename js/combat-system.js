'use strict';

// 戦闘判定（プレイヤー弾と敵・ボスの衝突、ボス攻撃とプレイヤーの衝突、ダメージ処理）
window.createCombatSystem = function (getState, setState) {

  // プレイヤー弾と敵・ボスの衝突判定
  function checkPlayerBullets() {
    let {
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
      selectedBossDifficulty,
      prismUnits,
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
      attachmentSystem,
      minibossSystem,
      endGame
    } = getState();

  for (const b of playerBullets) {
    if (b.dead) continue;
    for (const m of minibossSystem.getMinibosses()) {
      if (m.hp > 0 && hit(b.x, b.y, 5, m.x, m.y, m.w / 2)) {
        m.hp--; m.flash = 0.08; b.dead = true;
        playSe('hit');
        if (m.hp <= 0) { score += m.scoreValue; playSe('explosion'); }
        break;
      }
    }
    if (!b.dead) {
      for (const sw of minibossSystem.getSwarm()) {
        if (sw.hp > 0 && hit(b.x, b.y, 5, sw.x, sw.y, sw.w / 2)) {
          sw.hp = 0; b.dead = true; playSe('kill');
          break;
        }
      }
    }
    if (b.dead) continue;
    for (const e of enemies) {
      if (e.alive && hit(b.x, b.y, 5, e.x, e.y, e.w / 2)) {
        e.hp--; b.dead = true;
        if (e.hp <= 0) {
  e.alive = false;
  score += CONFIG.enemyScore[e.type];
  playSe('kill');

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
      bastionSystem.checkArmorCollision(b);
    }

    // NOVA 惑星との衝突（弾を遮断する）
    if (
      !b.dead &&
      gameMode === 'boss' &&
      boss &&
      boss.active &&
      boss.id === 'nova'
    ) {
      novaSystem.checkPlanetBulletCollision(b);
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
  : boss.id === 'nova' && novaPhase === 2
  ? hit(b.x, b.y, 5, boss.x, boss.y, W * NOVA_CONFIG.coreSizeRatio / 2)
  : boss.id === 'singularity'
  ? singularitySystem.checkBulletHit(b.x, b.y, boss)
  : hit(b.x, b.y, 5, boss.x, boss.y, boss.w / 2);

    if (bossHit) {
    // BASTIONの回転装甲による防御判定
    if (bastionSystem.checkArmorDefense(b)) {
      continue;
    }

    // NOVA移行中は無敵（弾は消える）
    if (boss.id === 'nova' && novaSystem.isInvincible()) {
      b.dead = true;
      continue;
    }

    // VOID閉眼中・ワープ中は無敵（弾は消える）
    if (boss.id === 'void' && voidSystem.isInvincible()) {
      b.dead = true;
      continue;
    }

    // SINGULARITY形態移行中は無敵（弾は消える）
    if (boss.id === 'singularity' && singularitySystem.isInvincible()) {
      b.dead = true;
      continue;
    }

    // SINGULARITY弾道反転中は弾を吸収（ダメージなし）
    if (boss.id === 'singularity' &&
        singularitySystem.isBallisticReversalActive()) {
      singularitySystem.absorbBullet(boss);
      b.dead = true;
      continue;
    }

    boss.hp--;
    playSe('hit');

// PRISM 被弾演出
if (boss.id === 'prism' && prismHitUnit) {
  prismHitUnit.hitTimer =
    PRISM_CONFIG.hitFlashDuration;

  prismSystem.spawnHitParticles(b.x, b.y);
}

// NOVA 被弾演出
  if (boss.id === 'nova') {
    novaHitTimer = 0.25;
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
          // SINGULARITY第1形態は形態移行へ（撃破扱いにしない）
          if (boss.id === 'singularity' &&
              singularitySystem.handleDefeat(boss)) {
            // 移行開始
          } else {
            boss.hp = 0;
            endGame(true);
          }
        }
      }
    }
  }
  // ミサイル爆発（着弾したミサイルの範囲ダメージ）
  for (const b of playerBullets) {
    if (!b.missile || !b.dead || b.exploded) continue;
    b.exploded = true;
    const blastR = W * (b.blastRatio ?? 0.07) / 2;
    playSe('explosion');
    if (attachmentSystem) attachmentSystem.addExplosion(b.x, b.y, blastR);
    for (const e of enemies) {
      if (e.alive && Math.hypot(e.x - b.x, e.y - b.y) <= blastR) {
        e.hp -= 5;
        if (e.hp <= 0) {
          e.alive = false;
          score += CONFIG.enemyScore[e.type];
  playSe('kill');
        }
      }
    }
    for (const group of guardGroups) {
      for (const m of group.members) {
        if (m.alive && Math.hypot(m.x - b.x, m.y - b.y) <= blastR) {
          m.hp -= 5;
          if (m.hp <= 0) { m.alive = false; score += CONFIG.enemyScore.guard; }
        }
      }
    }
    if (gameMode === 'boss' && boss && boss.active &&
        Math.hypot(boss.x - b.x, boss.y - b.y) <= blastR + boss.w / 2 &&
        !(boss.id === 'void' && voidSystem.isInvincible()) &&
        !(boss.id === 'singularity' && singularitySystem.isInvincible()) &&
        !(boss.id === 'nova' && novaSystem.isInvincible())) {
      if (boss.id === 'singularity' &&
          singularitySystem.isBallisticReversalActive()) {
        singularitySystem.absorbBullet(boss);
      } else {
        boss.hp -= 5;
      }
    }
  }

  playerBullets = playerBullets.filter(b => !b.dead);
  enemies = enemies.filter(e => e.alive);
  guardGroups = guardGroups.filter(g => g.members.some(m => m.alive));

    setState({
      score,
      photonHitTimer,
      novaHitTimer,
      playerBullets,
      enemies,
      guardGroups
    });
  }

  // ボス攻撃・敵とプレイヤーの衝突判定、ダメージ処理
  function checkPlayerDamage() {
    let {
      player,
      enemies,
      guardGroups,
      enemyBullets,
      boss,
      gameMode,
      W,
      H,
      CONFIG,
      shieldHp,
      invincibleTimer,
      photonPillars,
      prismBullets,
      photonOrbs,
      photonBullets,
      bossTentacles,
      bossBeams,
      bastionSystem,
      taintSystem,
      dreadnoughtSystem,
      shieldSystem,
      novaSystem,
      voidSystem,
      singularitySystem,
      attachmentSystem,
      minibossSystem,
      endGame
    } = getState();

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

// NOVA 恒星爆発との衝突判定
let novaExplosionHit = false;

if (gameMode === 'boss' && boss && boss.id === 'nova') {
  novaExplosionHit = novaSystem.consumeExplosionHit();
}

// 被弾判定
if (invincibleTimer <= 0 || shieldHp > 0) {
  let damaged = photonPillarHit || novaExplosionHit;
  if (!damaged && minibossSystem) {
    for (const b of minibossSystem.getSplitBullets()) {
      if (hit(player.x, player.y, 17, b.x, b.y, b.r)) {
        b.dead = true; damaged = true; break;
      }
    }
  }
  if (!damaged && minibossSystem) {
    for (const sw of minibossSystem.getSwarm()) {
      if (sw.hp > 0 && hit(player.x, player.y, 17, sw.x, sw.y, sw.w / 2)) {
        damaged = true; break;
      }
    }
  }
  if (!damaged && minibossSystem) {
    for (const e of minibossSystem.getExplosions()) {
      if (!e.hit && hit(player.x, player.y, 17, e.x, e.y, e.r)) {
        e.hit = true; damaged = true; break;
      }
    }
  }
  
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
  
      // BASTIONの攻撃との接触判定
  if (
    !damaged &&
    gameMode === 'boss' &&
    boss &&
    boss.id === 'bastion'
  ) {
    if (bastionSystem.checkPlayerCollision(shieldHp)) {
      damaged = true;
    }
  }

  // VOIDの攻撃との接触判定
  if (
    !damaged &&
    gameMode === 'boss' &&
    boss &&
    boss.id === 'void'
  ) {
    if (voidSystem.checkPlayerCollision(shieldHp)) {
      damaged = true;
    }
  }

  // SINGULARITYの攻撃との接触判定
  if (
    !damaged &&
    gameMode === 'boss' &&
    boss &&
    boss.id === 'singularity'
  ) {
    if (singularitySystem.checkPlayerCollision(shieldHp,
        { player, boss })) {
      damaged = true;
    }
  }

  // NOVAの惑星・エネルギー柱との接触判定
  if (
    !damaged &&
    gameMode === 'boss' &&
    boss &&
    boss.id === 'nova'
  ) {
    if (novaSystem.checkPlayerCollision(shieldHp)) {
      damaged = true;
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
          damaged = taintSystem.checkTentacleCollision(
            player,
            bossTentacles,
            shieldHp
          );
        }
        
            // ボスビームとの衝突
    if (
      !damaged &&
      gameMode === 'boss' &&
      boss &&
      boss.id === 'taint'
    ) {
      damaged = taintSystem.checkBeamCollision(
        player,
        bossBeams,
        shieldHp
      );
    }
    
        if (!damaged) {
      damaged = dreadnoughtSystem.checkLaserCollision(
        player,
        boss,
        shieldHp,
        W,
        H
      );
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
    if (damaged && attachmentSystem &&
        attachmentSystem.isPlayerSafe(player)) {
      damaged = false;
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
      playSe('damage');
      if (attachmentSystem) attachmentSystem.onPlayerDamaged();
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

    setState({
      invincibleTimer,
      enemyBullets,
      enemies,
      guardGroups
    });
  }

  return {
    checkPlayerBullets,
    checkPlayerDamage
  };
};
