
'use strict';

// BASTION 専用システム
window.createBastionSystem = function (getState, setState) {

  // BASTIONの初期化
  function initialize(bossId, difficultyConfig) {
    const armors = [];

    if (bossId === 'bastion') {
      for (let i = 0; i < BASTION_ARMOR_COUNT; i++) {
        armors.push({
          index: i,
          hp: difficultyConfig.armorHp,
          maxHp: difficultyConfig.armorHp,
          destroyed: false,
          regenTimer: 0
        });
      }
    }

    setState({
      bastionArmors: armors,
      bastionArmorAngle: 0,
      bastionArmorParticles: [],
      bastionMissiles: [],
      bastionMissileTimer: 5,
      bastionMissilesRemaining: 0,
      bastionMissileShotTimer: 0,
      bastionMissileSide: -1,
      bastionArmTimer: 3,
      bastionNextArm: 0,
      bastionArms: [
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
      ]
    });
  }
  
  // ボス本体の位置更新
  function updateBossPosition() {
    const { boss, W, H } = getState();

    boss.x = W / 2;
    boss.y = H * 0.18;
    boss.active = true;
  }

  // 回転装甲の角度更新
  function updateArmorAngle(dt) {
    const { bastionArmorAngle } = getState();

    let nextAngle =
      bastionArmorAngle + BASTION_ARMOR_ROTATION_SPEED * dt;

    nextAngle %= Math.PI * 2;

    setState({
      bastionArmorAngle: nextAngle
    });
  }
  
    // 破壊された装甲の再生処理
  function updateArmorRegeneration(dt) {
    const { bastionArmors } = getState();

    for (const armor of bastionArmors) {
      if (!armor.destroyed) continue;

      armor.regenTimer -= dt;

      if (armor.regenTimer <= 0) {
        armor.hp = armor.maxHp;
        armor.destroyed = false;
        armor.regenTimer = 0;
      }
    }
  }
  
    // 装甲破壊パーティクルの更新
  function updateArmorParticles(dt) {
    const { bastionArmorParticles } = getState();

    for (const p of bastionArmorParticles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 80 * dt;
      p.life -= dt;
    }

    setState({
      bastionArmorParticles:
        bastionArmorParticles.filter(p => p.life > 0)
    });
  }
  
  // ミサイルの移動・誘導
  function updateMissiles(dt) {
    const {
      bastionMissiles,
      player,
      W,
      H
    } = getState();

    for (const missile of bastionMissiles) {
      const targetAngle = Math.atan2(
        player.y - missile.y,
        player.x - missile.x
      );

      const minAngle = Math.PI / 6;
      const maxAngle = Math.PI * 5 / 6;

      const desiredAngle = Math.max(
        minAngle,
        Math.min(maxAngle, targetAngle)
      );

      const turnSpeed = 0.8;
      const angleDiff = desiredAngle - missile.angle;

      missile.angle += Math.max(
        -turnSpeed * dt,
        Math.min(turnSpeed * dt, angleDiff)
      );

      missile.x += Math.cos(missile.angle) * missile.speed * dt;
      missile.y += Math.sin(missile.angle) * missile.speed * dt;

      if (
        missile.y > H + 80 ||
        missile.x < -80 ||
        missile.x > W + 80
      ) {
        missile.dead = true;
      }
    }

    setState({
      bastionMissiles: bastionMissiles.filter(
        missile => !missile.dead
      )
    });
  }

  // ミサイルの生成
  function spawnMissile() {
    const {
      boss,
      bastionMissiles,
      bastionMissileSide,
      selectedBossDifficulty
    } = getState();

    const config =
      BASTION_DIFFICULTY[selectedBossDifficulty];

    bastionMissiles.push({
      x: boss.x + boss.w * 0.4 * bastionMissileSide,
      y: boss.y + boss.h * 0.2,
      angle: Math.PI / 2,
      speed: config.missileSpeed,
      dead: false
    });

    setState({
      bastionMissileSide: bastionMissileSide * -1
    });
  }

  // ミサイルの発射制御
  function updateMissileAttack(dt) {
    const {
      bastionMissileTimer,
      bastionMissilesRemaining,
      bastionMissileShotTimer,
      selectedBossDifficulty
    } = getState();

    const config =
      BASTION_DIFFICULTY[selectedBossDifficulty];

    let nextTimer = bastionMissileTimer;
    let remaining = bastionMissilesRemaining;
    let shotTimer = bastionMissileShotTimer;

    if (remaining === 0) {
      nextTimer -= dt;

      if (nextTimer <= 0) {
        remaining = config.missileCount;
        shotTimer = 0;
      }
    }

    if (remaining > 0) {
      shotTimer -= dt;

      if (shotTimer <= 0) {
        spawnMissile();
        remaining--;

        if (remaining === 0) {
          nextTimer = BASTION_MISSILE_COOLDOWN;
        } else {
          shotTimer = BASTION_MISSILE_INTERVAL;
        }
      }
    }

    setState({
      bastionMissileTimer: nextTimer,
      bastionMissilesRemaining: remaining,
      bastionMissileShotTimer: shotTimer
    });
  }

  // アームの動作更新
  function updateArms(dt) {
    const {
      bastionArms,
      bastionNextArm,
      bastionArmTimer,
      selectedBossDifficulty,
      player,
      W,
      H
    } = getState();

    const config =
      BASTION_DIFFICULTY[selectedBossDifficulty];

    let nextArm = bastionNextArm;
    let nextTimer = bastionArmTimer;

    for (const arm of bastionArms) {
      const base = getBastionArmBase(arm, W);

      if (arm.phase === 'idle') {
        arm.angle = Math.atan2(
          player.y - base.y,
          player.x - base.x
        );

      } else if (arm.phase === 'extending') {
        arm.timer += dt;

        const progress = Math.min(
          1,
          arm.timer / BASTION_ARM_EXTEND_TIME
        );

        arm.length = arm.maxLength * progress;

        if (progress >= 1) {
          arm.phase = 'retracting';
          arm.timer = 0;
        }

      } else if (arm.phase === 'retracting') {
        arm.timer += dt;

        const progress = Math.min(
          1,
          arm.timer / BASTION_ARM_RETRACT_TIME
        );

        arm.length = arm.maxLength * (1 - progress);

        if (progress >= 1) {
          arm.phase = 'idle';
          arm.length = 0;
          arm.timer = 0;

          nextArm = 1 - nextArm;
          nextTimer = config.armCooldown;

          setState({
            bastionNextArm: nextArm,
            bastionArmTimer: nextTimer
          });

          return;
        }
      }
    }

    // 両方が待機中の場合のみ次の動作を開始
    if (bastionArms.every(arm => arm.phase === 'idle')) {
      nextTimer -= dt;

      if (nextTimer <= 0) {
        const arm = bastionArms[nextArm];
        const base = getBastionArmBase(arm, W);

        arm.maxLength =
          (H - base.y + 80) /
          Math.max(0.1, Math.sin(arm.angle));

        arm.phase = 'extending';
        arm.timer = 0;
        arm.length = 0;
      }
    }

    setState({
      bastionArmTimer: nextTimer,
      bastionNextArm: nextArm
    });
  }


  // 装甲へのダメージ処理
  function damageArmor(armor) {
    const {
      bastionArmorParticles,
      selectedBossDifficulty
    } = getState();

    armor.hp--;

    if (armor.hp <= 0) {
      armor.hp = 0;
      armor.destroyed = true;
      spawnArmorParticles(armor);
      armor.regenTimer =
        BASTION_DIFFICULTY[selectedBossDifficulty].armorRegenTime;
    }
  }

  // 回転装甲そのものへの被弾判定
  function checkArmorCollision(bullet) {
    const {
      boss,
      bastionArmors,
      bastionArmorAngle
    } = getState();

    if (!boss || !boss.active || boss.id !== 'bastion') {
      return false;
    }

    const orbitRadius = boss.w * 0.65;
    const armorRadius = orbitRadius * 0.55;

    for (const armor of bastionArmors) {
      if (armor.destroyed) continue;

      const angle =
        bastionArmorAngle +
        armor.index * Math.PI * 2 / BASTION_ARMOR_COUNT;

      const x = boss.x + Math.cos(angle) * orbitRadius;
      const y = boss.y + Math.sin(angle) * orbitRadius;

      if (hit(bullet.x, bullet.y, 5, x, y, armorRadius)) {
        damageArmor(armor);
        bullet.dead = true;
        return true;
      }
    }

    return false;
  }

  // ボス本体への攻撃を装甲が防ぐ判定
  function checkArmorDefense(bullet) {
    const {
      boss,
      bastionArmors,
      bastionArmorAngle
    } = getState();

    if (!boss || boss.id !== 'bastion') return false;

    const hitAngle = Math.atan2(
      bullet.y - boss.y,
      bullet.x - boss.x
    );

    const sectorSize = Math.PI * 2 / BASTION_ARMOR_COUNT;

    const relativeAngle =
      ((hitAngle - bastionArmorAngle + sectorSize / 2)
      % (Math.PI * 2) + Math.PI * 2)
      % (Math.PI * 2);

    const armorIndex = Math.floor(relativeAngle / sectorSize);
    const armor = bastionArmors[armorIndex];

    if (!armor || armor.destroyed) return false;

    damageArmor(armor);
    bullet.dead = true;
    return true;
  }

  // プレイヤーとBASTIONの攻撃との接触判定
  function checkPlayerCollision(shieldHp) {
    const {
      boss,
      bastionMissiles,
      bastionArms,
      player,
      W
    } = getState();

    if (!boss || boss.id !== 'bastion') return false;

    let damaged = false;

    // ミサイルとの接触判定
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

    // アームとの接触判定
    if (boss.active) {
      const armWidth = W * BASTION_ARM_WIDTH_RATIO;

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

    return damaged;
  }
  
  // 装甲破壊エフェクト生成
  function spawnArmorParticles(armor) {
    const {
      boss,
      bastionArmorAngle,
      bastionArmorParticles
    } = getState();

    const orbitRadius = boss.w * 0.65;

    const angle =
      bastionArmorAngle +
      armor.index * Math.PI * 2 / BASTION_ARMOR_COUNT;

    const x = boss.x + Math.cos(angle) * orbitRadius;
    const y = boss.y + Math.sin(angle) * orbitRadius;

    for (let i = 0; i < 24; i++) {
      const direction = Math.random() * Math.PI * 2;
      const speed = 40 + Math.random() * 120;
      const isSpark = i < 10;

      bastionArmorParticles.push({
        x: x,
        y: y,
        vx: Math.cos(direction) * speed,
        vy: Math.sin(direction) * speed,
        size: isSpark ? 2 : 3 + Math.random() * 4,
        color: isSpark ? '#ff9922' : '#71665b',
        life: 0.4 + Math.random() * 0.6
      });
    }
  }

  return {
    initialize,
    updateBossPosition,
    updateArmorAngle,
    updateArmorRegeneration,
    updateArmorParticles,
    updateMissiles,
    updateMissileAttack,
    updateArms,
    spawnArmorParticles,
    checkArmorCollision,
    checkArmorDefense,
    checkPlayerCollision
  };
};
