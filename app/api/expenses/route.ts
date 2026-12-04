import { NextResponse } from "next/server";
import { requireSessionAndDb } from "@/lib/api-helpers";
import { expenseSchema } from "@/lib/validations";

export async function POST(request: Request) {
  const ctx = await requireSessionAndDb();
  if (ctx.error) return ctx.error;
  const { session, supabase } = ctx;

  try {
    const body = await request.json();
    const parsed = expenseSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid expense data" },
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

    const { data: expense, error } = await supabase
      .from("expenses")
      .insert({
        crop_id: data.crop_id,
        farmer_id: session.id,
        category: data.category,
        description: data.description,
        amount: data.amount,
        quantity: data.quantity ?? null,
        unit: data.unit || null,
        unit_price: data.unit_price ?? null,
        vendor_name: data.vendor_name || null,
        expense_date: data.expense_date,
        notes: data.notes || null,
      })
      .select("*")
      .single();

    if (error || !expense) {
      console.error("Create expense error:", error);
      return NextResponse.json({ error: "Failed to add expense" }, { status: 500 });
    }

    return NextResponse.json({ expense }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }
}
