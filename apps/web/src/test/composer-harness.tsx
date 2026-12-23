import type { ReactElement } from "react";

import { render } from "@testing-library/react";
import { vi } from "vitest";

import {
  ComposerContext,
  type ComposerContextValue,
  type Published,
} from "@/components/composer-context";

/**
 * Renders a content type's form as the composer does, with a connected wallet
 * that signs at once. `published` is told what each publish made, for the
 * notice that would follow it.
 */
export function renderInComposer(form: ReactElement) {
  const published = vi.fn<(made: Published) => void>();
  const publish: ComposerContextValue["publish"] = (make) =>
    void make().then(published);
  render(
    <ComposerContext
      value={{
        state: { kind: "idle" },
        authenticated: true,
        createAnother: false,
        setCreateAnother: () => {},
        publish,
      }}
    >
      {form}
    </ComposerContext>,
  );
  return { published };
}
