import type { ReactNode } from "react";
import { Link } from "react-router";

import type { GetTriplesWithPositionsData } from "@intuition-box/core/intuition/queries";

import { StakeDistribution } from "./stake-distribution";
import type { ClaimHint } from "./types";

export interface StakeOnOneProps {
  title: string;
  /** What FOR and AGAINST say of it. */
  intro: string;
  /** The item's claim, and only it. */
  claims?: GetTriplesWithPositionsData;
  isLoading: boolean;
  /** What to say when there is no claim. */
  missing: ReactNode;
  /** The others to weigh it against. */
  compare: { href: string; label: string };
  claimHint: ClaimHint;
  userAddress?: string;
}

/** Stake on one item's claim, on its own page: FOR to back it, AGAINST to push back. */
export function StakeOnOne({
  title,
  intro,
  claims,
  isLoading,
  missing,
  compare,
  claimHint,
  userAddress,
}: StakeOnOneProps) {
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-contrast">{title}</h2>
          <p className="mt-1 max-w-prose text-base leading-relaxed text-muted">
            {intro}
          </p>
        </div>
        <Link
          to={compare.href}
          className="text-sm text-primary hover:text-primary/80"
        >
          {compare.label} →
        </Link>
      </div>
      <div className="mt-4">
        {isLoading ? (
          <p className="py-6 text-muted">Loading…</p>
        ) : claims?.triples.length ? (
          <StakeDistribution
            embedded
            triplesData={claims}
            claimHint={claimHint}
            userAddress={userAddress}
          />
        ) : (
          <div className="py-6 text-muted">{missing}</div>
        )}
      </div>
    </div>
  );
}
