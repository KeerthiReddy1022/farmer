"use client";

import { useMemo } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ArrowDownRight, ArrowUpRight, BarChart3, PieChart as PieIcon } from "lucide-react";
import { CATEGORY_MAP } from "@/lib/constants";
import { calculateCategoryBreakdown, calculateExpenseTimeline } from "@/lib/calculations";
import { formatINR } from "@/lib/utils";
import type { CropWithFinancials, Expense } from "@/types/database";

interface CropAnalyticsProps {
  crop: CropWithFinancials;
  expenses: Expense[];
}

export function CropAnalytics({ crop, expenses }: CropAnalyticsProps) {
  const breakdown = useMemo(() => calculateCategoryBreakdown(expenses), [expenses]);
  const timeline = useMemo(() => calculateExpenseTimeline(expenses), [expenses]);

  const highest = breakdown[0];
  const lowest = breakdown[breakdown.length - 1];

  const comparisonData = [
    { name: "Total Investment", amount: crop.total_expenditure, fill: "#d97706" },
    { name: "Harvest Revenue", amount: crop.total_revenue, fill: "#059669" },
  ];

  if (expenses.length === 0) {
    return (
      <div className="rounded-2xl bg-white border-2 border-dashed border-slate-200 p-10 text-center space-y-2">
        <div className="mx-auto w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
          <PieIcon className="h-6 w-6" />
        </div>
        <h3 className="text-base font-bold text-slate-900">No Expense Analytics Yet</h3>
        <p className="text-sm text-slate-500 max-w-md mx-auto">
          Add your first crop expense (seeds, fertilizers, irrigation, etc.) to see category
          charts, spending timeline, and cost-per-acre analytics.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Highlights */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-white p-4 border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase">
            <span>Highest Expense</span>
            <ArrowUpRight className="h-4 w-4 text-red-500" />
          </div>
          <p className="mt-1.5 text-base font-bold text-slate-900">{highest.category}</p>
          <p className="text-sm font-extrabold text-emerald-700">
            {formatINR(highest.total)} ({highest.percentage}%)
          </p>
        </div>

        <div className="rounded-2xl bg-white p-4 border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase">
            <span>Lowest Expense</span>
            <ArrowDownRight className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-1.5 text-base font-bold text-slate-900">{lowest.category}</p>
          <p className="text-sm font-extrabold text-slate-700">
            {formatINR(lowest.total)} ({lowest.percentage}%)
          </p>
        </div>

        <div className="rounded-2xl bg-white p-4 border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase">
            <span>Cost Per {crop.land_unit}</span>
            <BarChart3 className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-1.5 text-xl font-extrabold text-emerald-700">
            {formatINR(crop.cost_per_acre)}
          </p>
          <p className="text-xs text-slate-500">
            Across {crop.land_area} {crop.land_unit}
          </p>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pie Chart */}
        <div className="rounded-2xl bg-white p-5 border border-slate-200 shadow-xs">
          <h3 className="text-base font-bold text-slate-900 mb-4">
            Category-Wise Share (%)
          </h3>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={breakdown}
                  dataKey="total"
                  nameKey="category"
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={95}
                  paddingAngle={2}
                >
                  {breakdown.map((entry) => (
                    <Cell
                      key={entry.category}
                      fill={CATEGORY_MAP[entry.category]?.color ?? "#059669"}
                    />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value) => formatINR(Number(value ?? 0))}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Bar Chart */}
        <div className="rounded-2xl bg-white p-5 border border-slate-200 shadow-xs">
          <h3 className="text-base font-bold text-slate-900 mb-4">
            Spending by Category (₹)
          </h3>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={breakdown.slice(0, 8)} layout="vertical" margin={{ left: 10, right: 20 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                <XAxis type="number" tickFormatter={(v) => `₹${v}`} fontSize={11} />
                <YAxis
                  type="category"
                  dataKey="category"
                  width={120}
                  fontSize={11}
                  tickFormatter={(v: string) =>
                    CATEGORY_MAP[v]?.shortLabel ?? v
                  }
                />
                <Tooltip formatter={(value) => formatINR(Number(value ?? 0))} />
                <Bar dataKey="total" radius={[0, 6, 6, 0]}>
                  {breakdown.slice(0, 8).map((entry) => (
                    <Cell
                      key={entry.category}
                      fill={CATEGORY_MAP[entry.category]?.color ?? "#059669"}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Expense Timeline */}
        <div className="rounded-2xl bg-white p-5 border border-slate-200 shadow-xs">
          <h3 className="text-base font-bold text-slate-900 mb-4">
            Cumulative Expenditure Timeline
          </h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timeline} margin={{ left: 10, right: 15 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" fontSize={11} />
                <YAxis tickFormatter={(v) => `₹${v}`} fontSize={11} />
                <Tooltip formatter={(value) => formatINR(Number(value ?? 0))} />
                <Area
                  type="monotone"
                  dataKey="cumulative"
                  name="Cumulative Spent"
                  stroke="#059669"
                  fill="#d1fae5"
                  strokeWidth={2.5}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Revenue vs Expenditure */}
        <div className="rounded-2xl bg-white p-5 border border-slate-200 shadow-xs">
          <h3 className="text-base font-bold text-slate-900 mb-4">
            Investment vs Harvest Revenue
          </h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparisonData} margin={{ left: 10, right: 15 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="name" fontSize={12} />
                <YAxis tickFormatter={(v) => `₹${v}`} fontSize={11} />
                <Tooltip formatter={(value) => formatINR(Number(value ?? 0))} />
                <Bar dataKey="amount" radius={[8, 8, 0, 0]} barSize={64}>
                  {comparisonData.map((item) => (
                    <Cell key={item.name} fill={item.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Category Breakdown Table */}
      <div className="rounded-2xl bg-white border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h3 className="text-base font-bold text-slate-900">
            Category-Wise Breakdown Table
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">Category</th>
                <th className="px-5 py-3 text-center">Entries</th>
                <th className="px-5 py-3 text-right">Share (%)</th>
                <th className="px-5 py-3 text-right">Total Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {breakdown.map((row) => (
                <tr key={row.category} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3 font-semibold text-slate-900 flex items-center gap-2.5">
                    <span
                      className="h-3 w-3 rounded-full shrink-0"
                      style={{
                        backgroundColor: CATEGORY_MAP[row.category]?.color ?? "#059669",
                      }}
                    />
                    {row.category}
                  </td>
                  <td className="px-5 py-3 text-center text-slate-600">{row.count}</td>
                  <td className="px-5 py-3 text-right text-slate-600">{row.percentage}%</td>
                  <td className="px-5 py-3 text-right font-bold text-slate-900">
                    {formatINR(row.total)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
