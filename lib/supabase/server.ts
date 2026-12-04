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

export interface SupabaseSetupStatus {
  configured: boolean;
  hasUrl: boolean;
  hasAnonKey: boolean;
  hasServiceRoleKey: boolean;
}

export function getSupabaseSetupStatus(): SupabaseSetupStatus {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  const hasUrl = isValidHttpUrl(url);
  const hasAnonKey = Boolean(
    anonKey && !anonKey.includes("your_supabase_anon_key_here") && anonKey.trim().length > 10
  );
  const hasServiceRoleKey = Boolean(
    serviceKey &&
      !serviceKey.includes("your_supabase_service_role_key_here") &&
      serviceKey.trim().length > 10
  );

  return {
    configured: hasUrl && hasServiceRoleKey,
    hasUrl,
    hasAnonKey,
    hasServiceRoleKey,
  };
}

/**
 * Server-only Supabase client using SUPABASE_SERVICE_ROLE_KEY.
 * Never import this file in Client Components.
 */
export function createServerSupabaseClient(): SupabaseClient | null {
  const status = getSupabaseSetupStatus();
  if (!status.configured) {
    return null;
  }

  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    }
  );
}
