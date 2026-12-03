import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;

export function getSupabase() {
  if (!url || !key) throw new Error("Les variables Supabase ne sont pas configurées.");
  return createClient(url, key);
}
