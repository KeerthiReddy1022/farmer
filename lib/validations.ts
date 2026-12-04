import { z } from "zod";
import { EXPENSE_CATEGORIES, SEASONS } from "./constants";

const categoryIds = EXPENSE_CATEGORIES.map((c) => c.id);

export const loginSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Please enter your name (at least 2 characters)")
    .max(80, "Name is too long"),
  phone: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number starting with 6-9"),
});

export const cropCreateSchema = z.object({
  crop_name: z.string().trim().min(1, "Crop name is required").max(100),
  crop_variety: z.string().trim().max(100).optional().nullable(),
  land_area: z.coerce
    .number()
    .min(0, "Land area cannot be negative")
    .max(100000, "Land area is too large"),
  land_unit: z.string().trim().min(1).max(30).default("Acres"),
  season: z.enum(SEASONS).default("Kharif"),
  start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Valid start date is required"),
  expected_harvest_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .nullable()
    .or(z.literal("")),
  notes: z.string().trim().max(1000).optional().nullable(),
});

export const cropUpdateSchema = cropCreateSchema.partial().extend({
  status: z.enum(["Active", "Completed"]).optional(),
  actual_harvest_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .nullable()
    .or(z.literal("")),
});

export const expenseSchema = z.object({
  crop_id: z.string().uuid("Invalid crop ID"),
  category: z
    .string()
    .trim()
    .refine((val) => categoryIds.includes(val), "Invalid expense category"),
  description: z.string().trim().min(1, "Description is required").max(200),
  amount: z.coerce
    .number()
    .positive("Amount must be greater than ₹0")
    .max(100000000, "Amount is too large"),
  quantity: z.coerce.number().min(0).optional().nullable(),
  unit: z.string().trim().max(30).optional().nullable(),
  unit_price: z.coerce.number().min(0).optional().nullable(),
  vendor_name: z.string().trim().max(120).optional().nullable(),
  expense_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Valid expense date is required"),
  notes: z.string().trim().max(1000).optional().nullable(),
});

export const expenseUpdateSchema = expenseSchema.omit({ crop_id: true }).partial();

export const harvestSchema = z.object({
  crop_id: z.string().uuid("Invalid crop ID"),
  harvest_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Valid harvest date is required"),
  quantity: z.coerce.number().positive("Quantity must be greater than 0"),
  quantity_unit: z.string().trim().min(1, "Unit is required").max(30),
  selling_price_per_unit: z.coerce.number().min(0, "Selling price cannot be negative"),
  buyer_name: z.string().trim().max(120).optional().nullable(),
  notes: z.string().trim().max(1000).optional().nullable(),
});

export const harvestUpdateSchema = harvestSchema.omit({ crop_id: true }).partial();
