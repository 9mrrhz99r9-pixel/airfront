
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
  minibossFx, heavyArmorMinibossImage, heavyArmorMissileImage, highMobilityMinibossImage, insectMinibossImage, insectSwarmImage, splitterMinibossImage,
  singularityPhase2Image,
    shieldHp, shieldFlashTimer, shieldParticles, attachmentFx,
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
      minibossFx, heavyArmorMinibossImage, heavyArmorMissileImage, highMobilityMinibossImage, insectMinibossImage, insectSwarmImage, splitterMinibossImage,
  singularityPhase2Image,
      shieldHp, shieldFlashTimer, shieldParticles, attachmentFx,
      BASTION_ARM_WIDTH_RATIO,
      BASTION_ARM_SPRITES, BASTION_ARMOR_COUNT,
      PRISM_CONFIG, getBastionArmBase, formatTime
    } = getState());
  };

  // BASTION ミサイルの描画
function drawBastionMissiles() {
  if (
    !bastionMissileImage.complete ||
    bastionMissileImage.naturalWidth === 0
  ) return;

  const missileWidth = W * 0.055;
  const missileHeight =
    missileWidth *
    bastionMissileImage.naturalHeight /
    bastionMissileImage.naturalWidth;

  for (const missile of bastionMissiles) {
    if (missile.dead) continue;

    ctx.save();
    ctx.translate(missile.x, missile.y);
    ctx.rotate(missile.angle - Math.PI / 2);
    
    // ミサイルの噴射炎
  const flameLength =
  missileWidth * (
    0.9 + Math.sin(elapsed * 18 + missile.x * 0.03) * 0.1
  );
  
ctx.fillStyle = '#ff6600';
ctx.beginPath();
ctx.moveTo(-missileWidth * 0.2, -missileHeight / 2);
ctx.lineTo(missileWidth * 0.2, -missileHeight / 2);
ctx.lineTo(0, -missileHeight / 2 - flameLength);
ctx.closePath();
ctx.fill();

ctx.fillStyle = '#ffdd88';
ctx.beginPath();
ctx.moveTo(-missileWidth * 0.1, -missileHeight / 2);
ctx.lineTo(missileWidth * 0.1, -missileHeight / 2);
ctx.lineTo(0, -missileHeight / 2 - flameLength * 0.6);
ctx.closePath();
ctx.fill();

    ctx.drawImage(
      bastionMissileImage,
      -missileWidth / 2,
      -missileHeight / 2,
      missileWidth,
      missileHeight
    );

    ctx.restore();
  }
}

// BASTION アームの描画
function drawBastionArms() {
  if (
    !bastionArmImage.complete ||
    bastionArmImage.naturalWidth === 0
  ) return;

  const armWidth = W * BASTION_ARM_WIDTH_RATIO;
  const scaleX = bastionArmImage.naturalWidth / 512;
  const scaleY = bastionArmImage.naturalHeight / 1536;

  function drawPart(part, x, y, w, h) {
    ctx.drawImage(
      bastionArmImage,
      part.x * scaleX,
      part.y * scaleY,
      part.w * scaleX,
      part.h * scaleY,
      x, y, w, h
    );
  }

  for (const arm of bastionArms) {
    const base = getBastionArmBase(arm, W);

    const segmentHeight = armWidth * 474 / 320;
    const tipHeight = armWidth * 468 / 320;
    const baseHeight = armWidth * 594 / 512;

    ctx.save();
    ctx.translate(base.x, base.y);
    ctx.rotate(arm.angle - Math.PI / 2);

    // 連結装甲
    for (
      let y = 0;
      y < arm.length;
      y += segmentHeight * 0.9
    ) {
      drawPart(
        BASTION_ARM_SPRITES.segment,
        -armWidth / 2,
        y,
        armWidth,
        segmentHeight
      );
    }

    // 先端
    drawPart(
      BASTION_ARM_SPRITES.tip,
      -armWidth / 2,
      arm.length,
      armWidth,
      tipHeight
    );

    // 基部
    drawPart(
      BASTION_ARM_SPRITES.base,
      -armWidth / 2,
      -baseHeight / 2,
      armWidth,
      baseHeight
    );

    ctx.restore();
  }
}

// =========================
// 描画
// =========================
// PRISM 弾幕描画
function drawPrismBullets() {
  ctx.save();

  ctx.fillStyle = PRISM_CONFIG.bulletColor;

  for (const b of prismBullets) {
    if (b.dead) continue;

    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

// PRISM パーティクル描画
function drawPrismParticles() {
  ctx.save();

  ctx.fillStyle = '#ccf5ff';
  ctx.shadowColor = '#66ccff';
  ctx.shadowBlur = 6;

  for (const p of prismParticles) {
    ctx.globalAlpha = p.life / p.maxLife;

    ctx.beginPath();
    ctx.arc(
      p.x,
      p.y,
      p.size,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

  ctx.restore();
}

// PRISM 機体描画
function drawPrism() {
  if (
    !prismImage.complete ||
    prismImage.naturalWidth === 0
  ) return;

  const scale = Math.min(
    42 / prismImage.naturalWidth,
    52 / prismImage.naturalHeight
  );

  const width = prismImage.naturalWidth * scale;
  const height = prismImage.naturalHeight * scale;

  for (const unit of prismUnits) {
    ctx.save();

    ctx.translate(unit.x, unit.y);
    ctx.rotate(unit.angle);

    if (unit.mirrored) {
  ctx.scale(-1, 1);
}

// 被弾時の白色点滅
if (
  unit.hitTimer > 0 &&
  Math.floor(unit.hitTimer * 40) % 2 === 0
) {
  ctx.filter = 'brightness(0) invert(1)';
}

ctx.drawImage(
      prismImage,
      -width / 2,
      -height / 2,
      width,
      height
    );

    ctx.restore();
  }
}

// NOVA 惑星の描画
function drawNovaPlanet(planet) {
  if (planet.state === 'destroyed') return;

  const image = novaPlanetImages[planet.imageIndex];
  const size = planet.r * 2;

  ctx.save();

  if (image && image.complete && image.naturalWidth > 0) {
    // 常に同じ面が本体を向くよう、公転角に同期して回転させる
    const drawAngle = planet.state === 'launched'
      ? planet.launchDrawAngle
      : planet.angle - Math.PI / 2;
    ctx.save();
    ctx.translate(planet.x, planet.y);
    ctx.rotate(drawAngle);
    ctx.drawImage(image, -planet.r, -planet.r, size, size);
    ctx.restore();
  } else {
    // 画像が未追加・未読み込みの場合は円で描く
    ctx.fillStyle = '#8a7f72';
    ctx.beginPath();
    ctx.arc(planet.x, planet.y, planet.r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

// NOVA 本体の描画（canvasによる発光＋本体画像）
function drawNova() {
  if (!boss || boss.id !== 'nova') return;

  if (novaPhase === 2) {
    drawNovaPhase2();
    return;
  }

  // 本体より奥にある惑星
  for (const planet of novaPlanets) {
    if (planet.y < boss.y) drawNovaPlanet(planet);
  }

  // 発光（恒星爆発の充電中と被弾時に強くなる）
  const glowLevel = novaGlowLevel;
  const glowRadius = boss.w * (0.95 + glowLevel * 0.9);
  const glowAlpha = Math.min(1, 0.35 + glowLevel * 0.65);
  const gradient = ctx.createRadialGradient(
    boss.x, boss.y, boss.w * 0.2,
    boss.x, boss.y, glowRadius
  );
  gradient.addColorStop(0, `rgba(255, 220, 150, ${glowAlpha})`);
  gradient.addColorStop(0.55, `rgba(255, 160, 60, ${glowAlpha * 0.45})`);
  gradient.addColorStop(1, 'rgba(255, 120, 40, 0)');

  ctx.save();
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(boss.x, boss.y, glowRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 本体画像（15秒で1回転する速度で自転）
  if (novaImage.complete && novaImage.naturalWidth > 0) {
    ctx.save();
    ctx.translate(boss.x, boss.y);
    ctx.rotate(elapsed * Math.PI * 2 / 15);
    ctx.drawImage(
      novaImage,
      -boss.w / 2,
      -boss.h / 2,
      boss.w,
      boss.h
    );
    ctx.restore();
  } else {
    ctx.save();
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath();
    ctx.arc(boss.x, boss.y, boss.w / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 本体より手前にある惑星
  for (const planet of novaPlanets) {
    if (planet.y >= boss.y) drawNovaPlanet(planet);
  }

  // フェーズ移行時の白い光
  if (novaWhiteoutAlpha > 0) {
    ctx.save();
    ctx.globalAlpha = novaWhiteoutAlpha;
    ctx.fillStyle = '#fffaf0';
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  // 恒星爆発の閃光
  if (novaFlashTimer > 0) {
    ctx.save();
    ctx.globalAlpha = novaFlashTimer / 0.35 * 0.75;
    ctx.fillStyle = '#fff6e0';
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
}


// NOVA 破片の描画（canvas多角形、向きは固定）
function drawNovaFragment(fragment) {
  ctx.save();
  ctx.translate(fragment.x, fragment.y);
  ctx.rotate(fragment.rotation);
  const image = novaFragmentImages[fragment.imageIndex];
  if (image && image.complete && image.naturalWidth > 0) {
    const size = fragment.r * 2;
    ctx.drawImage(image, -fragment.r, -fragment.r, size, size);
    ctx.restore();
    return;
  }
  ctx.beginPath();
  fragment.vertices.forEach((vertex, i) => {
    const x = Math.cos(vertex.angle) * fragment.r * vertex.radiusRatio;
    const y = Math.sin(vertex.angle) * fragment.r * vertex.radiusRatio;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
  // 明るい灰褐色（ウォームグレー〜サンドブラウン、本体 #9C8468 前後）
  ctx.fillStyle = `hsl(32, 22%, ${fragment.lightness + 40}%)`;
  ctx.fill();
  // ハイライト（左上寄りの明るい面）
  ctx.beginPath();
  fragment.vertices.forEach((vertex, i) => {
    const x = Math.cos(vertex.angle) * fragment.r *
      vertex.radiusRatio * 0.55 - fragment.r * 0.18;
    const y = Math.sin(vertex.angle) * fragment.r *
      vertex.radiusRatio * 0.55 - fragment.r * 0.18;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
  ctx.fillStyle = 'rgba(203, 181, 147, 0.55)'; // 明部 #CBB593
  ctx.fill();
  // 明るい輪郭線
  ctx.beginPath();
  fragment.vertices.forEach((vertex, i) => {
    const x = Math.cos(vertex.angle) * fragment.r * vertex.radiusRatio;
    const y = Math.sin(vertex.angle) * fragment.r * vertex.radiusRatio;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
  ctx.strokeStyle = 'rgba(232, 220, 194, 0.9)'; // 輪郭 #E8DCC2
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

// NOVA フェーズ2の描画（青白いコア＋破片リング）
function drawNovaPhase2() {
  // コアの発光（強度は一定）
  const coreRadius = W * NOVA_CONFIG.coreSizeRatio / 2 * novaCoreScale;
  const glowRadius = coreRadius * (2.6 + novaCoreGlowLevel * 1.8);
  const gradient = ctx.createRadialGradient(
    boss.x, boss.y, coreRadius * 0.2,
    boss.x, boss.y, glowRadius
  );
  gradient.addColorStop(0, 'rgba(240, 252, 255, 1)');
  gradient.addColorStop(0.35,
    `rgba(170, 230, 255, ${0.75 + novaCoreGlowLevel * 0.25})`);
  gradient.addColorStop(0.7,
    `rgba(90, 180, 255, ${0.28 + novaCoreGlowLevel * 0.4})`);
  gradient.addColorStop(1, 'rgba(60, 140, 255, 0)');

  ctx.save();
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(boss.x, boss.y, glowRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 破片（奥側）
  for (const fragment of novaFragments) {
    if (fragment.state === 'gone') continue;
    if (fragment.y < boss.y) drawNovaFragment(fragment);
  }

  // コア本体（青白い光の玉）
  ctx.save();
  ctx.fillStyle = '#f4fcff';
  ctx.beginPath();
  ctx.arc(boss.x, boss.y, coreRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 破片（手前側）
  for (const fragment of novaFragments) {
    if (fragment.state === 'gone') continue;
    if (fragment.y >= boss.y) drawNovaFragment(fragment);
  }

  // マグネティック・パルスの持続ビーム
  if (novaPulseBeam) {
    const beamLength = Math.hypot(W, H) * 1.5 *
      novaPulseBeam.lengthRatio;
    const endX = boss.x + Math.cos(novaPulseBeam.angle) * beamLength;
    const endY = boss.y + Math.sin(novaPulseBeam.angle) * beamLength;
    if (
      novaPulseBeamImage.complete &&
      novaPulseBeamImage.naturalWidth > 0
    ) {
      // 横向きビーム画像を回転＋引き伸ばして描画
      // 画像内の光帯は高さの約25%なので余白分を補正する
      const beamHeight =
        NOVA_CONFIG.pulseRayOuterWidth / 0.254;
      ctx.save();
      ctx.translate(boss.x, boss.y);
      ctx.rotate(novaPulseBeam.angle);
      ctx.drawImage(
        novaPulseBeamImage,
        0,
        -beamHeight / 2,
        beamLength,
        beamHeight
      );
      ctx.restore();
    } else {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(90, 190, 255, 0.75)';
    ctx.lineWidth = NOVA_CONFIG.pulseRayOuterWidth;
    ctx.shadowColor = '#55baff';
    ctx.shadowBlur = 25;
    ctx.beginPath();
    ctx.moveTo(boss.x, boss.y);
    ctx.lineTo(endX, endY);
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = NOVA_CONFIG.pulseRayInnerWidth;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.moveTo(boss.x, boss.y);
    ctx.lineTo(endX, endY);
    ctx.stroke();
    ctx.restore();
    }
  }

  // 移行時の白い光
  if (novaWhiteoutAlpha > 0) {
    ctx.save();
    ctx.globalAlpha = novaWhiteoutAlpha;
    ctx.fillStyle = '#fffaf0';
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
}

// NOVA エネルギー柱の描画
function drawNovaPillars() {
  if (!boss || boss.id !== 'nova') return;
  if (novaPillars.length === 0) return;

  ctx.save();

  const active =
    novaAttack &&
    novaAttack.type === 'pillar' &&
    novaAttack.phase === 'active';

  for (const pillar of novaPillars) {
    if (active) {
      // エネルギー柱（太い柱）
      const gradient = ctx.createLinearGradient(
        pillar.x - pillar.width / 2, 0,
        pillar.x + pillar.width / 2, 0
      );
      gradient.addColorStop(0, 'rgba(255, 140, 40, 0)');
      gradient.addColorStop(0.3, 'rgba(255, 170, 60, 0.85)');
      gradient.addColorStop(0.5, 'rgba(255, 250, 230, 1)');
      gradient.addColorStop(0.7, 'rgba(255, 170, 60, 0.85)');
      gradient.addColorStop(1, 'rgba(255, 140, 40, 0)');
      ctx.fillStyle = gradient;
      ctx.fillRect(
        pillar.x - pillar.width / 2,
        0,
        pillar.width,
        H
      );
    } else {
      // 予告線（細い縦線）
      ctx.strokeStyle = 'rgba(255, 80, 80, 0.75)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(pillar.x, 0);
      ctx.lineTo(pillar.x, H);
      ctx.stroke();
    }
  }

  ctx.restore();
}

// PHOTON 結晶核の描画

// VOID描画（黒い球体＋単眼＋黒いモヤ。画像があれば画像優先）

// VOID攻撃描画（裂け目・黒球・ビーム・ホール・岩・爆散弾）
// ビーム画像を角度に合わせて伸ばして描く（左端が発射元）
function drawVoidBeamImage(x, y, angle, width, alpha, progress) {
  const fullLen = Math.hypot(W, H);
  const len = fullLen * (progress === undefined ? 1 : progress);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.globalAlpha = alpha;
  // 画像内の光帯は高さの約48%なので余白分を補正
  const h = width / 0.478;
  // 画像自体を発射方向へスライドさせ、本体から端が出てくる形にする
  ctx.beginPath();
  ctx.rect(0, -h / 2, fullLen, h);
  ctx.clip();
  ctx.drawImage(voidBeamImage, len - fullLen, -h / 2, fullLen, h);
  ctx.restore();
}

function drawVoidAttacks(vs) {
  const cfg = VOID_ATTACK_CONFIG;
  ctx.save();

  // 技3 三方向ビーム（持続）
  if (vs.sustainedBeam && boss &&
      voidBeamImage.complete && voidBeamImage.naturalWidth > 0) {
    drawVoidBeamImage(boss.x, boss.y, vs.sustainedBeam.angle,
      vs.sustainedBeam.width, 1, vs.sustainedBeam.progress);
  } else if (vs.sustainedBeam && boss) {
    const len = Math.hypot(W, H) * vs.sustainedBeam.progress;
    const ex = boss.x + Math.cos(vs.sustainedBeam.angle) * len;
    const ey = boss.y + Math.sin(vs.sustainedBeam.angle) * len;
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(76, 29, 149, 0.55)';
    ctx.lineWidth = vs.sustainedBeam.width;
    ctx.beginPath(); ctx.moveTo(beam.x, beam.y); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.strokeStyle = 'rgba(167, 139, 250, 0.9)';
    ctx.lineWidth = vs.sustainedBeam.width * 0.45;
    ctx.beginPath(); ctx.moveTo(beam.x, beam.y); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.strokeStyle = '#ede9fe';
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(boss.x, boss.y); ctx.lineTo(ex, ey); ctx.stroke();
  }

  // 技1 裂け目と黒い雷
  for (const rift of vs.rifts) {
    const grow = Math.min(1, rift.age / cfg.riftGrowTime);
    const shrink = Math.min(1,
      Math.max(0, (cfg.riftLife - rift.age) / cfg.riftShrinkTime));
    const scale = Math.min(grow, shrink);
    const rw = W * cfg.riftWidthRatio * scale;
    // 黒い雷
    const lightningImg = voidLightningImages[rift.strikePattern || 0];
    if (rift.strikeTime > 0 && lightningImg &&
        lightningImg.complete && lightningImg.naturalWidth > 0) {
      // 画像内の雷の幅割合（a:約28% / b:約37%）を補正し、
      // 雷本体が約90px幅になるよう描く
      const contentRatio = rift.strikePattern === 1 ? 0.374 : 0.277;
      const drawW = 90 / contentRatio;
      ctx.drawImage(lightningImg,
        rift.x - drawW / 2, rift.y, drawW, H - rift.y);
    } else if (rift.strikeTime > 0) {
      ctx.strokeStyle = 'rgba(20, 8, 40, 0.95)';
      ctx.lineWidth = cfg.lightningWidth;
      ctx.beginPath();
      let lx = rift.x;
      ctx.moveTo(lx, rift.y);
      for (let y = rift.y; y < H; y += 46) {
        lx = rift.x + Math.sin(y * 0.11 + rift.seed) * 9;
        ctx.lineTo(lx, Math.min(H, y + 46));
      }
      ctx.stroke();
      ctx.strokeStyle = 'rgba(196, 181, 253, 0.95)';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    // 裂け目本体
    if (voidRiftImage.complete && voidRiftImage.naturalWidth > 0) {
      const iw = rw / 0.976;
      const ih = iw * (voidRiftImage.naturalHeight /
        voidRiftImage.naturalWidth);
      ctx.save();
      ctx.translate(rift.x, rift.y);
      ctx.rotate(Math.sin(rift.seed) * 0.5);
      ctx.drawImage(voidRiftImage, -iw / 2, -ih / 2, iw, ih);
      ctx.restore();
      continue;
    }
    ctx.save();
    ctx.translate(rift.x, rift.y);
    ctx.rotate(Math.sin(rift.seed) * 0.5);
    const grad = ctx.createRadialGradient(0, 0, 1, 0, 0, rw / 2);
    grad.addColorStop(0, '#000000');
    grad.addColorStop(0.75, 'rgba(30, 10, 60, 0.95)');
    grad.addColorStop(1, 'rgba(124, 58, 237, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(0, 0, rw / 2, rw * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(196, 181, 253, 0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, rw / 2, rw * 0.16, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 技2 黒球とビーム
  for (const beam of vs.beams) {
    const len = Math.hypot(W, H);
    const alpha = Math.min(1, beam.time / beam.maxTime + 0.3);
    if (voidBeamImage.complete && voidBeamImage.naturalWidth > 0) {
      drawVoidBeamImage(beam.x, beam.y, beam.angle, beam.width, alpha);
      continue;
    }
    ctx.lineCap = 'round';
    ctx.strokeStyle = `rgba(76, 29, 149, ${0.55 * alpha})`;
    ctx.lineWidth = beam.width;
    ctx.beginPath();
    ctx.moveTo(beam.x, beam.y);
    ctx.lineTo(beam.x + Math.cos(beam.angle) * len,
      beam.y + Math.sin(beam.angle) * len);
    ctx.stroke();
    ctx.strokeStyle = `rgba(237, 233, 254, ${alpha})`;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(beam.x, beam.y);
    ctx.lineTo(beam.x + Math.cos(beam.angle) * len,
      beam.y + Math.sin(beam.angle) * len);
    ctx.stroke();
  }
  if (vs.orb && voidOrbImage.complete &&
      voidOrbImage.naturalWidth > 0) {
    const size = W * cfg.orbSizeRatio / 0.957;
    ctx.drawImage(voidOrbImage,
      vs.orb.x - size / 2, vs.orb.y - size / 2, size, size);
  } else if (vs.orb) {
    const r = W * cfg.orbSizeRatio / 2;
    const grad = ctx.createRadialGradient(
      vs.orb.x - r * 0.3, vs.orb.y - r * 0.3, 1, vs.orb.x, vs.orb.y, r);
    grad.addColorStop(0, '#3b2a63');
    grad.addColorStop(1, '#050310');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(vs.orb.x, vs.orb.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(196, 181, 253, 0.95)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  // 爆散弾
  for (const b of vs.burstBullets) {
    if (voidBulletImage.complete && voidBulletImage.naturalWidth > 0) {
      // 画像内の球は幅の約60%なので余白分を補正
      const size = b.r * 2 / 0.603;
      ctx.drawImage(voidBulletImage,
        b.x - size / 2, b.y - size / 2, size, size);
      continue;
    }
    ctx.fillStyle = '#1e1038';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(221, 214, 254, 0.95)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  // 技4 ワープホールと岩
  for (const hole of vs.holes) {
    if (voidHoleImage.complete && voidHoleImage.naturalWidth > 0) {
      const iw = W * cfg.holeSizeRatio / 0.963;
      const ih = iw * (voidHoleImage.naturalHeight /
        voidHoleImage.naturalWidth);
      ctx.save();
      ctx.translate(hole.x, hole.y);
      ctx.rotate(Math.sin(hole.seed) * 0.3);
      ctx.drawImage(voidHoleImage, -iw / 2, -ih / 2, iw, ih);
      ctx.restore();
      continue;
    }
    const r = W * cfg.holeSizeRatio / 2;
    ctx.save();
    ctx.translate(hole.x, hole.y);
    ctx.rotate(elapsed * 6 + hole.seed);
    for (let i = 0; i < 3; i++) {
      ctx.strokeStyle = 'rgba(167, 139, 250, 0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 0, r, r * 0.42, 0,
        i * Math.PI * 2 / 3, i * Math.PI * 2 / 3 + Math.PI * 0.8);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(5, 3, 16, 0.9)';
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.8, r * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  for (const rock of vs.rocks) {
    ctx.save();
    ctx.translate(rock.x, rock.y);
    ctx.rotate(rock.seed);
    if (voidRockImage.complete && voidRockImage.naturalWidth > 0) {
      // 画像内の岩は幅の約81%なので余白分を補正して拡大描画する
      const size = rock.r * 2 * 1.23;
      ctx.drawImage(voidRockImage, -size / 2, -size / 2, size, size);
      ctx.restore();
      continue;
    }
    ctx.fillStyle = '#241a38';
    ctx.strokeStyle = 'rgba(221, 214, 254, 0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 7; i++) {
      const a = i / 7 * Math.PI * 2;
      const rr = rock.r * (0.78 + ((i * 37) % 10) / 40);
      const px = Math.cos(a) * rr;
      const py = Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}


// SINGULARITY描画（ガラス球＋光/影の玉＋各攻撃）

// SINGULARITY 裂け目（敵の後ろに横向きで表示）
function drawSingularityRifts() {
  if (!boss || boss.id !== 'singularity') return;
  const ss = singularitySystem.getRenderState();
  if (!ss) return;
  ctx.save();
  for (const rift of ss.rifts) {
    if (singularityRiftImage.complete &&
        singularityRiftImage.naturalWidth > 0) {
      const drawW = 70 / 0.571;
      const drawH = drawW * (singularityRiftImage.naturalHeight /
        singularityRiftImage.naturalWidth);
      ctx.save();
      ctx.translate(rift.x, rift.y);
      ctx.rotate(Math.PI / 2);
      ctx.drawImage(singularityRiftImage,
        -drawW / 2, -drawH / 2, drawW, drawH);
      ctx.restore();
      continue;
    }
    ctx.strokeStyle = 'rgba(167, 139, 250, 0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(rift.x, rift.y, 26, 9, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}


// SINGULARITY 第2形態描画（待機スプライト＋各攻撃）

// SINGULARITY 第2形態 補助技エフェクト（時間加速・弾道反転）
let singularityAccelFx = 0;   // 0..1 出現/収束の進行
let singularityReversalFx = 0;
let singularityFxLastTime = 0;

function drawSingularitySupportFx(ss) {
  const p2 = ss.p2;
  const now = p2.elapsed;
  const dt = Math.min(0.1, Math.max(0, now - singularityFxLastTime));
  singularityFxLastTime = now;
  singularityAccelFx += ((p2.timeAccelerated ? 1 : 0) -
    singularityAccelFx) * Math.min(1, dt * 3);
  singularityReversalFx += ((p2.ballisticReversal ? 1 : 0) -
    singularityReversalFx) * Math.min(1, dt * 3);
  const r = boss.w / 2;
  ctx.save();

  // 時間加速: 紫・金の回転リング2〜3本＋粒子
  if (singularityAccelFx > 0.02) {
    const scale = 0.4 + 0.6 * singularityAccelFx;
    const rings = [
      { radius: r * 1.05, tilt: 0.35, speed: 2.6, color: 'rgba(167, 139, 250,' },
      { radius: r * 1.25, tilt: 0.55, speed: -1.9, color: 'rgba(255, 215, 120,' },
      { radius: r * 1.45, tilt: 0.25, speed: 1.4, color: 'rgba(196, 181, 253,' }
    ];
    rings.forEach((ring, i) => {
      const wobble = 1 + Math.sin(now * 2 + i * 2.1) * 0.05;
      ctx.save();
      ctx.translate(boss.x, boss.y);
      ctx.rotate(now * ring.speed);
      ctx.scale(1, ring.tilt + Math.sin(now * 1.3 + i) * 0.08);
      ctx.strokeStyle = ring.color + (0.75 * singularityAccelFx) + ')';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, ring.radius * scale * wobble, 0, Math.PI * 1.65);
      ctx.stroke();
      ctx.restore();
    });
    for (let i = 0; i < 18; i++) {
      const ang = now * 3.2 + i * (Math.PI * 2 / 18);
      const rad = r * (1.1 + (i % 3) * 0.18) * scale;
      ctx.fillStyle = 'rgba(255, 230, 170,' +
        (0.8 * singularityAccelFx) + ')';
      ctx.beginPath();
      ctx.arc(boss.x + Math.cos(ang) * rad,
        boss.y + Math.sin(ang) * rad * 0.55, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 弾道反転: 外側から中心へ吸い込まれる渦状粒子
  if (singularityReversalFx > 0.02) {
    const intensity = 0.45 + 0.55 * ((p2.absorbed || 0) / 10);
    const colors = ['rgba(196, 181, 253,', 'rgba(255, 215, 120,',
      'rgba(255, 255, 255,'];
    for (let i = 0; i < 36; i++) {
      const cycle = (now * 0.55 + i / 36) % 1;
      const rad = r * 1.7 * (1 - cycle) + r * 0.15;
      const ang = i * 2.4 + now * 2.2 + cycle * 2.5;
      ctx.fillStyle = colors[i % 3] +
        (singularityReversalFx * intensity * (0.25 + cycle * 0.75)) + ')';
      ctx.beginPath();
      ctx.arc(boss.x + Math.cos(ang) * rad,
        boss.y + Math.sin(ang) * rad, 2 + cycle * 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    const pulse = 0.5 + 0.5 * Math.sin(now * 6);
    const grad = ctx.createRadialGradient(
      boss.x, boss.y, 1, boss.x, boss.y, r * 0.9);
    grad.addColorStop(0, 'rgba(255, 255, 255,' +
      (0.35 * singularityReversalFx * pulse) + ')');
    grad.addColorStop(1, 'rgba(180, 140, 255, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(boss.x, boss.y, r * 0.9, 0, Math.PI * 2);
    ctx.fill();
  }
  if (p2.releaseFlash > 0) {
    const t = 1 - p2.releaseFlash / 0.4;
    ctx.strokeStyle = 'rgba(255, 230, 170,' + (0.9 * (1 - t)) + ')';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(boss.x, boss.y, r * (0.6 + t * 1.6), 0, Math.PI * 2);
    ctx.stroke();
  }
  if (p2.absorbFlash > 0) {
    ctx.fillStyle = 'rgba(255, 255, 255,' +
      (0.5 * p2.absorbFlash / 0.25) + ')';
    ctx.beginPath();
    ctx.arc(boss.x, boss.y, r * 0.35, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawSingularityPhase2(ss) {
  const p2 = ss.p2;
  const P = SINGULARITY_PHASE2;
  ctx.save();
  // 落雷
  for (const l of p2.lightnings) {
    if (singularityLightningImage.complete &&
        singularityLightningImage.naturalWidth > 0) {
      const iw = 60;
      ctx.drawImage(singularityLightningImage,
        l.x - iw / 2, l.y, iw, l.len);
      continue;
    }
    ctx.strokeStyle = 'rgba(196, 181, 253, 0.95)';
    ctx.lineWidth = P.lightning.width;
    ctx.beginPath();
    let lx = l.x;
    ctx.moveTo(lx, l.y);
    for (let y = l.y; y < l.y + l.len; y += 40) {
      lx = l.x + Math.sin(y * 0.13) * 8;
      ctx.lineTo(lx, Math.min(l.y + l.len, y + 40));
    }
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  // ワープホール
  for (const hole of p2.holes) {
    if (singularityWarpHoleImage.complete &&
        singularityWarpHoleImage.naturalWidth > 0) {
      const iw = 70;
      ctx.save();
      ctx.translate(hole.x, hole.y);
      ctx.rotate(p2.elapsed * 1.5);
      ctx.drawImage(singularityWarpHoleImage, -iw / 2, -iw / 2, iw, iw);
      ctx.restore();
    } else {
      ctx.strokeStyle = 'rgba(167, 139, 250, 0.9)';
      ctx.beginPath();
      ctx.ellipse(hole.x, hole.y, 32, 14, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  // ポータル
  for (const portal of p2.portals) {
    if (singularityPortalImage.complete &&
        singularityPortalImage.naturalWidth > 0) {
      const iw = 56;
      ctx.save();
      ctx.translate(portal.x, portal.y);
      ctx.rotate(-p2.elapsed * 2);
      ctx.drawImage(singularityPortalImage, -iw / 2, -iw / 2, iw, iw);
      ctx.restore();
      continue;
    }
    ctx.strokeStyle = 'rgba(255, 215, 120, 0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(portal.x, portal.y, 26, 26, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // 終焉の刻 安全エリア（縦長）と左右の危険エリア
  for (const sphere of p2.doomSpheres) {
    const dangerFill = sphere.fired && sphere.flash > 0
      ? 'rgba(255, 240, 200, 0.55)' : 'rgba(150, 100, 255, 0.16)';
    ctx.fillStyle = dangerFill;
    ctx.fillRect(0, 0, sphere.safeX, H);
    ctx.fillRect(sphere.safeX + sphere.safeWidth, 0,
      W - sphere.safeX - sphere.safeWidth, H);
    ctx.strokeStyle = 'rgba(255, 243, 196, 0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sphere.safeX, 0);
    ctx.lineTo(sphere.safeX, H);
    ctx.moveTo(sphere.safeX + sphere.safeWidth, 0);
    ctx.lineTo(sphere.safeX + sphere.safeWidth, H);
    ctx.stroke();
  }
  // 次元断罪 ロック・予告・ビーム
  const sub = p2.attack && p2.attack.sub ? p2.attack.sub.judgment : null;
  if (sub && sub.stage === 'lock') {
    ctx.strokeStyle = 'rgba(255, 100, 100, 0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sub.x, sub.y, 26, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (sub && sub.stage === 'warn') {
    const len = Math.hypot(W, H);
    ctx.strokeStyle = 'rgba(255, 100, 100, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(boss.x, boss.y);
    ctx.lineTo(boss.x + Math.cos(sub.angle) * len,
      boss.y + Math.sin(sub.angle) * len);
    ctx.stroke();
  }
  if (p2.judgment && p2.judgment.stage === 'beam') {
    const j = p2.judgment;
    if (singularityJudgmentBeamImage.complete &&
        singularityJudgmentBeamImage.naturalWidth > 0) {
      const iw = P.collapse.judgment.beamWidth * 1.6;
      ctx.save();
      ctx.translate(j.x, j.y);
      ctx.rotate(j.angle - Math.PI / 2);
      ctx.drawImage(singularityJudgmentBeamImage,
        -iw / 2, 0, iw, j.len);
      ctx.restore();
    } else {
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(180, 120, 255, 0.6)';
    ctx.lineWidth = P.collapse.judgment.beamWidth;
    ctx.beginPath();
    ctx.moveTo(j.x, j.y);
    ctx.lineTo(j.x + Math.cos(j.angle) * j.len,
      j.y + Math.sin(j.angle) * j.len);
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = P.collapse.judgment.beamWidth * 0.35;
    ctx.beginPath();
    ctx.moveTo(j.x, j.y);
    ctx.lineTo(j.x + Math.cos(j.angle) * j.len,
      j.y + Math.sin(j.angle) * j.len);
    ctx.stroke();
    }
  }
  // オーブ
  for (const orb of p2.orbs) {
    if (singularityOrbImage.complete &&
        singularityOrbImage.naturalWidth > 0) {
      const size = P.orbBurst.orbDiameter;
      ctx.drawImage(singularityOrbImage,
        orb.x - size / 2, orb.y - size / 2, size, size);
    } else {
      ctx.fillStyle = '#1e1038';
      ctx.beginPath();
      ctx.arc(orb.x, orb.y, P.orbBurst.orbDiameter / 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // 弾
  for (const b of p2.bullets) {
    ctx.fillStyle = '#e9d5ff';
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(150, 100, 255, 0.9)';
    ctx.lineWidth = 1.5; ctx.stroke();
  }
  for (const b of p2.warpBullets) {
    if (b.stage === 'warp') continue;
    if (singularityWarpBulletImage.complete &&
        singularityWarpBulletImage.naturalWidth > 0) {
      const size = b.r * 3;
      ctx.drawImage(singularityWarpBulletImage,
        b.x - size / 2, b.y - size / 2, size, size);
      continue;
    }
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
  }
  // 本体 待機スプライトシート 4x4 16フレーム 140ms
  const frame = Math.floor(p2.elapsed / P.frameTime) % 16;
  const fw = 384;
  const fh = 256;
  const drawW = boss.w * 1.5;
  const drawH = drawW * fh / fw;
  if (p2.ballisticReversal) {
    const grad = ctx.createRadialGradient(
      boss.x, boss.y, 1, boss.x, boss.y, boss.w * 0.8);
    grad.addColorStop(0, 'rgba(230, 210, 255, 0.5)');
    grad.addColorStop(1, 'rgba(230, 210, 255, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(boss.x, boss.y, boss.w * 0.8, 0, Math.PI * 2);
    ctx.fill();
  }
  if (singularityPhase2Image.complete &&
      singularityPhase2Image.naturalWidth > 0) {
    ctx.drawImage(singularityPhase2Image,
      (frame % 4) * fw, Math.floor(frame / 4) * fh, fw, fh,
      boss.x - drawW / 2, boss.y - drawH / 2, drawW, drawH);
  }
  ctx.restore();
  if (gameSettings.effects) drawSingularitySupportFx(ss);
}

function drawSingularity() {
  if (!boss || boss.id !== 'singularity') return;
  const ss = singularitySystem.getRenderState();
  if (!ss) return;
  if (ss.phase === 2 && ss.p2) {
    drawSingularityPhase2(ss);
    return;
  }
  const cfg = SINGULARITY_CONFIG;
  const r = boss.w / 2;
  ctx.save();

  // 光の世界: 画面全体を白金に染める
  if (ss.attack && ss.attack.attribute === 'light' &&
      ss.attack.size === 'large') {
    ctx.fillStyle = 'rgba(255, 244, 200, 0.18)';
    ctx.fillRect(0, 0, W, H);
  }
  // 隕石降下中: 画面を暗く
  if (ss.meteorActive) {
    ctx.fillStyle = 'rgba(10, 5, 30, 0.25)';
    ctx.fillRect(0, 0, W, H);
  }

  // 光の柱
  for (const pillar of ss.pillars) {
    if (singularityPillarImage.complete &&
        singularityPillarImage.naturalWidth > 0) {
      const drawW = cfg.pillarWidth * 3 / 0.176;
      ctx.drawImage(singularityPillarImage,
        pillar.x - drawW / 2, 0, drawW, pillar.len);
      continue;
    }
    ctx.strokeStyle = 'rgba(255, 220, 130, 0.35)';
    ctx.lineWidth = cfg.pillarWidth * 2.4;
    ctx.beginPath();
    ctx.moveTo(pillar.x, 0);
    ctx.lineTo(pillar.x, pillar.len);
    ctx.stroke();
    ctx.strokeStyle = '#fff7dd';
    ctx.lineWidth = cfg.pillarWidth;
    ctx.beginPath();
    ctx.moveTo(pillar.x, 0);
    ctx.lineTo(pillar.x, pillar.len);
    ctx.stroke();
  }

  // 光の世界ビーム
  for (const beam of ss.worldBeams) {
    const len = Math.hypot(W, H);
    if (singularityWorldBeamImage.complete &&
        singularityWorldBeamImage.naturalWidth > 0) {
      ctx.save();
      ctx.translate(beam.x, beam.y);
      ctx.rotate(beam.angle + Math.PI / 2);
      const drawW = cfg.worldBeamWidth / 0.513;
      ctx.drawImage(singularityWorldBeamImage,
        -drawW / 2, 0, drawW, len);
      ctx.restore();
      continue;
    }
    const ex = beam.x + Math.cos(beam.angle) * len;
    const ey = beam.y + Math.sin(beam.angle) * len;
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(255, 215, 120, 0.5)';
    ctx.lineWidth = cfg.worldBeamWidth;
    ctx.beginPath(); ctx.moveTo(boss.x, boss.y); ctx.lineTo(ex, ey);
    ctx.stroke();
    ctx.strokeStyle = '#fffdf2';
    ctx.lineWidth = cfg.worldBeamWidth * 0.4;
    ctx.beginPath(); ctx.moveTo(boss.x, boss.y); ctx.lineTo(ex, ey);
    ctx.stroke();
  }

  // 影球
  for (const b of ss.shadowBalls) {
    const br = cfg.shadowBallDiameter / 2;
    if (singularityShadowBallImage.complete &&
        singularityShadowBallImage.naturalWidth > 0) {
      const size = cfg.shadowBallDiameter / 0.858;
      ctx.drawImage(singularityShadowBallImage,
        b.x - size / 2, b.y - size / 2, size, size);
      continue;
    }
    const grad = ctx.createRadialGradient(
      b.x - br * 0.3, b.y - br * 0.3, 1, b.x, b.y, br);
    grad.addColorStop(0, '#4c1d95');
    grad.addColorStop(1, '#050310');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(b.x, b.y, br, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(196, 181, 253, 0.9)';
    ctx.lineWidth = 2; ctx.stroke();
  }

  // 隕石
  for (const m of ss.meteors) {
    const mr = cfg.meteorDiameter / 2;
    const meteorImg = singularityMeteorImages[
      Math.floor(m.seed * 10) % 2];
    if (meteorImg && meteorImg.complete && meteorImg.naturalWidth > 0) {
      const ratio = Math.floor(m.seed * 10) % 2 === 0 ? 0.779 : 0.834;
      const size = cfg.meteorDiameter / ratio;
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.rotate(m.seed);
      ctx.drawImage(meteorImg, -size / 2, -size / 2, size, size);
      ctx.restore();
      continue;
    }
    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.rotate(m.seed);
    ctx.fillStyle = '#2a1e3f';
    ctx.strokeStyle = 'rgba(221, 214, 254, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2;
      const rr = mr * (0.8 + ((i * 37) % 10) / 50);
      const px = Math.cos(a) * rr;
      const py = Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  // 追尾光弾
  for (const b of ss.homingBullets) {
    if (singularityHomingImage.complete &&
        singularityHomingImage.naturalWidth > 0) {
      const size = cfg.homingRadius * 2.6 / 0.707;
      ctx.drawImage(singularityHomingImage,
        b.x - size / 2, b.y - size / 2, size, size);
      continue;
    }
    const grad = ctx.createRadialGradient(b.x, b.y, 1, b.x, b.y,
      cfg.homingRadius * 2);
    grad.addColorStop(0, '#fffdf2');
    grad.addColorStop(0.5, 'rgba(255, 215, 120, 0.9)');
    grad.addColorStop(1, 'rgba(255, 215, 120, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(b.x, b.y, cfg.homingRadius * 2, 0, Math.PI * 2);
    ctx.fill();
  }

  // 玉（光: 時計回り / 影: 反時計回り、同じ軌道）
  const orbitR = r * cfg.orbitRadiusRatio;
  const orbR = r * cfg.orbSizeRatio / 2;
  const lightGlow = ss.attack && ss.attack.attribute === 'light'
    ? (ss.attack.size === 'large' ? 2.2 : 1.6) : 1;
  const shadowGlow = (ss.attack && ss.attack.attribute === 'shadow') ||
    ss.meteorActive ? 1.6 : 1;
  const orbs = [
    { img: singularityLightOrbImage, angle: ss.angle,
      glow: lightGlow, color: 'rgba(255, 225, 150,', ratio: 0.786 },
    { img: singularityShadowOrbImage, angle: ss.angle + Math.PI,
      glow: shadowGlow, color: 'rgba(150, 100, 255,', ratio: 0.786 }
  ];
  // 影の玉は光と逆回転: 角度を反転して配置
  orbs[1].angle = -ss.angle + Math.PI;
  for (const orb of orbs) {
    const ox = boss.x + Math.cos(orb.angle) * orbitR;
    const oy = boss.y + Math.sin(orb.angle) * orbitR;
    if (orb.glow > 1) {
      const grad = ctx.createRadialGradient(ox, oy, 1, ox, oy,
        orbR * 2.4 * orb.glow);
      grad.addColorStop(0, orb.color + '0.55)');
      grad.addColorStop(1, orb.color + '0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(ox, oy, orbR * 2.4 * orb.glow, 0, Math.PI * 2);
      ctx.fill();
    }
    if (orb.img.complete && orb.img.naturalWidth > 0) {
      const size = orbR * 2 / orb.ratio;
      ctx.drawImage(orb.img, ox - size / 2, oy - size / 2, size, size);
    } else {
      ctx.fillStyle = orb.color + '0.9)';
      ctx.beginPath(); ctx.arc(ox, oy, orbR, 0, Math.PI * 2); ctx.fill();
    }
  }

  // 形態移行演出
  if (ss.mode === 'transition') {
    const p = ss.transitionProgress;
    ctx.fillStyle = `rgba(255, 255, 255, ${Math.sin(p * Math.PI) * 0.85})`;
    ctx.fillRect(0, 0, W, H);
  }
  ctx.restore();
}

function drawVoid() {
  if (!boss || boss.id !== 'void') return;
  const vs = voidSystem.getRenderState();
  if (!vs) return;
  drawVoidAttacks(vs);
  const scale = Math.max(0.001, vs.warpScale);
  const r = (boss.w / 2) * scale;
  const x = boss.x;
  const y = boss.y;

  ctx.save();

  // 黒いモヤ（技4で強まる。通常時も薄く漂う）
  const haze = 0.25 + vs.hazeLevel * 0.75;
  for (let i = 0; i < 3; i++) {
    const hr = r * (1.5 + i * 0.45 + vs.hazeLevel * 0.5);
    const grad = ctx.createRadialGradient(x, y, r * 0.4, x, y, hr);
    grad.addColorStop(0, `rgba(10, 4, 24, ${0.55 * haze})`);
    grad.addColorStop(1, 'rgba(10, 4, 24, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, hr, 0, Math.PI * 2);
    ctx.fill();
  }

  // ワープ時の空間の歪み（消失直前・再出現直前を含む渦巻く弧）
  if (vs.phase === 'warpStop' || vs.phase === 'vanish' ||
      vs.phase === 'appear' || vs.phase === 'warpEndStop') {
    const strong = vs.phase === 'vanish' || vs.phase === 'appear';
    ctx.strokeStyle = strong
      ? 'rgba(196, 181, 253, 0.95)'
      : 'rgba(167, 139, 250, 0.55)';
    ctx.lineWidth = strong ? 3 : 2;
    for (let i = 0; i < 3; i++) {
      const base = elapsed * 9 + i * (Math.PI * 2 / 3);
      ctx.beginPath();
      ctx.ellipse(x, y, r * 1.3, r * 0.85, base * 0.3,
        base, base + Math.PI * 0.9);
      ctx.stroke();
    }
  }

  if (voidImage.complete && voidImage.naturalWidth > 0) {
    // 本体画像（目なし）の上に目を重ねる。
    // 球体部分は画像幅の約55%なので拡大して描く
    const bodySize = r * 2 * 1.6;
    ctx.drawImage(voidImage,
      x - bodySize / 2, y - bodySize / 2, bodySize, bodySize);
  } else {
  // 球体
  const body = ctx.createRadialGradient(
    x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
  body.addColorStop(0, '#2a2140');
  body.addColorStop(0.7, '#0b0716');
  body.addColorStop(1, '#050310');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(196, 181, 253, 0.9)';
  ctx.lineWidth = 2;
  ctx.stroke();
  }

  // 目（開閉・視線方向）
  const eyeX = x;
  const eyeY = y;
  const eyeW = r * 0.44;
  const eyeH = r * 0.34 * Math.max(0.03, vs.eyeOpen);

  if (voidEyeImage.complete && voidEyeImage.naturalWidth > 0) {
    // 目アセットを縦に潰して開閉を表現
    // 画像内の余白（横82%が実寸）を補正
    const imgW = eyeW * 2 / 0.824;
    const imgH = imgW *
      (voidEyeImage.naturalHeight / voidEyeImage.naturalWidth) *
      Math.max(0.03, vs.eyeOpen);
    ctx.drawImage(voidEyeImage,
      eyeX - imgW / 2, eyeY - imgH / 2, imgW, imgH);
    ctx.restore();
    return;
  }

  ctx.save();
  ctx.beginPath();
  ctx.ellipse(eyeX, eyeY, eyeW, eyeH, 0, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = '#e9e4ff';
  ctx.fillRect(eyeX - eyeW, eyeY - r * 0.4, eyeW * 2, r * 0.8);
  // 虹彩・瞳孔
  const irisR = r * 0.2;
  const iris = ctx.createRadialGradient(eyeX, eyeY, 1, eyeX, eyeY, irisR);
  iris.addColorStop(0, '#c4b5fd');
  iris.addColorStop(1, '#5b21b6');
  ctx.fillStyle = iris;
  ctx.beginPath();
  ctx.arc(eyeX, eyeY, irisR, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0a0618';
  ctx.beginPath();
  ctx.arc(eyeX, eyeY, irisR * 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 目の輪郭（閉眼時は線になる）
  ctx.strokeStyle = 'rgba(221, 214, 254, 0.95)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(eyeX, eyeY, eyeW, eyeH, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

function drawPhoton() {
  if (!boss || boss.id !== 'photon') return;

  // 瞬間移動中の完全消失
  if (photonState === 'warp_hidden') return;
  
  const image =
    photonForm === 'single'
      ? photonSingleImage
      : photonForm === 'cluster'
        ? photonClusterImage
        : photonRoughImage;

  if (!image.complete || image.naturalWidth === 0) return;

    // 出現演出の進行度
  const introProgress = photonState === 'intro'
    ? Math.max(0, Math.min(1, 1 - photonIntroTimer / 3))
    : 1;

    let introScale = Math.max(0.02, introProgress);
  let warpGlow = 1;

  // 瞬間移動直前の演出
  if (photonState === 'warp_pre') {
    const progress = Math.max(
      0, Math.min(1, 1 - photonWarpPhaseTimer)
    );

    if (progress < 0.8) {
      warpGlow = 1 + progress / 0.8 * 0.5;
    } else {
      const collapse = (progress - 0.8) / 0.2;

      introScale = Math.max(0.02, 1 - collapse);
            warpGlow = 1.5;
    }

  // 瞬間移動後の再出現演出
  } else if (photonState === 'warp_post') {
    const progress = Math.max(
      0, Math.min(1, 1 - photonWarpPhaseTimer)
    );

    if (progress < 0.2) {
      introScale = Math.max(0.02, progress / 0.2);
      warpGlow = 1.5;
    } else {
      introScale = 1;
      warpGlow = 1.5 - (progress - 0.2) / 0.8 * 0.5;
    }
  }

  const maxSize = W * 0.2 * introScale;

  const scale = Math.min(
    maxSize / image.naturalWidth,
    maxSize / image.naturalHeight
  );

  const drawWidth = image.naturalWidth * scale;
  const drawHeight = image.naturalHeight * scale;

      ctx.save();

  // 出現時の光粒子収束演出
  if (photonState === 'intro') {
    ctx.save();

    for (let i = 0; i < 32; i++) {
      const angle = i * Math.PI * 2 / 32 + Math.sin(i * 7.3) * 0.3;

      const progress =
        (introProgress * 3 + i / 32) % 1;

      const distance =
        W * 0.4 * (1 - progress);

      const x = boss.x + Math.cos(angle) * distance;
      const y = boss.y + Math.sin(angle) * distance;

      ctx.globalAlpha =
        Math.sin(progress * Math.PI) * 0.9;

      ctx.fillStyle = '#ddf5ff';
      ctx.shadowColor = '#66ccff';
      ctx.shadowBlur = 10;
      
      // 攻撃開始時の閃光
if (photonFlashTimer > 0) {
  const flash = photonFlashTimer / 0.2;

  ctx.shadowBlur += 35 * flash;
}

      ctx.beginPath();
      ctx.arc(x, y, 1.5 + progress * 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  // 2秒周期の脈動
  const pulse = Math.sin(elapsed * Math.PI);
        // 被弾時の発光減衰
  const hitGlow = 1 - (photonHitTimer / 0.15) * 0.6;

  const glowRadius =
    W * 0.175 * (1 + pulse * 0.05)
    * introScale * warpGlow * hitGlow;

  // 本体周囲の発光
  const glow = ctx.createRadialGradient(
    boss.x, boss.y, 0,
    boss.x, boss.y, glowRadius
  );

  glow.addColorStop(0, 'rgba(230, 250, 255, 1)');
  glow.addColorStop(0.35, 'rgba(140, 220, 255, 0.8)');
  glow.addColorStop(0.7, 'rgba(70, 160, 255, 0.3)');
  glow.addColorStop(1, 'rgba(40, 100, 255, 0)');

  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(boss.x, boss.y, glowRadius, 0, Math.PI * 2);
  ctx.fill();

  // 結晶核の発光
  ctx.shadowColor = '#aaddff';
    ctx.shadowBlur = (20 + pulse * 5) * hitGlow;

  ctx.drawImage(
    image,
    boss.x - drawWidth / 2,
    boss.y - drawHeight / 2,
    drawWidth,
        drawHeight
  );

  ctx.restore();

  // 被弾時の光粒子の描画
  ctx.save();

  ctx.fillStyle = '#ddf5ff';
  ctx.shadowColor = '#66ccff';
  ctx.shadowBlur = 8;

  for (const p of photonParticles) {
    ctx.globalAlpha = Math.min(1, p.life / 0.3);

    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

// PHOTON 光柱の描画
function drawPhotonPillars() {
  ctx.save();

    for (const p of photonPillars) {
    if (
      p.type !== 'converging' &&
      p.type !== 'moving'
    ) continue;

    const left = p.x - p.width / 2;

    const gradient = ctx.createLinearGradient(
      left, 0,
      left + p.width, 0
    );

    gradient.addColorStop(0, 'rgba(70, 170, 255, 0)');
    gradient.addColorStop(0.2, 'rgba(100, 210, 255, 0.7)');
    gradient.addColorStop(0.5, '#ffffff');
    gradient.addColorStop(0.8, 'rgba(100, 210, 255, 0.7)');
    gradient.addColorStop(1, 'rgba(70, 170, 255, 0)');

    ctx.globalAlpha = p.alpha;
    ctx.fillStyle = gradient;

    ctx.shadowColor = '#88ddff';
    ctx.shadowBlur = 15;

        const height = p.type === 'moving'
      ? p.height
      : H;

    ctx.fillRect(left, 0, p.width, height);
  }

  ctx.restore();
}

// PHOTON 光弾の描画
function drawPhotonBullets() {
  ctx.save();

  ctx.shadowColor = '#66ccff';
  ctx.shadowBlur = 12;

  for (const b of photonBullets) {
  if (b.dead) continue;

  // 停滞中の発光演出
  if (b.type === 'stagnant' && !b.released) {
    const progress = Math.max(
      0,
      Math.min(1, 1 - b.waitTimer / 1.5)
    );

    ctx.shadowBlur = 5 + 25 * progress;
    ctx.globalAlpha = 0.4 + 0.6 * progress;
  } else {
    ctx.shadowBlur = 12;
    ctx.globalAlpha = 1;
  }

  // 光弾の外側
    ctx.fillStyle = '#66ccff';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();

    // 光弾の中心
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r * 0.6, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

// PHOTON 光球の描画
function drawPhotonOrbs() {
  ctx.save();

  for (const orb of photonOrbs) {
    if (orb.dead) continue;
    
    // 発射後の残光描画
if (orb.phase === 'flying') {
  drawPhotonOrbTrail(orb);
}

// チャージ中の演出
if (orb.phase === 'charging') {
  drawPhotonOrbParticles(orb);
}

    const progress = orb.phase === 'charging'
      ? Math.max(0, Math.min(
          1, 1 - orb.chargeTimer / orb.chargeTime
        ))
      : 1;

    const gradient = ctx.createRadialGradient(
      orb.x, orb.y, 0,
      orb.x, orb.y, orb.r
    );

    gradient.addColorStop(0, '#ffffff');
    gradient.addColorStop(0.5, '#ddf5ff');
    gradient.addColorStop(0.8, '#66ccff');
    gradient.addColorStop(1, 'rgba(40,160,255,0.2)');

    ctx.globalAlpha = 0.3 + progress * 0.7;
    ctx.shadowColor = '#66ccff';
    ctx.shadowBlur = 10 + progress * 30;

// 発射直後の閃光演出
if (orb.flashTimer > 0) {
  const flash = orb.flashTimer / 0.15;

  ctx.shadowBlur += 40 * flash;
}

ctx.fillStyle = gradient;

    ctx.beginPath();
    ctx.arc(
      orb.x, orb.y, orb.r,
      0, Math.PI * 2
    );
    ctx.fill();
  }

  ctx.restore();
}

// PHOTON 光球の集束粒子描画
function drawPhotonOrbParticles(orb) {
  ctx.save();

  ctx.fillStyle = '#ddf5ff';
  ctx.shadowColor = '#66ccff';
  ctx.shadowBlur = 8;
  ctx.globalAlpha = 0.9;

  for (const p of orb.particles) {
    ctx.beginPath();
    ctx.arc(
      p.x, p.y, p.size,
      0, Math.PI * 2
    );
    ctx.fill();
  }

  ctx.restore();
}

// PHOTON 光球の発射予告線
function drawPhotonOrbWarning(orb) {
  if (orb.phase !== 'charging') return;

  const length = Math.hypot(W, H) * 2;

  ctx.save();

  ctx.strokeStyle = '#66ccff';
  ctx.globalAlpha = 0.5;
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 8]);

  ctx.beginPath();
  ctx.moveTo(orb.x, orb.y);
  ctx.lineTo(
    orb.x + Math.cos(orb.angle) * length,
    orb.y + Math.sin(orb.angle) * length
  );
  ctx.stroke();

  ctx.restore();
}

// PHOTON 光球の残光描画
function drawPhotonOrbTrail(orb) {
  ctx.save();

  ctx.fillStyle = '#66ccff';
  ctx.shadowColor = '#66ccff';
  ctx.shadowBlur = 15;

  for (const t of orb.trail) {
    const progress = Math.max(
      0, Math.min(1, t.life / 0.2)
    );

    ctx.globalAlpha = progress * 0.25;

    ctx.beginPath();
    ctx.arc(
      t.x,
      t.y,
      orb.r * progress,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

  ctx.restore();
}

function drawBackground() {
  ctx.fillStyle =
  gameMode === 'boss' && selectedBossDifficulty === 'EXPERT'
    ? '#3b1018'
    : '#07111f';
  ctx.fillRect(0, 0, W, H);
  
  for (let i = 0; i < 35; i++) {
    const x = (i * 97) % W;
    const y = (i * 173 + elapsed * 20) % H;
    ctx.fillStyle = 'rgba(210,235,255,.45)';
    ctx.fillRect(x, y, 2, 2);
  }
}

// =========================
// 電磁防壁の破壊粒子を描画
// =========================
function drawShieldParticles() {
  ctx.save();

  for (const p of shieldParticles) {
    // 寿命に応じて透明になる
    const alpha = Math.max(0, p.life / p.maxLife);

    ctx.fillStyle = `rgba(100, 220, 255, ${alpha})`;
    ctx.shadowColor = '#66ddff';
    ctx.shadowBlur = 8;

    ctx.fillRect(
      p.x - p.size / 2,
      p.y - p.size / 2,
      p.size,
      p.size
    );
  }

  ctx.restore();
}

// =========================
// 電磁防壁の描画
// =========================
function drawShield() {
  if (shieldHp <= 0) return;

  ctx.save();

  // 展開直後の発光の強さ（0〜1）
  const flash = Math.min(1, shieldFlashTimer / 0.4);

  // 防壁本体
  ctx.beginPath();
  ctx.arc(player.x, player.y, 24, 0, Math.PI * 2);

  ctx.fillStyle = `rgba(60, 200, 255, ${0.15 + flash * 0.35})`;
  ctx.fill();

  // 防壁の輪郭
  ctx.strokeStyle = `rgba(100, 220, 255, ${0.85 + flash * 0.15})`;
  ctx.lineWidth = 2 + flash * 2;

  // 展開時だけ発光
  ctx.shadowColor = '#66ddff';
  ctx.shadowBlur = flash * 25;

  ctx.stroke();

  // 展開時に外側へ広がる光のリング
  if (flash > 0) {
    const radius = 24 + (1 - flash) * 18;

    ctx.beginPath();
    ctx.arc(player.x, player.y, radius, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(130, 230, 255, ${flash * 0.8})`;
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  ctx.restore();
}

function drawPlayer() {
  if (invincibleTimer > 0 && Math.floor(invincibleTimer * 12) % 2 === 0) return;

  const width = 42;
  const height = 52;
  
    if (
    selectedSkin === 'experimental' ||
    selectedSkin === 'organic' ||
    selectedSkin === 'special' ||
    selectedSkin === 'saucer' ||
    selectedSkin === 'heavyArmor' ||
    selectedSkin === 'highMobility' ||
    selectedSkin === 'heavyArmed'
  ) {
    if (!playerImage.complete || playerImage.naturalWidth === 0) return;

    const maxWidth = width;
    const maxHeight = height;

    const scale = Math.min(
      maxWidth / playerImage.naturalWidth,
      maxHeight / playerImage.naturalHeight
    );

    const drawWidth = playerImage.naturalWidth * scale;
    const drawHeight = playerImage.naturalHeight * scale;

    ctx.drawImage(
      playerImage,
      player.x - drawWidth / 2,
      player.y - drawHeight / 2,
      drawWidth,
      drawHeight
    );
    return;
  }

  if (selectedSkin === 'stealth') {
    if (!stealthImage.complete || stealthImage.naturalWidth === 0) return;

    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.rotate(Math.PI);

    ctx.drawImage(
      stealthImage,
      48, 26, 238, 290,
      -width / 2, -height / 2,
      width, height
    );

    ctx.restore();
    return;
  }

  if (!playerImage.complete || playerImage.naturalWidth === 0) return;

  ctx.drawImage(
    playerImage,
    player.x - width / 2,
    player.y - height / 2,
    width,
    height
  );
}

function drawEnemy(e) {
  ctx.save();

  const img = enemyImages[e.type];

  if (img && img.complete && img.naturalWidth > 0) {
    let w = 42;
    let h = 56;
    if (e.type === 'guard') {
      h = 42;
    }

    // CHARGERは少し大きく表示
    if (e.type === 'charger') {
      w = 54;
      h = 62;
    }

    // 画像は下向きのため回転させない
    ctx.drawImage(
      img,
      e.x - w / 2,
      e.y - h / 2,
      w,
      h
    );
  }

  ctx.restore();
}
function drawGuard(m) {
  const img = enemyImages.guard;

  if (img && img.complete && img.naturalWidth > 0) {
    const w = 42;
    const h = 42;

    ctx.drawImage(
      img,
      m.x - w / 2,
      m.y - h / 2,
      w,
      h
    );
  }
}
function draw() {
  syncState();

  drawBackground();
  if (!player) return;
  // プレイヤー弾
  ctx.fillStyle = '#9cecff';
  for (const b of playerBullets) {
    if (b.missile) {
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(Math.atan2(b.vy, b.vx) + Math.PI / 2);
      if (missileImage.complete && missileImage.naturalWidth > 0) {
        const size = 36;
        ctx.drawImage(missileImage, -size / 2, -size / 2, size, size);
        ctx.restore();
        continue;
      }
      ctx.fillStyle = '#ffb347';
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(5, 8);
      ctx.lineTo(-5, 8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      continue;
    }
    if (b.drone) {
      ctx.fillStyle = '#a7f3d0';
      ctx.beginPath();
      ctx.arc(b.x, b.y, 4, 0, Math.PI * 2);
      ctx.fill();
      continue;
    }
    ctx.fillRect(b.x - 2, b.y - 9, 4, 18);
  }
  // セーフゾーン
  if (attachmentFx && attachmentFx.safeZone) {
    const z = attachmentFx.safeZone;
    ctx.fillStyle = 'rgba(120, 255, 190, 0.15)';
    ctx.beginPath();
    ctx.arc(z.x, z.y, z.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(120, 255, 190, 0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(z.x, z.y, z.r, -Math.PI / 2,
      -Math.PI / 2 + Math.PI * 2 * (z.remaining / z.duration));
    ctx.stroke();
  }
  // ミサイル爆発エフェクト
  if (gameSettings.effects && attachmentFx &&
      attachmentFx.explosions) {
    for (const ex of attachmentFx.explosions) {
      const t = ex.age / ex.duration;
      ctx.fillStyle = 'rgba(255, 180, 80,' + (0.55 * (1 - t)) + ')';
      ctx.beginPath();
      ctx.arc(ex.x, ex.y, ex.r * (0.4 + 0.6 * t), 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 230, 170,' + (0.95 * (1 - t)) + ')';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(ex.x, ex.y, ex.r * (0.4 + 0.6 * t), 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 255, 255,' + (0.8 * (1 - t)) + ')';
      ctx.beginPath();
      ctx.arc(ex.x, ex.y, ex.r * 0.35 * (1 - t), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // サポートドローン
  if (attachmentFx && attachmentFx.drone) {
    const d = attachmentFx.drone;
    if (droneImage.complete && droneImage.naturalWidth > 0) {
      const size = 40;
      ctx.drawImage(droneImage, d.x - size / 2, d.y - size / 2,
        size, size * droneImage.naturalHeight / droneImage.naturalWidth);
    } else {
    ctx.fillStyle = '#d1fae5';
    ctx.beginPath();
    ctx.arc(d.x, d.y, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#065f46';
    ctx.beginPath();
    ctx.arc(d.x, d.y, 5, 0, Math.PI * 2);
    ctx.fill();
    }
  }
    // 敵弾
  ctx.fillStyle = '#ff3030';
  for (const b of enemyBullets) {
    if (b.novaEnergy || b.reversal) continue;
    if (b.round) {
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillRect(b.x - 2, b.y - 8, 4, 16);
    }
  }
  // 弾道反転の放出弾
  for (const b of enemyBullets) {
    if (!b.reversal) continue;
    if (singularityReversalBulletImage.complete &&
        singularityReversalBulletImage.naturalWidth > 0) {
      const size = b.r * 3.5;
      ctx.drawImage(singularityReversalBulletImage,
        b.x - size / 2, b.y - size / 2, size, size);
      continue;
    }
    ctx.fillStyle = 'rgba(180, 140, 255, 0.5)';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r * 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe9b0';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
  }
  // NOVA エネルギー弾（画像。未読み込み時は青白い球）
  for (const b of enemyBullets) {
    if (!b.novaEnergy) continue;
    if (
      novaEnergyBulletImage.complete &&
      novaEnergyBulletImage.naturalWidth > 0
    ) {
      // 画像内の余白分を補正して拡大描画する
      const size = b.r * 6;
      ctx.drawImage(
        novaEnergyBulletImage,
        b.x - size / 2,
        b.y - size / 2,
        size,
        size
      );
      continue;
    }
    ctx.save();
    ctx.fillStyle = 'rgba(120, 200, 255, 0.45)';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r * 1.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#eaf8ff';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
    // ボスの赤いビーム
  ctx.save();
  ctx.strokeStyle = '#ff2020';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';

  for (const b of bossBeams) {
    const length = b.length;
    const dx = b.vx / Math.hypot(b.vx, b.vy);
    const dy = b.vy / Math.hypot(b.vx, b.vy);

    ctx.beginPath();
    ctx.moveTo(b.x, b.y);
    ctx.lineTo(
      b.x + dx * length,
      b.y + dy * length
    );
    ctx.stroke();
  }

  ctx.restore();
  drawSingularityRifts();
      if (minibossFx) {
      for (const m of minibossFx.minibosses) {
        ctx.save();
        if (m.flash > 0) ctx.globalAlpha = 0.4;
        const mbImg = m.type === 'mobility'
          ? highMobilityMinibossImage
          : m.type === 'insect'
            ? insectMinibossImage
            : m.type === 'splitter'
              ? splitterMinibossImage : heavyArmorMinibossImage;
        if (mbImg.complete && mbImg.naturalWidth > 0) {
          const ar = mbImg.naturalHeight / mbImg.naturalWidth;
          if (m.type === 'insect' || m.type === 'splitter') {
            ctx.translate(m.x, m.y);
            ctx.rotate(Math.PI);
            ctx.drawImage(mbImg,
              -m.w / 2, -m.w * ar / 2, m.w, m.w * ar);
          } else {
            ctx.drawImage(mbImg,
              m.x - m.w / 2, m.y - m.w * ar / 2, m.w, m.w * ar);
          }
        } else {
          ctx.fillStyle = '#888';
          ctx.fillRect(m.x - m.w / 2, m.y - m.w / 2, m.w, m.w);
        }
        ctx.restore();
      }
      for (const sw of (minibossFx.swarm || [])) {
        if (insectSwarmImage.complete &&
            insectSwarmImage.naturalWidth > 0) {
          const ar = insectSwarmImage.naturalHeight /
            insectSwarmImage.naturalWidth;
          ctx.save();
          ctx.translate(sw.x, sw.y);
          ctx.rotate(Math.PI);
          ctx.drawImage(insectSwarmImage,
            -sw.w / 2, -sw.w * ar / 2, sw.w, sw.w * ar);
          ctx.restore();
        } else {
          ctx.fillStyle = '#6a4';
          ctx.beginPath();
          ctx.arc(sw.x, sw.y, sw.w / 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      for (const b of (minibossFx.splitBullets || [])) {
        ctx.save();
        ctx.fillStyle = 'rgba(120,200,255,0.45)';
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r * 1.9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#eaf8ff';
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      for (const ms of minibossFx.missiles) {
        ctx.save();
        ctx.translate(ms.x, ms.y);
        ctx.rotate(ms.angle - Math.PI / 2);
        if (heavyArmorMissileImage.complete &&
            heavyArmorMissileImage.naturalWidth > 0) {
          const ar = heavyArmorMissileImage.naturalHeight /
            heavyArmorMissileImage.naturalWidth;
          ctx.drawImage(heavyArmorMissileImage,
            -18, -18 * ar, 36, 36 * ar);
        } else {
          ctx.fillStyle = '#fa0';
          ctx.fillRect(-4, -10, 8, 20);
        }
        ctx.restore();
      }
      for (const e of minibossFx.explosions) {
        const p = 1 - e.t / 0.35;
        ctx.save();
        ctx.globalAlpha = 1 - p;
        ctx.fillStyle = 'rgba(255,180,80,0.7)';
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,220,150,0.95)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.r * 0.35 * (1 - p), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    enemies.forEach(drawEnemy);
  guardGroups.forEach(g => g.members.filter(m => m.alive).forEach(drawGuard));
    // ボスの触手
if (gameMode === 'boss' && boss) {
  for (let i = 0; i < bossTentacles.length; i++) {
    const t = bossTentacles[i];

    const img = i % 2 === 0
      ? tentacleImageA
      : tentacleImageB;

    if (img.complete && img.naturalWidth > 0) {
      ctx.drawImage(
        img,
        t.x - 12,
        0,
        24,
        t.length
      );
    }
  }
}
if (gameMode === 'boss' && boss) {
      // ボス画像表示
if (boss.id === 'prism') {
  drawPrism();
  drawPrismParticles();
  drawPrismBullets();
} else if (boss.id === 'photon') {
  drawPhoton();
  drawPhotonPillars();
  drawPhotonBullets();
  drawPhotonOrbs();
} else if (boss.id === 'nova') {
  drawNova();
  drawNovaPillars();
} else if (boss.id === 'singularity') {
  drawSingularity();
} else if (boss.id === 'void') {
  drawVoid();
} else {

const currentBossImage =
  boss.id === 'bastion'
    ? bastionBossImage
    : boss.id === 'dreadnought'
      ? dreadnoughtBossImage
      : bossImage;

if (boss.id === 'taint' && taintIdleSheetImage.complete &&
    taintIdleSheetImage.naturalWidth > 0) {
  // HELIX 待機スプライトシート 4x4 16フレーム 140ms
  const frame = Math.floor(elapsed / 0.14) % 16;
  const imageWidth = W * 0.95;
  const imageHeight = imageWidth * 256 / 384;
  ctx.drawImage(
    taintIdleSheetImage,
    (frame % 4) * 384, Math.floor(frame / 4) * 256, 384, 256,
    boss.x - imageWidth / 2 - imageWidth * 0.035,
    boss.y - imageHeight / 2,
    imageWidth,
    imageHeight
  );
} else if (currentBossImage.complete &&
    currentBossImage.naturalWidth > 0) {
    const aspectRatio =
    currentBossImage.naturalHeight / currentBossImage.naturalWidth;

  const imageWidth = boss.id === 'bastion'
    ? Math.min(W * 0.45, H * 0.25 / aspectRatio)
    : W * 1.25;

  const imageHeight = imageWidth * aspectRatio;
  
  ctx.drawImage(
    currentBossImage,
    (W - imageWidth) / 2,
    boss.y - imageHeight / 2,
    imageWidth,
        imageHeight
  );
}
}

// BASTION アーム・ミサイルの描画
if (boss.id === 'bastion') {
  drawBastionArms();
  drawBastionMissiles();
}

// BASTION 装甲破壊パーティクルの描画
if (boss.id === 'bastion') {
  ctx.save();

  for (const p of bastionArmorParticles) {
    ctx.globalAlpha = Math.min(1, p.life * 2);
    ctx.fillStyle = p.color;

    ctx.fillRect(
      p.x - p.size / 2,
      p.y - p.size / 2,
      p.size,
      p.size
    );
  }

  ctx.restore();
}

// BASTION 回転装甲の描画
if (
  boss.id === 'bastion' &&
  bastionArmorImage.complete &&
  bastionArmorImage.naturalWidth > 0
) {
  const orbitRadius = boss.w * 0.65;
  const armorWidth = orbitRadius * 1.1;
  const armorHeight =
    armorWidth * bastionArmorImage.naturalHeight /
    bastionArmorImage.naturalWidth;

    for (const armor of bastionArmors) {
    if (armor.destroyed) {
      // 再生1秒前から再構築演出
      if (armor.regenTimer <= 1) {
        const progress = 1 - armor.regenTimer;

        const angle =
          bastionArmorAngle +
          armor.index * Math.PI * 2 / BASTION_ARMOR_COUNT;

        const x = boss.x + Math.cos(angle) * orbitRadius;
        const y = boss.y + Math.sin(angle) * orbitRadius;

        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle + Math.PI / 2);

        // 再構築中の発光
        ctx.globalAlpha = progress * 0.8;
        ctx.shadowColor = '#ff7700';
        ctx.shadowBlur = 15;

        ctx.drawImage(
          bastionArmorImage,
          -armorWidth / 2,
          -armorHeight / 2,
          armorWidth,
          armorHeight
        );

        // 集まってくる金属片
        ctx.globalAlpha = 1;
        ctx.shadowBlur = 0;

        for (let i = 0; i < 12; i++) {
          const direction = i * Math.PI * 2 / 12;
          const distance = armorWidth * (1.5 - progress * 1.5);

          ctx.fillStyle = i % 3 === 0
            ? '#ff9922'
            : '#71665b';

          ctx.fillRect(
            Math.cos(direction) * distance - 2,
            Math.sin(direction) * distance - 2,
            4,
            4
          );
        }

        ctx.restore();
      }

      continue;
    }

// 装甲の残り耐久率
const hpRatio = armor.hp / armor.maxHp;

let damageStage = 0;

if (hpRatio <= 0.25) {
  damageStage = 3;
} else if (hpRatio <= 0.50) {
  damageStage = 2;
} else if (hpRatio <= 0.75) {
  damageStage = 1;
}

    const angle =
      bastionArmorAngle +
      armor.index * Math.PI * 2 / BASTION_ARMOR_COUNT;

    const x = boss.x + Math.cos(angle) * orbitRadius;
    const y = boss.y + Math.sin(angle) * orbitRadius;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle + Math.PI / 2);

    ctx.drawImage(
      bastionArmorImage,
      -armorWidth / 2,
      -armorHeight / 2,
      armorWidth,
      armorHeight
    );

    // 装甲の亀裂
    if (damageStage >= 1) {
      ctx.strokeStyle = '#29201c';
      ctx.lineWidth = 2;

      ctx.beginPath();
      ctx.moveTo(-armorWidth * 0.18, -armorHeight * 0.25);
      ctx.lineTo(-armorWidth * 0.05, -armorHeight * 0.08);
      ctx.lineTo(-armorWidth * 0.12, armorHeight * 0.05);
      ctx.lineTo(armorWidth * 0.02, armorHeight * 0.18);
      ctx.stroke();
    }

    // 深刻な装甲損傷
    if (damageStage >= 2) {
      ctx.lineWidth = 3;

      ctx.beginPath();
      ctx.moveTo(armorWidth * 0.22, -armorHeight * 0.20);
      ctx.lineTo(armorWidth * 0.08, -armorHeight * 0.02);
      ctx.lineTo(armorWidth * 0.18, armorHeight * 0.10);
      ctx.lineTo(armorWidth * 0.05, armorHeight * 0.28);
      ctx.stroke();
    }
    
        // 装甲内部の発光と火花
    if (damageStage >= 3) {
      ctx.save();

      const glow = 0.6 + Math.sin(elapsed * 8) * 0.3;

      ctx.globalAlpha = glow;
      ctx.strokeStyle = '#ff7722';
      ctx.shadowColor = '#ff5500';
      ctx.shadowBlur = 8;
      ctx.lineWidth = 3;

      ctx.beginPath();
      ctx.moveTo(-armorWidth * 0.12, -armorHeight * 0.15);
      ctx.lineTo(armorWidth * 0.05, 0);
      ctx.lineTo(-armorWidth * 0.03, armorHeight * 0.20);
      ctx.stroke();

      // 断続的な火花
      if (Math.sin(elapsed * 15 + armor.index) > 0.7) {
        ctx.fillStyle = '#ffcc66';

        for (let i = 0; i < 4; i++) {
  const sx =
    Math.sin(elapsed * 12 + armor.index * 3 + i * 5) *
    armorWidth * 0.3;

  const sy =
    Math.cos(elapsed * 14 + armor.index * 2 + i * 4) *
    armorHeight * 0.3;

  ctx.fillRect(sx, sy, 2, 2);
}
      }

      ctx.restore();
    }
    
    ctx.restore();
  }
}

  // DREADNOUGHT 主砲レーザー
  if (boss.id === 'dreadnought') {
    const laser = dreadnoughtLaser;
    const cannonX = boss.x;
    const cannonY = boss.y + 45;

    // チャージ中の発光
    if (laser.charging) {
      const chargeRatio = 1 - laser.chargeTimer / 2;
      const radius = 6 + chargeRatio * 12;

      ctx.save();
      ctx.globalAlpha = 0.5 + chargeRatio * 0.5;
      ctx.fillStyle = '#ff3344';
      ctx.shadowColor = '#ff2020';
      ctx.shadowBlur = 12 + chargeRatio * 25;

      ctx.beginPath();
      ctx.arc(cannonX, cannonY, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // レーザー照射中
    if (laser.firing) {
      const length = Math.hypot(W, H) * 1.5;
      const endX = cannonX + laser.directionX * length;
      const endY = cannonY + laser.directionY * length;

      if (magnetarCannonImage.complete &&
          magnetarCannonImage.naturalWidth > 0) {
        ctx.save();
        ctx.translate(cannonX, cannonY);
        ctx.rotate(Math.atan2(laser.directionY, laser.directionX));
        const beamH = 60 / 0.881;
        ctx.drawImage(magnetarCannonImage, 0, -beamH / 2, length, beamH);
        ctx.restore();
      } else {
      ctx.save();
      ctx.lineCap = 'round';

      ctx.strokeStyle = 'rgba(255, 51, 68, 0.5)';
      ctx.lineWidth = 60;
      ctx.shadowColor = 'rgba(255, 32, 32, 0.5)';
      ctx.shadowBlur = 25;
      ctx.beginPath();
      ctx.moveTo(cannonX, cannonY);
      ctx.lineTo(endX, endY);
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 16;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.moveTo(cannonX, cannonY);
      ctx.lineTo(endX, endY);
      ctx.stroke();

      ctx.restore();
      }
    }
  }
  
  // ビーム発射前の赤い予告光
  if (boss && boss.id === 'taint' && bossBeamWarning && !bossBeamWarning.firing) {
    ctx.fillStyle = '#ff2020';
    ctx.beginPath();
    ctx.arc(boss.x, boss.y + 45, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}
     // プレイヤー機体
  drawPlayer();

  // 電磁防壁
  drawShield();

  // 防壁破壊時の粒子
  if (gameSettings.effects) drawShieldParticles();
  
  // ボスHPバー
  if (gameMode === 'boss' && boss) {
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 14px system-ui';
    ctx.textAlign = 'left';
    ctx.fillText(boss.name, 20, 54);
    const barWidth = W - 40;
    const barHeight = 10;
    const ratio = Math.max(0, boss.hp / boss.maxHp);

    ctx.fillStyle = '#333';
    ctx.fillRect(20, 62, barWidth, barHeight);

    ctx.fillStyle = '#4fc5e8';
    ctx.fillRect(20, 62, barWidth * ratio, barHeight);

    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1;
    ctx.strokeRect(20, 62, barWidth, barHeight);
  }
  
  // HUD
ctx.fillStyle = '#ff3333';
ctx.font = 'bold 18px system-ui';
ctx.textAlign = 'left';
ctx.fillText('♥ '.repeat(player.hp), 14, 30);

ctx.fillStyle = '#fff';
ctx.textAlign = 'right';
    ctx.fillText(`TIME ${formatTime(elapsed)}`, W - 62, 28);
  if (gameMode === 'score') {
    ctx.fillText(`SCORE ${score}`, W - 14, 52);
  }
}
  return {
    draw
  };
};
