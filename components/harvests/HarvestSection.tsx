"use client";

import { useMemo, useState } from "react";
import { Edit3, Plus, Trash2, Wheat, X } from "lucide-react";
import { toast } from "sonner";
import { HARVEST_UNITS } from "@/lib/constants";
import { calculateHarvestStats } from "@/lib/calculations";
import { formatDateIN, formatINR, formatNumberIN, todayISO } from "@/lib/utils";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import type { Harvest } from "@/types/database";

interface HarvestSectionProps {
  cropId: string;
  harvests: Harvest[];
  onRefresh: () => void;
}

export function HarvestSection({ cropId, harvests, onRefresh }: HarvestSectionProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Harvest | null>(null);
  const [harvestDate, setHarvestDate] = useState(todayISO());
  const [quantity, setQuantity] = useState("");
  const [quantityUnit, setQuantityUnit] = useState("Quintal");
  const [sellingPrice, setSellingPrice] = useState("");
  const [buyerName, setBuyerName] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Harvest | null>(null);
  const [deleting, setDeleting] = useState(false);

  const stats = useMemo(() => calculateHarvestStats(harvests), [harvests]);

  const liveTotal = useMemo(() => {
    const q = Number(quantity);
    const p = Number(sellingPrice);
    if (!Number.isFinite(q) || !Number.isFinite(p) || q <= 0 || p < 0) return 0;
    return Math.round(q * p * 100) / 100;
  }, [quantity, sellingPrice]);

  const openNewForm = () => {
    setEditing(null);
    setHarvestDate(todayISO());
    setQuantity("");
    setQuantityUnit("Quintal");
    setSellingPrice("");
    setBuyerName("");
    setNotes("");
    setFormOpen(true);
  };

  const openEditForm = (h: Harvest) => {
    setEditing(h);
    setHarvestDate(h.harvest_date.split("T")[0]);
    setQuantity(String(h.quantity));
    setQuantityUnit(h.quantity_unit);
    setSellingPrice(String(h.selling_price_per_unit));
    setBuyerName(h.buyer_name ?? "");
    setNotes(h.notes ?? "");
    setFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = Number(quantity);
    const p = Number(sellingPrice);
    if (!Number.isFinite(q) || q <= 0) {
      toast.error("Please enter a valid harvested quantity");
      return;
    }
    if (!Number.isFinite(p) || p < 0) {
      toast.error("Selling price cannot be negative");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        crop_id: cropId,
        harvest_date: harvestDate,
        quantity: q,
        quantity_unit: quantityUnit,
        selling_price_per_unit: p,
        buyer_name: buyerName.trim() || null,
        notes: notes.trim() || null,
      };

      const url = editing ? `/api/harvests/${editing.id}` : "/api/harvests";
      const method = editing ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        toast.error(data.error ?? "Failed to save harvest record");
        setSaving(false);
        return;
      }

      toast.success(editing ? "Harvest updated!" : "Harvest sale recorded!");
      setFormOpen(false);
      setEditing(null);
      onRefresh();
    } catch {
      toast.error("Network error saving harvest");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/harvests/${deleteTarget.id}`, { method: "DELETE" });
      if (!res.ok) {
        toast.error("Failed to delete harvest record");
      } else {
        toast.success("Harvest record deleted");
        setDeleteTarget(null);
        onRefresh();
      }
    } catch {
      toast.error("Network error deleting harvest");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Harvest Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-2xl bg-white p-4 border border-slate-200 shadow-xs">
          <p className="text-xs font-semibold text-slate-500 uppercase">Total Revenue</p>
          <p className="mt-1 text-xl font-extrabold text-emerald-700">
            {formatINR(stats.totalRevenue)}
          </p>
        </div>
        <div className="rounded-2xl bg-white p-4 border border-slate-200 shadow-xs">
          <p className="text-xs font-semibold text-slate-500 uppercase">Total Quantity</p>
          <p className="mt-1 text-xl font-extrabold text-slate-900">
            {formatNumberIN(stats.totalQuantity)} {harvests.length > 0 ? stats.primaryUnit : ""}
          </p>
        </div>
        <div className="rounded-2xl bg-white p-4 border border-slate-200 shadow-xs">
          <p className="text-xs font-semibold text-slate-500 uppercase">Avg Selling Rate</p>
          <p className="mt-1 text-xl font-extrabold text-amber-700">
            {formatINR(stats.averagePrice)}
          </p>
        </div>
        <div className="rounded-2xl bg-white p-4 border border-slate-200 shadow-xs">
          <p className="text-xs font-semibold text-slate-500 uppercase">Harvest Batches</p>
          <p className="mt-1 text-xl font-extrabold text-slate-900">{stats.count}</p>
        </div>
      </div>

      {/* Add Harvest Button */}
      <div className="flex items-center justify-between">
        <h3 className="text-base font-bold text-slate-900">Harvest &amp; Sales Records</h3>
        <button
          type="button"
          onClick={openNewForm}
          className="inline-flex items-center gap-2 rounded-xl bg-amber-600 px-4 py-2.5 text-sm font-bold text-white shadow-xs hover:bg-amber-700"
        >
          <Plus className="h-4 w-4" />
          <span>Record Harvest Sale</span>
        </button>
      </div>

      {/* Harvest List */}
      {harvests.length === 0 ? (
        <div className="rounded-2xl bg-white border-2 border-dashed border-amber-200 p-8 text-center space-y-3">
          <div className="mx-auto w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Wheat className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <h4 className="text-base font-bold text-slate-900">No harvest sales recorded yet</h4>
            <p className="text-sm text-slate-500 max-w-md mx-auto">
              Record one or more harvest batches when you sell your produce to automatically
              calculate your net profit or loss.
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {harvests.map((h) => (
            <div
              key={h.id}
              className="rounded-2xl bg-white p-4 border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-lg bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-900">
                    {formatDateIN(h.harvest_date)}
                  </span>
                  <span className="text-sm font-bold text-slate-900">
                    {formatNumberIN(h.quantity)} {h.quantity_unit} @{" "}
                    {formatINR(h.selling_price_per_unit)}/{h.quantity_unit}
                  </span>
                </div>
                {(h.buyer_name || h.notes) && (
                  <p className="text-xs text-slate-500">
                    {[h.buyer_name ? `Buyer: ${h.buyer_name}` : "", h.notes ?? ""]
                      .filter(Boolean)
                      .join(" • ")}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-3">
                <span className="text-lg font-extrabold text-emerald-700">
                  +{formatINR(h.total_amount)}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEditForm(h)}
                    className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100"
                    aria-label="Edit harvest"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(h)}
                    className="rounded-lg border border-red-200 p-2 text-red-600 hover:bg-red-50"
                    aria-label="Delete harvest"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Harvest Modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full sm:max-w-lg max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="text-lg font-bold text-slate-900">
                {editing ? "Edit Harvest Sale" : "Record Harvest Sale"}
              </h3>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1">
                  Harvest Date *
                </label>
                <input
                  type="date"
                  required
                  value={harvestDate}
                  onChange={(e) => setHarvestDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold text-slate-800 mb-1">
                    Quantity Harvested *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    placeholder="e.g. 25"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-800 mb-1">Unit *</label>
                  <select
                    value={quantityUnit}
                    onChange={(e) => setQuantityUnit(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
                  >
                    {HARVEST_UNITS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1">
                  Selling Price per {quantityUnit} (₹) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={sellingPrice}
                  onChange={(e) => setSellingPrice(e.target.value)}
                  placeholder="e.g. 2400"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 flex items-center justify-between">
                <span className="text-sm font-semibold text-emerald-900">
                  Calculated Harvest Revenue
                </span>
                <span className="text-xl font-extrabold text-emerald-700">
                  {formatINR(liveTotal)}
                </span>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1">
                  Buyer / Mandi Name (Optional)
                </label>
                <input
                  type="text"
                  value={buyerName}
                  onChange={(e) => setBuyerName(e.target.value)}
                  placeholder="e.g. APMC Market Yard"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1">
                  Notes (Optional)
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Grade A quality, transport details..."
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div className="pt-2 flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="w-full sm:w-auto rounded-xl border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="w-full sm:w-auto rounded-xl bg-amber-600 px-6 py-3 text-sm font-bold text-white hover:bg-amber-700 disabled:opacity-50"
                >
                  {saving ? "Saving..." : editing ? "Update Harvest" : "Save Harvest Sale"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Harvest Record?"
        description="Are you sure you want to remove this harvest sale record? Your total revenue and net profit will be recalculated."
        confirmLabel="Yes, Delete"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
