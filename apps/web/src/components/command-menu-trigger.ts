import { useSyncExternalStore } from "react";

/** The event the command menu listens for, so a button anywhere can open it. */
export const COMMAND_MENU_EVENT = "command-menu:open";

/** Opens the command menu, as ⌘K does. */
export function openCommandMenu() {
  window.dispatchEvent(new Event(COMMAND_MENU_EVENT));
}

const isApple = () => /Mac|iPhone|iPad/.test(navigator.platform);

// the platform never changes while the page is open: nothing to subscribe to
const subscribe = () => () => {};

/**
 * How the shortcut reads on this device, ⌘K or Ctrl K. Null on the server,
 * which can't know, so the label appears once the page has loaded.
 */
export function useCommandKeyLabel(): string | null {
  return useSyncExternalStore(
    subscribe,
    () => (isApple() ? "⌘K" : "Ctrl K"),
    () => null,
  );
}
