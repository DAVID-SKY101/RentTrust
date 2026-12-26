
import { createClient } from "@supabase/supabase-js";

const configuredSupabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!configuredSupabaseUrl || !supabaseKey) {
  throw new Error("Supabase environment variables are missing.");
}

const supabaseUrl = new URL(configuredSupabaseUrl).origin;

export const supabase = createClient(
  supabaseUrl,
  supabaseKey
);
