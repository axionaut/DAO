import type { ReactNode } from "react";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useIntuitionQuery } from "./use-intuition-query";

const request = vi.fn<() => Promise<string>>();
vi.mock("@intuition-box/core/intuition/graphql", () => ({
  gqlRequest: () => request(),
  gqlSubscribe: () => () => {},
  toLiveSubscriptions: () => [],
}));

const page = () => {
  const client = new QueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  /** A part of the page that reads the list. */
  return (options: {
    live?: boolean;
    isOwn?: boolean;
    enabled?: boolean;
    retry?: false;
  }) => ({
    ...renderHook(() => useIntuitionQuery<string>(["list"], "", {}, options), {
      wrapper,
    }),
    /** Reads it again, as after a transaction or once back online. */
    again: () =>
      act(async () => {
        await client.invalidateQueries();
        // the page is told in the next turn
        await new Promise((resolve) => setTimeout(resolve));
      }),
  });
};
const arrived = (part: { result: { current: { data?: string } } }) =>
  waitFor(() => expect(part.result.current.data).toBe("read"));

beforeEach(() => {
  request.mockReset().mockResolvedValue("read");
});

describe("useIntuitionQuery", () => {
  it("reads once what another part of the page keeps live", async () => {
    const read = page();
    await arrived(read({ live: true }));
    await arrived(read({ live: true }));
    expect(request).toHaveBeenCalledOnce();
  });

  it("reads again what the visitor's wallet holds, kept live or not", async () => {
    const read = page();
    await arrived(read({ live: true, isOwn: true }));
    await arrived(read({ live: true, isOwn: true }));
    expect(request).toHaveBeenCalledTimes(2);
  });

  it("reads again what nothing keeps live", async () => {
    const read = page();
    await arrived(read({}));
    await arrived(read({}));
    expect(request).toHaveBeenCalledTimes(2);
  });

  it("reads again what a part of the page kept live before it left", async () => {
    const read = page();
    const first = read({ live: true });
    await arrived(first);
    first.unmount();
    await arrived(read({ live: true }));
    expect(request).toHaveBeenCalledTimes(2);
  });

  it("keeps what it read when reading again fails, and says no error", async () => {
    const part = page()({ retry: false });
    await arrived(part);
    request.mockRejectedValue(new Error("HTTP 503"));
    await part.again();
    expect(request).toHaveBeenCalledTimes(2);
    expect(part.result.current).toEqual({
      data: "read",
      isLoading: false,
      error: null,
    });
  });

  it("says the error of a first read, which leaves nothing to show", async () => {
    request.mockRejectedValue(new Error("HTTP 503"));
    const part = page()({ retry: false });
    await waitFor(() =>
      expect(part.result.current).toEqual({
        data: undefined,
        isLoading: false,
        error: new Error("HTTP 503"),
      }),
    );
    // the next one that works clears it
    request.mockResolvedValue("read");
    await part.again();
    await arrived(part);
    expect(part.result.current.error).toBeNull();
  });

  it("doesn't count on a part that only waits, as the command menu while it is closed", async () => {
    const read = page();
    read({ live: true, enabled: false });
    const first = read({ live: true });
    await arrived(first);
    first.unmount();
    await arrived(read({ live: true }));
    expect(request).toHaveBeenCalledTimes(2);
  });
});
