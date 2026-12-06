
'use strict';

// ボス一覧生成
function renderBossList(options) {
  const {
    bossList,
    bossInfoName,
    bossInfoText,
    bossStartButton,
    bossData,
    getSelectedBoss,
    setSelectedBoss,
    setSelectedBossDifficulty,
    renderBossRecords
  } = options;

  bossList.querySelectorAll('button, .bossDifficultyControl')
    .forEach(element => element.remove());

  for (const boss of bossData) {
    const row = document.createElement('div');
    row.className = 'bossDifficultyControl';

    const button = document.createElement('button');
    button.textContent = boss.name;

    const difficultyArea = document.createElement('div');
    difficultyArea.className = 'difficultyArea';

    const leftButton = document.createElement('button');
    leftButton.textContent = '◀';

    const difficultyText = document.createElement('span');
    difficultyText.textContent = '未選択';

    const rightButton = document.createElement('button');
    rightButton.textContent = '▶';

    let difficultyIndex = 0;

    function updateDifficulty() {
      const difficulty = boss.difficulties[difficultyIndex];

      difficultyText.textContent = difficulty;
      setSelectedBossDifficulty(difficulty);
      renderBossRecords(difficulty);
    }

    button.addEventListener('click', () => {
      setSelectedBoss(boss);

      bossInfoName.textContent = boss.name;
      bossInfoText.textContent = boss.description;

      setSelectedBossDifficulty(null);
      difficultyIndex = 0;

      updateDifficulty();
      bossStartButton.disabled = false;

      bossList.querySelectorAll('button')
        .forEach(b => b.classList.remove('selected'));

      button.classList.add('selected');
    });

    leftButton.addEventListener('click', () => {
      if (getSelectedBoss() !== boss) return;

      difficultyIndex =
        (difficultyIndex - 1 + boss.difficulties.length) %
        boss.difficulties.length;

      updateDifficulty();
    });

    rightButton.addEventListener('click', () => {
      if (getSelectedBoss() !== boss) return;

      difficultyIndex =
        (difficultyIndex + 1) % boss.difficulties.length;

      updateDifficulty();
    });

    difficultyArea.appendChild(leftButton);
    difficultyArea.appendChild(difficultyText);
    difficultyArea.appendChild(rightButton);

    row.appendChild(button);
    row.appendChild(difficultyArea);

    bossList.appendChild(row);
  }
}
