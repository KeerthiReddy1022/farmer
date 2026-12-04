import { NextResponse } from "next/server";
import { requireSessionAndDb } from "@/lib/api-helpers";
import { harvestSchema } from "@/lib/validations";

export async function POST(request: Request) {
  const ctx = await requireSessionAndDb();
  if (ctx.error) return ctx.error;
  const { session, supabase } = ctx;

  try {
    const body = await request.json();
    const parsed = harvestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid harvest data" },
        { status: 400 }
      );
    }

    const data = parsed.data;

    // Verify crop belongs to the authenticated farmer
    const { data: crop } = await supabase
      .from("crops")
      .select("id")
      .eq("id", data.crop_id)
      .eq("farmer_id", session.id)
      .maybeSingle();

    if (!crop) {
      return NextResponse.json({ error: "Crop not found" }, { status: 404 });
    }

    const total_amount = Math.round(data.quantity * data.selling_price_per_unit * 100) / 100;

    const { data: harvest, error } = await supabase
      .from("harvests")
      .insert({
        crop_id: data.crop_id,
        farmer_id: session.id,
        harvest_date: data.harvest_date,
        quantity: data.quantity,
        quantity_unit: data.quantity_unit,
        selling_price_per_unit: data.selling_price_per_unit,
        total_amount,
        buyer_name: data.buyer_name || null,
        notes: data.notes || null,
      })
      .select("*")
      .single();

    if (error || !harvest) {
      console.error("Create harvest error:", error);
      return NextResponse.json({ error: "Failed to record harvest" }, { status: 500 });
    }

    return NextResponse.json({ harvest }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }
}
