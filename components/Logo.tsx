import Image from "next/image";
import Link from "next/link";

type LogoProps = {
  size?: "sm" | "md" | "lg";
  showWordmark?: boolean;
};

export default function Logo({ size = "md", showWordmark = false }: LogoProps) {
  const sizes: Record<string, number> = {
    sm: 32,
    md: 42,
    lg: 56,
  };

  return (
    <Link href="/" className="inline-flex items-center gap-2">
      <Image
        src="/homely-logo.svg"
        alt="Homely"
        width={sizes[size]}
        height={sizes[size]}
        className="rounded-2xl shadow-sm"
        priority
      />
      {showWordmark && (
        <span className="font-semibold text-xl text-[#3B1A0B] dark:text-slate-100 tracking-tight">
          Homely
        </span>
      )}
    </Link>
  );
}
