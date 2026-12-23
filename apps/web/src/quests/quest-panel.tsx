import { Link } from "react-router";

import { STAGE_LABEL, type Stage } from "@intuition-box/core/dao/stage";
import type { AtomFull } from "@intuition-box/core/intuition/queries";
import {
  BEST_OF,
  QUEST_COLLECTION,
} from "@intuition-box/core/quests/constants";
import { AccountAvatar } from "@intuition-box/ui/account-avatar";
import { buttonVariants } from "@waveso/ui/button";
import { Skeleton } from "@waveso/ui/skeleton";

import { CopyId } from "@/components/copy-id";
import { ItemProperty } from "@/components/item-page";
import { StageIcon } from "@/components/stage-icon";
import { SupportBar } from "@/components/support-bar";
import { relativeTime } from "@/lib/relative-time";
import { useNow } from "@/lib/use-now";
import { useAccountNames } from "@/members/use-account-names";

import { QuestPhaseNote } from "./quest-phase-note";
import type { QuestReward } from "./reward";
import { useIsAdmin } from "./use-is-admin";
import { useQuestSupport } from "./use-quest-support";

const DAY = 24 * 60 * 60 * 1000;

const formatDay = (date: Date, timeZone?: "UTC") =>
  date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone,
  });

/** "Dec 19 → Dec 26, 2026": the first day's year only when it is another one. */
const formatStart = (start: Date, end: Date, timeZone?: "UTC") => {
  const yearOf = (date: Date) =>
    date.toLocaleDateString(undefined, { year: "numeric", timeZone });
  return yearOf(start) === yearOf(end)
    ? start.toLocaleDateString(undefined, {
        day: "numeric",
        month: "short",
        timeZone,
      })
    : formatDay(start, timeZone);
};

export interface QuestPanelProps {
  quest: AtomFull;
  stage: Stage;
  start?: Date | null;
  end?: Date | null;
  /** 'UTC' when the dates are timestamps: they are read as UTC days (ADR 0010). */
  timeZone?: "UTC";
  reward: QuestReward | null;
  /** Undefined while they are read. */
  entryCount?: number;
  userAddress?: string;
}

/** What is known of a quest, in the panel of its page. */
export function QuestPanel({
  quest,
  stage,
  start,
  end,
  timeZone,
  reward,
  entryCount,
  userAddress,
}: QuestPanelProps) {
  // the claim that put it on the list: who made it is who proposed it, as the view says
  const proposal = quest.as_subject_triples.find(
    (t) =>
      t.predicate?.label === BEST_OF && t.object?.label === QUEST_COLLECTION,
  );
  const proposer = proposal?.creator_id ?? quest.creator_id;
  const proposedAt = proposal?.created_at ?? quest.created_at;
  const { nameOf } = useAccountNames([proposer]);
  const isScheduled = stage !== "proposed" && !!start && !!end;
  return (
    <>
      <ItemProperty label="Stage">
        <span className="flex items-center gap-2">
          <StageIcon stage={stage} />
          {STAGE_LABEL[stage]}
        </span>
        {/* who may vote now: the delegates' window exists for quests dated by timestamps only (ADR 0002) */}
        {stage === "live" && timeZone === "UTC" && start && end && (
          <span className="mt-0.5 block text-muted">
            <QuestPhaseNote start={start} end={end} />
          </span>
        )}
      </ItemProperty>
      {isScheduled && (
        <ItemProperty label="Dates">
          <Dates stage={stage} start={start} end={end} timeZone={timeZone} />
        </ItemProperty>
      )}
      {isScheduled && (
        <ItemProperty label="Reward">
          {reward ? (
            <>
              {reward.amount.toLocaleString(undefined, {
                maximumFractionDigits: 2,
              })}{" "}
              {reward.unit}
              <span className="block text-muted">
                Shared by the top three entries
              </span>
            </>
          ) : (
            <span className="text-muted">Not set yet</span>
          )}
        </ItemProperty>
      )}
      {stage === "proposed" && (
        <Support questId={quest.term_id} userAddress={userAddress} />
      )}
      {(stage === "live" || stage === "ended") && (
        <ItemProperty label="Entries">
          {entryCount === undefined ? (
            <Skeleton className="h-4 w-8 rounded-sm" />
          ) : (
            <span className="tabular-nums">{entryCount}</span>
          )}
        </ItemProperty>
      )}
      <ItemProperty label="Proposed by">
        <Link
          to={`/members/${proposer}`}
          className="inline-flex max-w-full items-center gap-2 underline-offset-4 hover:underline"
        >
          <AccountAvatar address={proposer} size="inline" />
          <span className="truncate">{nameOf(proposer)}</span>
        </Link>
      </ItemProperty>
      <ItemProperty label="Proposed on">
        {formatDay(new Date(proposedAt))}
      </ItemProperty>
      <ItemProperty label="Quest ID">
        <CopyId value={quest.term_id} noun="quest" />
      </ItemProperty>
      {stage === "proposed" && <ScheduleLink questId={quest.term_id} />}
    </>
  );
}

/** The quest's days, and how far along them it is. */
function Dates({
  stage,
  start,
  end,
  timeZone,
}: {
  stage: Stage;
  start: Date;
  end: Date;
  timeZone?: "UTC";
}) {
  const now = useNow(60_000);
  const left = Math.max(1, Math.ceil((end.getTime() - now) / DAY));
  const caption =
    stage === "upcoming"
      ? `Opens ${relativeTime(new Date(now), start)}`
      : stage === "ended"
        ? `Ended ${relativeTime(new Date(now), end)}`
        : `${left} ${left === 1 ? "day" : "days"} left`;
  const progress = Math.round(
    ((now - start.getTime()) / (end.getTime() - start.getTime())) * 100,
  );
  return (
    <>
      {formatStart(start, end, timeZone)} <span aria-hidden>→</span>
      <span className="sr-only">to</span> {formatDay(end, timeZone)}
      {stage === "live" && (
        <span
          role="progressbar"
          aria-label="How far along the quest is"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
          className="mt-2 block h-1 overflow-hidden rounded-full bg-secondary"
        >
          <span
            className="block h-full rounded-full bg-primary"
            // computed at runtime from the dates, so an inline style (CLAUDE.md)
            style={{ width: `${progress}%` }}
          />
        </span>
      )}
      <span className="mt-0.5 block text-muted">
        {caption}
        {/* the days above are UTC's, and may not be the reader's */}
        {timeZone === "UTC" && " (UTC)"}
      </span>
    </>
  );
}

/** What is staked on a proposal's claim. */
function Support({
  questId,
  userAddress,
}: {
  questId: string;
  userAddress?: string;
}) {
  const support = useQuestSupport(userAddress).supportOf(questId);
  const backers = support?.backers ?? 0;
  return (
    <ItemProperty label="Support">
      <SupportBar support={support} />
      {backers > 0 && (
        <span className="block text-muted">
          From {backers} {backers === 1 ? "account" : "accounts"}
        </span>
      )}
    </ItemProperty>
  );
}

/** An admin's decision on a proposal: its week and its reward. */
function ScheduleLink({ questId }: { questId: string }) {
  const { isAdmin } = useIsAdmin();
  if (!isAdmin) return null;
  return (
    <div className="pt-1">
      <Link
        to={`/schedule?quest=${questId}`}
        className={buttonVariants({
          variant: "outline",
          size: "sm",
          className: "w-full",
        })}
      >
        Schedule this quest
      </Link>
    </div>
  );
}
