'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { useRouter } from 'next/navigation';
import Logo from '@/components/Logo';
import ThemeToggle from '@/components/ThemeToggle';

type Provider = {
  id: string;
  name: string;
  category: string | null;
  phone: string | null;
  website: string | null;
  rating: number | null;
  address: string | null;
};

export default function ProvidersPage() {
  const [providers, setProviders] = useState<Provider[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    (async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.push('/auth');
        return;
      }

      const { data } = await supabase
        .from('user_service_providers')
        .select('service_providers(*)')
        .eq('user_id', user.id);

      const mapped = data?.map((row: any) => row.service_providers) ?? [];
      setProviders(mapped);
      setLoading(false);
    })();
  }, [router]);

  return (
    <div className="min-h-screen">
      <div className="max-w-4xl mx-auto py-8 px-4 space-y-6 animate-fade-up-soft">
        <div className="flex items-center justify-between">
          <button
            onClick={() => router.push('/dashboard')}
            className="text-xs text-[#8A5643] dark:text-slate-300"
          >
            ← Back to dashboard
          </button>
          <ThemeToggle />
        </div>

        <header className="flex items-center gap-3">
          <Logo size="sm" />
          <div>
            <h1 className="text-xl font-semibold text-[#3A3430] dark:text-slate-50">
              Your saved providers
            </h1>
            <p className="text-xs text-[#8A5643] dark:text-slate-300">
              Keep a list of pros you trust for future issues.
            </p>
          </div>
        </header>

        {loading ? (
          <p className="text-xs text-[#8A5643] dark:text-slate-300">
            Loading…
          </p>
        ) : providers.length === 0 ? (
          <p className="text-xs text-[#8A5643] dark:text-slate-300">
            You haven’t saved any providers yet.
          </p>
        ) : (
          <div className="space-y-3">
            {providers.map(p => (
              <div
                key={p.id}
                className="bg-white/80 dark:bg-slate-900/80 border border-[#E0CBB7] dark:border-slate-700 rounded-2xl p-4"
              >
                <p className="text-sm font-medium text-[#3A3430] dark:text-slate-50">
                  {p.name}
                </p>
                {p.category && (
                  <p className="text-[11px] text-[#8A5643] dark:text-slate-300">
                    {p.category}
                  </p>
                )}
                {p.phone && (
                  <p className="text-xs text-[#3A3430] dark:text-slate-200 mt-1">
                    {p.phone}
                  </p>
                )}
                {p.address && (
                  <p className="text-[11px] text-[#8A5643] dark:text-slate-300 mt-1">
                    {p.address}
                  </p>
                )}
                {p.website && (
                  <a
                    href={p.website}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[11px] text-[#D8A27C] underline mt-1 block"
                  >
                    Website
                  </a>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
