import { AccountAvatar } from "@intuition-box/ui/account-avatar";

import { shortAddress } from "@/components/account";
import { SupportBar } from "@/components/support-bar";
import type { ViewItem } from "@/components/view-items";
import { relativeTime } from "@/lib/relative-time";
import { useNow } from "@/lib/use-now";

import type { Quest } from "./use-quests";

/** A quest in a view: the stakes on its claim are read apart from it. */
export type QuestItem = Quest & Pick<ViewItem, "support">;

export interface QuestPropertiesProps {
  quest: QuestItem;
}

/** A day as the quest's calendar has it: its UTC days, or the visitor's for the first ones (ADR 0010). */
const dayOf = (iso: string, timeZone?: string) =>
  new Date(iso).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    timeZone,
  });

/**
 * What a view shows of a quest beside its title, by where it stands: the
 * support and the author of a proposal, then the reward and the dates.
 */
export function QuestProperties({ quest }: QuestPropertiesProps) {
  const now = new Date(useNow(60_000));
  const { stage, startDate, endDate, timeZone, reward } = quest;

  if (stage === "proposed")
    return (
      <>
        <SupportBar support={quest.support} />
        {/* on a phone or a card there is room for what counts more */}
        <span
          className="hidden @2xl:inline-flex"
          title={`Proposed by ${shortAddress(quest.proposer)}`}
        >
          <AccountAvatar address={quest.proposer} size="inline" />
          <span className="sr-only">
            Proposed by {shortAddress(quest.proposer)}
          </span>
        </span>
        <span>
          <span className="sr-only">on </span>
          {dayOf(quest.createdAt)}
        </span>
      </>
    );

  const dates = `${dayOf(startDate, timeZone)} → ${dayOf(endDate, timeZone)}`;
  return (
    <>
      {reward && <span className="text-contrast">{reward}</span>}
      <span className="tabular-nums" title={dates}>
        {stage === "upcoming"
          ? `Starts ${relativeTime(now, new Date(startDate))}`
          : stage === "live"
            ? `Ends ${relativeTime(now, new Date(endDate))}`
            : dates}
      </span>
    </>
  );
}
