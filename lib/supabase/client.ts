import { createClient, type SupabaseClient } from "@supabase/supabase-js";

function isValidHttpUrl(value: string | undefined): boolean {
  if (!value) return false;
  if (value.includes("your_supabase_url_here")) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function isClientSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return (
    isValidHttpUrl(url) &&
    Boolean(anonKey) &&
    !anonKey!.includes("your_supabase_anon_key_here")
  );
}

let cachedClient: SupabaseClient | null = null;

export function getBrowserSupabaseClient(): SupabaseClient | null {
  if (!isClientSupabaseConfigured()) return null;
  if (!cachedClient) {
    cachedClient = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );
  }
  return cachedClient;
}
