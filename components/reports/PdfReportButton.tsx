"use client";

import { FileDown } from "lucide-react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { toast } from "sonner";
import { calculateCategoryBreakdown } from "@/lib/calculations";
import { formatDateIN, formatNumberIN } from "@/lib/utils";
import type { CropWithFinancials, Expense, Harvest } from "@/types/database";

function formatPdfINR(amount: number): string {
  const num = Number(amount || 0);
  const formatted = new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: num % 1 === 0 ? 0 : 2,
  }).format(num);
  return `Rs. ${formatted}`;
}

interface CropPdfProps {
  mode: "crop";
  farmerName: string;
  crop: CropWithFinancials;
  expenses: Expense[];
  harvests: Harvest[];
}

interface DashboardPdfProps {
  mode: "dashboard";
  farmerName: string;
  crops: CropWithFinancials[];
}

type PdfReportButtonProps = (CropPdfProps | DashboardPdfProps) & {
  className?: string;
};

export function PdfReportButton(props: PdfReportButtonProps) {
  const handleDownload = () => {
    try {
      const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
      const generatedDate = new Intl.DateTimeFormat("en-IN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      }).format(new Date());

      // Header Banner
      doc.setFillColor(20, 83, 45); // Deep agricultural green
      doc.rect(0, 0, 210, 26, "F");
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(18);
      doc.setFont("helvetica", "bold");
      doc.text("KrishiKhata", 14, 12);
      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      doc.text("Farmer Crop Expenditure & Profit Report", 14, 19);
      doc.text(`Generated: ${generatedDate}`, 196, 12, { align: "right" });
      doc.text(`Farmer: ${props.farmerName}`, 196, 19, { align: "right" });

      if (props.mode === "crop") {
        const { crop, expenses, harvests } = props;
        const categories = calculateCategoryBreakdown(expenses);

        // Crop Overview
        doc.setTextColor(15, 23, 42);
        doc.setFontSize(14);
        doc.setFont("helvetica", "bold");
        doc.text(
          `${crop.crop_name}${crop.crop_variety ? ` (${crop.crop_variety})` : ""}`,
          14,
          36
        );

        doc.setFontSize(10);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(71, 85, 105);
        doc.text(
          `Land: ${crop.land_area} ${crop.land_unit}  |  Season: ${crop.season}  |  Start Date: ${formatDateIN(crop.start_date)}  |  Status: ${crop.status}`,
          14,
          43
        );

        // Financial Summary Table
        autoTable(doc, {
          startY: 49,
          head: [["Total Investment", "Cost Per Acre", "Total Revenue", "Net Profit / Loss"]],
          body: [
            [
              formatPdfINR(crop.total_expenditure),
              formatPdfINR(crop.cost_per_acre),
              formatPdfINR(crop.total_revenue),
              `${crop.net_profit >= 0 ? "+" : "-"}${formatPdfINR(Math.abs(crop.net_profit))}`,
            ],
          ],
          theme: "grid",
          headStyles: { fillColor: [5, 150, 105], textColor: 255, fontStyle: "bold" },
          styles: { fontSize: 10, cellPadding: 3.5, halign: "center" },
        });

        let currentY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;

        // Category-wise Expenditure
        doc.setTextColor(15, 23, 42);
        doc.setFontSize(12);
        doc.setFont("helvetica", "bold");
        doc.text("Category-Wise Expenditure", 14, currentY);

        if (categories.length > 0) {
          autoTable(doc, {
            startY: currentY + 3,
            head: [["Category", "Entries", "Share (%)", "Total Amount"]],
            body: categories.map((c) => [
              c.category,
              String(c.count),
              `${c.percentage}%`,
              formatPdfINR(c.total),
            ]),
            theme: "striped",
            headStyles: { fillColor: [20, 83, 45], textColor: 255 },
            styles: { fontSize: 9, cellPadding: 2.5 },
            columnStyles: { 3: { halign: "right" } },
          });
          currentY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;
        } else {
          doc.setFontSize(9.5);
          doc.setFont("helvetica", "normal");
          doc.text("No expenses recorded yet.", 14, currentY + 6);
          currentY += 12;
        }

        // Expense Ledger
        doc.setFontSize(12);
        doc.setFont("helvetica", "bold");
        doc.text(`Detailed Expense Ledger (${expenses.length})`, 14, currentY);

        if (expenses.length > 0) {
          autoTable(doc, {
            startY: currentY + 3,
            head: [["Date", "Category", "Description", "Qty / Vendor", "Amount"]],
            body: expenses.map((e) => [
              formatDateIN(e.expense_date),
              e.category,
              e.description,
              [
                e.quantity ? `${formatNumberIN(e.quantity)} ${e.unit ?? ""}`.trim() : "",
                e.vendor_name ?? "",
              ]
                .filter(Boolean)
                .join(" • ") || "—",
              formatPdfINR(Number(e.amount)),
            ]),
            theme: "striped",
            headStyles: { fillColor: [20, 83, 45], textColor: 255 },
            styles: { fontSize: 8.5, cellPadding: 2.5 },
            columnStyles: { 4: { halign: "right" } },
          });
          currentY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;
        } else {
          doc.setFontSize(9.5);
          doc.setFont("helvetica", "normal");
          doc.text("No expense entries.", 14, currentY + 6);
          currentY += 12;
        }

        // Harvest Records
        if (currentY > 250) {
          doc.addPage();
          currentY = 20;
        }
        doc.setFontSize(12);
        doc.setFont("helvetica", "bold");
        doc.text(`Harvest & Sales Records (${harvests.length})`, 14, currentY);

        if (harvests.length > 0) {
          autoTable(doc, {
            startY: currentY + 3,
            head: [["Date", "Quantity", "Rate / Unit", "Buyer", "Total Revenue"]],
            body: harvests.map((h) => [
              formatDateIN(h.harvest_date),
              `${formatNumberIN(h.quantity)} ${h.quantity_unit}`,
              formatPdfINR(Number(h.selling_price_per_unit)),
              h.buyer_name || "—",
              formatPdfINR(Number(h.total_amount)),
            ]),
            theme: "striped",
            headStyles: { fillColor: [217, 119, 6], textColor: 255 },
            styles: { fontSize: 8.5, cellPadding: 2.5 },
            columnStyles: { 4: { halign: "right" } },
          });
        } else {
          doc.setFontSize(9.5);
          doc.setFont("helvetica", "normal");
          doc.text("No harvest records added yet.", 14, currentY + 6);
        }

        const safeName = crop.crop_name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
        doc.save(`krishikhata-${safeName}-report.pdf`);
      } else {
        const { crops } = props;
        const totalInv = crops.reduce((s, c) => s + c.total_expenditure, 0);
        const totalRev = crops.reduce((s, c) => s + c.total_revenue, 0);
        const totalProfit = totalRev - totalInv;

        doc.setTextColor(15, 23, 42);
        doc.setFontSize(14);
        doc.setFont("helvetica", "bold");
        doc.text("All Crops Financial Summary", 14, 36);

        autoTable(doc, {
          startY: 42,
          head: [["Total Crops", "Total Investment", "Total Revenue", "Overall Profit / Loss"]],
          body: [
            [
              String(crops.length),
              formatPdfINR(totalInv),
              formatPdfINR(totalRev),
              `${totalProfit >= 0 ? "+" : "-"}${formatPdfINR(Math.abs(totalProfit))}`,
            ],
          ],
          theme: "grid",
          headStyles: { fillColor: [5, 150, 105], textColor: 255, fontStyle: "bold" },
          styles: { fontSize: 10, cellPadding: 3.5, halign: "center" },
        });

        const nextY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;
        doc.setFontSize(12);
        doc.setFont("helvetica", "bold");
        doc.text("Crop-Wise Breakdown", 14, nextY);

        autoTable(doc, {
          startY: nextY + 3,
          head: [["Crop", "Land", "Season", "Status", "Spent", "Cost/Acre", "Revenue", "Profit/Loss"]],
          body: crops.map((c) => [
            c.crop_name,
            `${c.land_area} ${c.land_unit}`,
            c.season,
            c.status,
            formatPdfINR(c.total_expenditure),
            formatPdfINR(c.cost_per_acre),
            formatPdfINR(c.total_revenue),
            `${c.net_profit >= 0 ? "+" : "-"}${formatPdfINR(Math.abs(c.net_profit))}`,
          ]),
          theme: "striped",
          headStyles: { fillColor: [20, 83, 45], textColor: 255 },
          styles: { fontSize: 8.5, cellPadding: 2.5 },
        });

        doc.save("krishikhata-all-crops-summary.pdf");
      }

      toast.success("PDF report downloaded!");
    } catch (err) {
      console.error("PDF generation error:", err);
      toast.error("Could not generate PDF report");
    }
  };

  return (
    <button
      type="button"
      onClick={handleDownload}
      className={
        props.className ??
        "inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-700 bg-white px-4 py-2.5 text-sm font-semibold text-emerald-800 shadow-xs hover:bg-emerald-50 transition-colors"
      }
    >
      <FileDown className="h-4 w-4" />
      <span>Download PDF Report</span>
    </button>
  );
}
