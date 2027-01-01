'use strict';

const SUPABASE_URL = https://zffbxuwztdbttcwnpgrq.supabase.co;
const SUPABASE_PUBLISHABLE_KEY = 'ここにPublishable key';

window.supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY
);
