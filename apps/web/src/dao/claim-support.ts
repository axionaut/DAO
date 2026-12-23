import { supportOf } from "@intuition-box/core/dao/support";
import type { GetTriplesWithPositionsData } from "@intuition-box/core/intuition/queries";
import { formatEther } from "viem";

type Claim = GetTriplesWithPositionsData["triples"][number];

/** What one claim is about and how backed it is, in TRUST, for the pages that list claims. */
export interface ClaimSupport {
  id: string;
  name: string;
  description?: string;
  for: number;
  against: number;
  /** How many accounts hold a stake on either side. */
  backers: number;
}

export function claimSupport(claim: Claim): ClaimSupport {
  const support = supportOf(claim);
  return {
    id: claim.term_id,
    name: claim.subject?.label ?? "",
    description: claim.subject?.value?.thing?.description || undefined,
    for: Number(formatEther(support.for)),
    against: Number(formatEther(support.against)),
    backers: support.backers,
  };
}

/** Most net support first; ties keep the list's order. */
export const byNetSupport = (a: ClaimSupport, b: ClaimSupport) =>
  b.for - b.against - (a.for - a.against);
