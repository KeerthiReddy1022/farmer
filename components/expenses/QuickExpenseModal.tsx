"use client";

import { useEffect, useState } from "react";
import { IndianRupee, X } from "lucide-react";
import { toast } from "sonner";
import { CATEGORY_MAP, EXPENSE_CATEGORIES, EXPENSE_UNITS } from "@/lib/constants";
import { todayISO } from "@/lib/utils";
import { CategoryIcon } from "@/components/ui/CategoryIcon";
import type { Expense } from "@/types/database";

interface QuickExpenseModalProps {
  open: boolean;
  cropId: string;
  initialCategory?: string;
  editingExpense?: Expense | null;
  onClose: () => void;
  onSaved: () => void;
}

export function QuickExpenseModal({
  open,
  cropId,
  initialCategory,
  editingExpense,
  onClose,
  onSaved,
}: QuickExpenseModalProps) {
  const [category, setCategory] = useState(initialCategory || EXPENSE_CATEGORIES[0].id);
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [quantity, setQuantity] = useState("");
  const [unit, setUnit] = useState("kg");
  const [unitPrice, setUnitPrice] = useState("");
  const [vendorName, setVendorName] = useState("");
  const [expenseDate, setExpenseDate] = useState(todayISO());
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editingExpense) {
      setCategory(editingExpense.category);
      setDescription(editingExpense.description);
      setAmount(String(editingExpense.amount));
      setQuantity(editingExpense.quantity != null ? String(editingExpense.quantity) : "");
      setUnit(
        editingExpense.unit ||
          CATEGORY_MAP[editingExpense.category]?.defaultUnit ||
          "units"
      );
      setUnitPrice(editingExpense.unit_price != null ? String(editingExpense.unit_price) : "");
      setVendorName(editingExpense.vendor_name ?? "");
      setExpenseDate(editingExpense.expense_date.split("T")[0]);
      setNotes(editingExpense.notes ?? "");
    } else {
      const cat = initialCategory || EXPENSE_CATEGORIES[0].id;
      setCategory(cat);
      setDescription("");
      setAmount("");
      setQuantity("");
      setUnit(CATEGORY_MAP[cat]?.defaultUnit ?? "kg");
      setUnitPrice("");
      setVendorName("");
      setExpenseDate(todayISO());
      setNotes("");
    }
  }, [open, initialCategory, editingExpense]);

  // Auto-calculate amount if both quantity and unitPrice are entered
  const handleQtyOrPriceChange = (newQty: string, newPrice: string) => {
    setQuantity(newQty);
    setUnitPrice(newPrice);
    const q = Number(newQty);
    const p = Number(newPrice);
    if (newQty !== "" && newPrice !== "" && Number.isFinite(q) && Number.isFinite(p) && q > 0 && p >= 0) {
      setAmount(String(Math.round(q * p * 100) / 100));
    }
  };

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numAmount = Number(amount);
    if (!description.trim()) {
      toast.error("Please enter a short description");
      return;
    }
    if (!Number.isFinite(numAmount) || numAmount <= 0) {
      toast.error("Amount must be greater than ₹0");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        crop_id: cropId,
        category,
        description: description.trim(),
        amount: numAmount,
        quantity: quantity !== "" ? Number(quantity) : null,
        unit: quantity !== "" ? unit : null,
        unit_price: unitPrice !== "" ? Number(unitPrice) : null,
        vendor_name: vendorName.trim() || null,
        expense_date: expenseDate,
        notes: notes.trim() || null,
      };

      const url = editingExpense ? `/api/expenses/${editingExpense.id}` : "/api/expenses";
      const method = editingExpense ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        toast.error(data.error ?? "Failed to save expense");
        setSaving(false);
        return;
      }

      toast.success(editingExpense ? "Expense updated!" : "Expense added to khata!");
      onSaved();
    } catch {
      toast.error("Network error saving expense");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full sm:max-w-lg max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white p-6 shadow-2xl border border-slate-200">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="rounded-xl bg-emerald-100 p-2 text-emerald-700">
              <CategoryIcon category={category} className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">
                {editingExpense ? "Edit Expense" : "Record Crop Expense"}
              </h3>
              <p className="text-xs text-slate-500">{category}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="block text-sm font-semibold text-slate-800 mb-1">
              Expense Category *
            </label>
            <select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                if (!editingExpense) {
                  setUnit(CATEGORY_MAP[e.target.value]?.defaultUnit ?? "units");
                }
              }}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium focus:border-emerald-600 focus:outline-none"
            >
              {EXPENSE_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-800 mb-1">
              Description *
            </label>
            <input
              type="text"
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. 4 bags Urea, Drip lateral pipe, 5 labourers"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-medium focus:border-emerald-600 focus:outline-none"
            />
          </div>

          {/* Optional Qty / Unit / Unit Price */}
          <div className="grid grid-cols-3 gap-3 rounded-xl bg-slate-50 p-3 border border-slate-200">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Quantity
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={quantity}
                onChange={(e) => handleQtyOrPriceChange(e.target.value, unitPrice)}
                placeholder="e.g. 2"
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Unit</label>
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              >
                {EXPENSE_UNITS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Rate (₹/unit)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={unitPrice}
                onChange={(e) => handleQtyOrPriceChange(quantity, e.target.value)}
                placeholder="e.g. 300"
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-1">
                Total Amount (₹) *
              </label>
              <div className="relative">
                <IndianRupee className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-emerald-700" />
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0"
                  className="w-full rounded-xl border-2 border-emerald-200 bg-emerald-50/30 pl-9 pr-3.5 py-2.5 text-base font-bold text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-1">
                Expense Date *
              </label>
              <input
                type="date"
                required
                value={expenseDate}
                onChange={(e) => setExpenseDate(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-medium focus:border-emerald-600 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-800 mb-1">
              Vendor / Shop Name (Optional)
            </label>
            <input
              type="text"
              value={vendorName}
              onChange={(e) => setVendorName(e.target.value)}
              placeholder="e.g. Kisan Agro Kendra"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-800 mb-1">
              Additional Notes (Optional)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Bill number, payment mode (Cash/UPI), etc."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
            />
          </div>

          <div className="pt-2 flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="w-full sm:w-auto rounded-xl border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="w-full sm:w-auto rounded-xl bg-emerald-700 px-6 py-3 text-sm font-bold text-white shadow-sm hover:bg-emerald-800 disabled:opacity-50"
            >
              {saving ? "Saving..." : editingExpense ? "Update Expense" : "Save Expense"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
