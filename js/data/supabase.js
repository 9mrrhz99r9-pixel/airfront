'use strict';

const SUPABASE_URL = 'https://zffbxuwztdbttcwnpgrq.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_xa8Nr6bbnk-_TNDB56PbEA_0Chc6BC8';

window.supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY
);

// Supabase接続確認
(async function checkSupabaseConnection() {
  const status = document.createElement('div');

  status.textContent = 'Supabase接続確認中...';
  status.style.cssText = `
    position: fixed;
    bottom: 10px;
    left: 10px;
    z-index: 99999;
    padding: 10px 14px;
    background: #222;
    color: white;
    font-size: 13px;
    border: 1px solid #777;
  `;

  document.body.appendChild(status);

  try {
    const response = await fetch(
      `${SUPABASE_URL}/auth/v1/health`,
      {
        headers: {
          apikey: SUPABASE_PUBLISHABLE_KEY
        }
      }
    );

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    status.textContent = 'Supabase接続成功';
    status.style.borderColor = '#00cc66';

  } catch (error) {
    status.textContent = 'Supabase接続失敗';
    status.style.borderColor = '#ff4444';
    console.error('Supabase connection error:', error);
  }
})();
