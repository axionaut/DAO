import { Link } from "react-router";

import type { GetTriplesWithPositionsData } from "@intuition-box/core/intuition/queries";
import { buttonVariants } from "@waveso/ui/button";
import { ArrowLeft } from "lucide-react";

import { StakeDistribution } from "@/voting/stake-distribution";

import { PROPOSAL_CLAIM } from "./use-quest-support";

export interface ProposalStakesProps {
  /** The proposals' claims, (quest, best of, Intuition.box Quest). */
  claims: GetTriplesWithPositionsData;
  userAddress?: string;
  /** The view it was opened from. */
  backHref: string;
}

/**
 * Stake on several proposals at once: one amount split between them, FOR or
 * AGAINST, as the votes on a quest's entries are.
 */
export function ProposalStakes({
  claims,
  userAddress,
  backHref,
}: ProposalStakesProps) {
  return (
    // as wide as the list of claims, so the words line up with it
    <section aria-labelledby="stakes-title" className="mx-auto max-w-4xl">
      <Link
        to={backHref}
        className={buttonVariants({
          variant: "ghost",
          size: "sm",
          className: "-ml-3",
        })}
      >
        <ArrowLeft aria-hidden />
        Back to the proposals
      </Link>
      <h2
        id="stakes-title"
        className="mt-3 text-xl font-semibold text-contrast"
      >
        Stake on several proposals
      </h2>
      <p className="mt-1 max-w-prose text-base leading-relaxed text-muted">
        Split one amount between them, FOR the ones you want to see next and
        AGAINST the ones you don’t. The most supported get scheduled.
      </p>
      <div className="mt-4">
        <StakeDistribution
          triplesData={claims}
          userAddress={userAddress}
          claimHint={PROPOSAL_CLAIM}
        />
      </div>
    </section>
  );
}
