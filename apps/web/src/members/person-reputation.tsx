import { useState, type ReactNode } from "react";

import type {
  AtlasSignals,
  Attribute,
  Relation,
  Who,
} from "@intuition-box/core/delegation/atlas-signals";
import { Button } from "@waveso/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@waveso/ui/collapsible";
import { Skeleton } from "@waveso/ui/skeleton";
import { ChevronRight } from "lucide-react";

import { PersonLink } from "@/components/person-link";
import { Faces } from "@/delegation/delegate-reputation";
import { isAttested } from "@/delegation/is-attested";
import { namedFirst } from "@/delegation/named-first";
import { PROOF_ORDER } from "@/delegation/proof-order";
import { useAttesterNames } from "@/delegation/use-attester-names";
import type { DelegateReputation } from "@/delegation/use-delegate-reputation";

const RELATION_LABEL: Record<Relation, string> = {
  trust: "Trusted by",
  collaborates: "Collaborated with",
  follow: "Followed by",
  interacted: "Interacted with",
};

/** Skills or tools listed before one asks for the rest. */
const ATTRIBUTES_SHOWN = 5;

const LIST =
  "divide-y divide-line overflow-hidden rounded-lg border border-edge bg-surface text-sm";

export interface PersonReputationProps {
  reputation: DelegateReputation;
  isLoading: boolean;
}

/**
 * What other accounts say of someone on Atlas, a line each: who trusts them or
 * worked with them, then their skills and tools with who endorses each. A line
 * opens onto the people behind its number, and each leads to their page.
 */
export function PersonReputation({
  reputation,
  isLoading,
}: PersonReputationProps) {
  const { atlas } = reputation;
  if (!atlas)
    return isLoading ? (
      <Skeleton className="h-44 rounded-lg" />
    ) : (
      <Note>It couldn’t be read. Refresh the page to try again.</Note>
    );
  if (!isAttested(atlas))
    return <Note>Nobody has said anything of them on Atlas yet.</Note>;
  return <Said atlas={atlas} names={reputation.names} />;
}

function Note({ children }: { children: ReactNode }) {
  return <p className="text-sm text-muted">{children}</p>;
}

function Said({
  atlas,
  names,
}: {
  atlas: AtlasSignals;
  names: DelegateReputation["names"];
}) {
  const nameOf = useAttesterNames(atlas, names);
  const relations = PROOF_ORDER.filter((r) => atlas[r].accounts.length > 0);
  return (
    <div className="space-y-6">
      <Note>
        From Atlas, on mainnet and testnet. Anyone can write one. Members have a
        green ring.
      </Note>
      {relations.length > 0 && (
        <ul className={LIST}>
          {relations.map((relation) => (
            <Line
              key={relation}
              label={RELATION_LABEL[relation]}
              who={atlas[relation]}
              nameOf={nameOf}
            >
              <Count who={atlas[relation]} />
            </Line>
          ))}
        </ul>
      )}
      <div className="grid gap-6 empty:hidden @2xl:grid-cols-2">
        <Attributes title="Skills" list={atlas.skills} nameOf={nameOf} />
        <Attributes title="Tools" list={atlas.tools} nameOf={nameOf} />
      </div>
    </div>
  );
}

/** How many, and how many of them are members, since a member is one person. */
function Count({ who }: { who: Who }) {
  const members = who.members.length;
  return (
    <>
      {members > 0 && (
        <span className="hidden text-muted @lg:inline">
          {members} {members === 1 ? "member" : "members"}
        </span>
      )}
      <span className="w-8 text-right text-contrast">
        {who.accounts.length}
      </span>
    </>
  );
}

/** Skills or tools, the most endorsed first. */
function Attributes({
  title,
  list,
  nameOf,
}: {
  title: string;
  list: Attribute[];
  nameOf: (address: string) => string;
}) {
  const [isWhole, setIsWhole] = useState(false);
  if (list.length === 0) return null;
  const shown = isWhole ? list : list.slice(0, ATTRIBUTES_SHOWN);
  return (
    <div>
      <h3 className="mb-2 text-sm font-medium text-contrast">
        {title} <span className="font-normal text-muted">{list.length}</span>
      </h3>
      <ul className={LIST}>
        {shown.map((attribute) => (
          <Line
            key={attribute.label}
            label={attribute.label}
            who={attribute.for}
            against={attribute.against}
            nameOf={nameOf}
          >
            <Tally attribute={attribute} />
          </Line>
        ))}
      </ul>
      {list.length > shown.length && (
        <Button
          variant="ghost"
          size="sm"
          className="mt-2"
          onClick={() => setIsWhole(true)}
        >
          Show all {list.length}
        </Button>
      )}
    </div>
  );
}

/** Who endorses it less who opposes it is never summed: both are said. */
function Tally({ attribute }: { attribute: Attribute }) {
  const endorsed = attribute.for.accounts.length;
  const opposed = attribute.against.accounts.length;
  return (
    <>
      {endorsed > 0 && (
        <span className="text-primary">
          <span className="sr-only">Endorsed by </span>
          <span aria-hidden>+</span>
          {endorsed}
        </span>
      )}
      {opposed > 0 && (
        <span className="text-warning">
          <span className="sr-only">Opposed by </span>
          <span aria-hidden>−</span>
          {opposed}
        </span>
      )}
      {endorsed + opposed === 0 && (
        <span className="text-muted">Not endorsed yet</span>
      )}
    </>
  );
}

const ROW = "flex min-h-11 w-full items-center gap-3 px-3 py-2 text-left";

/** One thing said, with the first faces behind it; it opens onto all of them. */
function Line({
  label,
  who,
  against,
  nameOf,
  children,
}: {
  label: string;
  who: Who;
  against?: Who;
  nameOf: (address: string) => string;
  /** The number, at the end of the line. */
  children: ReactNode;
}) {
  const line = (
    <>
      <span className="min-w-0 flex-1 truncate text-contrast">{label}</span>
      <Faces who={who} />
      <span className="flex items-center gap-3 tabular-nums">{children}</span>
    </>
  );
  // a skill one says of oneself has nobody behind it
  if (who.accounts.length + (against?.accounts.length ?? 0) === 0)
    return <li className={ROW}>{line}</li>;
  return (
    <li>
      <Collapsible>
        <CollapsibleTrigger
          className={`group/line motion-color hover:bg-highlighted focus-visible:ring-3 focus-visible:ring-focus/50 focus-visible:outline-hidden focus-visible:ring-inset ${ROW}`}
        >
          {line}
          <ChevronRight
            aria-hidden
            className="size-4 shrink-0 text-muted transition-transform duration-(--duration-sm) group-data-panel-open/line:rotate-90"
          />
        </CollapsibleTrigger>
        <CollapsibleContent>
          <div className="space-y-3 px-3 pt-1 pb-4">
            <People who={who} nameOf={nameOf} />
            {!!against?.accounts.length && (
              <div className="space-y-2">
                <p className="text-warning">Against</p>
                <People who={against} nameOf={nameOf} />
              </div>
            )}
          </div>
        </CollapsibleContent>
      </Collapsible>
    </li>
  );
}

/** Everyone in a list, the ones with a name first. */
function People({
  who,
  nameOf,
}: {
  who: Who;
  nameOf: (address: string) => string;
}) {
  if (who.accounts.length === 0) return null;
  const members = new Set(who.members);
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-2 text-contrast">
      {namedFirst(who.accounts, nameOf).map((account) => (
        <li key={account} className="max-w-full min-w-0">
          <PersonLink
            address={account}
            name={nameOf(account)}
            isMember={members.has(account)}
          />
        </li>
      ))}
    </ul>
  );
}
