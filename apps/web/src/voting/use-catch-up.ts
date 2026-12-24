import { useEffect, useState } from "react";

import { useQueryClient } from "@tanstack/react-query";

import { readHeldAgain, refreshAfterTx } from "@/intuition/indexer";

/** How long until each look, the last one again and again: at once, a moment later, then without wearing the indexer out. */
const LOOKS_MS = [0, 3_000, 15_000];
/** How long the first look waits for the indexer to have the transactions. */
const PATIENCE_MS = 15_000;

/** What was sent, and what the page said was held before. */
export interface Sent {
  hashes: string[];
  /** The `key` of the held vote it was planned from. */
  from: string;
}

/**
 * Whether the page is behind what the wallet has just sent. It shows what the
 * indexer has, a few seconds after the chain, and longer when the indexer is
 * slow or can't be reached. Until then what it says is held is old, and the
 * same stake would be offered again. It looks until it shows.
 */
export function useCatchUp(heldKey: string) {
  const queryClient = useQueryClient();
  const [sent, setSent] = useState<(Sent & { looks: number }) | null>(null);
  // a vote sent in two parts shows in two parts: the first look waits for the last one
  const isBehind = !!sent && (sent.looks === 0 || sent.from === heldKey);
  if (sent && !isBehind) setSent(null);

  useEffect(() => {
    if (!sent) return;
    let isOver = false;
    const look = async () => {
      if (sent.looks > 0) await readHeldAgain(queryClient);
      else await refreshAfterTx(queryClient, sent.hashes, PATIENCE_MS);
      if (!isOver) setSent({ ...sent, looks: sent.looks + 1 });
    };
    const wait = LOOKS_MS[Math.min(sent.looks, LOOKS_MS.length - 1)];
    const timer = setTimeout(() => void look(), wait);
    return () => {
      isOver = true;
      clearTimeout(timer);
    };
  }, [sent, queryClient]);

  return {
    isBehind,
    /** Call it with what has landed. */
    waitFor: (landed: Sent) => setSent({ ...landed, looks: 0 }),
  };
}
