import { Link } from "react-router";

import { StakeDistribution } from "@/voting/stake-distribution";

import { PROPOSAL_CLAIM, useQuestSupport } from "./use-quest-support";

export interface ProposalSupportProps {
  questId: string;
  userAddress?: string;
}

/**
 * Stake on a proposal's claim (quest, best of, Intuition.box Quest): FOR to
 * support it as the next quest, AGAINST to push back.
 */
export function ProposalSupport({
  questId,
  userAddress,
}: ProposalSupportProps) {
  const { claims, isLoading } = useQuestSupport(userAddress);
  const claim = claims && {
    ...claims,
    triples: claims.triples.filter((t) => t.subject?.term_id === questId),
  };

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-contrast">
            Support this proposal
          </h2>
          <p className="mt-1 max-w-prose text-base leading-relaxed text-muted">
            Stake FOR if you want this to be the next quest, AGAINST if not. The
            most supported proposals get scheduled.
          </p>
        </div>
        <Link
          to="/quests?stage=proposed"
          className="text-sm text-primary hover:text-primary/80"
        >
          Compare all proposals →
        </Link>
      </div>
      <div className="mt-4">
        {isLoading ? (
          <p className="py-6 text-muted">Loading…</p>
        ) : claim?.triples.length ? (
          <StakeDistribution
            embedded
            triplesData={claim}
            claimHint={PROPOSAL_CLAIM}
            userAddress={userAddress}
          />
        ) : (
          <p className="py-6 text-muted">
            This proposal’s claim couldn’t be found.
          </p>
        )}
      </div>
    </div>
  );
}
