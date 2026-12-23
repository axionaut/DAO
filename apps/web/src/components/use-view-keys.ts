import { useEffect, type RefObject } from "react";

import { isTyping } from "@/lib/is-typing";

/** What a view's items carry, so the keys find them in the order they are shown. */
export const VIEW_ITEM = { "data-view-item": "" } as const;

/**
 * J and K move through a view's items, as in Linear, and Enter opens the one
 * in focus, as any link.
 */
export function useViewKeys(view: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const step = e.key === "j" ? 1 : e.key === "k" ? -1 : 0;
      if (!step || e.metaKey || e.ctrlKey || e.altKey) return;
      if (isTyping(e.target) || e.defaultPrevented) return;
      // not behind the composer, the command menu or an open menu
      if (document.querySelector('[role="dialog"], [role="listbox"]')) return;
      const items = [
        ...(view.current?.querySelectorAll<HTMLElement>("[data-view-item]") ??
          []),
      ];
      const at = items.findIndex((item) => item === document.activeElement);
      const next = at === -1 ? items.at(step > 0 ? 0 : -1) : items[at + step];
      if (!next) return;
      e.preventDefault();
      next.focus();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [view]);
}
