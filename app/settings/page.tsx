'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { useRouter } from 'next/navigation';

export default function SettingsPage() {
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState<string | null>(null);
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

      setEmail(user.email ?? null);
      setLoading(false);
    })();
  }, [router]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F6F0E6] flex items-center justify-center">
        <p>Loading settings…</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F6F0E6]">
      <div className="max-w-3xl mx-auto py-8 px-4 space-y-4">
        <button
          onClick={() => router.push('/dashboard')}
          className="text-xs text-[#8A5643]"
        >
          ← Back to dashboard
        </button>

        <h1 className="text-xl font-semibold text-[#3A3430]">
          Settings
        </h1>

        <div className="bg-white/80 border rounded-2xl p-5 space-y-3">
          <div>
            <div className="text-xs text-[#8A5643]">Account email</div>
            <div className="text-sm text-[#3A3430]">{email}</div>
          </div>

          <div className="text-xs text-[#8A5643]">
            More settings coming soon…
          </div>
        </div>
      </div>
    </div>
  );
}
