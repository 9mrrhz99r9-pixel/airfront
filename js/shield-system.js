
'use strict';

// 電磁防壁・緊急回避システム
window.createShieldSystem = function (getState, setState) {
  let shieldParticles = [];

  // 防壁の初期化
  function resetShield() {
    const { battleAttachment } = getState();

    const values = {
      shieldHp: 0,
      shieldMaxHp: 0,
      shieldCooldown: 0,
      shieldCooldownTime: 0,
      shieldFlashTimer: 0
    };

    if (battleAttachment?.id === 'shield_generator') {
      const shieldSettings = {
        common: { hp: 1, cooldown: 20 },
        rare: { hp: 1, cooldown: 16 },
        epic: { hp: 1, cooldown: 12 },
        legendary: { hp: 2, cooldown: 10 }
      };

      const settings =
        shieldSettings[battleAttachment.rarity];

      if (settings) {
        values.shieldMaxHp = settings.hp;
        values.shieldCooldownTime = settings.cooldown;
        values.shieldCooldown = settings.cooldown;
      }
    }

    setState(values);
    shieldParticles = [];
  }

  // 防壁の再展開タイマー更新
  function updateShield(dt) {
    const {
      shieldHp,
      shieldMaxHp,
      shieldCooldown,
      shieldFlashTimer
    } = getState();

    let nextFlashTimer = shieldFlashTimer;
    let nextHp = shieldHp;
    let nextCooldown = shieldCooldown;

    if (nextFlashTimer > 0) {
      nextFlashTimer = Math.max(0, nextFlashTimer - dt);
    }

    if (shieldMaxHp > 0 && nextHp <= 0) {
      nextCooldown -= dt;

      if (nextCooldown <= 0) {
        nextHp = shieldMaxHp;
        nextCooldown = 0;
        nextFlashTimer = 0.4;
      }
    }

    setState({
      shieldHp: nextHp,
      shieldCooldown: nextCooldown,
      shieldFlashTimer: nextFlashTimer
    });
  }

  // 緊急回避判定
  function tryEmergencyEvasion() {
    const { battleAttachment } = getState();

    if (
      !battleAttachment ||
      battleAttachment.id !== 'evasion_system'
    ) {
      return false;
    }

    const evasionRates = {
      common: 0.05,
      rare: 0.10,
      epic: 0.15,
      legendary: 0.25
    };

    const rate =
      evasionRates[battleAttachment.rarity] ?? 0;

    return Math.random() < rate;
  }

  // 防壁破壊エフェクト生成
  function createShieldBreakEffect() {
    const { player } = getState();
    const particleCount = 20;

    for (let i = 0; i < particleCount; i++) {
      const angle = Math.PI * 2 * i / particleCount;
      const speed = 60 + Math.random() * 100;

      shieldParticles.push({
        x: player.x + Math.cos(angle) * 24,
        y: player.y + Math.sin(angle) * 24,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.5,
        maxLife: 0.5,
        size: 2 + Math.random() * 2
      });
    }
  }

  // 粒子の移動と寿命管理
  function updateShieldParticles(dt) {
    for (const p of shieldParticles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
    }

    shieldParticles = shieldParticles.filter(
      p => p.life > 0
    );
  }

  // 防壁が攻撃を吸収
  function absorbShieldDamage() {
    const {
      shieldHp,
      shieldCooldownTime
    } = getState();

    if (shieldHp <= 0) return false;

    const nextHp = shieldHp - 1;

    if (nextHp <= 0) {
      setState({
        shieldHp: 0,
        shieldCooldown: shieldCooldownTime
      });

      createShieldBreakEffect();
    } else {
      setState({ shieldHp: nextHp });
    }

    return true;
  }

  return {
    resetShield,
    updateShield,
    tryEmergencyEvasion,
    updateShieldParticles,
    absorbShieldDamage,
    getParticles: () => shieldParticles
  };
};
