import { useMemo } from "react";
import { Link } from "react-router";

import { INTUITION } from "@intuition-box/core/intuition/network";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@waveso/ui/breadcrumb";
import { buttonVariants } from "@waveso/ui/button";
import type { Address } from "viem";

import { updateDraft } from "@/components/composer-draft";
import { StageBadge } from "@/components/stage-badge";
import { useComposerHref } from "@/components/use-composer-href";
import { DelegateCard } from "@/delegation/delegate-card";
import { StakeOnOne } from "@/voting/stake-on-one";

import { MEMBER_VIEW } from "./member-view";
import { useMembershipClaims } from "./members";
import { MEMBERSHIP_CLAIM } from "./membership-claim";
import { accountOf } from "./use-member-items";
import { usePeople } from "./use-people";

export interface PersonPageProps {
  address: Address;
  userAddress?: string;
}

/**
 * One person: their card, opened (ADR 0143), then their membership claim to
 * stake on, whether they are a member, nominated, or neither yet.
 */
export function PersonPage({ address, userAddress }: PersonPageProps) {
  const people = usePeople(useMemo(() => [address], [address]));
  const person = people.of(address);
  const claims = useMembershipClaims(userAddress);
  const nominateHref = useComposerHref("member");
  const claim = claims.data && {
    ...claims.data,
    triples: claims.data.triples.filter((t) => accountOf(t) === address),
  };
  const isNominated = !person.member && !!claim?.triples.length;

  return (
    <div className="w-full space-y-6 py-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="sr-only">{person.name}</h1>
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink render={<Link to="/members" />}>
                Members
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>{person.name}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
        {isNominated && (
          <StageBadge
            stage="proposed"
            label={MEMBER_VIEW.stages.proposed?.label}
          />
        )}
      </div>

      <ul aria-label="About them">
        <DelegateCard
          // one person's card never keeps another's open or closed
          key={address}
          {...person}
          memberCount={people.memberCount}
          href={`${INTUITION.explorerUrl}/address/${address}`}
          defaultOpen
        />
      </ul>

      <section className="rounded-lg border border-edge bg-surface p-4 sm:p-6">
        <StakeOnOne
          title={
            person.member
              ? "Should they stay a member?"
              : "Should they be a member?"
          }
          intro="Stake FOR if you think so, AGAINST if not. An approver decides, and the stakes show what the community wants."
          claims={claim}
          isLoading={claims.isLoading}
          missing={
            claims.error ? (
              "The stakes couldn’t be loaded. Check your connection and refresh the page."
            ) : (
              <>
                <p>No one has nominated them yet.</p>
                {/* the composer opens with them in it */}
                <Link
                  to={nominateHref}
                  onClick={() => updateDraft({ account: address })}
                  className={buttonVariants({
                    variant: "outline",
                    className: "mt-4",
                  })}
                >
                  Nominate them
                </Link>
              </>
            )
          }
          compare={
            person.member
              ? { href: "/members?stage=live", label: "See every member" }
              : {
                  href: "/members?stage=proposed",
                  label: "Compare the nominations",
                }
          }
          claimHint={MEMBERSHIP_CLAIM}
          userAddress={userAddress}
        />
      </section>
    </div>
  );
}
