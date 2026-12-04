export type CropSeason = "Kharif" | "Rabi" | "Zaid" | "Other";
export type CropStatus = "Active" | "Completed";

export interface Farmer {
  id: string;
  name: string;
  phone: string;
  created_at: string;
  updated_at: string;
}

export interface Crop {
  id: string;
  farmer_id: string;
  crop_name: string;
  crop_variety: string | null;
  land_area: number;
  land_unit: string;
  season: CropSeason;
  start_date: string;
  expected_harvest_date: string | null;
  actual_harvest_date: string | null;
  status: CropStatus;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface Expense {
  id: string;
  crop_id: string;
  farmer_id: string;
  category: string;
  description: string;
  amount: number;
  quantity: number | null;
  unit: string | null;
  unit_price: number | null;
  vendor_name: string | null;
  expense_date: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface Harvest {
  id: string;
  crop_id: string;
  farmer_id: string;
  harvest_date: string;
  quantity: number;
  quantity_unit: string;
  selling_price_per_unit: number;
  total_amount: number;
  buyer_name: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface CropWithFinancials extends Crop {
  total_expenditure: number;
  total_revenue: number;
  net_profit: number;
  cost_per_acre: number;
  expense_count: number;
  harvest_count: number;
}

export interface CategorySummary {
  category: string;
  total: number;
  percentage: number;
  count: number;
}

export interface SessionFarmer {
  id: string;
  name: string;
  phone: string;
}
