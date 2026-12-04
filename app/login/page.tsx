import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getSupabaseSetupStatus } from "@/lib/supabase/server";
import { LoginForm } from "@/components/auth/LoginForm";

export const instant = false;

export default async function LoginPage() {
  const session = await getSession();
  if (session) {
    redirect("/dashboard");
  }

  const supabaseStatus = getSupabaseSetupStatus();
  return <LoginForm supabaseConfigured={supabaseStatus.configured} />;
}
