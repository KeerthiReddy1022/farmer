import { NextResponse } from "next/server";
import { isValidUUID, requireSessionAndDb } from "@/lib/api-helpers";
import { calculateCropFinancials } from "@/lib/calculations";
import { cropUpdateSchema } from "@/lib/validations";
import type { Crop, Expense, Harvest } from "@/types/database";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const ctx = await requireSessionAndDb();
  if (ctx.error) return ctx.error;
  const { session, supabase } = ctx;

  const { id } = await context.params;
  if (!isValidUUID(id)) {
    return NextResponse.json({ error: "Invalid crop ID" }, { status: 400 });
  }

  const [cropRes, expensesRes, harvestsRes] = await Promise.all([
    supabase
      .from("crops")
      .select("*")
      .eq("id", id)
      .eq("farmer_id", session.id)
      .maybeSingle(),
    supabase
      .from("expenses")
      .select("*")
      .eq("crop_id", id)
      .eq("farmer_id", session.id)
      .order("expense_date", { ascending: false })
      .order("created_at", { ascending: false }),
    supabase
      .from("harvests")
      .select("*")
      .eq("crop_id", id)
      .eq("farmer_id", session.id)
      .order("harvest_date", { ascending: false })
      .order("created_at", { ascending: false }),
  ]);

  if (cropRes.error) {
    return NextResponse.json({ error: "Failed to load crop" }, { status: 500 });
  }
  if (!cropRes.data) {
    return NextResponse.json({ error: "Crop not found" }, { status: 404 });
  }

  const crop = cropRes.data as Crop;
  const expenses = (expensesRes.data ?? []) as Expense[];
  const harvests = (harvestsRes.data ?? []) as Harvest[];

  return NextResponse.json({
    crop: calculateCropFinancials(crop, expenses, harvests),
    expenses,
    harvests,
  });
}

export async function PATCH(request: Request, context: RouteContext) {
  const ctx = await requireSessionAndDb();
  if (ctx.error) return ctx.error;
  const { session, supabase } = ctx;

  const { id } = await context.params;
  if (!isValidUUID(id)) {
    return NextResponse.json({ error: "Invalid crop ID" }, { status: 400 });
  }

  try {
    const body = await request.json();
    const parsed = cropUpdateSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid update data" },
        { status: 400 }
      );
    }

    const updates: Record<string, unknown> = { ...parsed.data };
    if ("expected_harvest_date" in updates && updates.expected_harvest_date === "") {
      updates.expected_harvest_date = null;
    }
    if ("actual_harvest_date" in updates && updates.actual_harvest_date === "") {
      updates.actual_harvest_date = null;
    }

    const { data: crop, error } = await supabase
      .from("crops")
      .update(updates)
      .eq("id", id)
      .eq("farmer_id", session.id)
      .select("*")
      .maybeSingle();

    if (error) {
      console.error("Update crop error:", error);
      return NextResponse.json({ error: "Failed to update crop" }, { status: 500 });
    }
    if (!crop) {
      return NextResponse.json({ error: "Crop not found" }, { status: 404 });
    }

    return NextResponse.json({ crop });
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
    return NextResponse.json({ error: "Invalid crop ID" }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("crops")
    .delete()
    .eq("id", id)
    .eq("farmer_id", session.id)
    .select("id")
    .maybeSingle();

  if (error) {
    console.error("Delete crop error:", error);
    return NextResponse.json({ error: "Failed to delete crop" }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json({ error: "Crop not found" }, { status: 404 });
  }

  return NextResponse.json({ success: true });
}
