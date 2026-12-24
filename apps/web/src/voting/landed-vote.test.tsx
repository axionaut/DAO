import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDaoClaims } from "@/dao/dao-claims";
import { daoClaim } from "@/test/dao-claims";

import { StakeDistribution } from "./stake-distribution";

/**
 * A vote from the page to the chain and back. The chain has a stake at once;
 * the page shows what the indexer has of it, which comes later, or not while
 * the indexer can't be reached.
 */

const ETHER = 10n ** 18n;
const ME = "0x00000000000000000000000000000000000000Aa";
/** The FOR and the AGAINST side of the value A, and of B. */
const [A, A_NO, B, B_NO] = ["0xac", "0xacc", "0xbc", "0xbcc"];

type Holdings = Record<string, bigint>;
/** What the wallet holds, at a share price of 1. */
let chain: Holdings;
let isChainDown: boolean;
/** The transactions that landed, by hash. */
let landed: string[];
/** What the indexer has of both. */
let indexer: { holds: Holdings; hashes: string[]; isDown: boolean };
/** The indexer gets to where the chain is. */
const catchUp = () => {
  indexer.holds = { ...chain };
  indexer.hashes = [...landed];
};
const land = () => {
  landed.push(`0x${landed.length + 1}`);
  return { hash: landed[landed.length - 1] };
};

type Lines = Array<{ termId: string; assets: bigint }>;
const depositBatch = vi.fn<(lines: Lines) => Promise<{ hash: string }>>();
type Parts = Array<{ termId: string; shares: bigint | "max" }>;
const redeemBatch = vi.fn<(parts: Parts) => Promise<{ hash: string }>>();
const redeem =
  vi.fn<
    (termId: string, shares: bigint | "max") => Promise<{ hash: string }>
  >();
const toastError = vi.fn<(message: string) => void>();
const requests = vi.fn<(query: string) => void>();

vi.mock("@intuition-box/core/intuition/graphql", () => ({
  gqlRequest: async (query: string, { hash }: { hash?: string } = {}) => {
    requests(query);
    if (indexer.isDown) throw new Error("Intuition GraphQL HTTP 503");
    if (hash)
      return { events: indexer.hashes.includes(hash) ? [{ id: "1" }] : [] };
    const holding = (pro: string, con: string) => {
      const [side, wei] = indexer.holds[con]
        ? (["against", indexer.holds[con]] as const)
        : (["for", indexer.holds[pro] ?? 0n] as const);
      return wei ? { side, wei } : undefined;
    };
    return {
      triples: [
        daoClaim({ id: "0xa", name: "A", held: holding(A, A_NO) }),
        daoClaim({ id: "0xb", name: "B", held: holding(B, B_NO) }),
      ],
    };
  },
  gqlSubscribe: () => () => {},
  toLiveSubscriptions: () => [],
}));
vi.mock("@intuition-box/core/delegation/rpc-client", () => ({
  delegationClient: () => ({
    readContract: async ({ args }: { args: [string, string] }) => {
      if (isChainDown) throw new Error("HTTP request failed. Status: 429");
      return chain[args[1]] ?? 0n;
    },
  }),
}));
vi.mock("wagmi", () => ({ useAccount: () => ({ address: ME }) }));
vi.mock("@waveso/ui/toast", () => ({
  toast: { error: (message: string) => toastError(message), success: () => {} },
}));
vi.mock("@/intuition/multivault", () => ({
  useCurveId: () => "1",
  useMultivault: () => ({
    depositBatch,
    redeemBatch,
    redeem,
    isPending: false,
  }),
  useProtocolConfig: () => ({ data: { minDeposit: ETHER / 100n } }),
}));
vi.mock("@/lib/use-auth", () => ({
  useAuth: () => ({ authenticated: true, login: () => {} }),
}));
// a quest's vote goes through the browser key; these claims go through the wallet
vi.mock("@/quests/use-quests", () => ({ useQuestAtom: () => ({}) }));
vi.mock("@/quests/standings", () => ({}));
vi.mock("./use-own-vote", () => ({ useOwnVote: () => ({}) }));
vi.mock("@/delegation/use-account-setup", () => ({
  useAccountSetup: () => ({ status: { kind: "loading" } }),
}));
vi.mock("@/delegation/use-manager-security", () => ({}));
vi.mock("@/delegation/account-setup", () => ({}));
vi.mock("@/delegation/manager-security", () => ({}));

function Values() {
  const { data } = useDaoClaims("value", ME);
  return data && <StakeDistribution triplesData={data} userAddress={ME} />;
}

let client: QueryClient;
/** Lets time pass, half a second at a time for the page to follow. */
const pass = async (seconds: number) => {
  for (let i = 0; i < seconds * 2; i++)
    await act(() => vi.advanceTimersByTimeAsync(500));
};
const open = async () => {
  client = new QueryClient();
  render(
    <QueryClientProvider client={client}>
      <Values />
    </QueryClientProvider>,
  );
  await pass(0.5);
};

const share = (name: string) =>
  screen.getByRole<HTMLInputElement>("spinbutton", {
    name: `Share of your stake on ${name} (%)`,
  });
const total = () => screen.getByLabelText<HTMLInputElement>(/Your total stake/);
const vote = (amount: string, a: number, b: number) => {
  fireEvent.change(total(), { target: { value: amount } });
  fireEvent.change(share("A"), { target: { value: String(a) } });
  fireEvent.change(share("B"), { target: { value: String(b) } });
};
/** The form's button, by what it says; the dialog over it hides it from the others. */
const button = (name: string | RegExp) =>
  screen.getByRole<HTMLButtonElement>("button", { name, hidden: true });
const send = async (name: string) => {
  fireEvent.click(button(name));
  // the dialog closes by itself a moment after
  await pass(2);
};
const isClosed = () => button(/^Syncing/).disabled;
const LATE = /What you sent went through, but it doesn’t show here yet/;

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(console, "error").mockImplementation(() => {});
  chain = {};
  isChainDown = false;
  landed = [];
  indexer = { holds: {}, hashes: [], isDown: false };
  requests.mockReset();
  toastError.mockReset();
  redeem.mockReset().mockResolvedValue({ hash: "0x1" });
  depositBatch.mockReset().mockImplementation(async (lines) => {
    for (const { termId, assets } of lines)
      chain[termId] = (chain[termId] ?? 0n) + assets;
    return land();
  });
  redeemBatch.mockReset().mockImplementation(async (parts) => {
    for (const { termId, shares } of parts)
      chain[termId] = shares === "max" ? 0n : chain[termId] - shares;
    return land();
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("A vote that landed", () => {
  it("shows once the indexer has it, with nothing left to send", async () => {
    await open();
    vote("5", 100, 0);
    await send("Submit vote (1 vote)");
    expect(isClosed()).toBe(true);
    catchUp();
    await pass(3);
    expect(button("No changes to submit").disabled).toBe(true);
    expect(total().value).toBe("5");
    expect(depositBatch).toHaveBeenCalledOnce();
  });

  it.each([
    ["is behind", () => {}],
    ["can’t be reached", () => (indexer.isDown = true)],
  ])(
    "is never offered again while the indexer %s, and says why",
    async (_, happen) => {
      await open();
      vote("5", 100, 0);
      fireEvent.click(button("Submit vote (1 vote)"));
      happen();
      await pass(9);
      expect(isClosed()).toBe(true);
      expect(screen.queryByText(LATE)).toBeNull();
      await pass(2);
      expect(screen.getByText(LATE)).toBeTruthy();
      // nor in ten minutes, and it asks little meanwhile
      requests.mockClear();
      await pass(600);
      expect(isClosed()).toBe(true);
      expect(requests.mock.calls.length).toBeLessThanOrEqual(40 * 4);

      indexer.isDown = false;
      catchUp();
      await pass(30);
      expect(screen.queryByText(LATE)).toBeNull();
      expect(button("No changes to submit").disabled).toBe(true);
      expect(depositBatch).toHaveBeenCalledOnce();
    },
  );

  it("shows soon after, when the indexer has the transaction before what it changed", async () => {
    await open();
    vote("5", 100, 0);
    await send("Submit vote (1 vote)");
    indexer.hashes = [...landed];
    await pass(2);
    expect(isClosed()).toBe(true);
    catchUp();
    await pass(3);
    expect(button("No changes to submit").disabled).toBe(true);
  });

  it("opens again, though one ends up holding what one did before", async () => {
    await open();
    vote("5", 100, 0);
    await send("Submit vote (1 vote)");
    catchUp();
    await pass(3);
    // redeemed elsewhere: nothing held, as before the vote
    chain = {};
    catchUp();
    void client.invalidateQueries();
    await pass(3);
    vote("2", 0, -100);
    await send("Submit vote (1 vote)");
    expect(chain).toEqual({ [B_NO]: 2n * ETHER });
  });

  it("adds to a stake held AGAINST", async () => {
    chain = { [A_NO]: 2n * ETHER };
    catchUp();
    await open();
    vote("3", -100, 0);
    await send("Update vote (1 vote)");
    expect(chain).toEqual({ [A_NO]: 3n * ETHER });
  });

  it("stays closed while only the first half of a switch shows", async () => {
    chain = { [A]: 2n * ETHER };
    catchUp();
    await open();
    vote("2", -100, 0);
    fireEvent.click(button("Update vote (1 flip)"));
    await pass(1);
    expect(chain).toEqual({ [A]: 0n, [A_NO]: 2n * ETHER });
    indexer.holds = {};
    indexer.hashes = landed.slice(0, 1);
    void client.invalidateQueries();
    await pass(2);
    // it would stake AGAINST a second time
    expect(isClosed()).toBe(true);
    catchUp();
    await pass(3);
    expect(button("No changes to submit").disabled).toBe(true);
    expect(share("A").value).toBe("-100");
  });

  it("goes on from the part that landed when the rest was refused", async () => {
    chain = { [A]: 4n * ETHER };
    catchUp();
    await open();
    vote("4", 25, 75);
    depositBatch.mockRejectedValueOnce(new Error("User rejected the request."));
    fireEvent.click(button("Update vote (1 vote, 1 withdrawal)"));
    await pass(1);
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    await pass(1);
    // the withdrawal landed: until it shows, the page would withdraw it again
    expect(isClosed()).toBe(true);
    catchUp();
    await pass(3);
    await send("Update vote (1 vote)");
    expect(chain).toEqual({ [A]: ETHER, [B]: 3n * ETHER });
    expect(redeemBatch).toHaveBeenCalledOnce();
  });
});

const CHANGED = /What you hold has changed since this page read it/;

describe("A page that is behind what the wallet holds", () => {
  it.each([
    ["the same stake, made in another tab", { [A]: 5n * ETHER }],
    ["a stake on the other side", { [A_NO]: ETHER }],
    ["a stake on another claim of the list", { [B]: ETHER }],
  ])("sends nothing over %s", async (_, holds) => {
    await open();
    vote("5", 100, 0);
    chain = holds;
    fireEvent.click(button("Submit vote (1 vote)"));
    await pass(1);
    expect(screen.getByText(CHANGED)).toBeTruthy();
    expect(depositBatch).not.toHaveBeenCalled();
    expect(redeemBatch).not.toHaveBeenCalled();
  });

  it("keeps the vote, and sends only the difference once it shows what is held", async () => {
    await open();
    vote("8", 100, 0);
    chain = { [A]: 5n * ETHER };
    fireEvent.click(button("Submit vote (1 vote)"));
    catchUp();
    await pass(1);
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    await pass(1);
    expect([total().value, share("A").value]).toEqual(["8", "100"]);
    await send("Update vote (1 vote)");
    expect(depositBatch.mock.calls).toEqual([
      [[{ termId: A, assets: 3n * ETHER }], undefined, expect.anything()],
    ]);
  });
});

describe("A chain that can’t be reached", () => {
  it("is asked nothing more, and the vote waits for the next try", async () => {
    await open();
    vote("5", 100, 0);
    isChainDown = true;
    fireEvent.click(button("Submit vote (1 vote)"));
    await pass(1);
    expect(
      screen.getByText(
        "What you hold couldn’t be checked, so nothing was sent. Try again in a moment.",
      ),
    ).toBeTruthy();
    expect(depositBatch).not.toHaveBeenCalled();

    isChainDown = false;
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    await send("Submit vote (1 vote)");
    expect(chain).toEqual({ [A]: 5n * ETHER });
  });
});

describe("Redeeming from a page that is behind", () => {
  it("sends nothing, and says why", async () => {
    chain = { [A]: 4n * ETHER };
    catchUp();
    await open();
    fireEvent.click(screen.getByRole("button", { name: /^Redeem/ }));
    fireEvent.click(screen.getByRole("button", { name: "50%" }));
    // half of it was redeemed already
    chain = { [A]: 2n * ETHER };
    fireEvent.click(screen.getByRole("button", { name: "Redeem stake" }));
    await pass(1);
    expect(redeem).not.toHaveBeenCalled();
    expect(toastError).toHaveBeenCalledWith(expect.stringMatching(CHANGED));

    chain = { [A]: 4n * ETHER };
    fireEvent.click(screen.getByRole("button", { name: "Redeem stake" }));
    await pass(1);
    expect(redeem).toHaveBeenCalledExactlyOnceWith(A, 2n * ETHER);
  });
});

describe("A page that can’t be read again", () => {
  it("keeps the vote being set", async () => {
    await open();
    vote("3", 60, -40);
    indexer.isDown = true;
    void client.invalidateQueries();
    await pass(30);
    expect([total().value, share("A").value, share("B").value]).toEqual([
      "3",
      "60",
      "-40",
    ]);
    expect(button("Submit vote (2 votes)").disabled).toBe(false);
  });
});
