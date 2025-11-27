"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";

type Issue = {
  id: string;
  title: string;
  category: string | null;
  severity: string | null;
  status: string | null;
  created_at: string;
};

type GroupMode = "category" | "severity";

function normalizeCategory(cat: string | null | undefined) {
  if (!cat) return "Other";
  const t = cat.trim();
  if (!t) return "Other";
  return t.charAt(0).toUpperCase() + t.slice(1);
}

function normalizeSeverity(sev: string | null | undefined) {
  if (!sev) return "Unknown";
  const s = sev.toLowerCase();
  if (s.includes("low")) return "Low";
  if (s.includes("moderate")) return "Moderate";
  if (s.includes("high")) return "High";
  if (s.includes("critical")) return "Critical";
  return "Unknown";
}

/* ---------------------------------------------
   INLINE SVG CATEGORY ICONS – brighter & bolder
----------------------------------------------*/
function CategoryIcon({ name }: { name: string }) {
  const key = name.trim().toLowerCase();

  const stroke = "#FFFDF8";
  const fill = "rgba(255, 253, 248, 0.85)";

  // Plumbing — pipe + valve
  if (key.includes("plumb")) {
    return (
      <svg width="26" height="26" viewBox="0 0 24 24">
        <rect
          x="4"
          y="10"
          width="10"
          height="4"
          rx="1.2"
          stroke={stroke}
          strokeWidth="1.9"
          fill="none"
        />
        <line
          x1="14"
          y1="12"
          x2="20"
          y2="12"
          stroke={stroke}
          strokeWidth="1.9"
          strokeLinecap="round"
        />
        <circle cx="18" cy="12" r="1.4" fill={fill} />
      </svg>
    );
  }

  // Electrical — lightning bolt
  if (key.includes("elect")) {
    return (
      <svg width="26" height="26" viewBox="0 0 24 24">
        <polygon
          points="12 2 6 13 11 13 10 22 18 9 13 9"
          fill={fill}
          stroke={stroke}
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  // Structural — little house
  if (key.includes("struct")) {
    return (
      <svg width="26" height="26" viewBox="0 0 24 24">
        <polygon
          points="4 11 12 4 20 11"
          fill={fill}
          stroke={stroke}
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <rect
          x="7"
          y="11"
          width="10"
          height="8"
          rx="1.4"
          stroke={stroke}
          strokeWidth="1.7"
          fill="none"
        />
        <rect
          x="11"
          y="13"
          width="2.7"
          height="3.7"
          fill="none"
          stroke={stroke}
          strokeWidth="1.6"
        />
      </svg>
    );
  }

  // HVAC / heating — flame
  if (key.includes("hvac") || key.includes("heat") || key.includes("vent")) {
    return (
      <svg width="26" height="26" viewBox="0 0 24 24">
        <path
          d="M12 3c1.6 2.3 2.7 3.9 2.7 5.7A3.8 3.8 0 0 1 11 12
             c0-1.3.4-2.4.4-2.4S9 11.7 9 14.3A3.7 3.7 0 0 0 16.4 16
             c0-1.6-.5-2.8-1.1-3.6-.8-1.2-1.6-2.1-3.3-3.7Z"
          fill={fill}
          stroke={stroke}
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  // Fallback — circle + dot
  return (
    <svg width="26" height="26" viewBox="0 0 24 24">
      <circle
        cx="12"
        cy="12"
        r="8"
        fill="none"
        stroke={stroke}
        strokeWidth="1.8"
      />
      <circle cx="12" cy="12" r="2.4" fill={fill} />
    </svg>
  );
}

/* ---------------------------------------------
   TILE COLORS
----------------------------------------------*/
function issueTileClasses(severity: string | null) {
  const s = (severity || "").toLowerCase();
  switch (s) {
    case "low":
      return "bg-emerald-50/90 dark:bg-emerald-900/25 border-emerald-100 dark:border-emerald-700";
    case "moderate":
      return "bg-amber-50/90 dark:bg-amber-900/25 border-amber-100 dark:border-amber-700";
    case "high":
      return "bg-orange-50/95 dark:bg-orange-900/25 border-orange-200 dark:border-orange-700";
    case "critical":
      return "bg-red-50/95 dark:bg-red-900/25 border-red-200 dark:border-red-700";
    default:
      return "bg-slate-50/90 dark:bg-slate-800/60 border-slate-100 dark:border-slate-700";
  }
}

function severityChipClasses(severity: string | null) {
  const s = (severity || "").toLowerCase();
  switch (s) {
    case "low":
      return "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/70 dark:text-emerald-100";
    case "moderate":
      return "bg-amber-100 text-amber-800 dark:bg-amber-900/70 dark:text-amber-100";
    case "high":
      return "bg-orange-100 text-orange-800 dark:bg-orange-900/70 dark:text-orange-100";
    case "critical":
      return "bg-red-100 text-red-800 dark:bg-red-900/70 dark:text-red-100";
    default:
      return "bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-100";
  }
}

/* ---------------------------------------------
   DASHBOARD COMPONENT
----------------------------------------------*/
export default function DashboardPage() {
  const [issues, setIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);
  const [groupMode, setGroupMode] = useState<GroupMode>("category");
  const [selectedGroupKey, setSelectedGroupKey] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    (async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.push("/auth");
        return;
      }

      const { data, error } = await supabase
        .from("issues")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (!error && data) setIssues(data);
      setLoading(false);
    })();
  }, [router]);

  const groups = useMemo(
    () =>
      Object.entries(
        issues.reduce((acc: Record<string, Issue[]>, issue) => {
          const key =
            groupMode === "category"
              ? normalizeCategory(issue.category)
              : normalizeSeverity(issue.severity);
          if (!acc[key]) acc[key] = [];
          acc[key].push(issue);
          return acc;
        }, {})
      ),
    [issues, groupMode]
  );

  useEffect(() => {
    if (!groups.length) {
      setSelectedGroupKey(null);
      return;
    }
    const keys = groups.map(([k]) => k);
    if (!selectedGroupKey || !keys.includes(selectedGroupKey)) {
      setSelectedGroupKey(keys[0]);
    }
  }, [groups, selectedGroupKey]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FFF8ED] dark:bg-slate-900">
        <p className="text-sm text-[#8C5A3E] dark:text-slate-300">
          Loading your issues…
        </p>
      </div>
    );
  }

  const selectedIssues =
    selectedGroupKey != null
      ? groups.find(([key]) => key === selectedGroupKey)?.[1] ?? []
      : [];

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#FFF4E0] via-[#FFF8ED] to-[#FFF8ED] dark:from-slate-950 dark:via-slate-950 dark:to-slate-950 pb-16">

      {/* HEADER */}
      <header className="flex items-center justify-between px-4 sm:px-6 py-4 border-b border-orange-100/70 dark:border-slate-800 bg-[#FFF7ED]/80 dark:bg-slate-950/80 backdrop-blur-md">
        <Link href="/" className="flex items-center gap-2">
          <Image
            src="/homely-logo.svg"
            width={32}
            height={32}
            alt="Homely logo"
            className="rounded-xl shadow-sm"
          />
          <span className="text-xl font-semibold text-[#3B1A0B] dark:text-white tracking-tight">
            Homely
          </span>
        </Link>

        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/settings"
            className="inline-flex items-center gap-1 rounded-full border border-orange-200/80 dark:border-slate-700 bg-white/90 dark:bg-slate-900 px-4 py-2 text-[11px] sm:text-xs font-medium text-[#8C5A3E] dark:text-slate-100 shadow-sm hover:bg-orange-50 hover:border-orange-300 dark:hover:bg-slate-800 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
          >
            ⚙️ <span className="hidden sm:inline">Settings</span>
          </Link>

          <Link
            href="/issues/new"
            className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-orange-400 to-orange-500 px-4 py-2 text-[11px] sm:text-xs font-semibold text-white shadow-md hover:shadow-lg hover:brightness-105 hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200"
          >
            ＋ New diagnosis
          </Link>
        </div>
      </header>

      {/* MAIN */}
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        {/* Title */}
        <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-semibold text-[#3B1A0B] dark:text-white tracking-tight">
              Your home issues
            </h1>
            <p className="text-xs sm:text-sm text-[#8C5A3E] dark:text-slate-300 mt-1">
              See everything your house is trying to tell you, grouped by
              problem type or urgency.
            </p>
          </div>

          {/* Toggle pill */}
          <div className="inline-flex items-center rounded-full border border-orange-200/80 dark:border-slate-700 bg-[#FFF7ED] dark:bg-slate-900 p-1 text-xs shadow-sm">
            <button
              onClick={() => setGroupMode("category")}
              className={`px-4 py-1 rounded-full transition-all duration-150 ${
                groupMode === "category"
                  ? "bg-[#FF8A3C] text-white shadow-sm"
                  : "text-[#3B1A0B] dark:text-slate-200"
              }`}
            >
              By category
            </button>
            <button
              onClick={() => setGroupMode("severity")}
              className={`px-4 py-1 rounded-full transition-all duration-150 ${
                groupMode === "severity"
                  ? "bg-[#FF8A3C] text-white shadow-sm"
                  : "text-[#3B1A0B] dark:text-slate-200"
              }`}
            >
              By severity
            </button>
          </div>
        </section>

        {/* Empty state */}
        {issues.length === 0 ? (
          <section className="rounded-2xl border border-orange-200/70 dark:border-slate-700 bg-white/95 dark:bg-slate-900 p-6 shadow-sm">
            <p className="text-sm text-[#3B1A0B] dark:text-slate-100">
              No issues yet.
            </p>
            <p className="text-xs text-[#8C5A3E] dark:text-slate-300 mt-1">
              Snap a photo or describe a concern and Homely will break it down.
            </p>
            <div className="mt-3">
              <Link
                href="/issues/new"
                className="px-4 py-2 text-xs rounded-full bg-gradient-to-r from-orange-400 to-orange-500 text-white shadow-sm hover:shadow-md transition-all duration-150"
              >
                + New diagnosis
              </Link>
            </div>
          </section>
        ) : (
          <section className="grid gap-8 md:grid-cols-[minmax(0,1.05fr)_minmax(0,1.35fr)]">
            {/* LEFT: group tiles */}
            <div className="space-y-4">
              <h2 className="text-sm font-semibold text-[#3B1A0B] dark:text-white uppercase tracking-wide">
                {groupMode === "category" ? "Issue categories" : "Severity levels"}
              </h2>

              <div className="space-y-3">
                {groups.map(([key, groupIssues]) => {
                  const count = groupIssues.length;
                  const sevCounts: Record<string, number> = {};
                  for (const issue of groupIssues) {
                    const sev = normalizeSeverity(issue.severity);
                    sevCounts[sev] = (sevCounts[sev] || 0) + 1;
                  }

                  const isActive = key === selectedGroupKey;

                  return (
                    <button
                      key={key}
                      onClick={() => setSelectedGroupKey(key)}
                      className={`
                        w-full text-left rounded-2xl border px-5 py-4
                        flex flex-col gap-2 shadow-sm
                        transition-all duration-200
                        hover:-translate-y-0.5 hover:shadow-md
                        ${
                          isActive
                            ? "bg-gradient-to-br from-orange-100 via-[#FFF7ED] to-white border-orange-300 ring-1 ring-orange-300/80 dark:from-orange-900/40 dark:via-slate-900 dark:to-slate-950 dark:border-orange-700"
                            : "bg-white/90 dark:bg-slate-900 border-orange-100/80 dark:border-slate-700 hover:bg-orange-50/70 dark:hover:bg-slate-800/80"
                        }
                      `}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <div className="mt-0.5 inline-flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-[#FF9F4A] to-[#F97316] shadow-md">
                            <CategoryIcon name={key} />
                          </div>
                          <div className="space-y-1">
                            <div className="text-sm sm:text-base font-semibold text-[#3B1A0B] dark:text-white">
                              {key}
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {Object.entries(sevCounts).map(([sev, c]) => (
                                <span
                                  key={sev}
                                  className="inline-flex items-center rounded-full bg-[#FFF4E5] dark:bg-slate-800 px-2 py-0.5 text-[10px] text-[#3B1A0B] dark:text-slate-200"
                                >
                                  {sev} • {c}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>

                        <span className="text-[11px] sm:text-xs text-[#8C5A3E] dark:text-slate-300">
                          {count} {count === 1 ? "issue" : "issues"}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* RIGHT: issues list */}
            <div className="space-y-4">
              <h2 className="text-sm font-semibold text-[#3B1A0B] dark:text-white uppercase tracking-wide">
                {selectedGroupKey
                  ? `Issues in "${selectedGroupKey}"`
                  : "Select a tile to view issues"}
              </h2>

              {selectedGroupKey && selectedIssues.length === 0 && (
                <p className="text-xs text-[#8C5A3E] dark:text-slate-300">
                  No issues in this group yet.
                </p>
              )}

              {selectedGroupKey && selectedIssues.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {selectedIssues.map((issue) => (
                    <Link
                      key={issue.id}
                      href={`/issues/${issue.id}`}
                      className={`
                        block rounded-2xl border px-4 py-3 text-sm shadow-sm
                        hover:shadow-md hover:-translate-y-0.5 active:translate-y-0
                        transition-all duration-200 no-underline
                        ${issueTileClasses(issue.severity)}
                      `}
                    >
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <div>
                          <div className="font-semibold text-[#3B1A0B] dark:text-white line-clamp-2">
                            {issue.title}
                          </div>
                          <div className="text-[11px] text-[#8C5A3E] dark:text-slate-300 mt-0.5">
                            {normalizeCategory(issue.category)} •{" "}
                            {new Date(issue.created_at).toLocaleDateString()}
                          </div>
                        </div>
                        <span
                          className={`ml-2 text-[10px] px-2 py-0.5 rounded-full ${severityChipClasses(
                            issue.severity
                          )}`}
                        >
                          {normalizeSeverity(issue.severity)}
                        </span>
                      </div>

                      <div className="text-[11px] text-[#3B1A0B] dark:text-slate-100 mt-1">
                        Status:{" "}
                        <span className="font-medium">
                          {issue.status || "Open"}
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              )}

              {!selectedGroupKey && (
                <p className="text-xs text-[#8C5A3E] dark:text-slate-300">
                  Tap any tile on the left to drill into those issues.
                </p>
              )}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
