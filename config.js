/**
 * Konfigurasi Supabase bersama untuk root (index.html) dan folder admin/.
 * Isi url dan anonKey dari Project Settings -> API di dashboard Supabase.
 */
window.DS_SUPABASE_CONFIG = {
  NEXT_PUBLIC_SUPABASE_URL: 'https://vkssqpewwzkgupcniskc.supabase.co',
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_GpRUMeyCG6u8mZZ_UVSfXg_ZRageCKg'
};

window.isDsSupabaseConfigured = function () {
  var cfg = window.DS_SUPABASE_CONFIG || {};
  return (
    typeof cfg.NEXT_PUBLIC_SUPABASE_URL === 'string' &&
    cfg.NEXT_PUBLIC_SUPABASE_URL.startsWith('https://') &&
    typeof cfg.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY === 'string' &&
    cfg.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.length > 20 &&
    !cfg.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.startsWith('YOUR_')
  );
};

window.createDsSupabaseClient = function () {
  if (!window.supabase || !window.isDsSupabaseConfigured()) {
    return null;
  }
  var cfg = window.DS_SUPABASE_CONFIG;
  return window.supabase.createClient(cfg.NEXT_PUBLIC_SUPABASE_URL, cfg.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    auth: {
      persistSession: true,
      autoRefreshToken: true
    }
  });
};