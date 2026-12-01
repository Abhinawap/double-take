// Chat-thread result screen. Saved runs via ?run=1..8, live mode via ?mode=live.
import { Suspense } from "react";
import { connection } from "next/server";
import { loadReplays } from "@/lib/replays";
import { CheckClient } from "./check-client";

export default async function CheckPage() {
  const replays = await loadReplays();
  return (
    <Suspense fallback={null}>
      <WithKey replays={replays} />
    </Suspense>
  );
}

/** Reads the key at request time, not build time, so Live can say there's none before anyone types. */
async function WithKey({ replays }: { replays: Awaited<ReturnType<typeof loadReplays>> }) {
  await connection();
  // The outer boundary already covers useSearchParams (the build prerenders /check fine); React Doctor only sees a direct parent.
  return <Suspense fallback={null}><CheckClient replays={replays} hasKey={!!process.env.LLM_API_KEY} /></Suspense>;
}
