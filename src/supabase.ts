import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Lazy initialize supabase to prevent crash if env vars are missing
let supabaseInstance: ReturnType<typeof createClient> | null = null;

export function getSupabase() {
  if (!supabaseInstance && supabaseUrl && supabaseAnonKey) {
    supabaseInstance = createClient(supabaseUrl, supabaseAnonKey);
  }
  return supabaseInstance;
}

export async function uploadAudio(blob: Blob, path: string) {
  const supabase = getSupabase();
  if (!supabase) {
    return null;
  }

  const { data, error } = await supabase.storage
    .from('audios')
    .upload(path, blob, {
      contentType: 'audio/mpeg',
      upsert: true
    });

  if (error) {
    throw error;
  }

  return data;
}

export async function uploadReport(blob: Blob, path: string) {
  const supabase = getSupabase();
  if (!supabase) {
    return null;
  }

  const { data, error } = await supabase.storage
    .from('relatorios-lexium')
    .upload(path, blob, {
      cacheControl: '3600',
      upsert: true
    });

  if (error) {
    throw error;
  }

  return data;
}
