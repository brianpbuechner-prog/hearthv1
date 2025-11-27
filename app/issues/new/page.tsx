'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { useRouter, useSearchParams } from 'next/navigation';

export default function NewIssuePage() {
  const [description, setDescription] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const router = useRouter();
  const searchParams = useSearchParams();

  // Prefill description from homepage query param (if present)
  useEffect(() => {
    const fromQuery = searchParams.get('description');
    if (fromQuery && !description) {
      setDescription(fromQuery);
    }
  }, [searchParams, description]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setError('Not logged in');
      setLoading(false);
      return;
    }

    let imageUrl: string | null = null;

    try {
      // Upload photo if present
      if (photoFile) {
        const fileExt = photoFile.name.split('.').pop();
        const fileName = `${Date.now()}.${fileExt}`;
        const filePath = `${user.id}/${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from('issue-images')
          .upload(filePath, photoFile);

        if (uploadError) {
          console.error('Upload error', uploadError);
          throw new Error('Failed to upload image');
        }

        const { data: publicData } = supabase.storage
          .from('issue-images')
          .getPublicUrl(filePath);

        imageUrl = publicData.publicUrl;
      }

      const res = await fetch('/api/issues/create', {
        method: 'POST',
        body: JSON.stringify({ description, userId: user.id, imageUrl }),
        headers: { 'Content-Type': 'application/json' },
      });

      const data = await res.json().catch(() => null);
      setLoading(false);

      if (!res.ok) {
        if (data?.code === 'LIMIT_REACHED') {
          setError(
            'Free tier limit reached. Homely Pro will unlock unlimited diagnoses soon.'
          );
        } else {
          setError(data?.error ?? 'Error creating issue');
        }
        return;
      }

      router.push('/dashboard');
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Something went wrong');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="w-full max-w-lg space-y-4 animate-fade-up-soft">
        <div className="mb-2 flex items-center justify-between">
          <button
            onClick={() => router.push('/dashboard')}
            className="text-xs text-[#8A5643] dark:text-slate-300"
          >
            ← Back to dashboard
          </button>
          <p className="text-[11px] text-[#8A5643] dark:text-slate-400">
            Step 1 of 1
          </p>
        </div>

        <form onSubmit={handleSubmit} className="card space-y-4">
          <div>
            <h1 className="text-lg font-semibold text-[#3A3430] dark:text-slate-50">
              Tell Homely what&apos;s going on
            </h1>
            <p className="text-xs text-[#8A5643] dark:text-slate-300 mt-1">
              Be as specific as you can. Mention sounds, smells, how long it&apos;s
              been happening, and where it is in your home.
            </p>
          </div>

          <div className="space-y-1 text-sm">
            <label className="block text-[#3A3430] dark:text-slate-50 font-medium">
              Describe the issue
            </label>
            <textarea
              className="w-full border border-[#E0CBB7] dark:border-slate-700 rounded-lg px-3 py-2 h-32 text-sm bg-[#FDF9F4] dark:bg-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#D8A27C]/60"
              placeholder={`Example: "There’s a slow drip under my kitchen sink. The cabinet is damp but there’s no standing water. It’s been happening for about a week."`}
              value={description}
              onChange={e => setDescription(e.target.value)}
            />
          </div>

          <div className="space-y-1 text-sm">
            <label className="block text-[#3A3430] dark:text-slate-50 font-medium">
              Add a photo (optional)
            </label>
            <div className="flex items-center gap-2">
              <input
                type="file"
                accept="image/*"
                onChange={e => {
                  const file = e.target.files?.[0] || null;
                  setPhotoFile(file);
                }}
                className="w-full text-xs text-[#8A5643] dark:text-slate-300"
              />
            </div>
            <p className="text-[11px] text-[#8A5643] dark:text-slate-400">
              A clear photo of the leak, outlet, or problem area helps Homely
              give more confident guidance.
            </p>
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <button
            className="btn w-full justify-center disabled:opacity-60"
            disabled={loading || !description.trim()}
          >
            {loading ? 'Analyzing your issue…' : 'Analyze with Homely'}
          </button>

          <p className="text-[11px] text-[#8A5643] dark:text-slate-400 text-center">
            Homely will estimate what&apos;s likely going on, how urgent it is, if
            it&apos;s DIY-friendly, and what it might cost.
          </p>
        </form>
      </div>
    </div>
  );
}
