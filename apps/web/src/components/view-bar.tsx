import { useId } from "react";

import { STAGE_LABEL, type Stage } from "@intuition-box/core/dao/stage";
import { Button } from "@waveso/ui/button";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@waveso/ui/input-group";
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@waveso/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@waveso/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@waveso/ui/toggle-group";
import { Columns3, List, Search, SlidersHorizontal } from "lucide-react";

import { LIST_STAGES } from "./view-items";
import type { ViewState } from "./view-state";

/** The stages one can pick, in the list's order. */
const STAGES: { value: Stage | "all"; label: string }[] = [
  { value: "all", label: "All" },
  ...LIST_STAGES.map((value) => ({ value, label: STAGE_LABEL[value] })),
];

const MINE: { value: ViewState["mine"]; label: string }[] = [
  { value: null, label: "Everyone’s" },
  { value: "proposed", label: "Proposed by me" },
  { value: "backed", label: "Backed by me" },
];

const LAYOUTS = [
  { value: "list", label: "List", icon: List },
  { value: "board", label: "Board", icon: Columns3 },
] as const;

const ORDERS: { value: ViewState["order"]; label: string }[] = [
  { value: "next", label: "What’s next" },
  { value: "support", label: "Most support" },
  { value: "newest", label: "Newest" },
];

export interface ViewBarProps {
  /** What the view lists, in the plural, "quests". */
  noun: string;
  view: ViewState;
  onChange: (change: Partial<ViewState>) => void;
  /** Whether anything can be the visitor's: a wallet is connected. */
  hasWallet: boolean;
}

/** The controls above a view: its stage, its search, whose items, and how they are laid out. */
export function ViewBar({ noun, view, onChange, hasWallet }: ViewBarProps) {
  const orderId = useId();
  return (
    <div className="flex flex-col gap-3 @4xl:flex-row @4xl:items-center @4xl:justify-between">
      {/* wider than a phone: the stages scroll sideways, out to the page's edges;
          the vertical padding leaves room for the focus ring */}
      <div className="-mx-4 -my-1 [scrollbar-width:none] overflow-x-auto px-4 py-1">
        <ToggleGroup
          aria-label={`Stage of the ${noun}`}
          size="sm"
          spacing={1}
          value={[view.stage ?? "all"]}
          // pressing the current stage again would leave none: it stays on
          onValueChange={([next]) => {
            const stage = STAGES.find((s) => s.value === next)?.value;
            if (stage) onChange({ stage: stage === "all" ? null : stage });
          }}
        >
          {STAGES.map((s) => (
            <ToggleGroupItem key={s.value} value={s.value}>
              {s.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="min-w-32 flex-1 @4xl:w-52 @4xl:flex-none">
          <InputGroup size="sm">
            <InputGroupAddon>
              <Search aria-hidden />
            </InputGroupAddon>
            <InputGroupInput
              type="search"
              placeholder={`Search ${noun}…`}
              aria-label={`Search ${noun}`}
              value={view.q}
              onChange={(e) => onChange({ q: e.target.value })}
            />
          </InputGroup>
        </div>

        {(hasWallet || view.mine) && (
          <Select
            items={MINE}
            value={view.mine}
            onValueChange={(mine) => onChange({ mine })}
          >
            <SelectTrigger size="sm" aria-label={`Whose ${noun}`}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {MINE.map((m) => (
                <SelectItem key={m.label} value={m.value}>
                  {m.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        <Popover>
          <PopoverTrigger render={<Button variant="outline" size="sm" />}>
            <SlidersHorizontal aria-hidden />
            {/* on a phone the three controls share a line */}
            <span className="sr-only @xl:not-sr-only">Display</span>
          </PopoverTrigger>
          <PopoverContent align="end" className="flex w-64 flex-col gap-4">
            <PopoverTitle className="sr-only">Display</PopoverTitle>
            <ToggleGroup
              aria-label="Layout"
              variant="outline"
              size="sm"
              className="w-full"
              value={[view.layout]}
              onValueChange={([next]) => {
                const layout = LAYOUTS.find((l) => l.value === next)?.value;
                if (layout) onChange({ layout });
              }}
            >
              {LAYOUTS.map(({ value, label, icon: Icon }) => (
                <ToggleGroupItem key={value} value={value} className="flex-1">
                  <Icon aria-hidden />
                  {label}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
            <div className="flex items-center justify-between gap-3 text-sm text-muted">
              <span id={orderId}>Order</span>
              <Select
                items={ORDERS}
                value={view.order}
                onValueChange={(order) => {
                  if (order) onChange({ order });
                }}
              >
                <SelectTrigger size="sm" aria-labelledby={orderId}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ORDERS.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </PopoverContent>
        </Popover>
      </div>
    </div>
  );
}
