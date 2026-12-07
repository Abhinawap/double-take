// Chat-thread result screen. Saved runs via ?run=1..8, live mode via ?mode=live.
import { Suspense } from "react";
import { connection } from "next/server";
import { loadSavedRuns, type SavedRun } from "@/lib/runs";
import { CheckClient } from "./check-client";

export default async function CheckPage() {
  const saved = await loadSavedRuns();
  return (
    <Suspense fallback={null}>
      <WithKey saved={saved} />
    </Suspense>
  );
}

/** Reads the key at request time, not build time, so Live can say there's none before anyone types. */
async function WithKey({ saved }: { saved: SavedRun[] }) {
  await connection();
  // The outer boundary already covers useSearchParams (the build prerenders /check fine); React Doctor only sees a direct parent.
  return <Suspense fallback={null}><CheckClient saved={saved} hasKey={!!process.env.LLM_API_KEY} /></Suspense>;
}
