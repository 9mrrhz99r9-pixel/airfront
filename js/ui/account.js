
'use strict';

// =========================
// アカウント管理
// =========================

const ACCOUNT_SAVE_KEY = 'sky_defender_account_v1';

function loadAccount() {
  try {
    const saved = JSON.parse(
      localStorage.getItem(ACCOUNT_SAVE_KEY)
    );

    if (saved && typeof saved.name === 'string' && saved.name) {
      return { type: 'guest', name: saved.name };
    }
  } catch (error) {
    console.warn('アカウント情報の読み込みに失敗', error);
  }

  return { type: 'guest', name: 'GUEST' };
}

let currentAccount = loadAccount();
let currentUserEmail = '';

function saveAccount() {
  localStorage.setItem(
    ACCOUNT_SAVE_KEY,
    JSON.stringify({
      type: currentAccount.type,
      name: currentAccount.name
    })
  );
}

function showOnlyScreen(id) {
  for (const screenId of [
    'accountSelectScreen',
    'loginScreen',
    'registerScreen',
    'accountScreen',
    'titleScreen',
    'modeScreen',
    'rankingScreen'
  ]) {
    document.getElementById(screenId)
      .classList.toggle('hidden', screenId !== id);
  }
}

function renderTitleUser() {
  document.getElementById('titleUserName').textContent =
    currentAccount.name;
}

function renderAccountScreen() {
  const isGuest = currentAccount.type === 'guest';

  document.getElementById('accountNameText').textContent =
    currentAccount.name;

  document.getElementById('accountTypeText').textContent =
    isGuest ? 'ゲスト' : '登録済み';

  document.getElementById('accountRenameInput').value =
    currentAccount.name;

  document.getElementById('accountEmailText').textContent =
    currentUserEmail;

  document.getElementById('accountMigrateButton')
    .classList.toggle('hidden', !isGuest);
  document.getElementById('accountSwitchLoginButton')
    .classList.toggle('hidden', !isGuest);

  for (const id of [
    'accountEmailRow',
    'accountEmailChangeButton',
    'accountPasswordChangeButton',
    'accountLogoutButton',
    'accountDeleteButton'
  ]) {
    document.getElementById(id)
      .classList.toggle('hidden', isGuest);
  }

  document.getElementById('accountNotice').textContent = '';
}

function showNotice(id, message) {
  document.getElementById(id).textContent = message;
}

// =========================
// Supabase認証
// =========================

async function saveOnlineProfile(user, username) {
  const name =
    username ||
    user.user_metadata?.username ||
    'PILOT';

  const { error } = await window.supabaseClient
    .from('profiles')
    .upsert({
      id: user.id,
      username: name
    });

  if (error) throw error;

  currentAccount = {
    type: 'online',
    name
  };

  currentUserEmail = user.email || '';
  saveAccount();
  renderTitleUser();
}

async function restoreLoginSession() {
  try {
    const { data, error } =
      await window.supabaseClient.auth.getSession();

    if (error) throw error;

    if (data.session?.user) {
      await saveOnlineProfile(data.session.user);
      await syncPlayerDataOnLogin(data.session.user);
      showOnlyScreen('titleScreen');
    }
  } catch (error) {
    console.error('ログイン状態の復元に失敗:', error);
  }
}

// =========================
// ゲスト開始
// =========================

document.getElementById('guestStartButton')
  .addEventListener('click', () => {
    currentAccount = loadAccount();
    currentAccount.type = 'guest';
    clearPlayerDataSyncUser();
    currentUserEmail = '';
    saveAccount();
    renderTitleUser();
    showOnlyScreen('titleScreen');
  });

// =========================
// 画面移動
// =========================

let loginReturnScreen = 'accountSelectScreen';
document.getElementById('loginOpenButton')
  .addEventListener('click', () => {
    loginReturnScreen = 'accountSelectScreen';
    showOnlyScreen('loginScreen');
  });
document.getElementById('accountSwitchLoginButton')
  .addEventListener('click', () => {
    loginReturnScreen = 'accountScreen';
    showOnlyScreen('loginScreen');
  });

document.getElementById('registerOpenButton')
  .addEventListener('click', () => {
    showOnlyScreen('registerScreen');
  });

document.getElementById('loginBackButton')
  .addEventListener('click', () => {
    document.getElementById('loginPasswordInput').value = '';
    if (loginReturnScreen === 'accountScreen') {
      renderAccountScreen();
    }
    showOnlyScreen(loginReturnScreen);
  });

document.getElementById('registerBackButton')
  .addEventListener('click', () => {
    document.getElementById('registerPasswordInput').value = '';
    document.getElementById('registerPasswordConfirmInput').value = '';
    showOnlyScreen('accountSelectScreen');
  });

// =========================
// ログイン
// =========================

document.getElementById('loginSubmitButton')
  .addEventListener('click', async () => {
    const email =
      document.getElementById('loginEmailInput').value.trim();

    const password =
      document.getElementById('loginPasswordInput').value;

    const button =
      document.getElementById('loginSubmitButton');

    if (!email || !password) {
      showNotice('loginNotice', 'メールアドレスとパスワードを入力してください');
      return;
    }

    button.disabled = true;
    showNotice('loginNotice', 'ログイン中...');

    try {
      const { data, error } =
        await window.supabaseClient.auth.signInWithPassword({
          email,
          password
        });

      if (error) throw error;

      await saveOnlineProfile(data.user);
      await syncPlayerDataOnLogin(data.user);

      document.getElementById('loginPasswordInput').value = '';
      showOnlyScreen('titleScreen');

    } catch (error) {
  console.error('ログインエラー:', error);

  showNotice(
    'loginNotice',
    'ログインエラー: ' + (error.message || '原因不明')
  );
} finally {
      button.disabled = false;
    }
  });

// =========================
// 新規登録
// =========================

document.getElementById('registerSubmitButton')
  .addEventListener('click', async () => {
    const name =
      document.getElementById('registerNameInput').value.trim();

    const email =
      document.getElementById('registerEmailInput').value.trim();

    const password =
      document.getElementById('registerPasswordInput').value;

    const confirm =
      document.getElementById('registerPasswordConfirmInput').value;

    const button =
      document.getElementById('registerSubmitButton');

    if (!name || !email || !password || !confirm) {
      showNotice('registerNotice', 'すべての項目を入力してください');
      return;
    }

    if (password !== confirm) {
      showNotice('registerNotice', 'パスワードが一致しません');
      return;
    }

    button.disabled = true;
    showNotice('registerNotice', '登録中...');

    try {
      const { data, error } =
  await window.supabaseClient.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo:
        'https://9mrrhz99r9-pixel.github.io/airfront/',
      data: {
        username: name
      }
    }
  });

      if (error) throw error;

      if (data.session && data.user) {
        await saveOnlineProfile(data.user, name);
        await syncPlayerDataOnLogin(data.user);
        showOnlyScreen('titleScreen');
      } else {
        showNotice(
          'registerNotice',
          '登録を受け付けました。確認メールを確認してからログインしてください。'
        );
      }

      document.getElementById('registerPasswordInput').value = '';
      document.getElementById('registerPasswordConfirmInput').value = '';

    } catch (error) {
  console.error('登録エラー:', error);

  showNotice(
    'registerNotice',
    '登録エラー: ' + (error.message || '原因不明')
  );
} finally {
      button.disabled = false;
    }
  });

// =========================
// パスワード再設定メール
// =========================

document.getElementById('passwordResetButton')
  .addEventListener('click', async () => {
    const email =
      document.getElementById('loginEmailInput').value.trim();

    if (!email) {
      showNotice('loginNotice', '先にメールアドレスを入力してください');
      return;
    }

    try {
      const { error } =
        await window.supabaseClient.auth.resetPasswordForEmail(
          email,
          {
            redirectTo: window.location.origin + window.location.pathname
          }
        );

      if (error) throw error;

      showNotice(
        'loginNotice',
        'パスワード再設定の案内を送信しました。メールを確認してください。'
      );

    } catch (error) {
      console.error('再設定メール送信エラー:', error);
      showNotice('loginNotice', 'メールを送信できませんでした');
    }
  });

// =========================
// アカウント画面
// =========================

document.getElementById('accountButton')
  .addEventListener('click', () => {
    renderAccountScreen();
    showOnlyScreen('accountScreen');
  });

document.getElementById('accountBackButton')
  .addEventListener('click', () => {
    renderTitleUser();
    showOnlyScreen('titleScreen');
  });

// 名前変更
document.getElementById('accountRenameButton')
  .addEventListener('click', async () => {
    const name = document
      .getElementById('accountRenameInput').value.trim();

    if (!name) return;

    try {
      if (currentAccount.type === 'online') {
        const { data } =
          await window.supabaseClient.auth.getUser();

        if (!data.user) throw new Error('ログイン状態が確認できません');

        await saveOnlineProfile(data.user, name);
      } else {
        currentAccount.name = name;
        saveAccount();
      }

      renderAccountScreen();
      document.getElementById('accountNotice').textContent =
        '名前を変更しました';

    } catch (error) {
      console.error('名前変更エラー:', error);
      showNotice('accountNotice', '名前を変更できませんでした');
    }
  });

// ログアウト
document.getElementById('accountLogoutButton')
  .addEventListener('click', async () => {
    try {
      const { error } =
        await window.supabaseClient.auth.signOut();

      if (error) throw error;

      clearPlayerDataSyncUser();

      currentAccount = {
        type: 'guest',
        name: 'GUEST'
      };

      currentUserEmail = '';
      saveAccount();
      renderTitleUser();
      showOnlyScreen('accountSelectScreen');

    } catch (error) {
      console.error('ログアウトエラー:', error);
      showNotice('accountNotice', 'ログアウトできませんでした');
    }
  });

// 未実装機能
for (const id of [
  'accountMigrateButton',
  'accountEmailChangeButton',
  'accountPasswordChangeButton'
]) {
  document.getElementById(id)
    .addEventListener('click', () => {
      showNotice(
        'accountNotice',
        'この機能は次の工程で実装します'
      );
    });
}

// =========================
// 起動時処理
// =========================

renderTitleUser();
restoreLoginSession();




// アカウント削除
let accountDeleting = false;
document.getElementById('accountDeleteButton')
  .addEventListener('click', () => {
    document.getElementById('accountDeleteArea')
      .classList.remove('hidden');
  });
document.getElementById('accountDeleteConfirmButton')
  .addEventListener('click', async () => {
    if (accountDeleting) return;
    const input =
      document.getElementById('accountDeletePasswordInput');
    const button =
      document.getElementById('accountDeleteConfirmButton');
    accountDeleting = true;
    button.disabled = true;
    try {
      const { error: authError } =
        await window.supabaseClient.auth.signInWithPassword({
          email: currentUserEmail,
          password: input.value
        });
      if (authError) throw authError;
      if (!confirm(
        'アカウントと、プロフィール・プレイヤーデータ・' +
        'スコア記録・ボス記録をすべて削除します。' +
        'この操作は取り消せません。削除しますか？')) return;
      const { data, error } =
        await window.supabaseClient.functions
          .invoke('delete-account');
      if (error || data?.error) {
        throw error || new Error(data.error);
      }
      const { error: signOutError } =
        await window.supabaseClient.auth
          .signOut({ scope: 'local' });
      if (signOutError) throw signOutError;
      clearPlayerDataSyncUser();
      currentAccount = { type: 'guest', name: 'GUEST' };
      currentUserEmail = '';
      saveAccount();
      renderTitleUser();
      showOnlyScreen('accountSelectScreen');
    } catch (error) {
      let detail = error?.message || '';
      try {
        const res = error?.context;
        if (res && typeof res.text === 'function') {
          detail = `HTTP ${res.status}: ${await res.text()}`;
        }
      } catch (e) { /* 本文取得失敗は無視 */ }
      console.error('アカウント削除エラー:', detail, error);
      showNotice('accountNotice',
        'アカウントを削除できませんでした' +
        (detail ? `（${detail}）` : ''));
    } finally {
      input.value = '';
      button.disabled = false;
      accountDeleting = false;
    }
  });
