import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getSupabaseSetupStatus } from "@/lib/supabase/server";
import { DashboardClient } from "@/components/dashboard/DashboardClient";

export const instant = false;

export default async function DashboardPage() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  const supabaseStatus = getSupabaseSetupStatus();

  return (
    <DashboardClient farmer={session} supabaseConfigured={supabaseStatus.configured} />
  );
}
