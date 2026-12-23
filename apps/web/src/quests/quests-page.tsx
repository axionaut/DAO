import { Link, useSearchParams } from "react-router";

import type { Stage } from "@intuition-box/core/dao/stage";
import { buttonVariants } from "@waveso/ui/button";
import { Skeleton } from "@waveso/ui/skeleton";

import { useComposerHref } from "@/components/use-composer-href";
import { View, ViewNote } from "@/components/view";
import type { StageGroup } from "@/components/view-items";

import { ProposalStakes } from "./proposal-stakes";
import { QuestProperties, type QuestItem } from "./quest-properties";
import { useQuestSupport } from "./use-quest-support";
import { useQuests } from "./use-quests";

/** Opens the proposals with one amount to split between them, `?stage=proposed&stake=several`. */
const STAKE_PARAM = "stake";
const STAKE_SEVERAL = "several";

export interface QuestsPageProps {
  userAddress?: string;
}

/** Every quest, from the proposals to the ones that ended, by stage. */
export function QuestsPage({ userAddress }: QuestsPageProps) {
  const [params] = useSearchParams();
  const { quests, isLoading, error } = useQuests();
  const support = useQuestSupport(userAddress);
  const isStaking = params.get(STAKE_PARAM) === STAKE_SEVERAL;

  /** The page's address with the stakes open or closed, its other params kept. */
  const stakesHref = (isOpen: boolean) => {
    const next = new URLSearchParams(params);
    next.set("stage", "proposed" satisfies Stage);
    if (isOpen) next.set(STAKE_PARAM, STAKE_SEVERAL);
    else next.delete(STAKE_PARAM);
    return `?${next.toString()}`;
  };

  const items: QuestItem[] = quests.map((quest) => ({
    ...quest,
    support: support.supportOf(quest.id),
  }));
  const proposed = new Set(
    quests.filter((q) => q.stage === "proposed").map((q) => q.id),
  );
  const claims = support.claims && {
    ...support.claims,
    triples: support.claims.triples.filter((t) =>
      proposed.has(t.subject?.term_id ?? ""),
    ),
  };

  /** Beside "Proposed": one page to weigh the proposals against each other. */
  const stageAction = ({ stage, items: inStage }: StageGroup<QuestItem>) =>
    stage === "proposed" &&
    inStage.length > 1 && (
      <Link
        to={stakesHref(true)}
        className={buttonVariants({ variant: "ghost", size: "xs" })}
      >
        Stake on several
      </Link>
    );

  return (
    <div className="w-full py-6">
      <h1 className="text-3xl font-semibold tracking-tight text-contrast">
        Quests
      </h1>
      <p className="mt-2 max-w-prose text-base leading-relaxed text-muted">
        One quest every week, $250 for three winners. Take it on, and let the
        community decide who wins.{" "}
        <Link
          to="/docs/guide/a-week"
          className="text-contrast underline underline-offset-4"
        >
          How a week goes
        </Link>
      </p>

      <div className="mt-6">
        {error ? (
          <ViewNote title="Quests couldn’t be loaded">
            Check your connection and refresh the page.
          </ViewNote>
        ) : isStaking && support.error ? (
          <ViewNote title="The proposals’ stakes couldn’t be loaded">
            Check your connection and refresh the page.
          </ViewNote>
        ) : isStaking && (isLoading || support.isLoading) ? (
          <Skeleton className="h-72 rounded-lg" />
        ) : isStaking && claims && claims.triples.length > 0 ? (
          <ProposalStakes
            claims={claims}
            userAddress={userAddress}
            backHref={stakesHref(false)}
          />
        ) : (
          <View
            noun="quests"
            items={items}
            isLoading={isLoading}
            me={userAddress}
            href={(quest) => `/quests/${quest.id}/overview`}
            properties={(quest) => <QuestProperties quest={quest} />}
            cover={(quest) => quest.image}
            stageAction={stageAction}
            empty={(stage) => <NoQuest stage={stage} />}
          />
        )}
      </div>
    </div>
  );
}

const NONE: Record<Stage, { title: string; body: string }> = {
  proposed: {
    title: "No proposal is waiting",
    body: "Propose the next quest, and link its brief.",
  },
  upcoming: {
    title: "No quest is scheduled",
    body: "The most supported proposals are scheduled next.",
  },
  live: {
    title: "No quest is live right now",
    body: "The next one opens when its week starts.",
  },
  ended: {
    title: "No quest has ended yet",
    body: "Each one stays here with its results.",
  },
};

/** What an empty stage says, or the whole view before the first quest (null). */
function NoQuest({ stage }: { stage: Stage | null }) {
  const proposeHref = useComposerHref("quest");
  const { title, body } = stage
    ? NONE[stage]
    : {
        title: "No quest yet",
        body: "Propose the first one, and link its brief.",
      };
  return (
    <ViewNote title={title}>
      <p>{body}</p>
      {(stage === null || stage === "proposed") && (
        <Link
          to={proposeHref}
          className={buttonVariants({ variant: "outline", className: "mt-4" })}
        >
          Propose a quest
        </Link>
      )}
    </ViewNote>
  );
}
