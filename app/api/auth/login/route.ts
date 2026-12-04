import { NextResponse } from "next/server";
import { loginSchema } from "@/lib/validations";
import { setSessionCookie } from "@/lib/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const supabase = createServerSupabaseClient();
    if (!supabase) {
      return NextResponse.json(
        {
          error:
            "Database is not connected yet. Please add your Supabase URL and Service Role Key to .env.local.",
          code: "SUPABASE_NOT_CONFIGURED",
        },
        { status: 503 }
      );
    }

    const body = await request.json();
    const parsed = loginSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid login details" },
        { status: 400 }
      );
    }

    const { name, phone } = parsed.data;

    // Check if farmer already exists by phone number
    const { data: existingFarmer, error: fetchError } = await supabase
      .from("farmers")
      .select("id, name, phone")
      .eq("phone", phone)
      .maybeSingle();

    if (fetchError) {
      console.error("Supabase login fetch error:", fetchError);
      const msg = fetchError.message?.toLowerCase() ?? "";
      const isNetworkError =
        msg.includes("fetch failed") ||
        fetchError.details?.toLowerCase().includes("enotfound");
      const isInvalidKey = msg.includes("invalid api key");
      return NextResponse.json(
        {
          error: isNetworkError
            ? "Cannot reach Supabase URL in .env.local. Please verify NEXT_PUBLIC_SUPABASE_URL."
            : isInvalidKey
              ? "Invalid SUPABASE_SERVICE_ROLE_KEY in .env.local. Please copy-paste the exact Secret key from Supabase."
              : "Unable to verify account. Ensure supabase/schema.sql has been executed.",
        },
        { status: 500 }
      );
    }

    let farmer = existingFarmer;

    if (!farmer) {
      const { data: createdFarmer, error: insertError } = await supabase
        .from("farmers")
        .insert({ name, phone })
        .select("id, name, phone")
        .single();

      if (insertError || !createdFarmer) {
        console.error("Supabase farmer insert error:", insertError);
        return NextResponse.json(
          { error: "Could not create farmer account. Please try again." },
          { status: 500 }
        );
      }
      farmer = createdFarmer;
    }

    await setSessionCookie({
      id: farmer.id,
      name: farmer.name,
      phone: farmer.phone,
    });

    return NextResponse.json({ farmer });
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}
