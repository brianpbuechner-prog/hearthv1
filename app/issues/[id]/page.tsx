'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { useRouter, useParams } from 'next/navigation';
import { MOCK_PROVIDERS, MockProvider } from '@/lib/mockProviders';

type Issue = {
  id: string;
  title: string;
  description: string | null; // AI summary + guidance
  category: string | null;
  severity: string | null;
  status: string | null;
  image_url: string | null;
  created_at: string;
};

function getSeverityStyles(severity: string | null) {
  const s = (severity || '').toLowerCase();
  switch (s) {
    case 'low':
      return 'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-200 dark:border-emerald-700';
    case 'moderate':
      return 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/40 dark:text-amber-200 dark:border-amber-700';
    case 'high':
      return 'bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-900/40 dark:text-orange-200 dark:border-orange-700';
    case 'critical':
      return 'bg-red-100 text-red-800 border-red-200 dark:bg-red-900/40 dark:text-red-200 dark:border-red-700';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800/60 dark:text-slate-100 dark:border-slate-700';
  }
}

function getSeverityLabel(severity: string | null) {
  const s = (severity || '').toLowerCase();
  if (!s) return 'Unknown';
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function getDIYBadge(category: string | null, severity: string | null) {
  const cat = (category || '').toLowerCase();
  const sev = (severity || '').toLowerCase();

  if (sev === 'critical' || cat === 'electrical' || cat === 'structural') {
    return {
      label: 'Pro strongly recommended',
      emoji: '⚠️',
      classes:
        'bg-red-50 text-red-800 border-red-200 dark:bg-red-900/40 dark:text-red-200 dark:border-red-700',
    };
  }

  if (sev === 'high') {
    return {
      label: 'Best handled by a pro',
      emoji: '🧰',
      classes:
        'bg-orange-50 text-orange-800 border-orange-200 dark:bg-orange-900/40 dark:text-orange-200 dark:border-orange-700',
    };
  }

  return {
    label: 'Good candidate for DIY',
    emoji: '🛠️',
    classes:
      'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-200 dark:border-emerald-700',
  };
}

function getEmergencyCallout(category: string | null, severity: string | null) {
  const cat = (category || '').toLowerCase();
  const sev = (severity || '').toLowerCase();

  if (cat === 'electrical' && (sev === 'high' || sev === 'critical')) {
    return `If you notice burning smells, sparks, or breakers tripping repeatedly, turn off power at the breaker and contact a licensed electrician immediately. Avoid touching exposed wires or damp outlets.`;
  }

  if (cat === 'plumbing' && sev === 'critical') {
    return `If water is actively leaking, consider shutting off the water supply to that fixture (or the main) and drying up pooled water to avoid damage and mold, then contact a licensed plumber as soon as possible.`;
  }

  if (cat === 'structural' && (sev === 'high' || sev === 'critical')) {
    return `If you see sagging ceilings, bowing walls, or rapidly spreading cracks, avoid placing weight in that area and contact a structural professional promptly.`;
  }

  return null;
}

export default function IssueDetailPage() {
  const [issue, setIssue] = useState<Issue | null>(null);
  const [providers, setProviders] = useState<MockProvider[]>([]);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const router = useRouter();
  const params = useParams();

  useEffect(() => {
    (async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        router.push('/auth');
        return;
      }

      const id = params?.id as string;
      const { data, error } = await supabase
        .from('issues')
        .select('*')
        .eq('id', id)
        .maybeSingle();

      if (error || !data) {
        setError('Issue not found');
        return;
      }

      const issueData = data as Issue;
      setIssue(issueData);

      const categoryKey = (issueData.category || 'default').toLowerCase();
      const list =
        MOCK_PROVIDERS[categoryKey] || MOCK_PROVIDERS['default'];
      setProviders(list);
    })();
  }, [params, router]);

  const handleSaveProvider = async (provider: MockProvider) => {
    setError(null);
    setSavingId(provider.name);

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setError('You must be logged in');
      setSavingId(null);
      return;
    }

    const res = await fetch('/api/providers/save', {
      method: 'POST',
      body: JSON.stringify({ provider, userId: user.id }),
      headers: { 'Content-Type': 'application/json' },
    });

    const data = await res.json().catch(() => null);
    setSavingId(null);

    if (!res.ok) {
      setError(data?.error || 'Failed to save provider');
      return;
    }
  };

  if (!issue && !error) {
    return (
      <div className="min-h-screen bg-[#F6F0E6] dark:bg-slate-950 flex items-center justify-center">
        <p className="text-sm text-[#3A3430] dark:text-slate-100">
          Loading issue…
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[#F6F0E6] dark:bg-slate-950 flex items-center justify-center">
        <p className="text-red-600 text-sm">{error}</p>
      </div>
    );
  }

  const severityStyles = getSeverityStyles(issue!.severity);
  const severityLabel = getSeverityLabel(issue!.severity);
  const diyBadge = getDIYBadge(issue!.category, issue!.severity);
  const emergencyText = getEmergencyCallout(
    issue!.category,
    issue!.severity
  );

  const rawDescription =
    issue?.description ||
    'Homely could not generate a detailed summary for this issue.';

  const blocks = rawDescription.split('\n\n');

  const iconForTitle = (title: string) => {
    const t = title.toLowerCase();
    if (t.startsWith('overview')) return '🧩';
    if (t.startsWith('can i do this myself')) return '🛠️';
    if (t.startsWith('difficulty')) return '📈';
    if (t.startsWith('estimated time')) return '⏱️';
    if (t.startsWith('estimated cost')) return '💵';
    if (t.startsWith('risk if ignored')) return '⚠️';
    if (t.startsWith('recommended next steps')) return '✅';
    return '💡';
  };

  return (
    <div className="min-h-screen">
      <div className="max-w-3xl mx-auto py-8 px-4 space-y-6 animate-fade-up-soft">
        <div className="flex items-center justify-between">
          <button
            onClick={() => router.push('/dashboard')}
            className="text-xs text-[#8A5643] dark:text-slate-300"
          >
            ← Back to issues
          </button>
        </div>

        {/* Top card: core issue info + optional photo */}
        <div className="bg-white/80 dark:bg-slate-900/80 border border-[#E0CBB7] dark:border-slate-700 rounded-2xl p-5 space-y-4">
          {issue?.image_url && (
            <div className="mb-1">
              <img
                src={issue.image_url}
                alt="Issue photo"
                className="w-full max-h-64 object-cover border border-[#E0CBB7] dark:border-slate-700"
              />
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
            <div>
              <h1 className="text-xl font-semibold text-[#3A3430] dark:text-slate-50 mb-1">
                {issue?.title}
              </h1>
              <div className="text-xs text-[#8A5643] dark:text-slate-300">
                {(issue?.category || 'Uncategorized')
                  .charAt(0)
                  .toUpperCase() +
                  (issue?.category || 'Uncategorized').slice(1)}
                {' • '}
                {new Date(issue!.created_at).toLocaleString()}
              </div>
            </div>
            <div className="flex flex-col items-start sm:items-end gap-2">
              <div
                className={`text-[11px] px-3 py-1 rounded-full border ${severityStyles}`}
              >
                Severity: {severityLabel}
              </div>
              <div
                className={`text-[11px] px-3 py-1 rounded-full border flex items-center gap-1 ${diyBadge.classes}`}
              >
                <span>{diyBadge.emoji}</span>
                <span>{diyBadge.label}</span>
              </div>
            </div>
          </div>
        </div>

        {/* AI diagnosis card */}
        <div className="bg-white/80 dark:bg-slate-900/80 border border-[#E0CBB7] dark:border-slate-700 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-sm font-semibold text-[#3A3430] dark:text-slate-50">
              Homely&apos;s AI diagnosis
            </h2>
            <span className="text-[10px] text-[#8A5643] dark:text-slate-400">
              AI-generated, not a professional inspection
            </span>
          </div>

          <div className="mb-3 space-y-3">
            {blocks.map((block, idx) => {
              const [firstLine, ...restLines] = block.split('\n');
              const title = firstLine.trim();
              const body = restLines.join('\n').trim();

              if (!body) {
                return (
                  <p
                    key={idx}
                    className="text-sm text-[#3A3430] dark:text-slate-100 whitespace-pre-line"
                  >
                    {block}
                  </p>
                );
              }

              return (
                <div key={idx} className="flex gap-2 items-start">
                  <div className="mt-0.5 text-sm">
                    {iconForTitle(title)}
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-[#3A3430] dark:text-slate-50 mb-0.5">
                      {title}
                    </div>
                    <p className="text-sm text-[#3A3430] dark:text-slate-100 whitespace-pre-line">
                      {body}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            <div className="bg-[#F6F0E6] dark:bg-slate-800/70 rounded-xl px-3 py-2">
              <div className="font-medium text-[#3A3430] dark:text-slate-50 mb-0.5">
                Category
              </div>
              <div className="text-[#8A5643] dark:text-slate-300">
                {issue?.category
                  ? issue.category.charAt(0).toUpperCase() +
                    issue.category.slice(1)
                  : 'Other'}
              </div>
            </div>
            <div className="bg-[#F6F0E6] dark:bg-slate-800/70 rounded-xl px-3 py-2">
              <div className="font-medium text-[#3A3430] dark:text-slate-50 mb-0.5">
                Severity
              </div>
              <div className="text-[#8A5643] dark:text-slate-300">
                {severityLabel}
              </div>
            </div>
          </div>

          {emergencyText && (
            <div className="mt-3 text-[11px] bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-700 rounded-xl px-3 py-2 text-red-800 dark:text-red-200 flex gap-2">
              <span>🚨</span>
              <span>{emergencyText}</span>
            </div>
          )}

          <p className="mt-3 text-[11px] text-[#8A5643] dark:text-slate-400">
            This guidance is for education and planning. For safety-sensitive
            issues (electrical, gas, major leaks, structural concerns), consider
            contacting a licensed professional.
          </p>
        </div>

        {/* Providers card */}
        <div className="bg-white/80 dark:bg-slate-900/80 border border-[#E0CBB7] dark:border-slate-700 rounded-2xl p-5">
          <h2 className="text-sm font-semibold text-[#3A3430] dark:text-slate-50 mb-3">
            Suggested local providers
          </h2>

          {providers.length === 0 ? (
            <p className="text-xs text-[#8A5643] dark:text-slate-300">
              No suggestions available for this category yet.
            </p>
          ) : (
            <div className="space-y-3">
              {providers.map(p => (
                <div
                  key={p.name}
                  className="border border-[#E0CBB7] dark:border-slate-700 rounded-xl p-3 flex justify-between items-center bg-white/60 dark:bg-slate-900/80"
                >
                  <div>
                    <div className="text-sm font-medium text-[#3A3430] dark:text-slate-50">
                      {p.name}
                    </div>
                    <div className="text-xs text-[#8A5643] dark:text-slate-300">
                      {p.category} • {p.rating.toFixed(1)}★
                    </div>
                    <div className="text-xs text-[#3A3430] dark:text-slate-200">
                      {p.phone}
                    </div>
                    <div className="text-[11px] text-[#8A5643] dark:text-slate-400">
                      {p.address}
                    </div>
                  </div>
                  <button
                    onClick={() => handleSaveProvider(p)}
                    disabled={savingId === p.name}
                    className="text-xs rounded-lg px-3 py-2 bg-[#D8A27C] text-white disabled:opacity-60 shadow-sm hover:bg-[#c58d67] transition"
                  >
                    {savingId === p.name ? 'Saving…' : 'Save to Homely'}
                  </button>
                </div>
              ))}
            </div>
          )}

          {error && (
            <p className="mt-2 text-xs text-red-600">{error}</p>
          )}
        </div>
      </div>
    </div>
  );
}
