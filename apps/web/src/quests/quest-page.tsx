import { useReducer, type ReactNode } from "react";
import { Link } from "react-router";

import type { Stage } from "@intuition-box/core/dao/stage";
import type { AtomFull } from "@intuition-box/core/intuition/queries";
import { buttonVariants } from "@waveso/ui/button";
import { Skeleton } from "@waveso/ui/skeleton";
import { ArrowUpRight } from "lucide-react";

import { ActivityFeed } from "@/activity/activity-feed";
import {
  ItemPage,
  ItemPageSkeleton,
  ItemSection,
  MissingItem,
  type ItemSectionProps,
} from "@/components/item-page";
import { useComposerHref } from "@/components/use-composer-href";
import { WhenNear } from "@/components/when-near";

import { Countdown } from "./countdown";
import { ProposalSupport } from "./proposal-support";
import { QuestEntries } from "./quest-entries";
import { QuestPanel } from "./quest-panel";
import { QuestParticipation } from "./quest-participation";
import { QuestResults } from "./quest-results";
import { questReward } from "./reward";
import { useQuestTriples } from "./use-quest-triples";
import {
  ipfsToGatewayUrl,
  isTermId,
  questSchedule,
  useQuestAtom,
  type QuestIpfsData,
} from "./use-quests";

const PAGE = { href: "/quests", label: "Quests" };
const ACTIVITY = { id: "activity", title: "Activity" };

export interface QuestPageProps {
  /** The quest's atom, by its term ID. */
  id: string;
  userAddress?: string;
}

/** One quest on one page, from its brief to its results. */
export function QuestPage({ id, userAddress }: QuestPageProps) {
  const { atom, ipfs, isLoading, error } = useQuestAtom(id);
  if (isLoading) return <ItemPageSkeleton kind="Quest" />;
  if (!atom)
    return (
      <MissingItem
        title="No quest at this address"
        // an address that isn't a term ID reads as an error too, and leads nowhere
        hasError={!!error && isTermId(id)}
        page={PAGE}
        others={{ href: PAGE.href, label: "See every quest" }}
      />
    );
  return <Quest atom={atom} ipfs={ipfs} userAddress={userAddress} />;
}

function Quest({
  atom,
  ipfs,
  userAddress,
}: {
  atom: AtomFull;
  ipfs: QuestIpfsData | null;
  userAddress?: string;
}) {
  const id = atom.term_id;
  // the countdown opens the quest as it reaches 0
  const [, refresh] = useReducer((n: number) => n + 1, 0);
  const { stage, start, end, timeZone } = questSchedule(
    atom.as_subject_triples,
  );
  const reward = questReward(atom.as_subject_triples);
  const { triplesData: entries, error: entriesError } = useQuestTriples({
    questId: id,
    userAddress,
  });
  const submitHref = useComposerHref("entry", id);

  const entriesSection = {
    id: "entries",
    title: "Entries",
    children: entriesError ? (
      <p className="text-sm text-danger">
        The entries couldn’t be loaded. Refresh the page to try again.
      </p>
    ) : !entries ? (
      <Skeleton className="h-72 rounded-lg" />
    ) : (
      <QuestEntries
        questId={id}
        entries={entries}
        end={end}
        reward={reward}
        isClosed={stage === "ended"}
        userAddress={userAddress}
      />
    ),
  };
  const results = (isFinal: boolean) => ({
    id: "results",
    title: isFinal ? "Results" : "Results so far",
    children: end && (
      <QuestResults questId={id} end={end} reward={reward} isFinal={isFinal} />
    ),
  });
  const participation = {
    id: "participation",
    title: "Participation",
    children: start && end && (
      <WhenNear fallback={<Skeleton className="h-96 rounded-lg" />}>
        <QuestParticipation
          questId={id}
          start={start}
          end={end}
          timeZone={timeZone}
        />
      </WhenNear>
    ),
  };
  const sections: Record<Stage, ItemSectionProps[]> = {
    // the staking on a proposal is a card with a title of its own
    proposed: [],
    upcoming: [
      {
        id: "opening",
        title: "Entries open in",
        children: start && <Opening start={start} onOpen={refresh} />,
      },
    ],
    live: [entriesSection, results(false), participation],
    ended: [results(true), entriesSection, participation],
  };

  return (
    <ItemPage
      page={PAGE}
      title={atom.label || ipfs?.name || "Unnamed quest"}
      description={ipfs?.description}
      cover={ipfsToGatewayUrl(atom.image) || ipfsToGatewayUrl(ipfs?.image)}
      actions={
        <QuestActions
          briefUrl={ipfs?.url}
          submitHref={stage === "live" ? submitHref : undefined}
        />
      }
      properties={
        <QuestPanel
          quest={atom}
          stage={stage}
          start={start}
          end={end}
          timeZone={timeZone}
          reward={reward}
          entryCount={entries?.triples.length}
          userAddress={userAddress}
        />
      }
      sections={[...sections[stage], ACTIVITY]}
    >
      {stage === "proposed" && (
        <ProposalSupport questId={id} userAddress={userAddress} />
      )}
      {sections[stage].map((section) => (
        <ItemSection key={section.id} {...section} />
      ))}
      {/* its heading says whether it is live, so it is the feed's own */}
      <div id={ACTIVITY.id} className="scroll-mt-6">
        <WhenNear fallback={<Skeleton className="h-72 rounded-lg" />}>
          <ActivityFeed
            questId={id}
            title={ACTIVITY.title}
            compact
            limit={100}
            preview={10}
          />
        </WhenNear>
      </div>
    </ItemPage>
  );
}

/** The brief to read, and while the quest runs, the entry to submit. */
function QuestActions({
  briefUrl,
  submitHref,
}: {
  briefUrl?: string;
  submitHref?: string;
}): ReactNode {
  return (
    <>
      {submitHref && (
        <Link to={submitHref} className={buttonVariants()}>
          Submit an entry
        </Link>
      )}
      {briefUrl && (
        <a
          href={briefUrl}
          target="_blank"
          rel="noreferrer"
          className={buttonVariants({ variant: "outline" })}
        >
          Read the brief
          <ArrowUpRight aria-hidden />
        </a>
      )}
    </>
  );
}

/** Before the quest: when its entries open. */
function Opening({ start, onOpen }: { start: Date; onOpen: () => void }) {
  return (
    <>
      <Countdown target={start} onDone={onOpen} />
      <p className="mt-3 max-w-prose text-sm leading-relaxed text-muted">
        On{" "}
        {start.toLocaleString(undefined, {
          weekday: "long",
          month: "long",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        })}
        . Read the brief now and get ready, so you can submit your entry as soon
        as the quest starts.
      </p>
    </>
  );
}
