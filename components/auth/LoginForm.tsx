"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, IndianRupee, Leaf, Phone, ShieldCheck, Sprout, TrendingUp, User } from "lucide-react";
import { toast } from "sonner";
import { SupabaseSetupBanner } from "@/components/ui/SupabaseSetupBanner";

export function LoginForm({ supabaseConfigured }: { supabaseConfigured: boolean }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handlePhoneChange = (value: string) => {
    const digitsOnly = value.replace(/\D/g, "").slice(0, 10);
    setPhone(digitsOnly);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (name.trim().length < 2) {
      setError("Please enter your full name (at least 2 characters).");
      return;
    }

    if (!/^[6-9]\d{9}$/.test(phone)) {
      setError("Please enter a valid 10-digit Indian mobile number.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), phone }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "Login failed. Please try again.");
        toast.error(data.error ?? "Login failed");
        setLoading(false);
        return;
      }

      toast.success(`Welcome to KrishiKhata, ${data.farmer.name}!`);
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Network error. Please check your connection and try again.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-950 via-emerald-900 to-green-800 flex flex-col justify-center py-8 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Hero Section */}
        <div className="lg:col-span-6 text-white space-y-6">
          <div className="inline-flex items-center gap-2.5 rounded-full bg-white/10 px-4 py-2 text-sm font-medium text-emerald-100 backdrop-blur-xs border border-white/15">
            <Sprout className="h-4 w-4 text-amber-300" />
            <span>Digital Crop Ledger for Indian Farmers</span>
          </div>

          <div className="space-y-3">
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
              Krishi<span className="text-amber-300">Khata</span>
            </h1>
            <p className="text-base sm:text-lg text-emerald-100/90 leading-relaxed max-w-xl">
              Track every rupee invested in your crop — from land preparation and seeds to drip
              irrigation, fertilizers, labour, and harvesting.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            <div className="rounded-2xl bg-white/10 p-4 border border-white/10 backdrop-blur-xs">
              <IndianRupee className="h-5 w-5 text-amber-300 mb-2" />
              <p className="font-semibold text-sm">Every Rupee Tracked</p>
              <p className="text-xs text-emerald-100/80 mt-1">18 farm expense categories</p>
            </div>
            <div className="rounded-2xl bg-white/10 p-4 border border-white/10 backdrop-blur-xs">
              <Leaf className="h-5 w-5 text-emerald-300 mb-2" />
              <p className="font-semibold text-sm">Cost Per Acre</p>
              <p className="text-xs text-emerald-100/80 mt-1">Instant per-acre insights</p>
            </div>
            <div className="rounded-2xl bg-white/10 p-4 border border-white/10 backdrop-blur-xs">
              <TrendingUp className="h-5 w-5 text-amber-300 mb-2" />
              <p className="font-semibold text-sm">Profit &amp; Loss</p>
              <p className="text-xs text-emerald-100/80 mt-1">Harvest sales &amp; PDF reports</p>
            </div>
          </div>
        </div>

        {/* Login Card */}
        <div className="lg:col-span-6">
          <div className="rounded-3xl bg-white p-6 sm:p-8 shadow-2xl border border-emerald-100 space-y-6">
            {!supabaseConfigured && <SupabaseSetupBanner />}

            <div>
              <h2 className="text-2xl font-bold text-slate-900">Farmer Login / Sign Up</h2>
              <p className="mt-1 text-sm text-slate-600">
                Enter your name and mobile number to open your crop khata. No password needed.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label
                  htmlFor="farmer-name"
                  className="block text-sm font-semibold text-slate-800 mb-1.5"
                >
                  Farmer Name
                </label>
                <div className="relative">
                  <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                  <input
                    id="farmer-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Ramesh Patil"
                    className="w-full rounded-xl border-2 border-slate-200 bg-slate-50/50 pl-11 pr-4 py-3.5 text-base font-medium text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none transition-colors"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="farmer-phone"
                  className="block text-sm font-semibold text-slate-800 mb-1.5"
                >
                  Mobile Number
                </label>
                <div className="flex rounded-xl border-2 border-slate-200 bg-slate-50/50 focus-within:border-emerald-600 focus-within:bg-white transition-colors overflow-hidden">
                  <span className="inline-flex items-center gap-1.5 px-3.5 bg-emerald-50 text-emerald-900 font-bold text-base border-r border-slate-200 select-none">
                    <Phone className="h-4 w-4 text-emerald-700" />
                    +91
                  </span>
                  <input
                    id="farmer-phone"
                    type="tel"
                    inputMode="numeric"
                    required
                    maxLength={10}
                    value={phone}
                    onChange={(e) => handlePhoneChange(e.target.value)}
                    placeholder="9876543210"
                    className="w-full bg-transparent px-4 py-3.5 text-base font-semibold tracking-wider text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  />
                </div>
                <p className="mt-1.5 text-xs text-slate-500">
                  Existing farmers are logged right back into their saved crops &amp; expenses.
                </p>
              </div>

              {error && (
                <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm font-medium text-red-700">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading || !supabaseConfigured}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-6 py-4 text-base font-bold text-white shadow-md hover:bg-emerald-800 active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              >
                <span>{loading ? "Opening Your Khata..." : "Continue to KrishiKhata"}</span>
                <ArrowRight className="h-5 w-5" />
              </button>
            </form>

            <div className="flex items-start gap-2.5 rounded-xl bg-slate-50 p-3 text-xs text-slate-600 border border-slate-200">
              <ShieldCheck className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
              <span>
                Your session is protected with a server-signed HTTP-only cookie. Phone-only login is
                enabled for quick MVP onboarding (OTP verification can be added later).
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
