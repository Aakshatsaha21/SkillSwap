/**
 * Public Frontend Configuration (Non-secret settings only)
 * Never place GEMINI_API_KEY or SUPABASE_SERVICE_ROLE_KEY in this file.
 * When deploying frontend to GitHub Pages, set API_BASE_URL to your Cloud Run backend URL.
 */
export const APP_CONFIG = {
  // Auto-detects same-origin backend locally / in AI Studio preview.
  // Replace with your Cloud Run URL (e.g. 'https://skillswap-api-xyz.run.app') for GitHub Pages.
  API_BASE_URL:
    window.SKILLSWAP_API_BASE_URL ||
    (window.location.hostname.endsWith('github.io') ? '' : ''),

  // Optional Supabase public project settings (safe only with RLS enabled)
  SUPABASE_URL: window.SKILLSWAP_SUPABASE_URL || '',
  SUPABASE_ANON_KEY: window.SKILLSWAP_SUPABASE_ANON_KEY || '',

  // Jitsi Meet server domain
  JITSI_DOMAIN: 'meet.jit.si',

  APP_NAME: 'SkillSwap',
  DEMO_MODE_LABEL: 'Demo Mode (Browser Storage)',
};

export function apiUrl(path) {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${APP_CONFIG.API_BASE_URL}${cleanPath}`;
}
