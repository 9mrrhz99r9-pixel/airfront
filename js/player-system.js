
'use strict';

// プレイヤーの移動・射撃・プレイヤー弾管理
window.createPlayerSystem = function (getState, setState) {

  // プレイヤーの移動と射撃
  function updatePlayer(dt) {
    const {
      player,
      playerBullets,
      moveDeltaX,
      firing,
      fireTimer,
      W,
      CONFIG,
      battleAttachment,
      attachmentSystem
    } = getState();

    // プレイヤー左右移動
    player.x += moveDeltaX;

    player.x = Math.max(
      player.w / 2,
      Math.min(W - player.w / 2, player.x)
    );

    // 発射タイマー
    let nextFireTimer = fireTimer - dt;

    // 発砲
    if (firing && nextFireTimer <= 0) {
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

      playSe('shoot');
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

        // ミサイルランチャーの発射判定（通常弾1発ごと）
        if (attachmentSystem) {
          attachmentSystem.rollMissile(player, playerBullets);
        }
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

      nextFireTimer = fireInterval;
    }

    setState({
      moveDeltaX: 0,
      fireTimer: nextFireTimer,
      playerBullets
    });
  }

  // プレイヤー弾の移動
  function updateBullets(dt) {
    const {
      playerBullets,
      CONFIG,
      battleAttachment,
      W
    } = getState();

    let bulletSpeed = CONFIG.playerBulletSpeed;

    // 弾体加速モジュールの効果
    if (battleAttachment?.id === 'bullet_accelerator') {
      const speedMultiplier = {
        common: 1.10,
        rare: 1.20,
        epic: 1.30,
        legendary: 1.50
      };

      bulletSpeed *=
        speedMultiplier[battleAttachment.rarity] ?? 1;
    }

    // 弾の移動
    for (const b of playerBullets) {
      const speed = b.speed ?? bulletSpeed;
      b.x += (b.vx ?? 0) * speed * dt;
      b.y += (b.vy ?? -1) * speed * dt;
    }

    // 画面外に出た弾を削除
    const updatedBullets = playerBullets.filter(
      b =>
        b.y > -20 &&
        b.x > -20 &&
        b.x < W + 20
    );

    setState({
      playerBullets: updatedBullets
    });
  }

  return {
    updatePlayer,
    updateBullets
  };
};
