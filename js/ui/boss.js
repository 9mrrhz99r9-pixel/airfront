'use strict';

// ボス一覧生成（難易度切替は画面上部のコントロールで行う）
function renderBossList(options) {
  const {
    bossList,
    bossData,
    getSelectedBoss,
    onSelectBoss
  } = options;

  bossList.innerHTML = '';

  for (const boss of bossData) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = boss.name;

    if (getSelectedBoss() === boss) {
      button.classList.add('selected');
    }

    button.addEventListener('click', () => {
      bossList.querySelectorAll('button')
        .forEach(b => b.classList.remove('selected'));
      button.classList.add('selected');
      onSelectBoss(boss);
    });

    bossList.appendChild(button);
  }
}
