'use strict';

// アカウント画面（UI仮実装。実際の認証はSupabase連携時に実装）
// パスワードは保存しない。ゲスト名だけをローカルに保持する。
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
    // 壊れた保存データは初期値に戻す
  }
  return { type: 'guest', name: 'GUEST' };
}

let currentAccount = loadAccount();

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
  document.getElementById('titleConnection').textContent =
    currentAccount.type === 'guest' ? 'GUEST' : 'ONLINE';
}

function renderAccountScreen() {
  const isGuest = currentAccount.type === 'guest';
  document.getElementById('accountNameText').textContent =
    currentAccount.name;
  document.getElementById('accountTypeText').textContent =
    isGuest ? 'ゲスト' : '登録済み';
  document.getElementById('accountRenameInput').value =
    currentAccount.name;
  document.getElementById('accountMigrateButton')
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

const AUTH_STUB_NOTICE =
  '認証機能は今後の工程で実装します';

document.getElementById('guestStartButton')
  .addEventListener('click', () => {
    saveAccount();
    renderTitleUser();
    showOnlyScreen('titleScreen');
  });

document.getElementById('loginOpenButton')
  .addEventListener('click', () => {
    showOnlyScreen('loginScreen');
  });

document.getElementById('registerOpenButton')
  .addEventListener('click', () => {
    showOnlyScreen('registerScreen');
  });

document.getElementById('loginBackButton')
  .addEventListener('click', () => {
    document.getElementById('loginPasswordInput').value = '';
    showOnlyScreen('accountSelectScreen');
  });

document.getElementById('registerBackButton')
  .addEventListener('click', () => {
    document.getElementById('registerPasswordInput').value = '';
    document.getElementById('registerPasswordConfirmInput')
      .value = '';
    showOnlyScreen('accountSelectScreen');
  });

document.getElementById('loginSubmitButton')
  .addEventListener('click', () => {
    document.getElementById('loginPasswordInput').value = '';
    document.getElementById('loginNotice').textContent =
      AUTH_STUB_NOTICE;
  });

document.getElementById('passwordResetButton')
  .addEventListener('click', () => {
    document.getElementById('loginNotice').textContent =
      AUTH_STUB_NOTICE;
  });

document.getElementById('registerSubmitButton')
  .addEventListener('click', () => {
    const password =
      document.getElementById('registerPasswordInput');
    const confirm =
      document.getElementById('registerPasswordConfirmInput');
    const notice =
      document.getElementById('registerNotice');
    if (password.value !== confirm.value) {
      notice.textContent = 'パスワードが一致しません';
    } else {
      notice.textContent = AUTH_STUB_NOTICE;
    }
    password.value = '';
    confirm.value = '';
  });

// タイトルのACCOUNTボタンからアカウント管理へ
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

document.getElementById('accountRenameButton')
  .addEventListener('click', () => {
    const name = document
      .getElementById('accountRenameInput').value.trim();
    if (!name) return;
    currentAccount.name = name;
    saveAccount();
    renderAccountScreen();
    document.getElementById('accountNotice').textContent =
      '名前を変更しました';
  });

for (const id of [
  'accountMigrateButton',
  'accountEmailChangeButton',
  'accountPasswordChangeButton',
  'accountLogoutButton',
  'accountDeleteButton'
]) {
  document.getElementById(id)
    .addEventListener('click', () => {
      document.getElementById('accountNotice').textContent =
        AUTH_STUB_NOTICE;
    });
}

renderTitleUser();
