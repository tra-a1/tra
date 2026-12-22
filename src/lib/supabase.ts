import { createClient } from '@supabase/supabase-js';

export const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL || 'https://pypucyylctplwrzzpxee.supabase.co';

export const SUPABASE_PUBLISHABLE_KEY =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  'sb_publishable_QKLvdWOdQjC3MSDuPB2GRg_9Vcx-5QI';

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

export const GOOGLE_YOUTUBE_SCOPES =
  'openid email profile https://www.googleapis.com/auth/youtube.readonly';

export const GOOGLE_BASIC_SCOPES = 'openid email profile';

export function getAuthRedirectUrl() {
  return `${window.location.origin}/settings`;
}
