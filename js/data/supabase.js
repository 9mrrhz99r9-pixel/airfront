'use strict';

const SUPABASE_URL = 'https://zffbxuwztdbttcwnpgrq.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_xa8Nr6bbnk-_TNDB56PbEA_0Chc6BC8';

window.supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY
);

