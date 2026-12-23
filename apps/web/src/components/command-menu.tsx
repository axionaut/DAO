import { useEffect, useState } from "react";
import { useNavigate } from "react-router";

import {
  Autocomplete,
  AutocompleteCollection,
  AutocompleteEmpty,
  AutocompleteGroup,
  AutocompleteGroupLabel,
  AutocompleteInput,
  AutocompleteItem,
  AutocompleteList,
} from "@waveso/ui/autocomplete";
import { Dialog, DialogContent, DialogTitle } from "@waveso/ui/dialog";
import { Kbd } from "@waveso/ui/kbd";
import {
  BookOpen,
  ChartPie,
  CircleUserRound,
  Flag,
  Gem,
  House,
  Landmark,
  LayoutGrid,
  Link2,
  Megaphone,
  Rocket,
  Search,
  SquarePen,
  UserPlus,
  Users,
  Zap,
  type LucideIcon,
} from "lucide-react";

import { useQuests } from "@/quests/use-quests";

import { COMMAND_MENU_EVENT } from "./command-menu-trigger";
import { useComposerHref } from "./use-composer-href";

/**
 * One line of the menu: where it goes, and how it reads. Shaped `{ value,
 * label }`, so the autocomplete searches the label with no more setup.
 */
interface Command {
  value: string;
  label: string;
  to: string;
  icon: LucideIcon;
  /** A word on the right: a shortcut, or a quest's stage. */
  hint?: string;
}

interface CommandGroup {
  value: string;
  items: Command[];
}

const PAGES: Command[] = [
  { value: "go-home", label: "Home", to: "/", icon: House },
  { value: "go-activity", label: "Activity", to: "/activity", icon: Zap },
  { value: "go-quests", label: "Quests", to: "/quests", icon: LayoutGrid },
  {
    value: "go-proposals",
    label: "Proposals",
    to: "/proposals",
    icon: Megaphone,
  },
  { value: "go-values", label: "Values", to: "/values", icon: Gem },
  { value: "go-members", label: "Members", to: "/members", icon: Users },
  {
    value: "go-delegations",
    label: "Delegations",
    to: "/delegations",
    icon: Link2,
  },
  {
    value: "go-treasury",
    label: "Treasury",
    to: "/treasury",
    icon: Landmark,
  },
  { value: "go-budget", label: "Budget", to: "/budget", icon: ChartPie },
  {
    value: "go-profile",
    label: "Profile",
    to: "/profile",
    icon: CircleUserRound,
  },
  {
    value: "go-onboarding",
    label: "Get started",
    to: "/onboarding",
    icon: Rocket,
  },
  { value: "go-docs", label: "Docs", to: "/docs", icon: BookOpen },
];

/** A quest's stage, as the quest list names it. */
const STAGE: Record<string, string> = {
  ongoing: "Live",
  upcoming: "Upcoming",
  past: "Ended",
  proposed: "Proposed",
};

/** ⌘K on a Mac, Ctrl K elsewhere, even from a field. */
const isModK = (e: KeyboardEvent) =>
  e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey) && !e.altKey;

/**
 * The command menu, as Linear's: ⌘K anywhere, or Search in the menu, opens
 * it. Type to go to a page, create something in the composer, or find a
 * quest; the arrows move and Enter goes.
 */
export function CommandMenu() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const { quests } = useQuests({ enabled: open });
  const create: Command[] = [
    {
      value: "new-quest",
      label: "New quest proposal",
      to: useComposerHref("quest"),
      icon: SquarePen,
      hint: "C",
    },
    {
      value: "new-member",
      label: "Nominate someone",
      to: useComposerHref("member"),
      icon: UserPlus,
    },
    {
      value: "new-entry",
      label: "Submit an entry",
      to: useComposerHref("entry"),
      icon: Flag,
    },
    {
      value: "new-value",
      label: "Propose a value",
      to: useComposerHref("value"),
      icon: Gem,
    },
    {
      value: "new-budget",
      label: "Propose a budget line",
      to: useComposerHref("budget"),
      icon: ChartPie,
    },
  ];
  const groups: CommandGroup[] = [
    { value: "Go to", items: PAGES },
    { value: "Create", items: create },
    {
      value: "Quests",
      items: quests.map((q) => ({
        value: `quest-${q.id}`,
        label: q.title,
        to: `/quests/${q.id}/overview`,
        icon: LayoutGrid,
        hint: STAGE[q.status],
      })),
    },
  ].filter((g) => g.items.length > 0);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!isModK(e)) return;
      e.preventDefault();
      setOpen((was) => !was);
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener(COMMAND_MENU_EVENT, onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(COMMAND_MENU_EVENT, onOpen);
    };
  }, []);

  const go = (command: Command) => {
    setOpen(false);
    void navigate(command.to);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent
        showCloseButton={false}
        className="max-w-lg gap-0 overflow-hidden p-0"
      >
        <DialogTitle className="sr-only">Go to, create or find</DialogTitle>
        <Autocomplete items={groups} inline open autoHighlight="always">
          <div className="flex items-center gap-2 border-b border-edge px-3">
            <Search aria-hidden className="size-4 shrink-0 text-muted" />
            <AutocompleteInput
              aria-label="Go to, create or find a quest"
              placeholder="Go to, create or find a quest…"
              className="h-12 border-0 bg-transparent px-0 shadow-none focus-visible:ring-0"
            />
          </div>
          <AutocompleteEmpty className="flex py-6 empty:hidden">
            Nothing matches.
          </AutocompleteEmpty>
          <AutocompleteList className="max-h-96">
            {(group: CommandGroup) => (
              <AutocompleteGroup key={group.value} items={group.items}>
                <AutocompleteGroupLabel>{group.value}</AutocompleteGroupLabel>
                <AutocompleteCollection>
                  {(command: Command) => (
                    <AutocompleteItem
                      key={command.value}
                      value={command}
                      onClick={() => go(command)}
                      className="gap-3 py-2"
                    >
                      <command.icon
                        aria-hidden
                        className="size-4 shrink-0 text-muted"
                      />
                      <span className="min-w-0 flex-1 truncate">
                        {command.label}
                      </span>
                      {command.hint &&
                        (command.hint.length === 1 ? (
                          <Kbd>{command.hint}</Kbd>
                        ) : (
                          <span className="text-xs text-muted">
                            {command.hint}
                          </span>
                        ))}
                    </AutocompleteItem>
                  )}
                </AutocompleteCollection>
              </AutocompleteGroup>
            )}
          </AutocompleteList>
        </Autocomplete>
      </DialogContent>
    </Dialog>
  );
}
