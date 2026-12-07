// Chat-thread result screen. Saved runs via ?run=1..8, live mode via ?mode=live.
import { Suspense } from "react";
import { connection } from "next/server";
import { loadSavedRuns } from "@/lib/saved-runs";
import { CheckClient } from "./check-client";

export default async function CheckPage() {
  const savedRuns = await loadSavedRuns();
  return (
    <Suspense fallback={null}>
      <WithKey savedRuns={savedRuns} />
    </Suspense>
  );
}

/** Reads the key at request time, not build time, so Live can say there's none before anyone types. */
async function WithKey({ savedRuns }: { savedRuns: Awaited<ReturnType<typeof loadSavedRuns>> }) {
  await connection();
  // The outer boundary already covers useSearchParams (the build prerenders /check fine); React Doctor only sees a direct parent.
  return <Suspense fallback={null}><CheckClient savedRuns={savedRuns} hasKey={!!process.env.LLM_API_KEY} /></Suspense>;
}
