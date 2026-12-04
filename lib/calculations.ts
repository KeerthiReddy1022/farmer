import type {
  CategorySummary,
  Crop,
  CropWithFinancials,
  Expense,
  Harvest,
} from "@/types/database";

export function calculateCostPerAcre(totalExpenditure: number, landArea: number): number {
  const area = Number(landArea);
  if (!Number.isFinite(area) || area <= 0) return 0;
  return Math.round((totalExpenditure / area) * 100) / 100;
}

export function calculateCropFinancials(
  crop: Crop,
  expenses: Expense[],
  harvests: Harvest[]
): CropWithFinancials {
  const total_expenditure = expenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);
  const total_revenue = harvests.reduce((sum, h) => sum + Number(h.total_amount || 0), 0);
  const net_profit = total_revenue - total_expenditure;
  const cost_per_acre = calculateCostPerAcre(total_expenditure, Number(crop.land_area || 0));

  return {
    ...crop,
    land_area: Number(crop.land_area || 0),
    total_expenditure,
    total_revenue,
    net_profit,
    cost_per_acre,
    expense_count: expenses.length,
    harvest_count: harvests.length,
  };
}

export function calculateCategoryBreakdown(expenses: Expense[]): CategorySummary[] {
  const total = expenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);
  const grouped = new Map<string, { total: number; count: number }>();

  for (const exp of expenses) {
    const prev = grouped.get(exp.category) ?? { total: 0, count: 0 };
    grouped.set(exp.category, {
      total: prev.total + Number(exp.amount || 0),
      count: prev.count + 1,
    });
  }

  return Array.from(grouped.entries())
    .map(([category, data]) => ({
      category,
      total: data.total,
      count: data.count,
      percentage: total > 0 ? Math.round((data.total / total) * 1000) / 10 : 0,
    }))
    .sort((a, b) => b.total - a.total);
}

export function calculateExpenseTimeline(
  expenses: Expense[]
): Array<{ date: string; rawDate: string; amount: number; cumulative: number }> {
  if (expenses.length === 0) return [];

  const byDate = new Map<string, number>();
  for (const exp of expenses) {
    const d = exp.expense_date.split("T")[0];
    byDate.set(d, (byDate.get(d) ?? 0) + Number(exp.amount || 0));
  }

  const sortedDates = Array.from(byDate.keys()).sort();
  let running = 0;

  return sortedDates.map((rawDate) => {
    const amount = byDate.get(rawDate) ?? 0;
    running += amount;
    const [y, m, d] = rawDate.split("-");
    return {
      rawDate,
      date: `${d}/${m}/${y.slice(2)}`,
      amount,
      cumulative: running,
    };
  });
}

export function calculateHarvestStats(harvests: Harvest[]) {
  const totalRevenue = harvests.reduce((sum, h) => sum + Number(h.total_amount || 0), 0);
  const totalQuantity = harvests.reduce((sum, h) => sum + Number(h.quantity || 0), 0);
  const averagePrice =
    totalQuantity > 0 ? Math.round((totalRevenue / totalQuantity) * 100) / 100 : 0;

  const primaryUnit = harvests[0]?.quantity_unit ?? "Quintal";

  return {
    totalRevenue,
    totalQuantity,
    averagePrice,
    count: harvests.length,
    primaryUnit,
  };
}
