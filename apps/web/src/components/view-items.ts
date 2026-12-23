import { STAGES, type Stage } from "@intuition-box/core/dao/stage";
import { netSupport, type Support } from "@intuition-box/core/dao/support";

import type { ViewState } from "./view-state";

/** What a view needs of an item, whatever its content type. */
export interface ViewItem {
  /** Its term ID. */
  id: string;
  title: string;
  description: string;
  stage: Stage;
  /** ISO dates. The start and the end are empty until it is scheduled. */
  createdAt: string;
  startDate: string;
  endDate: string;
  /** Who proposed it, by address. */
  proposer: string;
  /** The stakes on its claim: undefined while they are read, null when they can't be. */
  support?: Support | null;
}

/** The items of one stage, in the order they are shown. */
export interface StageGroup<T> {
  stage: Stage;
  items: T[];
}

/** A list puts what runs now first, as Linear does. A board follows the stages from left to right. */
export const LIST_STAGES: readonly Stage[] = [
  "live",
  "upcoming",
  "proposed",
  "ended",
];

type Compare = (a: ViewItem, b: ViewItem) => number;

const timeOf = (iso: string) => Date.parse(iso) || 0;
const net = (item: ViewItem) => (item.support ? netSupport(item.support) : 0n);

const newest: Compare = (a, b) => timeOf(b.createdAt) - timeOf(a.createdAt);
const mostBacked: Compare = (a, b) => {
  const [x, y] = [net(a), net(b)];
  return x === y ? 0 : y > x ? 1 : -1;
};

/** What comes next in each stage: the soonest to start or end, the most backed, the last to have ended. */
const NEXT: Record<Stage, Compare> = {
  proposed: mostBacked,
  upcoming: (a, b) => timeOf(a.startDate) - timeOf(b.startDate),
  live: (a, b) => timeOf(a.endDate) - timeOf(b.endDate),
  ended: (a, b) => timeOf(b.endDate) - timeOf(a.endDate),
};

const compareBy = (order: ViewState["order"], stage: Stage): Compare =>
  order === "newest" ? newest : order === "support" ? mostBacked : NEXT[stage];

const isSame = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/** Whether every word typed is in the title or the description. */
function isFound(item: ViewItem, search: string): boolean {
  const text = `${item.title} ${item.description}`.toLowerCase();
  return search
    .toLowerCase()
    .split(/\s+/)
    .every((word) => text.includes(word));
}

/** The items the view's search and filters keep, in every stage. `me` is the visitor's address. */
export function findItems<T extends ViewItem>(
  items: readonly T[],
  view: Pick<ViewState, "q" | "mine">,
  me?: string,
): T[] {
  return items.filter(
    (item) =>
      isFound(item, view.q) &&
      (view.mine !== "proposed" || (!!me && isSame(item.proposer, me))) &&
      (view.mine !== "backed" || !!item.support?.mine),
  );
}

/**
 * The items by stage, each stage in the view's order. A list leaves the empty
 * stages out; a board keeps their columns, so the stages stay in place.
 */
export function groupByStage<T extends ViewItem>(
  items: readonly T[],
  view: Pick<ViewState, "stage" | "layout" | "order">,
): StageGroup<T>[] {
  const isBoard = view.layout === "board";
  return (isBoard ? STAGES : LIST_STAGES)
    .filter((stage) => !view.stage || stage === view.stage)
    .map((stage) => {
      const compare = compareBy(view.order, stage);
      return {
        stage,
        // the newest first between two that compare the same
        items: items
          .filter((item) => item.stage === stage)
          .sort((a, b) => compare(a, b) || newest(a, b)),
      };
    })
    .filter((group) => isBoard || group.items.length > 0);
}
