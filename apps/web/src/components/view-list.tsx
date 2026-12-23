import type { ReactNode } from "react";
import { Link } from "react-router";

import { STAGE_LABEL } from "@intuition-box/core/dao/stage";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@waveso/ui/collapsible";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemMedia,
  ItemTitle,
} from "@waveso/ui/item";
import { ChevronRight } from "lucide-react";

import { StageIcon } from "./stage-icon";
import { VIEW_ITEM } from "./use-view-keys";
import type { StageGroup, ViewItem } from "./view-items";

export interface ViewLayoutProps<T extends ViewItem> {
  groups: readonly StageGroup<T>[];
  /** Where an item opens. */
  href: (item: T) => string;
  /** What is shown of an item beside its title. */
  properties: (item: T) => ReactNode;
  /** A stage's own action, beside its name. */
  stageAction?: (group: StageGroup<T>) => ReactNode;
}

/** A view as a list, as in Linear: a compact row for each item, under its stage, which folds. */
export function ViewList<T extends ViewItem>({
  groups,
  href,
  properties,
  stageAction,
}: ViewLayoutProps<T>) {
  return (
    <div className="space-y-3">
      {groups.map((group) => (
        <Collapsible key={group.stage} defaultOpen>
          <div className="flex items-center gap-2 rounded-md bg-secondary/50 pr-1.5">
            <h2 className="min-w-0 flex-1">
              <CollapsibleTrigger className="group/stage flex h-10 w-full items-center gap-2 rounded-md px-3 text-sm font-medium text-contrast focus-visible:ring-3 focus-visible:ring-focus/50 focus-visible:outline-hidden">
                <ChevronRight
                  aria-hidden
                  className="size-4 shrink-0 text-muted transition-transform duration-(--duration-sm) group-data-panel-open/stage:rotate-90"
                />
                <StageIcon stage={group.stage} />
                {STAGE_LABEL[group.stage]}
                <span className="font-normal text-muted tabular-nums">
                  {group.items.length}
                </span>
              </CollapsibleTrigger>
            </h2>
            {stageAction?.(group)}
          </div>
          <CollapsibleContent>
            <ul className="py-1">
              {group.items.map((item) => (
                <li key={item.id}>
                  <Item
                    size="xs"
                    render={<Link to={href(item)} />}
                    {...VIEW_ITEM}
                  >
                    <ItemMedia>
                      <StageIcon stage={item.stage} />
                    </ItemMedia>
                    <ItemContent>
                      <ItemTitle title={item.title}>{item.title}</ItemTitle>
                    </ItemContent>
                    {/* under the title on a narrow column; at the end of its line on
                        a wide one, the last of them lined up down the list */}
                    <ItemActions className="basis-full flex-wrap gap-x-3 gap-y-1 pl-6.5 text-xs text-muted @2xl:basis-auto @2xl:gap-x-4 @2xl:pl-0 @2xl:*:last:min-w-12 @2xl:*:last:text-right">
                      {properties(item)}
                    </ItemActions>
                  </Item>
                </li>
              ))}
            </ul>
          </CollapsibleContent>
        </Collapsible>
      ))}
    </div>
  );
}
