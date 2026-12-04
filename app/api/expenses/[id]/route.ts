import { NextResponse } from "next/server";
import { isValidUUID, requireSessionAndDb } from "@/lib/api-helpers";
import { expenseUpdateSchema } from "@/lib/validations";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  const ctx = await requireSessionAndDb();
  if (ctx.error) return ctx.error;
  const { session, supabase } = ctx;

  const { id } = await context.params;
  if (!isValidUUID(id)) {
    return NextResponse.json({ error: "Invalid expense ID" }, { status: 400 });
  }

  try {
    const body = await request.json();
    const parsed = expenseUpdateSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid expense data" },
        { status: 400 }
      );
    }

    const { data: expense, error } = await supabase
      .from("expenses")
      .update(parsed.data)
      .eq("id", id)
      .eq("farmer_id", session.id)
      .select("*")
      .maybeSingle();

    if (error) {
      console.error("Update expense error:", error);
      return NextResponse.json({ error: "Failed to update expense" }, { status: 500 });
    }
    if (!expense) {
      return NextResponse.json({ error: "Expense not found" }, { status: 404 });
    }

    return NextResponse.json({ expense });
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
    return NextResponse.json({ error: "Invalid expense ID" }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("expenses")
    .delete()
    .eq("id", id)
    .eq("farmer_id", session.id)
    .select("id")
    .maybeSingle();

  if (error) {
    console.error("Delete expense error:", error);
    return NextResponse.json({ error: "Failed to delete expense" }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json({ error: "Expense not found" }, { status: 404 });
  }

  return NextResponse.json({ success: true });
}
