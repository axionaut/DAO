import type { ReactNode } from "react";
import { Link } from "react-router";

import type { DaoClaimKind } from "@intuition-box/core/dao/claims";
import { STAGE_LABEL } from "@intuition-box/core/dao/stage";
import type { GetTriplesWithPositionsData } from "@intuition-box/core/intuition/queries";
import { AccountAvatar } from "@intuition-box/ui/account-avatar";
import { buttonVariants } from "@waveso/ui/button";
import { Skeleton } from "@waveso/ui/skeleton";

import { ItemPage, ItemProperty } from "@/components/item-page";
import { StageIcon } from "@/components/stage-icon";
import { SupportBar } from "@/components/support-bar";
import { ViewNote } from "@/components/view";
import { useAccountNames } from "@/members/use-account-names";
import { StakeOnOne } from "@/voting/stake-on-one";

import type { ClaimItem } from "./claim-view";
import { CLAIM_WORDS } from "./claim-words";

export interface ClaimPageProps {
  kind: DaoClaimKind;
  /** The value or the budget line; none when its address leads to no claim. */
  item?: ClaimItem;
  /** The claims of its kind, its own among them. */
  claims?: GetTriplesWithPositionsData;
  isLoading: boolean;
  hasError: boolean;
  /** What its kind says of it besides its support, as `ItemProperty`s. */
  properties?: ReactNode;
  userAddress?: string;
}

/** One value or budget line on its own page: what it means, where it stands, and the staking on it alone. */
export function ClaimPage({
  kind,
  item,
  claims,
  isLoading,
  hasError,
  properties,
  userAddress,
}: ClaimPageProps) {
  const words = CLAIM_WORDS[kind];
  const { nameOf } = useAccountNames([item?.proposer]);

  if (isLoading) return <ClaimPageSkeleton />;
  if (!item)
    return (
      <div className="w-full py-6">
        <h1 className="sr-only">{words.page.label}</h1>
        <ViewNote
          title={hasError ? "This page couldn’t be loaded" : words.missing}
        >
          <p>
            {hasError
              ? "Check your connection and refresh the page."
              : "The link may be cut short, or lead to the other network."}
          </p>
          <Link
            to={words.compare.href}
            className={buttonVariants({
              variant: "outline",
              className: "mt-4",
            })}
          >
            {words.compare.label}
          </Link>
        </ViewNote>
      </div>
    );

  const backers = item.support?.backers ?? 0;
  return (
    <ItemPage
      page={words.page}
      title={item.title}
      description={item.description}
      properties={
        <>
          <ItemProperty label="Stage">
            <span className="flex items-center gap-2">
              <StageIcon stage={item.stage} />
              {STAGE_LABEL[item.stage]}
            </span>
          </ItemProperty>
          <ItemProperty label="Support">
            <SupportBar support={item.support} />
            {backers > 0 && (
              <span className="block text-muted">
                From {backers} {backers === 1 ? "account" : "accounts"}
              </span>
            )}
          </ItemProperty>
          {properties}
          <ItemProperty label="Proposed by">
            <Link
              to={`/members/${item.proposer}`}
              className="inline-flex max-w-full items-center gap-2 underline-offset-4 hover:underline"
            >
              <AccountAvatar address={item.proposer} size="inline" />
              <span className="truncate">{nameOf(item.proposer)}</span>
            </Link>
          </ItemProperty>
          <ItemProperty label="Proposed on">
            {new Date(item.createdAt).toLocaleDateString(undefined, {
              day: "numeric",
              month: "short",
              year: "numeric",
            })}
          </ItemProperty>
        </>
      }
    >
      <section className="rounded-lg border border-edge bg-surface p-4 sm:p-6">
        <StakeOnOne
          title={words.question}
          intro={words.intro}
          claims={
            claims && {
              ...claims,
              triples: claims.triples.filter((t) => t.term_id === item.claimId),
            }
          }
          isLoading={false}
          missing={words.missing}
          compare={words.compare}
          claimHint={words.hint}
          userAddress={userAddress}
        />
      </section>
    </ItemPage>
  );
}

/** The page's shape while its claim is read. */
function ClaimPageSkeleton() {
  return (
    <div className="w-full space-y-6 py-6">
      <Skeleton className="h-5 w-40 rounded-sm" />
      <Skeleton className="h-9 w-80 max-w-full rounded-md" />
      <Skeleton className="h-12 max-w-prose rounded-md" />
      <Skeleton className="h-72 rounded-lg" />
    </div>
  );
}
