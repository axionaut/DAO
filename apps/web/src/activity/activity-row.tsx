import type { ReactNode } from "react";
import { Link } from "react-router";

import type { ItemKind } from "@intuition-box/core/dao/activity";
import { DAO_CLAIMS } from "@intuition-box/core/dao/claims";
import type {
  HistoryCast,
  HistoryItem,
} from "@intuition-box/core/delegation/history-casts";
import { INTUITION } from "@intuition-box/core/intuition/network";
import { AccountAvatar } from "@intuition-box/ui/account-avatar";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@waveso/ui/collapsible";
import { ChevronDown } from "lucide-react";

import { accountName, shortAddress } from "@/components/account";
import { fmtTrust } from "@/components/amount";
import { PersonLink } from "@/components/person-link";
import { claimHref } from "@/dao/claim-words";
import { QUEST_ADMINS } from "@/lib/constants";
import { timeAgo } from "@/lib/relative-time";

import type { ActivityEvent, ActivityItem } from "./use-activity-feed";

/** Where a line is read, which decides how it says things. */
export interface ActivityPlace {
  /** The quest whose page it is on: its lines leave it out. */
  questId?: string;
  /** The claim whose page it is on, a value's or a membership's: its lines say "this value", "them". */
  claimId?: string;
  /** The visitor, in their own History: its lines say "You". */
  you?: string;
  isMember: (address: string) => boolean;
  /** The name of a delegate, which a cast knows by address only. */
  nameOf: (address: string) => string;
  /** The time, for how long ago a line was. Without it, under its day, a line says the hour. */
  now?: number;
}

export interface ActivityRowProps {
  item: HistoryItem<ActivityEvent>;
  place: ActivityPlace;
  /** It just came in. */
  isFresh: boolean;
}

/**
 * One line of the activity, as in Linear: who, what they did and when. What
 * someone did to several items at once is one line, and so is what a delegate
 * cast for others; both open onto the detail.
 */
export function ActivityRow({ item, place, isFresh }: ActivityRowProps) {
  if (item.kind === "cast")
    return <CastRow cast={item} place={place} isFresh={isFresh} />;
  const events = item.kind === "batch" ? item.events : [item.event];
  const [first] = events;
  const isMade = first.kind === "submitted";
  return (
    <Line
      account={first.account.id}
      place={place}
      isFresh={isFresh}
      amount={item.kind === "batch" ? item.total : first.amount}
      event={first}
      detail={
        item.kind === "batch" &&
        events.map((event) => (
          <DetailLine key={event.id} amount={event.amount}>
            {!isMade && (
              <>
                <Sides event={event} />{" "}
              </>
            )}
            <ItemName item={event.item} />
          </DetailLine>
        ))
      }
    >
      <Who
        address={first.account.id}
        name={nameOf(first.account)}
        place={place}
      />{" "}
      <Verb events={events} />{" "}
      {item.kind === "batch" ? (
        <>
          <More>
            {events.length} {PLURAL[first.item.kind]}
          </More>
          {first.item.kind === "member" && " as members"}
        </>
      ) : (
        <About event={first} place={place} />
      )}
      <OfQuest event={first} place={place} isMade={isMade} />
    </Line>
  );
}

/** Owners a cast names before it says how many more. */
const OWNERS_SHOWN = 3;

/** One delegated cast (ADRs 0024, 0025): every vote of one transaction, with the detail per owner and entry. */
function CastRow({
  cast,
  place,
  isFresh,
}: Omit<ActivityRowProps, "item"> & { cast: HistoryCast<ActivityEvent> }) {
  const [first] = cast.votes;
  const quests = cast.quests.filter((quest) => quest.id !== place.questId);
  const named = cast.owners.slice(0, OWNERS_SHOWN);
  const others = cast.owners.length - named.length;
  return (
    <Line
      account={cast.delegate}
      place={place}
      isFresh={isFresh}
      amount={cast.total}
      event={first}
      detail={cast.votes.map((vote) => (
        <DetailLine key={vote.id} amount={vote.amount}>
          <Name account={vote.account} /> <Sides event={vote} />{" "}
          <ItemName item={vote.item} />
          {quests.length > 1 && vote.quest && ` in ${vote.quest.label}`}
        </DetailLine>
      ))}
    >
      {cast.delegate ? (
        <Who
          address={cast.delegate}
          name={place.nameOf(cast.delegate)}
          place={place}
        />
      ) : (
        "A delegate"
      )}{" "}
      cast{" "}
      <More>
        {cast.owners.length} {cast.owners.length === 1 ? "voice" : "voices"}
      </More>
      {quests.length > 1
        ? ` in ${quests.length} quests`
        : quests.map((quest) => (
            <span key={quest.id}>
              {" in "}
              <QuestName quest={quest} />
            </span>
          ))}
      {" for "}
      {named.map((owner, i) => (
        <span key={owner.id}>
          {i > 0 && (others === 0 && i === named.length - 1 ? " and " : ", ")}
          {isYou(owner.id, place) ? "you" : <Name account={owner} />}
        </span>
      ))}
      {others > 0 && ` and ${others} more`}
    </Line>
  );
}

/**
 * The face of whoever did it, the sentence, then how much and when, in
 * columns of their own on a wide page and under the sentence on a narrow one.
 */
function Line({
  account,
  place,
  isFresh,
  amount,
  event,
  detail,
  children,
}: {
  /** None when nobody could tell who it was. */
  account: string | null;
  place: ActivityPlace;
  isFresh: boolean;
  amount: bigint;
  /** The newest it tells of, for its time and its transaction. */
  event: ActivityEvent;
  /** What its count opens onto, as `DetailLine`s. */
  detail: ReactNode;
  children: ReactNode;
}) {
  return (
    <Collapsible
      render={<li />}
      className={`-mx-2 grid grid-cols-[1.25rem_minmax(0,1fr)] gap-x-3 rounded-md px-2 py-2 text-sm leading-5 text-muted duration-(--duration-lg) motion-color @xl:grid-cols-[1.25rem_minmax(0,1fr)_auto] ${
        isFresh ? "bg-primary/10" : ""
      }`}
    >
      {account ? (
        <AccountAvatar
          address={account}
          size="xs"
          member={place.isMember(account)}
        />
      ) : (
        <span aria-hidden className="size-5 rounded-full bg-secondary" />
      )}
      <p className="wrap-break-word">{children}</p>
      <div className="col-start-2 flex items-start whitespace-nowrap @xl:col-start-3 @xl:pl-3">
        <Amount of={amount} />
        {amount > 0n && (
          <span aria-hidden className="px-1.5 @xl:hidden">
            ·
          </span>
        )}
        <When event={event} now={place.now} />
      </div>
      {detail && (
        <CollapsibleContent className="col-start-2 @xl:col-end-4">
          <ul className="mt-2 mb-1 space-y-1 border-l border-edge pl-3">
            {detail}
          </ul>
        </CollapsibleContent>
      )}
    </Collapsible>
  );
}

function DetailLine({
  amount,
  children,
}: {
  amount: bigint;
  children: ReactNode;
}) {
  return (
    <li className="flex justify-between gap-x-3">
      <span className="min-w-0 wrap-break-word">{children}</span>
      <Amount of={amount} />
    </li>
  );
}

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

const isYou = (address: string, { you }: ActivityPlace) =>
  !!you && same(address, you);

const nameOf = ({ label, id }: ActivityEvent["account"]) =>
  accountName(label) ?? shortAddress(id);

function Name({ account }: { account: ActivityEvent["account"] }) {
  return (
    <PersonLink address={account.id} name={nameOf(account)} hasFace={false} />
  );
}

/** Whoever did it, first in the sentence. The visitor needs no name in their own History. */
function Who({
  address,
  name,
  place,
}: {
  address: string;
  name: string;
  place: ActivityPlace;
}) {
  return isYou(address, place) ? (
    <span className="font-medium text-contrast">You</span>
  ) : (
    <PersonLink address={address} name={name} hasFace={false} />
  );
}

/** The count a sentence opens on: pressing it shows the detail. Its height is a finger's, the line's stays the text's. */
function More({ children }: { children: ReactNode }) {
  return (
    <CollapsibleTrigger className="group/more -my-1 inline-flex items-center gap-0.5 rounded-sm py-1 font-medium text-contrast underline-offset-4 hover:underline focus-visible:ring-3 focus-visible:ring-focus/50 focus-visible:outline-hidden">
      {children}
      <ChevronDown
        aria-hidden
        className="size-3.5 text-muted transition-transform duration-(--duration-sm) group-data-panel-open/more:rotate-180"
      />
    </CollapsibleTrigger>
  );
}

/** What several items of a kind are called. */
const PLURAL: Record<ItemKind, string> = {
  quest: "quests",
  entry: "entries",
  value: DAO_CLAIMS.value.plural,
  budgetLine: DAO_CLAIMS.budgetLine.plural,
  member: "people",
};

/** An admin's stake FOR a membership is what makes someone a member (glossary, Member). */
const isApproval = ({ kind, item, side, account, amount }: ActivityEvent) =>
  item.kind === "member" &&
  ((kind === "voted" && side === "for") ||
    (kind === "submitted" && amount > 0n)) &&
  QUEST_ADMINS.includes(account.id.toLowerCase());

/** What was done, up to what it was done to: "proposed", "voted FOR", "withdrew stakes on". */
function Verb({ events }: { events: readonly ActivityEvent[] }): ReactNode {
  const [first] = events;
  const { kind, item } = first;
  const isVote = item.kind === "entry";
  const isApproved = events.every(isApproval);
  if (kind === "submitted") {
    if (isVote) return "submitted";
    if (item.kind !== "member") return "proposed";
    return isApproved ? "nominated and approved" : "nominated";
  }
  if (isApproved) return "approved";
  if (kind === "flipped" && events.length === 1)
    return (
      <>
        switched <Sides event={first} />
      </>
    );
  const on = events.every((e) => e.side === first.side) ? (
    <Side of={first.side} />
  ) : (
    "on"
  );
  if (kind !== "withdrew")
    return (
      <>
        {isVote ? "voted" : "staked"} {on}
      </>
    );
  const what = isVote ? "vote" : "stake";
  return (
    <>
      withdrew {events.length === 1 ? `a ${what}` : `${what}s`} {on}
    </>
  );
}

/** The word FOR or AGAINST, in its color. */
function Side({ of }: { of: ActivityEvent["side"] }) {
  return of === "against" ? (
    <span className="font-medium text-warning">AGAINST</span>
  ) : (
    <span className="font-medium text-success">FOR</span>
  );
}

/** The side of a stake, or the two of one that moved. */
function Sides({ event }: { event: ActivityEvent }) {
  return event.kind === "flipped" ? (
    <>
      from <Side of={event.fromSide} /> to <Side of={event.side} />
    </>
  ) : (
    <Side of={event.side} />
  );
}

/** What an event is about: "the value Open books" anywhere, "this value" on its own page. */
function About({
  event,
  place,
}: {
  event: ActivityEvent;
  place: ActivityPlace;
}) {
  const { item, claimId } = event;
  const isHere =
    claimId === place.claimId ||
    (item.kind === "quest" && item.id === place.questId);
  switch (item.kind) {
    case "entry":
      return <ItemName item={item} />;
    case "member":
      return (
        <>
          <Nominee event={event} place={place} isHere={isHere} /> as a member
        </>
      );
    default: {
      const noun = item.kind === "quest" ? "quest" : DAO_CLAIMS[item.kind].noun;
      return isHere ? (
        `this ${noun}`
      ) : (
        <>
          the {noun} <ItemName item={item} />
        </>
      );
    }
  }
}

/** Who a membership is about: someone by their name, "them" on their page, or whoever the line starts with. */
function Nominee({
  event: { item, account },
  place,
  isHere,
}: {
  event: ActivityEvent;
  place: ActivityPlace;
  isHere: boolean;
}): ReactNode {
  const { address } = item;
  const isYours = !!address && isYou(address, place);
  if (address && same(address, account.id))
    return isYours ? "yourself" : "themselves";
  if (isYours) return "you";
  return isHere ? "them" : <ItemName item={item} />;
}

/** The quest of an entry, unless the line is on its page. */
function OfQuest({
  event: { quest },
  place,
  isMade,
}: {
  event: ActivityEvent;
  place: ActivityPlace;
  isMade: boolean;
}) {
  if (!quest || quest.id === place.questId) return null;
  return (
    <>
      {isMade ? " to " : " in "}
      <QuestName quest={quest} />
    </>
  );
}

const ITEM_LINK =
  "rounded-sm font-medium text-contrast underline-offset-4 hover:underline focus-visible:ring-3 focus-visible:ring-focus/50 focus-visible:outline-hidden";

function QuestName({ quest }: { quest: { id: string; label: string } }) {
  return (
    <Link to={`/quests/${quest.id}`} className={ITEM_LINK}>
      {quest.label}
    </Link>
  );
}

/** An item by its name, which leads to its page; an entry has none, it is on its quest's. */
function ItemName({ item }: { item: ActivityItem }) {
  if (item.kind === "quest") return <QuestName quest={item} />;
  if (item.kind === "member" && item.address)
    return (
      <PersonLink
        address={item.address}
        name={accountName(item.label) ?? shortAddress(item.address)}
        hasFace={false}
      />
    );
  if (item.kind === "value" || item.kind === "budgetLine")
    return (
      <Link to={claimHref(item.kind, item.id)} className={ITEM_LINK}>
        {item.label}
      </Link>
    );
  return <span className="font-medium text-contrast">{item.label}</span>;
}

/** What four decimals can still say. */
const LEAST_SHOWN = 10n ** 14n;

function Amount({ of }: { of: bigint }) {
  if (of === 0n) return null;
  return (
    <span className="whitespace-nowrap @xl:tabular-nums">
      {of < LEAST_SHOWN ? `under ${fmtTrust(LEAST_SHOWN)}` : fmtTrust(of)}
    </span>
  );
}

const CLOCK = new Intl.DateTimeFormat(undefined, {
  hour: "numeric",
  minute: "2-digit",
});

/** When it was, which leads to the transaction. */
function When({
  event: { at, txHash },
  now,
}: {
  event: ActivityEvent;
  now?: number;
}) {
  return (
    <a
      href={`${INTUITION.explorerUrl}/tx/${txHash}`}
      target="_blank"
      rel="noreferrer"
      title={`${at.toLocaleString()}. See the transaction`}
      className="-my-1 rounded-sm py-1 underline-offset-4 hover:text-contrast hover:underline focus-visible:ring-3 focus-visible:ring-focus/50 focus-visible:outline-hidden @xl:w-24 @xl:text-right"
    >
      <time dateTime={at.toISOString()}>
        {now === undefined ? CLOCK.format(at) : timeAgo(at, now)}
      </time>
      <span className="sr-only">, see the transaction</span>
    </a>
  );
}
