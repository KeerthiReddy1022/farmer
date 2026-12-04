"use client";

import { useEffect, useState } from "react";
import { Sprout, X } from "lucide-react";
import { toast } from "sonner";
import { LAND_UNITS, SEASONS } from "@/lib/constants";
import { todayISO } from "@/lib/utils";
import type { Crop, CropSeason } from "@/types/database";

interface CropFormModalProps {
  open: boolean;
  editingCrop?: Crop | null;
  onClose: () => void;
  onSaved: (crop: Crop, isEdit: boolean) => void;
}

export function CropFormModal({ open, editingCrop, onClose, onSaved }: CropFormModalProps) {
  const [cropName, setCropName] = useState("");
  const [cropVariety, setCropVariety] = useState("");
  const [landArea, setLandArea] = useState("1");
  const [landUnit, setLandUnit] = useState("Acres");
  const [season, setSeason] = useState<CropSeason>("Kharif");
  const [startDate, setStartDate] = useState(todayISO());
  const [expectedHarvestDate, setExpectedHarvestDate] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (editingCrop) {
      setCropName(editingCrop.crop_name);
      setCropVariety(editingCrop.crop_variety ?? "");
      setLandArea(String(editingCrop.land_area));
      setLandUnit(editingCrop.land_unit || "Acres");
      setSeason(editingCrop.season);
      setStartDate(editingCrop.start_date.split("T")[0]);
      setExpectedHarvestDate(
        editingCrop.expected_harvest_date ? editingCrop.expected_harvest_date.split("T")[0] : ""
      );
      setNotes(editingCrop.notes ?? "");
    } else {
      setCropName("");
      setCropVariety("");
      setLandArea("1");
      setLandUnit("Acres");
      setSeason("Kharif");
      setStartDate(todayISO());
      setExpectedHarvestDate("");
      setNotes("");
    }
  }, [editingCrop, open]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cropName.trim()) {
      toast.error("Please enter a crop name");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        crop_name: cropName.trim(),
        crop_variety: cropVariety.trim() || null,
        land_area: Number(landArea),
        land_unit: landUnit,
        season,
        start_date: startDate,
        expected_harvest_date: expectedHarvestDate || null,
        notes: notes.trim() || null,
      };

      const url = editingCrop ? `/api/crops/${editingCrop.id}` : "/api/crops";
      const method = editingCrop ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        toast.error(data.error ?? "Failed to save crop");
        setSaving(false);
        return;
      }

      toast.success(editingCrop ? "Crop updated!" : "New crop cycle started!");
      onSaved(data.crop, Boolean(editingCrop));
    } catch {
      toast.error("Network error while saving crop");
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
              <Sprout className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">
                {editingCrop ? "Edit Crop Details" : "Start New Crop Cycle"}
              </h3>
              <p className="text-xs text-slate-500">
                Track every rupee spent on this crop separately
              </p>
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
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-1">
                Crop Name *
              </label>
              <input
                type="text"
                required
                value={cropName}
                onChange={(e) => setCropName(e.target.value)}
                placeholder="e.g. Tomato, Onion, Cotton"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-medium focus:border-emerald-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-1">
                Variety (Optional)
              </label>
              <input
                type="text"
                value={cropVariety}
                onChange={(e) => setCropVariety(e.target.value)}
                placeholder="e.g. Abhinav, Nasik Red"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-medium focus:border-emerald-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-1">
                Land Area *
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={landArea}
                onChange={(e) => setLandArea(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-medium focus:border-emerald-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-1">Unit</label>
              <select
                value={landUnit}
                onChange={(e) => setLandUnit(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium focus:border-emerald-600 focus:outline-none"
              >
                {LAND_UNITS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-span-2 sm:col-span-1">
              <label className="block text-sm font-semibold text-slate-800 mb-1">Season</label>
              <select
                value={season}
                onChange={(e) => setSeason(e.target.value as CropSeason)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium focus:border-emerald-600 focus:outline-none"
              >
                {SEASONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-1">
                Start Date *
              </label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-medium focus:border-emerald-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-1">
                Expected Harvest Date
              </label>
              <input
                type="date"
                value={expectedHarvestDate}
                onChange={(e) => setExpectedHarvestDate(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-medium focus:border-emerald-600 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-800 mb-1">
              Additional Notes
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Plot location, irrigation type, or remarks..."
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
              {saving
                ? "Saving..."
                : editingCrop
                  ? "Save Changes"
                  : "Create Crop & Track Expenses"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
