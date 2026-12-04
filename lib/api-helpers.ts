import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSession } from "./auth";
import { createServerSupabaseClient } from "./supabase/server";
import type { SessionFarmer } from "@/types/database";

export async function requireSessionAndDb(): Promise<
  | { error: NextResponse; session?: never; supabase?: never }
  | { error?: never; session: SessionFarmer; supabase: SupabaseClient }
> {
  const session = await getSession();
  if (!session) {
    return {
      error: NextResponse.json(
        { error: "Please log in to continue.", code: "UNAUTHORIZED" },
        { status: 401 }
      ),
    };
  }

  const supabase = createServerSupabaseClient();
  if (!supabase) {
    return {
      error: NextResponse.json(
        {
          error: "Supabase is not configured yet. Please add your keys in .env.local.",
          code: "SUPABASE_NOT_CONFIGURED",
        },
        { status: 503 }
      ),
    };
  }

  return { session, supabase };
}

export function isValidUUID(id: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
}
