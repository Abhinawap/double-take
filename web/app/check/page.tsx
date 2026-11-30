// Chat-thread result screen. Saved runs via ?run=1..8, live mode via ?mode=live.
import { Suspense } from "react";
import { loadReplays } from "@/lib/replays";
import { CheckClient } from "./check-client";

export default async function CheckPage() {
  const replays = await loadReplays();
  return (
    <Suspense fallback={null}>
      <CheckClient replays={replays} />
    </Suspense>
  );
}
