import { StakeOnOne } from "@/voting/stake-on-one";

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
  return (
    <StakeOnOne
      title="Support this proposal"
      intro="Stake FOR if you want this to be the next quest, AGAINST if not. The most supported proposals get scheduled."
      claims={
        claims && {
          ...claims,
          triples: claims.triples.filter((t) => t.subject?.term_id === questId),
        }
      }
      isLoading={isLoading}
      missing="This proposal’s claim couldn’t be found."
      compare={{
        href: "/quests?stage=proposed",
        label: "Compare all proposals",
      }}
      claimHint={PROPOSAL_CLAIM}
      userAddress={userAddress}
    />
  );
}
