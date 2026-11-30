// PROTOTYPE: three variants of the result screen on one route, switchable via ?variant=A|B|C, replay via ?run=1..8.
import { Suspense } from "react";
import { loadReplays } from "@/lib/replays";
import { CheckClient } from "./_prototype/check-client";

export default async function CheckPage() {
  const replays = await loadReplays();
  return (
    <Suspense fallback={null}>
      <CheckClient replays={replays} />
    </Suspense>
  );
}
