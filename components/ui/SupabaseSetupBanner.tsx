"use client";

import { AlertTriangle, Database, FileCode2, KeyRound } from "lucide-react";

export function SupabaseSetupBanner({ compact = false }: { compact?: boolean }) {
  return (
    <div className="rounded-2xl border-2 border-amber-300 bg-amber-50 p-4 sm:p-5 text-amber-950 shadow-sm">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 rounded-xl bg-amber-200/80 p-2 text-amber-800 shrink-0">
          <AlertTriangle className="h-5 w-5" />
        </div>
        <div className="space-y-2 text-sm">
          <h3 className="font-bold text-base text-amber-950">
            Supabase Database Setup Required
          </h3>
          <p className="text-amber-900 leading-relaxed">
            KrishiKhata is ready, but your Supabase credentials in{" "}
            <code className="rounded bg-amber-200/70 px-1.5 py-0.5 font-mono text-xs font-semibold">
              .env.local
            </code>{" "}
            are still placeholders.
          </p>
          {!compact && (
            <ol className="mt-2 space-y-1.5 text-amber-900 list-decimal list-inside">
              <li className="flex items-start gap-2">
                <Database className="h-4 w-4 mt-0.5 shrink-0 text-amber-700" />
                <span>
                  Create a project on{" "}
                  <a
                    href="https://supabase.com"
                    target="_blank"
                    rel="noreferrer"
                    className="font-semibold underline hover:text-amber-700"
                  >
                    supabase.com
                  </a>{" "}
                  and open the <strong>SQL Editor</strong>.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <FileCode2 className="h-4 w-4 mt-0.5 shrink-0 text-amber-700" />
                <span>
                  Copy &amp; run the contents of{" "}
                  <code className="rounded bg-amber-200/70 px-1.5 py-0.5 font-mono text-xs">
                    supabase/schema.sql
                  </code>{" "}
                  to create the tables and security policies.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <KeyRound className="h-4 w-4 mt-0.5 shrink-0 text-amber-700" />
                <span>
                  Go to <strong>Project Settings → API</strong>, paste{" "}
                  <code className="rounded bg-amber-200/70 px-1 font-mono text-xs">
                    NEXT_PUBLIC_SUPABASE_URL
                  </code>
                  ,{" "}
                  <code className="rounded bg-amber-200/70 px-1 font-mono text-xs">
                    NEXT_PUBLIC_SUPABASE_ANON_KEY
                  </code>
                  , and{" "}
                  <code className="rounded bg-amber-200/70 px-1 font-mono text-xs">
                    SUPABASE_SERVICE_ROLE_KEY
                  </code>{" "}
                  into{" "}
                  <code className="rounded bg-amber-200/70 px-1 font-mono text-xs">
                    .env.local
                  </code>
                  , then restart{" "}
                  <code className="rounded bg-amber-200/70 px-1 font-mono text-xs">
                    npm run dev
                  </code>
                  .
                </span>
              </li>
            </ol>
          )}
        </div>
      </div>
    </div>
  );
}
