"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { PrototypeSwitcher } from "@/components/prototype-switcher";
import { useReplayProgress } from "@/components/shared";
import type { Replay } from "@/lib/replays";
import { VariantA } from "./variant-a";
import { VariantB } from "./variant-b";
import { VariantC } from "./variant-c";

export type VariantProps = { replays: Replay[]; r: Replay; setRun: (id: string) => void; step: string | null };

const VARIANTS = { A: "Focused side-by-side", B: "Chat thread", C: "Inspector workbench" };

export function CheckClient({ replays }: { replays: Replay[] }) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const r = replays.find((x) => x.id === params.get("run")) ?? replays[0];
  const step = useReplayProgress(r);
  const setRun = (id: string) => {
    const next = new URLSearchParams(params);
    next.set("run", id);
    router.replace(`${pathname}?${next}`, { scroll: false });
  };
  const props = { replays, r, setRun, step };
  const v = params.get("variant") ?? "A";
  return (
    <>
      {v === "A" && <VariantA {...props} />}
      {v === "B" && <VariantB {...props} />}
      {v === "C" && <VariantC {...props} />}
      <PrototypeSwitcher variants={VARIANTS} />
    </>
  );
}
