"use client";

import { BoltIcon } from "@heroicons/react/24/outline";

export default function IconTestPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#FFF8ED]">
      <div className="h-24 w-24 flex items-center justify-center">
        <BoltIcon className="h-20 w-20 text-orange-500" />
      </div>

      <p className="text-lg font-semibold text-[#3B1A0B] mt-4 text-center px-4">
        If you see a big orange lightning bolt, Heroicons are working ✅
      </p>
    </div>
  );
}
