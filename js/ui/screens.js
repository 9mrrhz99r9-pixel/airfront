'use strict';

document.addEventListener?.('click', e => {
  if (e.target.closest('button')) playSe('click');
});

// 画面遷移・リザルト表示・ボス記録表示
window.createScreensSystem = function (getState, setState) {

  // ボスID → 記録キー用ID（既存キーは変更しない）
  function bossRecordIdFor(bossId) {
    return bossId === 'singularity' ? 'boss8' :
      bossId === 'void' ? 'boss7' :
      bossId === 'nova' ? 'boss6' :
      bossId === 'prism' ? 'boss5' :
      bossId === 'photon' ? 'boss4' :
      bossId === 'bastion' ? 'boss3' :
      bossId === 'dreadnought' ? 'boss2' :
      'boss1';
  }

  const DIFFICULTIES = ['EASY', 'NORMAL', 'HARD', 'EXPERT'];
  function hasClear(bossId, difficulty) {
    const key = `sky_defender_${bossRecordIdFor(bossId)}_records_${difficulty}`;
    return loadBossRecords(key).length > 0;
  }
  function isBossUnlocked(boss) {
    const idx = BOSS_DATA.findIndex(b => b.id === boss.id);
    if (idx <= 0) return true;
    const prev = BOSS_DATA[idx - 1];
    return DIFFICULTIES.some(d => hasClear(prev.id, d));
  }
  function isDifficultyUnlocked(boss, difficulty) {
    const idx = DIFFICULTIES.indexOf(difficulty);
    if (idx <= 0) return true;
    return hasClear(boss.id, DIFFICULTIES[idx - 1]);
  }

  // ゲーム開始（タイトル／リトライ／各モードから）
  function startGame() {
    startBgm(getState().selectedBoss?.id === 'singularity' &&
      getState().gameMode === 'boss' ? 'lastBoss' : 'normal');
    const {
      titleScreen,
      gameOverScreen,
      resize,
      resetGame,
      loop
    } = getState();

    resize();
    resetGame();
    setState({ state: 'playing' });
    document.getElementById('pauseButton')?.classList.remove('hidden');
    titleScreen.classList.add('hidden');
    gameOverScreen.classList.add('hidden');
    setState({ lastTime: performance.now() });
    requestAnimationFrame(loop);
  }

  // 難易度別クリアタイム上位3件
  function renderBossRecords(difficulty) {
    const {
      selectedBoss,
      bossRecordList
    } = getState();

  const bossRecordId = bossRecordIdFor(selectedBoss.id);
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

  // ゲームオーバー／ボスクリア時のリザルト表示
  function endGame(isClear = false) {
    let {
      state,
      gameMode,
      score,
      boss,
      selectedBossDifficulty,
      elapsed,
      bestScore
    } = getState();

    const {
      resultTitle,
      resultEl,
      gameOverScreen,
      saveBestScore,
      saveBossRecord,
      resultModeButton,
      resultBossButton
    } = getState();

  if (state !== 'playing') return;
  setState({ state: 'gameover' });
  document.getElementById('pauseButton')?.classList.add('hidden');
  document.getElementById('pauseMenu')?.classList.add('hidden');
  
  // スキン解放判定：スコアアタックで1ゲームに1機まで
  if (gameMode === 'score') {
    const thresholds = [
      ['highMobility', 10000], ['heavyArmor', 20000],
      ['stealth', 35000], ['heavyArmed', 50000],
      ['saucer', 70000], ['organic', 100000],
      ['special', 140000], ['experimental', 200000]
    ];
    for (const [id, need] of thresholds) {
      if (score >= need && PLAYER_SKINS[id] &&
          !PLAYER_SKINS[id].unlocked) {
        PLAYER_SKINS[id].unlocked = true;
        const list = loadUnlockedSkins();
        if (!list.includes(id)) list.push(id);
        saveUnlockedSkins(list);
        if (id === 'stealth') saveStealthUnlocked();
        break;
      }
    }
  }
  setState({ firing: false });
  
  resultTitle.textContent =
  gameMode === 'boss' && isClear
    ? 'BOSS CLEAR!'
    : 'GAME OVER';
  stopBgm();
  playSe(gameMode === 'boss' && isClear ? 'clear' : 'defeat');
    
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
  const bossRecordId = bossRecordIdFor(boss.id);
const recordKey = `sky_defender_${bossRecordId}_records_${selectedBossDifficulty}`;
  const previousBest = loadBossRecords(recordKey)
    .sort((a, b) => a - b)[0];
  const isNewRecord =
    previousBest === undefined || elapsed < previousBest;
  const topRecords = saveBossRecords(recordKey, elapsed);
      saveBossRecord(boss.id, selectedBossDifficulty, elapsed);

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
          <img src="${attachment.image}" alt="${attachment.name}"
            class="attachment-drop-image">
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
    討伐タイム：${formatBossTime(elapsed)}${isNewRecord ? ' <img src="./assets/ui/new_record.PNG" alt="NEW RECORD" class="newRecordImage">' : ''}<br>
    最速討伐タイム：${formatBossTime(topRecords[0])}
    ${dropHtml}
  `;
} else if (gameMode === 'boss') {
  // ボス敗北時
  resultEl.innerHTML = `
    <strong>${boss.name}</strong><br>
    難易度：${selectedBossDifficulty}<br>
    生存時間：${formatBossTime(elapsed)}
  `;
} else {
  const isNewBest = score > bestScore;

 if (isNewBest) {
    bestScore = score;
    saveLocalBestScore(bestScore);
    saveBestScore(score);
}

  resultEl.innerHTML = `スコア：<strong>${score}</strong><br>経過時間：${formatBossTime(elapsed)}<br>自己ベスト：<strong>${bestScore}</strong>${isNewBest ? '<br><img src="./assets/ui/new_record.PNG" alt="NEW RECORD" class="newRecordImage">' : ''}`;
}
  setState({ bestScore });
  resultModeButton.classList.toggle('hidden', gameMode === 'boss');
  resultBossButton.classList.toggle('hidden', gameMode !== 'boss');
  gameOverScreen.classList.remove('hidden');
  }

  // 画面遷移ボタンの登録
  function setupScreenListeners() {
    const {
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
      titleScreen,
      modeScreen,
      bossSelectScreen,
      gameOverScreen,
      bossList,
      bossInfoName,
      bossInfoText,
      bossInfoImage,
      bossDifficultyLeft,
      bossDifficultyRight,
      bossDifficultyText
    } = getState();

    // START → モード選択画面
    startButton.addEventListener('click', () => {
      titleScreen.classList.add('hidden');
      modeScreen.classList.remove('hidden');
    });

    // SCORE ATTACK選択
    scoreButton.addEventListener('click', () => {
      setState({ gameMode: 'score' });
      modeScreen.classList.add('hidden');
      startGame();
    });

    // ボス画像（表示用。戦闘用画像とは別にパスだけ参照）
    const BOSS_INFO_IMAGES = {
      taint: './assets/boss/boss1.PNG',
      dreadnought: './assets/boss/boss2.PNG',
      bastion: './assets/boss/boss3.PNG',
      photon: './assets/boss/photon_single.PNG',
      prism: './assets/boss/prism.PNG',
      nova: './assets/boss/nova.PNG',
      void: './assets/boss/void.PNG',
      singularity: './assets/boss/singularity_shell.PNG'
    };

    // 選択中ボスの情報を上部・説明パネルへ反映
    function showBossInfo(boss, difficulty) {
      bossInfoName.textContent = boss.name;
      bossInfoText.textContent = 'ドロップアタッチメント';
      const dropList = document.getElementById('bossDropList');
      dropList.innerHTML = '';
      for (const dropId of BOSS_ATTACHMENT_DROPS[boss.id] || []) {
        const item = ATTACHMENT_DATA.find(a => a.id === dropId);
        if (!item) continue;
        const div = document.createElement('div');
        div.className = 'bossDropItem';
        const img = document.createElement('img');
        img.src = './' + item.image;
        img.alt = item.name;
        const label = document.createElement('span');
        label.textContent = item.name;
        div.appendChild(img);
        div.appendChild(label);
        dropList.appendChild(div);
      }
      const layer = document.getElementById('bossInfoLayer');
      const area = document.getElementById('bossImageArea');
      layer.className = 'hidden';
      layer.removeAttribute('src');
      bossInfoImage.className = '';
      area.classList.toggle('topAlign', boss.id === 'dreadnought');
      if (boss.id === 'void') {
        bossInfoImage.src = BOSS_INFO_IMAGES.void;
        layer.src = './assets/boss/void_eye.PNG';
        layer.className = 'voidEye';
      } else if (boss.id === 'singularity') {
        bossInfoImage.src = './assets/boss/singularity_light_orb.PNG';
        bossInfoImage.className = 'lightOrb';
        layer.src = './assets/boss/singularity_shadow_orb.PNG';
        layer.className = 'shadowOrb';
      } else {
        bossInfoImage.src = BOSS_INFO_IMAGES[boss.id] || '';
      }
      bossInfoImage.alt = boss.name;
      const diffUnlocked = isDifficultyUnlocked(boss, difficulty);
      bossDifficultyText.textContent = diffUnlocked
        ? difficulty : difficulty + '（未解放）';
      bossStartButton.disabled = !diffUnlocked;
      renderBossRecords(difficulty);
    }

    // ボス選択画面を開く（選択状態を保持）
    function openBossSelect() {
      renderBossList({
        bossList,
        bossData: BOSS_DATA,
        getSelectedBoss: () => getState().selectedBoss,
        isUnlocked: isBossUnlocked,
        onSelectBoss: boss => {
          const difficulty = boss.difficulties[0];
          setState({
            selectedBoss: boss,
            selectedBossDifficulty: difficulty
          });
          showBossInfo(boss, difficulty);
        }
      });
      bossSelectScreen.classList.remove('hidden');

      const { selectedBoss, selectedBossDifficulty } = getState();
      if (selectedBoss) {
        showBossInfo(
          selectedBoss,
          selectedBossDifficulty || selectedBoss.difficulties[0]
        );
      } else {
        bossInfoName.textContent = '未選択';
        bossInfoText.textContent = 'ボスを選択してください。';
        document.getElementById('bossDropList').innerHTML = '';
        bossInfoImage.removeAttribute('src');
        bossInfoImage.alt = '';
        bossDifficultyText.textContent = '未選択';
        bossStartButton.disabled = true;
      }
    }

    // 難易度切替（左右矢印）
    function changeBossDifficulty(delta) {
      const { selectedBoss, selectedBossDifficulty } = getState();
      if (!selectedBoss) return;
      const difficulties = selectedBoss.difficulties;
      const index = difficulties.indexOf(selectedBossDifficulty);
      const next = difficulties[
        ((index < 0 ? 0 : index) + delta + difficulties.length) %
          difficulties.length
      ];
      setState({ selectedBossDifficulty: next });
      showBossInfo(selectedBoss, next);
    }
    bossDifficultyLeft.addEventListener('click', () => {
      changeBossDifficulty(-1);
    });
    bossDifficultyRight.addEventListener('click', () => {
      changeBossDifficulty(1);
    });

    // BOSS BATTLE選択
    bossButton.addEventListener('click', () => {
      modeScreen.classList.add('hidden');
      openBossSelect();
    });

    // BATTLE START
    bossStartButton.addEventListener('click', () => {
      setState({ gameMode: 'boss' });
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

    // タイトルへ戻る
    titleButton.addEventListener('click', () => {
      setState({ state: 'title' });
      gameOverScreen.classList.add('hidden');
      titleScreen.classList.remove('hidden');
    });

    // モード選択からタイトルへ戻る
    modeBackButton.addEventListener('click', () => {
      modeScreen.classList.add('hidden');
      titleScreen.classList.remove('hidden');
    });

    // リザルトからモード選択へ戻る
    resultModeButton.addEventListener('click', () => {
      setState({ state: 'title' });
      gameOverScreen.classList.add('hidden');
      modeScreen.classList.remove('hidden');
    });

    // リザルトからボス選択へ戻る
    resultBossButton.addEventListener('click', () => {
      setState({ state: 'title' });
      gameOverScreen.classList.add('hidden');
      openBossSelect();
    });
  }

  return {
    startGame,
    renderBossRecords,
    endGame,
    setupScreenListeners
  };
};
