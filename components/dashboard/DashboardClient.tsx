"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Edit3,
  IndianRupee,
  Layers,
  LogOut,
  MapPin,
  Plus,
  Sprout,
  Trash2,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { toast } from "sonner";
import { CropFormModal } from "./CropFormModal";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { SupabaseSetupBanner } from "@/components/ui/SupabaseSetupBanner";
import { PdfReportButton } from "@/components/reports/PdfReportButton";
import { formatDateIN, formatINR } from "@/lib/utils";
import type { Crop, CropWithFinancials, SessionFarmer } from "@/types/database";

interface DashboardClientProps {
  farmer: SessionFarmer;
  supabaseConfigured: boolean;
}

export function DashboardClient({ farmer, supabaseConfigured }: DashboardClientProps) {
  const router = useRouter();
  const [crops, setCrops] = useState<CropWithFinancials[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<"All" | "Active" | "Completed">("All");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCrop, setEditingCrop] = useState<Crop | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CropWithFinancials | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const fetchCrops = useCallback(async () => {
    if (!supabaseConfigured) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/crops");
      if (res.status === 401) {
        router.push("/login");
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Failed to load crops");
      } else {
        setCrops(data.crops ?? []);
      }
    } catch {
      toast.error("Network error loading crops");
    } finally {
      setLoading(false);
    }
  }, [router, supabaseConfigured]);

  useEffect(() => {
    fetchCrops();
  }, [fetchCrops]);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      toast.success("Logged out successfully");
      router.push("/login");
      router.refresh();
    } catch {
      toast.error("Failed to logout");
      setLoggingOut(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/crops/${deleteTarget.id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json();
        toast.error(data.error ?? "Failed to delete crop");
      } else {
        toast.success(`Deleted ${deleteTarget.crop_name}`);
        setCrops((prev) => prev.filter((c) => c.id !== deleteTarget.id));
        setDeleteTarget(null);
      }
    } catch {
      toast.error("Network error deleting crop");
    } finally {
      setDeleting(false);
    }
  };

  const handleCropSaved = (savedCrop: Crop, isEdit: boolean) => {
    setModalOpen(false);
    setEditingCrop(null);
    if (!isEdit) {
      // Automatically open the newly created crop's detail page
      router.push(`/crops/${savedCrop.id}`);
      return;
    }
    fetchCrops();
  };

  const summary = useMemo(() => {
    const totalInvestment = crops.reduce((s, c) => s + c.total_expenditure, 0);
    const totalRevenue = crops.reduce((s, c) => s + c.total_revenue, 0);
    const activeCount = crops.filter((c) => c.status === "Active").length;
    const completedCount = crops.filter((c) => c.status === "Completed").length;
    const netProfit = totalRevenue - totalInvestment;
    return { totalInvestment, totalRevenue, activeCount, completedCount, netProfit };
  }, [crops]);

  const filteredCrops = useMemo(() => {
    if (statusFilter === "All") return crops;
    return crops.filter((c) => c.status === statusFilter);
  }, [crops, statusFilter]);

  return (
    <div className="min-h-screen flex flex-col bg-[#f6f8f5]">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-emerald-900 text-white shadow-md">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3">
          <Link href="/dashboard" className="flex items-center gap-2.5">
            <div className="rounded-xl bg-amber-400 p-2 text-emerald-950 shadow-xs">
              <Sprout className="h-5 w-5" />
            </div>
            <div>
              <span className="text-xl font-extrabold tracking-tight">
                Krishi<span className="text-amber-300">Khata</span>
              </span>
              <p className="text-[11px] text-emerald-200 hidden sm:block">
                Crop Expenditure &amp; Profit Tracker
              </p>
            </div>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden md:flex flex-col items-end text-right pr-2 border-r border-emerald-700">
              <span className="text-sm font-semibold">{farmer.name}</span>
              <span className="text-xs text-emerald-200">+91 {farmer.phone}</span>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 px-3.5 py-2 text-sm font-semibold text-white transition-colors"
            >
              <LogOut className="h-4 w-4" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {!supabaseConfigured && <SupabaseSetupBanner />}

        {/* Welcome & Action Row */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              Namaste, {farmer.name}
            </h1>
            <p className="text-sm text-slate-600 mt-0.5">
              Monitor your crop investments, per-acre cost, and harvest profits.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {crops.length > 0 && (
              <PdfReportButton mode="dashboard" farmerName={farmer.name} crops={crops} />
            )}
            <button
              type="button"
              onClick={() => {
                setEditingCrop(null);
                setModalOpen(true);
              }}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-bold text-white shadow-md hover:bg-emerald-800 active:scale-[0.99] transition-all"
            >
              <Plus className="h-5 w-5" />
              <span>ADD NEW CROP</span>
            </button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
          <div className="col-span-2 lg:col-span-1 rounded-2xl bg-white p-4 sm:p-5 border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase tracking-wide">
              <span>Total Investment</span>
              <IndianRupee className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-slate-900">
              {formatINR(summary.totalInvestment)}
            </p>
            <p className="mt-1 text-xs text-slate-500">Across {crops.length} crops</p>
          </div>

          <div className="rounded-2xl bg-white p-4 sm:p-5 border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase tracking-wide">
              <span>Active Crops</span>
              <Layers className="h-4 w-4 text-amber-600" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-emerald-700">{summary.activeCount}</p>
            <p className="mt-1 text-xs text-slate-500">Currently growing</p>
          </div>

          <div className="rounded-2xl bg-white p-4 sm:p-5 border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase tracking-wide">
              <span>Completed</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-slate-900">{summary.completedCount}</p>
            <p className="mt-1 text-xs text-slate-500">Harvested cycles</p>
          </div>

          <div className="rounded-2xl bg-white p-4 sm:p-5 border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase tracking-wide">
              <span>Total Revenue</span>
              <TrendingUp className="h-4 w-4 text-amber-600" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-slate-900">
              {formatINR(summary.totalRevenue)}
            </p>
            <p className="mt-1 text-xs text-slate-500">From harvest sales</p>
          </div>

          <div className="col-span-2 lg:col-span-1 rounded-2xl bg-white p-4 sm:p-5 border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase tracking-wide">
              <span>Overall Profit/Loss</span>
              {summary.netProfit >= 0 ? (
                <TrendingUp className="h-4 w-4 text-emerald-600" />
              ) : (
                <TrendingDown className="h-4 w-4 text-red-600" />
              )}
            </div>
            <p
              className={`mt-2 text-2xl font-extrabold ${
                summary.netProfit >= 0 ? "text-emerald-700" : "text-red-600"
              }`}
            >
              {summary.netProfit >= 0 ? "+" : "-"}
              {formatINR(Math.abs(summary.netProfit))}
            </p>
            <p className="mt-1 text-xs text-slate-500">Revenue − Investment</p>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <h2 className="text-lg font-bold text-slate-900">Your Crop Cycles</h2>
          <div className="inline-flex rounded-xl bg-white p-1 border border-slate-200 shadow-xs">
            {(["All", "Active", "Completed"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`rounded-lg px-3.5 py-1.5 text-xs sm:text-sm font-semibold transition-colors ${
                  statusFilter === tab
                    ? "bg-emerald-700 text-white"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {/* Crop Cards Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-64 rounded-2xl bg-white border border-slate-200 p-5 animate-pulse space-y-4"
              >
                <div className="h-6 w-1/2 bg-slate-200 rounded" />
                <div className="h-4 w-1/3 bg-slate-100 rounded" />
                <div className="h-20 bg-slate-100 rounded-xl" />
                <div className="h-10 bg-slate-100 rounded-xl" />
              </div>
            ))}
          </div>
        ) : filteredCrops.length === 0 ? (
          <div className="rounded-3xl bg-white border-2 border-dashed border-emerald-200 p-10 text-center space-y-4">
            <div className="mx-auto w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <Sprout className="h-7 w-7" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-slate-900">
                {crops.length === 0 ? "No crops added yet" : `No ${statusFilter.toLowerCase()} crops`}
              </h3>
              <p className="text-sm text-slate-600 max-w-md mx-auto">
                Start your first crop cycle (e.g. Tomato, Onion, Cotton) to record seeds,
                fertilizers, drip irrigation, labour, and harvesting costs.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditingCrop(null);
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-800"
            >
              <Plus className="h-4 w-4" />
              <span>Start Your First Crop</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredCrops.map((crop) => {
              const isCompleted = crop.status === "Completed";
              const progressPct = isCompleted
                ? 100
                : Math.min(90, Math.max(15, crop.expense_count * 12));

              return (
                <div
                  key={crop.id}
                  className="rounded-2xl bg-white border border-slate-200 shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between overflow-hidden"
                >
                  <div className="p-5 space-y-4">
                    {/* Top Row */}
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-lg font-bold text-slate-900 leading-snug">
                          {crop.crop_name}
                        </h3>
                        {crop.crop_variety && (
                          <p className="text-xs font-medium text-slate-500">{crop.crop_variety}</p>
                        )}
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${
                          isCompleted
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {crop.status}
                      </span>
                    </div>

                    {/* Metadata */}
                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1 bg-slate-100 px-2.5 py-1 rounded-lg font-medium">
                        <MapPin className="h-3.5 w-3.5 text-emerald-700" />
                        {crop.land_area} {crop.land_unit}
                      </span>
                      <span className="inline-flex items-center gap-1 bg-slate-100 px-2.5 py-1 rounded-lg font-medium">
                        {crop.season}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5 text-slate-400" />
                        {formatDateIN(crop.start_date)}
                      </span>
                    </div>

                    {/* Financials Box */}
                    <div className="grid grid-cols-2 gap-3 rounded-xl bg-[#f6f8f5] p-3.5 border border-slate-100">
                      <div>
                        <p className="text-[11px] font-semibold text-slate-500 uppercase">
                          Total Spent
                        </p>
                        <p className="text-base font-extrabold text-slate-900">
                          {formatINR(crop.total_expenditure)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] font-semibold text-slate-500 uppercase">
                          Cost / Acre
                        </p>
                        <p className="text-base font-extrabold text-emerald-700">
                          {formatINR(crop.cost_per_acre)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] font-semibold text-slate-500 uppercase">
                          Revenue
                        </p>
                        <p className="text-sm font-bold text-slate-800">
                          {formatINR(crop.total_revenue)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] font-semibold text-slate-500 uppercase">
                          Profit / Loss
                        </p>
                        <p
                          className={`text-sm font-bold ${
                            crop.net_profit >= 0 ? "text-emerald-700" : "text-red-600"
                          }`}
                        >
                          {crop.net_profit >= 0 ? "+" : "-"}
                          {formatINR(Math.abs(crop.net_profit))}
                        </p>
                      </div>
                    </div>

                    {/* Progress Indicator */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px] font-medium text-slate-500">
                        <span>
                          {crop.expense_count} expenses • {crop.harvest_count} harvests
                        </span>
                        <span>{isCompleted ? "Cycle Completed" : "In Progress"}</span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            isCompleted ? "bg-emerald-600" : "bg-amber-500"
                          }`}
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Card Actions */}
                  <div className="border-t border-slate-100 bg-slate-50/70 px-4 py-3 flex items-center justify-between gap-2">
                    <Link
                      href={`/crops/${crop.id}`}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-emerald-800 transition-colors"
                    >
                      <span>View &amp; Add Expenses</span>
                      <ArrowUpRight className="h-4 w-4" />
                    </Link>

                    <button
                      type="button"
                      onClick={() => {
                        setEditingCrop(crop);
                        setModalOpen(true);
                      }}
                      className="rounded-xl border border-slate-200 bg-white p-2.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                      title="Edit Crop"
                      aria-label="Edit Crop"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setDeleteTarget(crop)}
                      className="rounded-xl border border-red-200 bg-white p-2.5 text-red-600 hover:bg-red-50"
                      title="Delete Crop"
                      aria-label="Delete Crop"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      <CropFormModal
        open={modalOpen}
        editingCrop={editingCrop}
        onClose={() => {
          setModalOpen(false);
          setEditingCrop(null);
        }}
        onSaved={handleCropSaved}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Crop Cycle?"
        description={`Are you sure you want to delete "${deleteTarget?.crop_name}"? All expenses and harvest records for this crop will also be permanently deleted.`}
        confirmLabel="Yes, Delete Crop"
        loading={deleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
