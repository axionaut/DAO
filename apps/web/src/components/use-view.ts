import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";

import { readView, writeView, type ViewState } from "./view-state";

/** How long the typing rests before the search goes to the address. */
const REST_MS = 300;

/**
 * The view the page's address asks for, and a way to change it. The search
 * answers each letter and reaches the address once the typing rests. Picking
 * a stage adds to the browser's history, so Back returns to the one before;
 * the rest replaces the entry.
 */
export function useView(): [ViewState, (change: Partial<ViewState>) => void] {
  const [params, setParams] = useSearchParams();
  const address = readView(params);
  const [q, setQ] = useState(address.q);
  // the search last seen in the address, and the last one written there from here
  const [seen, setSeen] = useState(address.q);
  const [written, setWritten] = useState(address.q);
  if (seen !== address.q) {
    setSeen(address.q);
    // Back or a link changed it, not the typing
    if (written !== address.q) {
      setWritten(address.q);
      setQ(address.q);
    }
  }

  useEffect(() => {
    if (q === address.q) return;
    const rest = setTimeout(() => {
      setWritten(q);
      setParams((prev) => writeView(prev, { q }), {
        replace: true,
        preventScrollReset: true,
      });
    }, REST_MS);
    return () => clearTimeout(rest);
  }, [q, address.q, setParams]);

  const change = ({ q: typed, ...rest }: Partial<ViewState>) => {
    if (typed !== undefined) setQ(typed);
    if (Object.keys(rest).length > 0)
      setParams((prev) => writeView(prev, rest), {
        replace: rest.stage === undefined,
        preventScrollReset: true,
      });
  };

  return [{ ...address, q }, change];
}
