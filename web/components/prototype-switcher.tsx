"use client";
// PROTOTYPE: floating variant switcher. Hidden in production builds.
import { useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";

export function PrototypeSwitcher({ variants }: { variants: Record<string, string> }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const keys = Object.keys(variants);
  const current = params.get("variant") ?? keys[0];

  const go = (step: number) => {
    const next = new URLSearchParams(params);
    next.set("variant", keys[(keys.indexOf(current) + step + keys.length) % keys.length]);
    router.replace(`${pathname}?${next}`, { scroll: false });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest("input, textarea, select, [contenteditable]")) return;
      if (e.key === "ArrowLeft") go(-1);
      if (e.key === "ArrowRight") go(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (process.env.NODE_ENV === "production") return null;
  return (
    <div className="fixed bottom-4 left-1/2 z-50 -translate-x-1/2 flex items-center gap-1 rounded-full bg-fuchsia-600 px-2 py-1 text-white shadow-lg shadow-fuchsia-900/30 text-sm">
      <button aria-label="Previous variant" onClick={() => go(-1)} className="grid size-9 place-items-center rounded-full hover:bg-white/20 cursor-pointer">
        <ChevronLeft className="size-4" />
      </button>
      <span className="px-2 font-medium tabular-nums">{current} ({variants[current]})</span>
      <button aria-label="Next variant" onClick={() => go(1)} className="grid size-9 place-items-center rounded-full hover:bg-white/20 cursor-pointer">
        <ChevronRight className="size-4" />
      </button>
    </div>
  );
}
