'use strict';

// ランキング画面（画面構造のみ。オンライン集計はSupabase連携時に実装）
let rankingMode = 'score';
let rankingBoss = null;
let rankingDifficulty = 'EASY';

const rankingList = document.getElementById('rankingList');
const rankingSelfBar =
  document.getElementById('rankingSelfBar');

function rankingBossRecordId(bossId) {
  return bossId === 'singularity' ? 'boss8' :
    bossId === 'void' ? 'boss7' :
    bossId === 'nova' ? 'boss6' :
    bossId === 'prism' ? 'boss5' :
    bossId === 'photon' ? 'boss4' :
    bossId === 'bastion' ? 'boss3' :
    bossId === 'dreadnought' ? 'boss2' :
    'boss1';
}

function renderRanking() {
  const isBoss = rankingMode === 'boss';
  document.getElementById('rankingScoreButton')
    .classList.toggle('selected', !isBoss);
  document.getElementById('rankingBossButton')
    .classList.toggle('selected', isBoss);
  document.getElementById('rankingBossControls')
    .classList.toggle('hidden', !isBoss);
  document.getElementById('rankingDifficultyText')
    .textContent = rankingDifficulty;

  rankingList.innerHTML =
    '<p>オンラインランキングは今後の工程で実装します</p>';

  if (isBoss && rankingBoss) {
    const key = `sky_defender_${rankingBossRecordId(rankingBoss.id)}_records_${rankingDifficulty}`;
    const best = loadBossRecords(key)
      .sort((a, b) => a - b)[0];
    rankingSelfBar.textContent =
      `${currentAccount.name}　自己ベスト：` +
      (best === undefined ? '記録なし' : formatBossTime(best));
  } else {
    rankingSelfBar.textContent =
      `${currentAccount.name}　自己ベスト：${loadLocalBestScore()}`;
  }
}

function renderRankingBossList() {
  const list = document.getElementById('rankingBossList');
  list.innerHTML = '';
  for (const boss of BOSS_DATA) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = boss.name;
    if (rankingBoss === boss) {
      button.classList.add('selected');
    }
    button.addEventListener('click', () => {
      rankingBoss = boss;
      renderRankingBossList();
      renderRanking();
    });
    list.appendChild(button);
  }
}

document.getElementById('rankingScoreButton')
  .addEventListener('click', () => {
    rankingMode = 'score';
    renderRanking();
  });

document.getElementById('rankingBossButton')
  .addEventListener('click', () => {
    rankingMode = 'boss';
    if (!rankingBoss) rankingBoss = BOSS_DATA[0];
    renderRankingBossList();
    renderRanking();
  });

function changeRankingDifficulty(delta) {
  const difficulties = ['EASY', 'NORMAL', 'HARD', 'EXPERT'];
  const index = difficulties.indexOf(rankingDifficulty);
  rankingDifficulty = difficulties[
    (index + delta + difficulties.length) % difficulties.length
  ];
  renderRanking();
}

document.getElementById('rankingDifficultyLeft')
  .addEventListener('click', () => {
    changeRankingDifficulty(-1);
  });
document.getElementById('rankingDifficultyRight')
  .addEventListener('click', () => {
    changeRankingDifficulty(1);
  });

document.getElementById('rankingRefreshButton')
  .addEventListener('click', renderRanking);

document.getElementById('rankingBackButton')
  .addEventListener('click', () => {
    document.getElementById('rankingScreen')
      .classList.add('hidden');
    document.getElementById('modeScreen')
      .classList.remove('hidden');
  });

// モード選択のRANKINGボタンから開く
document.getElementById('rankingButton')
  .addEventListener('click', () => {
    document.getElementById('modeScreen')
      .classList.add('hidden');
    document.getElementById('rankingScreen')
      .classList.remove('hidden');
    renderRanking();
  });
