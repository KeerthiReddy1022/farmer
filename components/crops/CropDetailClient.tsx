"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Edit3,
  Filter,
  IndianRupee,
  MapPin,
  Plus,
  RotateCcw,
  Search,
  Sprout,
  Trash2,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { toast } from "sonner";
import { CATEGORY_MAP, EXPENSE_CATEGORIES } from "@/lib/constants";
import { calculateCategoryBreakdown } from "@/lib/calculations";
import { formatDateIN, formatINR, formatNumberIN, todayISO } from "@/lib/utils";
import { CategoryIcon } from "@/components/ui/CategoryIcon";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { QuickExpenseModal } from "@/components/expenses/QuickExpenseModal";
import { CropAnalytics } from "@/components/analytics/CropAnalytics";
import { HarvestSection } from "@/components/harvests/HarvestSection";
import { PdfReportButton } from "@/components/reports/PdfReportButton";
import type { CropWithFinancials, Expense, Harvest, SessionFarmer } from "@/types/database";

interface CropDetailClientProps {
  cropId: string;
  farmer: SessionFarmer;
}

type ActiveTab = "expenses" | "analytics" | "harvests" | "summary";

export function CropDetailClient({ cropId, farmer }: CropDetailClientProps) {
  const router = useRouter();
  const [crop, setCrop] = useState<CropWithFinancials | null>(null);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [harvests, setHarvests] = useState<Harvest[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFoundError, setNotFoundError] = useState(false);

  const [activeTab, setActiveTab] = useState<ActiveTab>("expenses");

  // Expense modal state
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>(EXPENSE_CATEGORIES[0].id);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);

  // Expense ledger filters
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  // Confirm dialogs
  const [deleteExpenseTarget, setDeleteExpenseTarget] = useState<Expense | null>(null);
  const [deletingExpense, setDeletingExpense] = useState(false);
  const [statusDialogOpen, setStatusDialogOpen] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const fetchCropData = useCallback(async () => {
    try {
      const res = await fetch(`/api/crops/${cropId}`);
      if (res.status === 401) {
        router.push("/login");
        return;
      }
      if (res.status === 404 || res.status === 400) {
        setNotFoundError(true);
        setLoading(false);
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Failed to load crop details");
      } else {
        setCrop(data.crop);
        setExpenses(data.expenses ?? []);
        setHarvests(data.harvests ?? []);
      }
    } catch {
      toast.error("Network error loading crop");
    } finally {
      setLoading(false);
    }
  }, [cropId, router]);

  useEffect(() => {
    fetchCropData();
  }, [fetchCropData]);

  const filteredExpenses = useMemo(() => {
    return expenses.filter((exp) => {
      if (categoryFilter !== "All" && exp.category !== categoryFilter) return false;
      const d = exp.expense_date.split("T")[0];
      if (dateFrom && d < dateFrom) return false;
      if (dateTo && d > dateTo) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchDesc = exp.description.toLowerCase().includes(q);
        const matchVendor = (exp.vendor_name ?? "").toLowerCase().includes(q);
        const matchCat = exp.category.toLowerCase().includes(q);
        if (!matchDesc && !matchVendor && !matchCat) return false;
      }
      return true;
    });
  }, [expenses, categoryFilter, dateFrom, dateTo, searchQuery]);

  const filteredTotal = useMemo(
    () => filteredExpenses.reduce((sum, e) => sum + Number(e.amount || 0), 0),
    [filteredExpenses]
  );

  const categoryBreakdown = useMemo(() => calculateCategoryBreakdown(expenses), [expenses]);

  const handleDeleteExpense = async () => {
    if (!deleteExpenseTarget) return;
    setDeletingExpense(true);
    try {
      const res = await fetch(`/api/expenses/${deleteExpenseTarget.id}`, { method: "DELETE" });
      if (!res.ok) {
        toast.error("Failed to delete expense");
      } else {
        toast.success("Expense deleted");
        setDeleteExpenseTarget(null);
        fetchCropData();
      }
    } catch {
      toast.error("Network error deleting expense");
    } finally {
      setDeletingExpense(false);
    }
  };

  const handleToggleStatus = async () => {
    if (!crop) return;
    setUpdatingStatus(true);
    const nextStatus = crop.status === "Active" ? "Completed" : "Active";
    try {
      const res = await fetch(`/api/crops/${crop.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: nextStatus,
          actual_harvest_date: nextStatus === "Completed" ? todayISO() : null,
        }),
      });
      if (!res.ok) {
        toast.error("Failed to update crop status");
      } else {
        toast.success(
          nextStatus === "Completed"
            ? "Crop marked as Completed!"
            : "Crop reopened as Active!"
        );
        setStatusDialogOpen(false);
        fetchCropData();
      }
    } catch {
      toast.error("Network error updating status");
    } finally {
      setUpdatingStatus(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f6f8f5] p-6">
        <div className="mx-auto max-w-6xl space-y-5 animate-pulse">
          <div className="h-14 bg-white rounded-2xl border border-slate-200" />
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-28 bg-white rounded-2xl border border-slate-200" />
            ))}
          </div>
          <div className="h-80 bg-white rounded-2xl border border-slate-200" />
        </div>
      </div>
    );
  }

  if (notFoundError || !crop) {
    return (
      <div className="min-h-screen bg-[#f6f8f5] flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-3xl bg-white p-8 text-center shadow-md border border-slate-200 space-y-4">
          <Sprout className="h-10 w-10 text-emerald-700 mx-auto" />
          <h2 className="text-xl font-bold text-slate-900">Crop Not Found</h2>
          <p className="text-sm text-slate-600">
            This crop cycle does not exist or belongs to another account.
          </p>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-800"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Dashboard</span>
          </Link>
        </div>
      </div>
    );
  }

  const isCompleted = crop.status === "Completed";

  return (
    <div className="min-h-screen flex flex-col bg-[#f6f8f5]">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-emerald-900 text-white shadow-md">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 px-3 py-2 text-sm font-semibold transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="hidden sm:inline">Dashboard</span>
            </Link>
            <div>
              <h1 className="text-base sm:text-lg font-extrabold leading-tight">
                {crop.crop_name}
                {crop.crop_variety ? ` (${crop.crop_variety})` : ""}
              </h1>
              <p className="text-xs text-emerald-200">
                {crop.land_area} {crop.land_unit} • {crop.season} • Started{" "}
                {formatDateIN(crop.start_date)}
              </p>
            </div>
          </div>

          <span
            className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${
              isCompleted ? "bg-emerald-400 text-emerald-950" : "bg-amber-400 text-amber-950"
            }`}
          >
            {crop.status}
          </span>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 py-6 space-y-6">
        {/* Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-slate-600">
            <span className="inline-flex items-center gap-1.5 bg-white px-3 py-1.5 rounded-xl border border-slate-200 font-medium">
              <MapPin className="h-4 w-4 text-emerald-700" />
              {crop.land_area} {crop.land_unit}
            </span>
            <span className="inline-flex items-center gap-1.5 bg-white px-3 py-1.5 rounded-xl border border-slate-200 font-medium">
              <Calendar className="h-4 w-4 text-amber-600" />
              Started {formatDateIN(crop.start_date)}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <PdfReportButton
              mode="crop"
              farmerName={farmer.name}
              crop={crop}
              expenses={expenses}
              harvests={harvests}
            />
            <button
              type="button"
              onClick={() => setStatusDialogOpen(true)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold shadow-xs transition-colors ${
                isCompleted
                  ? "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                  : "bg-emerald-700 text-white hover:bg-emerald-800"
              }`}
            >
              {isCompleted ? (
                <>
                  <RotateCcw className="h-4 w-4" />
                  <span>Reopen Crop</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Mark Crop as Completed</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* 4 Financial Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="rounded-2xl bg-white p-4 sm:p-5 border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase">
              <span>Total Spent</span>
              <IndianRupee className="h-4 w-4 text-amber-600" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-slate-900">
              {formatINR(crop.total_expenditure)}
            </p>
            <p className="mt-1 text-xs text-slate-500">{crop.expense_count} expense entries</p>
          </div>

          <div className="rounded-2xl bg-white p-4 sm:p-5 border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase">
              <span>Cost Per {crop.land_unit}</span>
              <Sprout className="h-4 w-4 text-emerald-700" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-emerald-700">
              {formatINR(crop.cost_per_acre)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {crop.land_area > 0
                ? `For ${crop.land_area} ${crop.land_unit}`
                : "Set land area > 0"}
            </p>
          </div>

          <div className="rounded-2xl bg-white p-4 sm:p-5 border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase">
              <span>Total Revenue</span>
              <TrendingUp className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-slate-900">
              {formatINR(crop.total_revenue)}
            </p>
            <p className="mt-1 text-xs text-slate-500">{crop.harvest_count} harvest sales</p>
          </div>

          <div className="rounded-2xl bg-white p-4 sm:p-5 border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase">
              <span>Net Profit / Loss</span>
              {crop.net_profit >= 0 ? (
                <TrendingUp className="h-4 w-4 text-emerald-600" />
              ) : (
                <TrendingDown className="h-4 w-4 text-red-600" />
              )}
            </div>
            <p
              className={`mt-2 text-2xl font-extrabold ${
                crop.net_profit >= 0 ? "text-emerald-700" : "text-red-600"
              }`}
            >
              {crop.net_profit >= 0 ? "+" : "-"}
              {formatINR(Math.abs(crop.net_profit))}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {crop.net_profit >= 0 ? "Net Profit" : "Net Loss / Pending Harvest"}
            </p>
          </div>
        </div>

        {/* Farmer Plain-Language Summary */}
        <div className="rounded-2xl bg-emerald-900 text-white p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-sm sm:text-base leading-relaxed">
            You invested{" "}
            <strong className="text-amber-300">{formatINR(crop.total_expenditure)}</strong> in{" "}
            <strong>{crop.crop_name}</strong> ({formatINR(crop.cost_per_acre)} per{" "}
            {crop.land_unit.toLowerCase()}), generated{" "}
            <strong className="text-emerald-300">{formatINR(crop.total_revenue)}</strong> in
            sales, and{" "}
            {crop.net_profit >= 0 ? (
              <>
                earned <strong className="text-emerald-300">{formatINR(crop.net_profit)}</strong>{" "}
                net profit.
              </>
            ) : (
              <>
                currently have a{" "}
                <strong className="text-amber-300">
                  {formatINR(Math.abs(crop.net_profit))}
                </strong>{" "}
                investment balance.
              </>
            )}
          </p>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {(
            [
              { id: "expenses", label: `Expenses (${expenses.length})` },
              { id: "analytics", label: "Analytics & Charts" },
              { id: "harvests", label: `Harvest & Sales (${harvests.length})` },
              { id: "summary", label: "Profit & Loss Report" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`shrink-0 rounded-xl px-4 py-2.5 text-sm font-bold transition-colors ${
                activeTab === tab.id
                  ? "bg-emerald-700 text-white shadow-xs"
                  : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* TAB 1: EXPENSES */}
        {activeTab === "expenses" && (
          <div className="space-y-6">
            {/* Quick-Add 18 Category Cards */}
            <section className="rounded-2xl bg-white p-5 border border-slate-200 shadow-xs space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-slate-900">
                    Quick Add Expense
                  </h2>
                  <p className="text-xs text-slate-500">
                    Tap any farming activity below to record an expense
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditingExpense(null);
                    setSelectedCategory(EXPENSE_CATEGORIES[0].id);
                    setExpenseModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs sm:text-sm font-bold text-white hover:bg-emerald-800"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add Expense</span>
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5">
                {EXPENSE_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setEditingExpense(null);
                      setSelectedCategory(cat.id);
                      setExpenseModalOpen(true);
                    }}
                    className={`group rounded-xl border ${cat.borderClass} ${cat.bgClass} p-3 text-left hover:shadow-sm active:scale-[0.98] transition-all flex flex-col gap-2`}
                  >
                    <div className={`${cat.textClass}`}>
                      <CategoryIcon category={cat.id} className="h-5 w-5" />
                    </div>
                    <span className="text-xs font-bold text-slate-800 leading-tight">
                      {cat.label}
                    </span>
                  </button>
                ))}
              </div>
            </section>

            {/* Expense Ledger */}
            <section className="rounded-2xl bg-white border border-slate-200 shadow-xs overflow-hidden">
              <div className="p-5 border-b border-slate-100 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <h2 className="text-base sm:text-lg font-bold text-slate-900">
                    Expense Ledger
                  </h2>
                  <span className="text-sm font-bold text-emerald-700">
                    Showing {filteredExpenses.length} entries • Total: {formatINR(filteredTotal)}
                  </span>
                </div>

                {/* Filters */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search description or vendor..."
                      className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                    />
                  </div>

                  <div className="relative">
                    <Filter className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <select
                      value={categoryFilter}
                      onChange={(e) => setCategoryFilter(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                    >
                      <option value="All">All Categories</option>
                      {EXPENSE_CATEGORIES.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <input
                    type="date"
                    value={dateFrom}
                    onChange={(e) => setDateFrom(e.target.value)}
                    aria-label="Filter from date"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                  />

                  <input
                    type="date"
                    value={dateTo}
                    onChange={(e) => setDateTo(e.target.value)}
                    aria-label="Filter to date"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>
              </div>

              {filteredExpenses.length === 0 ? (
                <div className="p-10 text-center text-sm text-slate-500">
                  {expenses.length === 0
                    ? "No expenses recorded yet. Tap any category above to add your first expense!"
                    : "No expenses match your current filters."}
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {filteredExpenses.map((exp) => {
                    const meta = CATEGORY_MAP[exp.category];
                    return (
                      <div
                        key={exp.id}
                        className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70"
                      >
                        <div className="flex items-start gap-3">
                          <div
                            className={`rounded-xl p-2.5 shrink-0 ${
                              meta?.bgClass ?? "bg-slate-100"
                            } ${meta?.textClass ?? "text-slate-700"}`}
                          >
                            <CategoryIcon category={exp.category} className="h-5 w-5" />
                          </div>
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-bold text-slate-900 text-sm sm:text-base">
                                {exp.description}
                              </span>
                              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                                {exp.category}
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                              <span>{formatDateIN(exp.expense_date)}</span>
                              {exp.quantity != null && (
                                <span>
                                  Qty: {formatNumberIN(exp.quantity)} {exp.unit ?? ""}
                                  {exp.unit_price != null
                                    ? ` @ ${formatINR(exp.unit_price)}`
                                    : ""}
                                </span>
                              )}
                              {exp.vendor_name && <span>Vendor: {exp.vendor_name}</span>}
                            </div>
                            {exp.notes && (
                              <p className="text-xs text-slate-500 italic">{exp.notes}</p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-3 pl-12 sm:pl-0">
                          <span className="text-base sm:text-lg font-extrabold text-slate-900">
                            {formatINR(exp.amount)}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingExpense(exp);
                                setSelectedCategory(exp.category);
                                setExpenseModalOpen(true);
                              }}
                              className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100"
                              aria-label="Edit expense"
                            >
                              <Edit3 className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteExpenseTarget(exp)}
                              className="rounded-lg border border-red-200 p-2 text-red-600 hover:bg-red-50"
                              aria-label="Delete expense"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}

        {/* TAB 2: ANALYTICS */}
        {activeTab === "analytics" && <CropAnalytics crop={crop} expenses={expenses} />}

        {/* TAB 3: HARVESTS */}
        {activeTab === "harvests" && (
          <HarvestSection cropId={crop.id} harvests={harvests} onRefresh={fetchCropData} />
        )}

        {/* TAB 4: PROFIT & LOSS SUMMARY */}
        {activeTab === "summary" && (
          <div className="rounded-2xl bg-white p-6 border border-slate-200 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div>
                <h2 className="text-xl font-extrabold text-slate-900">
                  Complete Crop Profit &amp; Loss Statement
                </h2>
                <p className="text-sm text-slate-500">
                  {crop.crop_name} • {crop.land_area} {crop.land_unit} • {crop.season}
                </p>
              </div>
              <PdfReportButton
                mode="crop"
                farmerName={farmer.name}
                crop={crop}
                expenses={expenses}
                harvests={harvests}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-xl bg-slate-50 p-4 border border-slate-200">
                <p className="text-xs font-semibold text-slate-500 uppercase">Total Investment</p>
                <p className="mt-1 text-2xl font-extrabold text-slate-900">
                  {formatINR(crop.total_expenditure)}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-4 border border-slate-200">
                <p className="text-xs font-semibold text-slate-500 uppercase">Cost Per Acre</p>
                <p className="mt-1 text-2xl font-extrabold text-emerald-700">
                  {formatINR(crop.cost_per_acre)}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-4 border border-slate-200">
                <p className="text-xs font-semibold text-slate-500 uppercase">
                  Total Harvest Revenue
                </p>
                <p className="mt-1 text-2xl font-extrabold text-slate-900">
                  {formatINR(crop.total_revenue)}
                </p>
              </div>
              <div
                className={`rounded-xl p-4 border ${
                  crop.net_profit >= 0
                    ? "bg-emerald-50 border-emerald-200"
                    : "bg-red-50 border-red-200"
                }`}
              >
                <p className="text-xs font-semibold text-slate-600 uppercase">
                  {crop.net_profit >= 0 ? "Net Profit" : "Net Loss"}
                </p>
                <p
                  className={`mt-1 text-2xl font-extrabold ${
                    crop.net_profit >= 0 ? "text-emerald-700" : "text-red-700"
                  }`}
                >
                  {crop.net_profit >= 0 ? "+" : "-"}
                  {formatINR(Math.abs(crop.net_profit))}
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-base font-bold text-slate-900">
                Category-Wise Investment Summary
              </h3>
              {categoryBreakdown.length === 0 ? (
                <p className="text-sm text-slate-500">No expenses recorded yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {categoryBreakdown.map((item) => (
                    <div key={item.category} className="space-y-1">
                      <div className="flex justify-between text-sm font-semibold">
                        <span className="text-slate-800">{item.category}</span>
                        <span className="text-slate-900">
                          {formatINR(item.total)} ({item.percentage}%)
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${item.percentage}%`,
                            backgroundColor: CATEGORY_MAP[item.category]?.color ?? "#059669",
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Modals */}
      <QuickExpenseModal
        open={expenseModalOpen}
        cropId={crop.id}
        initialCategory={selectedCategory}
        editingExpense={editingExpense}
        onClose={() => {
          setExpenseModalOpen(false);
          setEditingExpense(null);
        }}
        onSaved={() => {
          setExpenseModalOpen(false);
          setEditingExpense(null);
          fetchCropData();
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteExpenseTarget)}
        title="Delete Expense?"
        description={`Delete "${deleteExpenseTarget?.description}" (${formatINR(
          deleteExpenseTarget?.amount
        )})?`}
        confirmLabel="Yes, Delete"
        loading={deletingExpense}
        onConfirm={handleDeleteExpense}
        onCancel={() => setDeleteExpenseTarget(null)}
      />

      <ConfirmDialog
        open={statusDialogOpen}
        title={isCompleted ? "Reopen Crop Cycle?" : "Mark Crop as Completed?"}
        description={
          isCompleted
            ? "This will set the crop status back to Active so you can continue tracking ongoing operations."
            : "Completing this crop marks the harvest cycle as finished. All historical expenses, revenue, and PDF reports remain accessible."
        }
        confirmLabel={isCompleted ? "Reopen Crop" : "Yes, Mark Completed"}
        variant="primary"
        loading={updatingStatus}
        onConfirm={handleToggleStatus}
        onCancel={() => setStatusDialogOpen(false)}
      />
    </div>
  );
}
