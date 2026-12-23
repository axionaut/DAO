import { createRoutesStub } from "react-router";

import { fireEvent, render, screen, within } from "@testing-library/react";
import { getAddress, type Address } from "viem";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { clearDraft } from "@/components/composer-draft";

import Member, { ErrorBoundary, loader } from "./member";
import Members from "./members";

const M1 = getAddress("0xa0a0000000000000000000000000000000000001");
const M2 = getAddress("0xb0b0000000000000000000000000000000000002");
const NOMINEE = getAddress("0xc0c0000000000000000000000000000000000003");
const STRANGER = getAddress("0xd0d0000000000000000000000000000000000004");
const NOBODY = { accounts: [], members: [] };
const NAMES: Record<string, string> = { [M1]: "one.box", [M2]: "two.box" };

vi.mock("@/lib/auth.server", () => ({
  getUser: vi.fn<() => Promise<null>>(() => Promise.resolve(null)),
}));
vi.mock("@/quests/standings", () => ({
  useQuestMembers: () => ({ members: [M1, M2], isLoading: false, error: null }),
}));
vi.mock("@/delegation/use-attester-names", () => ({
  useAttesterNames: () => (a: string) => a,
}));
vi.mock("@/members/members", () => ({
  useMembershipClaims: () => ({
    data: {
      triples: [M1, M2, NOMINEE].map((account) => ({
        created_at: "2026-12-05T00:00:00Z",
        creator_id: M1,
        subject: { data: account },
        term: { vaults: [] },
        counter_term: { vaults: [] },
        positions: [],
        counter_positions: [],
      })),
    },
    isLoading: false,
    error: null,
  }),
}));
// the claims it is given, by account: staking is tested where it lives
vi.mock("@/voting/stake-distribution", () => ({
  StakeDistribution: ({
    triplesData,
  }: {
    triplesData: { triples: { subject: { data: string } }[] };
  }) => (
    <p>Staking on {triplesData.triples.map((t) => t.subject.data).join()}</p>
  ),
}));
vi.mock("@/members/use-people", () => ({
  usePeople: () => ({
    memberCount: 2,
    isLoading: false,
    named: (a: Address) => a in NAMES,
    of: (account: Address) => ({
      account,
      name: NAMES[account] ?? `${account.slice(0, 6)}…${account.slice(-4)}`,
      member: account in NAMES,
      quests: account === M1 ? 4 : 0,
      reputation: {
        carried: { voices: 0, members: 0 },
        atlas: {
          trust: { accounts: [M2], members: [M2] },
          collaborates: NOBODY,
          follow: NOBODY,
          interacted: NOBODY,
          skills: [
            {
              label: "Governance",
              for: { accounts: [M2], members: [M2] },
              against: NOBODY,
              claimed: false,
            },
          ],
          tools: [],
        },
        names: {},
      },
    }),
  }),
}));

const Stub = createRoutesStub([
  {
    path: "/members",
    Component: Members,
    loader: () => ({ userAddress: undefined }),
    // the stub runs the loader before the first render, as a page load would
    HydrateFallback: () => null,
  },
  {
    path: "/members/:address",
    Component: Member,
    // the stub gives the request and the params, all this loader reads
    loader: (args) => loader(args as Parameters<typeof loader>[0]),
    ErrorBoundary,
    HydrateFallback: () => null,
  },
]);
const open = (at: string) => render(<Stub initialEntries={[at]} />);

beforeEach(() => clearDraft(["account"]));

describe("Members, on the view", () => {
  it("lists the members, then the people nominated, each with what their card leads with (ADR 0143)", async () => {
    open("/members");
    const row = await screen.findByRole("link", { name: /one\.box/ });
    expect(
      screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent),
    ).toEqual(["Members2", "Nominated1"]);
    expect(within(row).getByText("Trusted by 1")).toBeTruthy();
    expect(within(row).getByText("Voted on 4 quests")).toBeTruthy();
    expect(within(row).getByText("Governance")).toBeTruthy();
    expect(row.getAttribute("href")).toBe(`/members/${M1}`);
  });

  it("offers to nominate someone in the composer, over this page", async () => {
    open("/members");
    const link = await screen.findByRole("link", { name: "nominate someone" });
    expect(link.getAttribute("href")).toBe("/members?new=member");
  });

  it("stakes on the members together, and only on them", async () => {
    open("/members?stage=live&stake=several");
    expect(await screen.findByText(`Staking on ${M1},${M2}`)).toBeTruthy();
  });

  it("shows everyone for a stage people don't go through", async () => {
    open("/members?stage=upcoming");
    expect(await screen.findByRole("link", { name: /two\.box/ })).toBeTruthy();
  });
});

describe("One person", () => {
  it("opens their card, and the stakes on their membership alone", async () => {
    open(`/members/${M1.toLowerCase()}`);
    expect(
      await screen.findByRole("heading", { level: 1, name: "one.box" }),
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: "Collapse" })).toBeTruthy();
    expect(screen.getByText("Should they stay a member?")).toBeTruthy();
    expect(screen.getByText(`Staking on ${M1}`)).toBeTruthy();
  });

  it("says who is nominated", async () => {
    open(`/members/${NOMINEE}`);
    expect(await screen.findByText("Nominated")).toBeTruthy();
    expect(screen.getByText("Should they be a member?")).toBeTruthy();
  });

  it("opens the composer with someone nobody nominated yet", async () => {
    open(`/members/${STRANGER}`);
    const link = await screen.findByRole("link", { name: "Nominate them" });
    expect(link.getAttribute("href")).toBe(`/members/${STRANGER}?new=member`);
    fireEvent.click(link);
    expect(localStorage.getItem("quest:composer:draft")).toContain(STRANGER);
  });

  it("says so when the address is not one", async () => {
    // the error is logged by the router, as it should be
    vi.spyOn(console, "error").mockImplementation(() => {});
    open("/members/zet.box");
    expect(await screen.findByText("No one at this address")).toBeTruthy();
    vi.restoreAllMocks();
  });
});
