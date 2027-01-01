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

  rankingList.innerHTML = '<p>読み込み中…</p>';
  loadOnlineRanking(isBoss);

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


function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;',
    '"': '&quot;', "'": '&#39;'
  }[c]));
}

async function loadOnlineRanking(isBoss) {
  const mode = rankingMode;
  const boss = rankingBoss;
  const difficulty = rankingDifficulty;
  try {
    const client = window.supabaseClient;
    if (!client) throw new Error('no client');
    let query = isBoss
      ? client.from('boss_records')
          .select('user_id, best_time')
          .eq('boss_id', boss.id)
          .eq('difficulty', difficulty)
          .order('best_time', { ascending: true })
      : client.from('score_records')
          .select('user_id, score')
          .order('score', { ascending: false });
    const { data, error } = await query.limit(100);
    if (error) throw error;
    if (mode !== rankingMode || boss !== rankingBoss ||
        difficulty !== rankingDifficulty) return;
    if (!data || data.length === 0) {
      rankingList.innerHTML = '<p>記録がありません</p>';
      return;
    }
    const ids = [...new Set(data.map(r => r.user_id))];
    const { data: profiles } = await client
      .from('profiles').select('id, username').in('id', ids);
    const names = {};
    for (const p of profiles || []) names[p.id] = p.username;
    rankingList.innerHTML = data.map((r, i) => {
      const medal = i < 3
        ? `<img src="./assets/ui/medal_${i + 1}.PNG" ` +
          `alt="" style="width:24px;vertical-align:middle"> `
        : '';
      const value = isBoss
        ? formatBossTime(r.best_time) : r.score;
      return `<p>${medal}${i + 1}位 ` +
        `${escapeHtml(names[r.user_id] || '名無し')}　${value}</p>`;
    }).join('');
    // 自分の順位（100位圏外でも表示）
    const { data: auth } = await client.auth.getUser();
    if (auth?.user) {
      const mine = data.findIndex(r => r.user_id === auth.user.id);
      if (mine >= 0) {
        rankingSelfBar.textContent =
          `${mine + 1}位　${currentAccount.name}`;
      } else {
        const own = isBoss
          ? await client.from('boss_records')
              .select('best_time')
              .eq('user_id', auth.user.id)
              .eq('boss_id', boss.id)
              .eq('difficulty', difficulty).maybeSingle()
          : await client.from('score_records')
              .select('score')
              .eq('user_id', auth.user.id).maybeSingle();
        if (own.data) {
          const v = isBoss ? own.data.best_time : own.data.score;
          const countQuery = isBoss
            ? client.from('boss_records')
                .select('*', { count: 'exact', head: true })
                .eq('boss_id', boss.id)
                .eq('difficulty', difficulty)
                .lt('best_time', v)
            : client.from('score_records')
                .select('*', { count: 'exact', head: true })
                .gt('score', v);
          const { count } = await countQuery;
          rankingSelfBar.textContent =
            `${(count ?? 0) + 1}位　${currentAccount.name}　` +
            (isBoss ? formatBossTime(v) : v);
        }
      }
    }
  } catch (e) {
    rankingList.innerHTML =
      '<p>ランキングを取得できませんでした</p>';
  }
}
