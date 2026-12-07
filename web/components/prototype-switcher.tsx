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
    if (process.env.NODE_ENV === "production") return; // the keys must not swap the warning on the deployed site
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
  const key = "grid size-9 place-items-center rounded-full bg-[#3a3a38] text-[#eceae4] hover:bg-[#4a4a47] cursor-pointer";
  return (
    <div className="fixed bottom-4 left-1/2 z-50 -translate-x-1/2 flex items-center gap-2 rounded-full border border-[#3a3a38] bg-[#262625] p-1.5 text-[#eceae4] shadow-lg shadow-black/30">
      <button aria-label="Previous variant" onClick={() => go(-1)} className={key}><ChevronLeft className="size-4" /></button>
      <span className="px-1 text-center leading-tight">
        <span className="block text-[10px] uppercase tracking-[0.14em] text-[#a3a19a]">Prototype</span>
        <span className="block text-sm font-medium whitespace-nowrap">{current} · {variants[current]}</span>
      </span>
      <button aria-label="Next variant" onClick={() => go(1)} className={key}><ChevronRight className="size-4" /></button>
    </div>
  );
}
