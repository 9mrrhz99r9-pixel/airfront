'use strict';

// ボス記録の読み込み
function loadBossRecords(recordKey) {
  try {
    const records = JSON.parse(
      localStorage.getItem(recordKey) || '[]'
    );

    if (!Array.isArray(records)) {
      return [];
    }

    return records.filter(
      time => Number.isFinite(time) && time >= 0
    );

  } catch (error) {
    console.warn('ボス記録の読み込みに失敗', error);
    return [];
  }
}

// ボス記録の保存
function saveBossRecords(recordKey, elapsed) {
  const records = loadBossRecords(recordKey);

  records.push(elapsed);
  records.sort((a, b) => a - b);

  const topRecords = records.slice(0, 3);

  try {
    localStorage.setItem(
      recordKey,
      JSON.stringify(topRecords)
    );
  } catch (error) {
    console.warn('ボス記録の保存に失敗', error);
  }

  return topRecords;
}

// 自己ベストの読み込み
function loadLocalBestScore() {
  return Number(
    localStorage.getItem('sky_defender_best') || 0
  );
}

// 自己ベストの保存
function saveLocalBestScore(newScore) {
  localStorage.setItem(
    'sky_defender_best',
    String(newScore)
  );
}

// ステルス機の解放状態を読み込む
function loadStealthUnlocked() {
  return localStorage.getItem(
    'sky_defender_stealth_unlocked'
  ) === 'true';
}

// ステルス機の解放状態を保存する
function saveStealthUnlocked() {
  localStorage.setItem(
    'sky_defender_stealth_unlocked',
    'true'
  );
}

// スキン解放状態（ID配列）
function loadUnlockedSkins() {
  try {
    const raw = localStorage.getItem('sky_defender_skins_v1');
    const list = raw ? JSON.parse(raw) : [];
    if (loadStealthUnlocked() && !list.includes('stealth')) {
      list.push('stealth');
    }
    return list;
  } catch (e) { return []; }
}
function saveUnlockedSkins(list) {
  localStorage.setItem(
    'sky_defender_skins_v1', JSON.stringify(list));
  schedulePlayerDataSync();
}

// =========================
// アタッチメント所持・装備データ
// =========================
const ATTACHMENT_SAVE_KEY = 'sky_defender_attachments_v1';

// 所持数：アタッチメントID → レアリティ → 個数
let attachmentInventory = {};

// 装備中：未装備ならnull
let equippedAttachment = null;

// 保存データの読み込み
function loadAttachmentData() {
  try {
    const saved = JSON.parse(
      localStorage.getItem(ATTACHMENT_SAVE_KEY)
    );

    attachmentInventory =
      saved?.inventory &&
      typeof saved.inventory === 'object' &&
      !Array.isArray(saved.inventory)
        ? saved.inventory
        : {};

    equippedAttachment = saved?.equipped ?? null;
  } catch (error) {
    attachmentInventory = {};
    equippedAttachment = null;
  }
}

// 保存データの書き込み
function saveAttachmentData() {
  localStorage.setItem(
    ATTACHMENT_SAVE_KEY,
    JSON.stringify({
      inventory: attachmentInventory,
      equipped: equippedAttachment
    })
  );
  schedulePlayerDataSync();
}

// =========================
// スキン・アタッチメント オンライン同期
// =========================
let playerDataUserId = null;
let playerDataApplying = false;
let playerDataSyncQueue = Promise.resolve();
let playerDataGeneration = 0;
const GUEST_BACKUP_KEY = 'sky_defender_guest_backup_v1';

function backupGuestData() {
  if (localStorage.getItem(GUEST_BACKUP_KEY)) return;
  localStorage.setItem(GUEST_BACKUP_KEY, JSON.stringify({
    skins: loadUnlockedSkins(),
    stealthUnlocked: loadStealthUnlocked(),
    inventory: attachmentInventory,
    equipped: equippedAttachment,
    history: loadAttachmentHistory()
  }));
}

function restoreGuestData() {
  const raw = localStorage.getItem(GUEST_BACKUP_KEY);
  if (!raw) return;
  try {
    const guest = JSON.parse(raw);
    const skins = Array.isArray(guest.skins) ? guest.skins : [];
    localStorage.setItem(
      'sky_defender_skins_v1', JSON.stringify(skins));
    // スキン配列を基準に専用キーを一致させる
    if (skins.includes('stealth')) {
      saveStealthUnlocked();
    } else {
      localStorage.removeItem('sky_defender_stealth_unlocked');
    }
    if (typeof PLAYER_SKINS !== 'undefined') {
      for (const [id, skin] of Object.entries(PLAYER_SKINS)) {
        skin.unlocked = id === 'default' || skins.includes(id);
      }
    }
    attachmentInventory = guest.inventory || {};
    equippedAttachment = guest.equipped ?? null;
    try {
      localStorage.setItem(ATTACHMENT_HISTORY_KEY,
        JSON.stringify(Array.isArray(guest.history)
          ? guest.history.slice(-ATTACHMENT_HISTORY_MAX) : []));
    } catch (e) { /* 履歴復元失敗は無視 */ }
    localStorage.setItem(ATTACHMENT_SAVE_KEY, JSON.stringify({
      inventory: attachmentInventory,
      equipped: equippedAttachment
    }));
  } catch (e) { /* 破損時は現状維持 */ }
  localStorage.removeItem(GUEST_BACKUP_KEY);
}

function currentPlayerData() {
  return {
    unlocked_skins: loadUnlockedSkins(),
    attachments: {
      inventory: attachmentInventory,
      equipped: equippedAttachment,
      history: loadAttachmentHistory()
    }
  };
}

function schedulePlayerDataSync() {
  if (!playerDataUserId || playerDataApplying) return;
  const userId = playerDataUserId;
  const generation = playerDataGeneration;
  const snapshot = JSON.parse(JSON.stringify(currentPlayerData()));
  playerDataSyncQueue = playerDataSyncQueue.then(async () => {
    // ログアウト・ユーザー切替後は古い保存を実行しない
    if (generation !== playerDataGeneration ||
        userId !== playerDataUserId) return;
    const { error } = await window.supabaseClient
      .from('player_data')
      .upsert({
        user_id: userId,
        unlocked_skins: snapshot.unlocked_skins,
        attachments: snapshot.attachments,
        updated_at: new Date().toISOString()
      }, { onConflict: 'user_id' });
    if (error) console.error('player_data保存エラー:', error);
  }).catch(error => {
    console.error('player_data保存エラー:', error);
  });
}

async function syncPlayerDataOnLogin(user) {
  backupGuestData();
  playerDataGeneration++;
  playerDataUserId = user.id;
  const { data, error } = await window.supabaseClient
    .from('player_data')
    .select('unlocked_skins, attachments')
    .eq('user_id', user.id)
    .maybeSingle();
  if (error) throw error;

  if (!data) {
    // 初回ログイン時のみ、旧ゲストバックアップへ履歴を補完
    try {
      const raw = localStorage.getItem(GUEST_BACKUP_KEY);
      if (raw) {
        const guest = JSON.parse(raw);
        if (guest && !Array.isArray(guest.history)) {
          guest.history = loadAttachmentHistory();
          localStorage.setItem(
            GUEST_BACKUP_KEY, JSON.stringify(guest));
        }
      }
    } catch (e) { /* 補完失敗時は既存を維持 */ }
    // 初回ログイン：ローカルデータを初回保存
    schedulePlayerDataSync();
    await playerDataSyncQueue;
    return;
  }

  // Supabase側を正としてローカルへ反映
  playerDataApplying = true;
  try {
    const skins = Array.isArray(data.unlocked_skins)
      ? data.unlocked_skins : [];
    localStorage.setItem(
      'sky_defender_skins_v1', JSON.stringify(skins));
    if (skins.includes('stealth')) {
      saveStealthUnlocked();
    } else {
      localStorage.removeItem('sky_defender_stealth_unlocked');
    }
    if (typeof PLAYER_SKINS !== 'undefined') {
      for (const [id, skin] of Object.entries(PLAYER_SKINS)) {
        skin.unlocked = id === 'default' || skins.includes(id);
      }
    }
    const att = data.attachments || {};
    attachmentInventory =
      att.inventory && typeof att.inventory === 'object' &&
      !Array.isArray(att.inventory) ? att.inventory : {};
    equippedAttachment = att.equipped ?? null;
    try {
      localStorage.setItem(ATTACHMENT_HISTORY_KEY,
        JSON.stringify(Array.isArray(att.history)
          ? att.history.slice(-ATTACHMENT_HISTORY_MAX) : []));
    } catch (e) { /* 履歴反映失敗は無視 */ }
    localStorage.setItem(
      ATTACHMENT_SAVE_KEY,
      JSON.stringify({
        inventory: attachmentInventory,
        equipped: equippedAttachment
      })
    );
  } finally {
    playerDataApplying = false;
  }
}

function clearPlayerDataSyncUser() {
  playerDataGeneration++;
  playerDataUserId = null;
  restoreGuestData();
}

// =========================
// ゲストデータ エクスポート/インポート
// =========================
function exportGuestData() {
  return JSON.stringify({
    type: 'sky_defender_guest_data',
    version: 1,
    skins: loadUnlockedSkins(),
    stealthUnlocked: loadStealthUnlocked(),
    inventory: attachmentInventory,
    equipped: equippedAttachment,
    history: loadAttachmentHistory()
  });
}

function importGuestData(text) {
  let data;
  try { data = JSON.parse(text); } catch (e) { return false; }
  if (!data || data.type !== 'sky_defender_guest_data' ||
      data.version !== 1) return false;
  if (!Array.isArray(data.skins) ||
      typeof data.inventory !== 'object' || !data.inventory ||
      Array.isArray(data.inventory)) return false;

  const validSkins = typeof PLAYER_SKINS !== 'undefined'
    ? Object.keys(PLAYER_SKINS) : [];
  if (new Set(data.skins).size !== data.skins.length) return false;
  const skins = data.skins.filter(id => validSkins.includes(id));
  if (skins.length !== data.skins.length) return false;

  const validAtt = typeof ATTACHMENT_DATA !== 'undefined'
    ? ATTACHMENT_DATA.map(a => a.id) : [];
  const validRar = typeof ATTACHMENT_RARITIES !== 'undefined'
    ? ATTACHMENT_RARITIES.map(r => r.id) : [];
  for (const [id, rarities] of Object.entries(data.inventory)) {
    if (!validAtt.includes(id)) return false;
    if (typeof rarities !== 'object' || !rarities ||
        Array.isArray(rarities)) return false;
    for (const [rarity, count] of Object.entries(rarities)) {
      if (!validRar.includes(rarity)) return false;
      if (!Number.isInteger(count) || count < 0 || count > 9999) {
        return false;
      }
    }
  }
  if (data.equipped !== null && data.equipped !== undefined) {
    if (typeof data.equipped !== 'object' ||
        Array.isArray(data.equipped)) return false;
    const eq = data.equipped;
    if (!validAtt.includes(eq.id) ||
        !validRar.includes(eq.rarity) ||
        !(data.inventory[eq.id]?.[eq.rarity] > 0)) return false;
  }

  if (data.history !== undefined) {
    if (!Array.isArray(data.history)) return false;
    const validReasons = ['boss_drop', 'synthesis', 'consume'];
    for (const e of data.history) {
      if (!e || typeof e !== 'object' || Array.isArray(e) ||
          typeof e.timestamp !== 'number' ||
          !Number.isFinite(e.timestamp) ||
          !validAtt.includes(e.id) ||
          !validRar.includes(e.rarity) ||
          !Number.isInteger(e.delta) ||
          !validReasons.includes(e.reason)) return false;
    }
  }
  // 失敗時復元用バックアップ（全状態）
  const backup = {
    historyRaw: localStorage.getItem(ATTACHMENT_HISTORY_KEY),
    skinsRaw: localStorage.getItem('sky_defender_skins_v1'),
    stealthRaw: localStorage.getItem(
      'sky_defender_stealth_unlocked'),
    attachmentRaw: localStorage.getItem(ATTACHMENT_SAVE_KEY),
    inventory: JSON.parse(JSON.stringify(attachmentInventory)),
    equipped: equippedAttachment
      ? { ...equippedAttachment } : null,
    skinUnlocked: typeof PLAYER_SKINS !== 'undefined'
      ? Object.fromEntries(Object.entries(PLAYER_SKINS)
          .map(([id, skin]) => [id, skin.unlocked]))
      : {}
  };
  try {
    localStorage.setItem(
      'sky_defender_skins_v1', JSON.stringify(skins));
    if (skins.includes('stealth')) {
      saveStealthUnlocked();
    } else {
      localStorage.removeItem('sky_defender_stealth_unlocked');
    }
    if (typeof PLAYER_SKINS !== 'undefined') {
      for (const [id, skin] of Object.entries(PLAYER_SKINS)) {
        skin.unlocked = id === 'default' || skins.includes(id);
      }
    }
    attachmentInventory = data.inventory;
    equippedAttachment = data.equipped ?? null;
    if (Array.isArray(data.history)) {
      localStorage.setItem(ATTACHMENT_HISTORY_KEY,
        JSON.stringify(
          data.history.slice(-ATTACHMENT_HISTORY_MAX)));
    }
    localStorage.setItem(ATTACHMENT_SAVE_KEY, JSON.stringify({
      inventory: attachmentInventory,
      equipped: equippedAttachment
    }));
    return true;
  } catch (e) {
    const restoreKey = (key, value) => {
      try {
        if (value === null) localStorage.removeItem(key);
        else localStorage.setItem(key, value);
      } catch (e2) { /* 個別復元失敗は継続 */ }
    };
    restoreKey('sky_defender_skins_v1', backup.skinsRaw);
    restoreKey(
      'sky_defender_stealth_unlocked', backup.stealthRaw);
    restoreKey(ATTACHMENT_SAVE_KEY, backup.attachmentRaw);
    restoreKey(ATTACHMENT_HISTORY_KEY, backup.historyRaw);
    attachmentInventory = backup.inventory;
    equippedAttachment = backup.equipped;
    if (typeof PLAYER_SKINS !== 'undefined') {
      for (const [id, skin] of Object.entries(PLAYER_SKINS)) {
        if (id in backup.skinUnlocked) {
          skin.unlocked = backup.skinUnlocked[id];
        }
      }
    }
    return false;
  }
}


// =========================
// アタッチメント履歴
// =========================
const ATTACHMENT_HISTORY_KEY =
  'sky_defender_attachment_history_v1';
const ATTACHMENT_HISTORY_MAX = 500;

function loadAttachmentHistory() {
  try {
    const list = JSON.parse(
      localStorage.getItem(ATTACHMENT_HISTORY_KEY));
    if (!Array.isArray(list)) return [];
    return list.filter(e => e &&
      typeof e.timestamp === 'number' &&
      typeof e.id === 'string' &&
      typeof e.rarity === 'string' &&
      Number.isInteger(e.delta) &&
      typeof e.reason === 'string'
    ).slice(-ATTACHMENT_HISTORY_MAX);
  } catch (e) { return []; }
}

function recordAttachmentHistory(id, rarity, delta, reason, extra) {
  try {
    const list = loadAttachmentHistory();
    list.push({
      timestamp: Date.now(), id, rarity, delta, reason,
      ...(extra || {})
    });
    localStorage.setItem(ATTACHMENT_HISTORY_KEY,
      JSON.stringify(list.slice(-ATTACHMENT_HISTORY_MAX)));
  } catch (e) { /* 履歴失敗で獲得を失敗させない */ }
}
