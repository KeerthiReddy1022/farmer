import { NextResponse } from "next/server";
import { isValidUUID, requireSessionAndDb } from "@/lib/api-helpers";
import { harvestUpdateSchema } from "@/lib/validations";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  const ctx = await requireSessionAndDb();
  if (ctx.error) return ctx.error;
  const { session, supabase } = ctx;

  const { id } = await context.params;
  if (!isValidUUID(id)) {
    return NextResponse.json({ error: "Invalid harvest ID" }, { status: 400 });
  }

  try {
    const body = await request.json();
    const parsed = harvestUpdateSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid harvest data" },
        { status: 400 }
      );
    }

    const { data: existing, error: fetchError } = await supabase
      .from("harvests")
      .select("*")
      .eq("id", id)
      .eq("farmer_id", session.id)
      .maybeSingle();

    if (fetchError) {
      return NextResponse.json({ error: "Failed to load harvest" }, { status: 500 });
    }
    if (!existing) {
      return NextResponse.json({ error: "Harvest record not found" }, { status: 404 });
    }

    const quantity = parsed.data.quantity ?? Number(existing.quantity);
    const price = parsed.data.selling_price_per_unit ?? Number(existing.selling_price_per_unit);
    const total_amount = Math.round(quantity * price * 100) / 100;

    const { data: harvest, error } = await supabase
      .from("harvests")
      .update({
        ...parsed.data,
        total_amount,
      })
      .eq("id", id)
      .eq("farmer_id", session.id)
      .select("*")
      .single();

    if (error || !harvest) {
      console.error("Update harvest error:", error);
      return NextResponse.json({ error: "Failed to update harvest" }, { status: 500 });
    }

    return NextResponse.json({ harvest });
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const ctx = await requireSessionAndDb();
  if (ctx.error) return ctx.error;
  const { session, supabase } = ctx;

  const { id } = await context.params;
  if (!isValidUUID(id)) {
    return NextResponse.json({ error: "Invalid harvest ID" }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("harvests")
    .delete()
    .eq("id", id)
    .eq("farmer_id", session.id)
    .select("id")
    .maybeSingle();

  if (error) {
    console.error("Delete harvest error:", error);
    return NextResponse.json({ error: "Failed to delete harvest" }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json({ error: "Harvest record not found" }, { status: 404 });
  }

  return NextResponse.json({ success: true });
}
