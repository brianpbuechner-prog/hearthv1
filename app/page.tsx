"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Logo from "@/components/Logo";
import { supabase } from "@/lib/supabaseClient";

export default function HomePage() {
  const [prompt, setPrompt] = useState("");
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const router = useRouter();

  useEffect(() => {
    (async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      setIsLoggedIn(!!user);
    })();
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = prompt.trim();
    if (trimmed) {
      const encoded = encodeURIComponent(trimmed);
      router.push(`/issues/new?description=${encoded}`);
    } else {
      router.push("/issues/new");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="w-full max-w-xl space-y-8 animate-fade-up-soft">
        {/* Logo centered */}
        <div className="flex justify-center">
          <Logo size="lg" showWordmark />
        </div>

        {/* Main card */}
        <form onSubmit={handleSubmit} className="card space-y-4">
          <div className="text-center">
            <label className="block text-sm font-semibold text-[#3B1A0B] dark:text-slate-50 mb-1">
              How can Homely help with your home?
            </label>
            <p className="text-[11px] text-[#9A5B32] dark:text-slate-300">
              Type a quick description or add a photo.
            </p>
          </div>

          <div className="space-y-3">
            <input
              type="text"
              className="w-full border border-[#FED7AA] dark:border-slate-700 rounded-full px-4 py-2 text-sm bg-[#FFF7ED] dark:bg-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#FF8A3C]/60"
              placeholder={`Example: "There's a drip under my kitchen sink"`}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
            />

            <div className="flex items-center justify-between gap-3 text-xs">
              <label className="inline-flex items-center gap-2 text-[#9A5B32] dark:text-slate-300 cursor-pointer">
                <span className="inline-flex h-7 w-7 rounded-full bg-[#FFF4E5] dark:bg-slate-800 border border-[#FED7AA] dark:border-slate-700 items-center justify-center text-[14px]">
                  📷
                </span>
                <span>Add a photo</span>
                <input type="file" accept="image/*" className="hidden" />
              </label>

              <button type="submit" className="btn text-xs">
                Continue with Homely
              </button>
            </div>
          </div>

          <p className="text-[10px] text-center text-[#9A5B32] dark:text-slate-400">
            Sign in to save your diagnoses and providers.
          </p>
        </form>

        {/* Auth actions */}
        <div className="text-center">
          {isLoggedIn ? (
            <Link href="/dashboard" className="btn-secondary text-xs">
              Go to dashboard
            </Link>
          ) : (
            <div className="flex items-center justify-center gap-3 text-xs">
              <Link href="/auth" className="btn-secondary text-xs">
                Log in
              </Link>
              <Link href="/auth" className="btn text-xs">
                Create a free account
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
