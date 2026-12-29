
import { createClient } from "@supabase/supabase-js";

const configuredSupabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

function isValidSupabaseConfiguration(url, key) {
  if (!url || !key || url.trim() === '0' || key.trim() === '0') return false;
  try {
    const parsedUrl = new URL(url);
    return ['https:', 'http:'].includes(parsedUrl.protocol)
      && Boolean(parsedUrl.hostname)
      && key.trim().length > 10;
  } catch {
    return false;
  }
}

export const hasSupabaseConfiguration = isValidSupabaseConfiguration(
  configuredSupabaseUrl,
  supabaseKey,
);

export const supabase = hasSupabaseConfiguration
  ? createClient(new URL(configuredSupabaseUrl).origin, supabaseKey.trim())
  : null;
