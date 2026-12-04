import { NextResponse } from "next/server";
import { requireSessionAndDb } from "@/lib/api-helpers";
import { calculateCropFinancials } from "@/lib/calculations";
import { cropCreateSchema } from "@/lib/validations";
import type { Crop, Expense, Harvest } from "@/types/database";

export async function GET() {
  const ctx = await requireSessionAndDb();
  if (ctx.error) return ctx.error;
  const { session, supabase } = ctx;

  const [cropsRes, expensesRes, harvestsRes] = await Promise.all([
    supabase
      .from("crops")
      .select("*")
      .eq("farmer_id", session.id)
      .order("created_at", { ascending: false }),
    supabase.from("expenses").select("*").eq("farmer_id", session.id),
    supabase.from("harvests").select("*").eq("farmer_id", session.id),
  ]);

  if (cropsRes.error || expensesRes.error || harvestsRes.error) {
    console.error("Failed to fetch crops:", cropsRes.error || expensesRes.error || harvestsRes.error);
    return NextResponse.json({ error: "Failed to load crops" }, { status: 500 });
  }

  const crops = (cropsRes.data ?? []) as Crop[];
  const expenses = (expensesRes.data ?? []) as Expense[];
  const harvests = (harvestsRes.data ?? []) as Harvest[];

  const expensesByCrop = new Map<string, Expense[]>();
  for (const exp of expenses) {
    const list = expensesByCrop.get(exp.crop_id) ?? [];
    list.push(exp);
    expensesByCrop.set(exp.crop_id, list);
  }

  const harvestsByCrop = new Map<string, Harvest[]>();
  for (const h of harvests) {
    const list = harvestsByCrop.get(h.crop_id) ?? [];
    list.push(h);
    harvestsByCrop.set(h.crop_id, list);
  }

  const cropsWithFinancials = crops.map((crop) =>
    calculateCropFinancials(
      crop,
      expensesByCrop.get(crop.id) ?? [],
      harvestsByCrop.get(crop.id) ?? []
    )
  );

  return NextResponse.json({ crops: cropsWithFinancials });
}

export async function POST(request: Request) {
  const ctx = await requireSessionAndDb();
  if (ctx.error) return ctx.error;
  const { session, supabase } = ctx;

  try {
    const body = await request.json();
    const parsed = cropCreateSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid crop data" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const { data: crop, error } = await supabase
      .from("crops")
      .insert({
        farmer_id: session.id,
        crop_name: data.crop_name,
        crop_variety: data.crop_variety || null,
        land_area: data.land_area,
        land_unit: data.land_unit,
        season: data.season,
        start_date: data.start_date,
        expected_harvest_date: data.expected_harvest_date || null,
        notes: data.notes || null,
        status: "Active",
      })
      .select("*")
      .single();

    if (error || !crop) {
      console.error("Create crop error:", error);
      return NextResponse.json({ error: "Failed to create crop" }, { status: 500 });
    }

    return NextResponse.json({ crop }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }
}
