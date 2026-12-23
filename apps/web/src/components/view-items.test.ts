import type { Support } from "@intuition-box/core/dao/support";
import { describe, expect, it } from "vitest";

import { findItems, groupByStage, type ViewItem } from "./view-items";

const ME = "0x00000000000000000000000000000000000000Aa";
const support = (
  pro: bigint,
  against = 0n,
  mine: Support["mine"] = null,
): Support => ({ for: pro, against, backers: 1, mine });

const item = (id: string, change: Partial<ViewItem> = {}): ViewItem => ({
  id,
  title: id,
  description: "",
  stage: "proposed",
  createdAt: "2026-12-01T00:00:00Z",
  startDate: "",
  endDate: "",
  proposer: "0x00000000000000000000000000000000000000bB",
  support: null,
  ...change,
});

const ids = (items: ViewItem[]) => items.map((i) => i.id);
const all = { stage: null, layout: "list", order: "next" } as const;

describe("groupByStage", () => {
  const items = [
    item("ended", { stage: "ended" }),
    item("proposed"),
    item("live", { stage: "live" }),
  ];

  it("lists what runs now first and leaves the empty stages out", () => {
    expect(groupByStage(items, all).map((g) => g.stage)).toEqual([
      "live",
      "proposed",
      "ended",
    ]);
  });

  it("keeps every column of a board, in the order of the stages", () => {
    const board = groupByStage(items, { ...all, layout: "board" });
    expect(board.map((g) => [g.stage, g.items.length])).toEqual([
      ["proposed", 1],
      ["upcoming", 0],
      ["live", 1],
      ["ended", 1],
    ]);
  });

  it("shows one stage when asked", () => {
    const groups = groupByStage(items, { ...all, stage: "live" });
    expect(groups.map((g) => g.stage)).toEqual(["live"]);
  });

  it("puts the most backed proposal first, less what is against it, then the newest", () => {
    const [group] = groupByStage(
      [
        item("contested", { support: support(10n, 9n) }),
        item("old", { support: support(5n) }),
        item("new", {
          support: support(5n),
          createdAt: "2026-12-09T00:00:00Z",
        }),
        item("unread", { support: undefined }),
      ],
      all,
    );
    expect(ids(group.items)).toEqual(["new", "old", "contested", "unread"]);
  });

  it("puts the soonest to start, the soonest to end and the last ended first", () => {
    const days = ["2026-12-20T00:00:00Z", "2026-12-10T00:00:00Z"];
    const of = (stage: ViewItem["stage"], key: "startDate" | "endDate") =>
      ids(
        groupByStage(
          days.map((day) => item(day.slice(8, 10), { stage, [key]: day })),
          all,
        )[0].items,
      );
    expect(of("upcoming", "startDate")).toEqual(["10", "20"]);
    expect(of("live", "endDate")).toEqual(["10", "20"]);
    expect(of("ended", "endDate")).toEqual(["20", "10"]);
  });

  it("orders every stage by support, or by date, when asked", () => {
    const pair = [
      item("backed", { stage: "ended", support: support(9n) }),
      item("recent", {
        stage: "ended",
        endDate: "2026-12-20T00:00:00Z",
        createdAt: "2026-12-15T00:00:00Z",
      }),
    ];
    const by = (order: "support" | "newest") =>
      ids(groupByStage(pair, { ...all, order })[0].items);
    expect(by("support")).toEqual(["backed", "recent"]);
    expect(by("newest")).toEqual(["recent", "backed"]);
  });
});

describe("findItems", () => {
  const items = [
    item("a", {
      title: "Missions explainer video",
      description: "Ninety seconds",
    }),
    item("b", { title: "Builder starter kit", proposer: ME.toLowerCase() }),
    item("c", { title: "An article", support: support(1n, 0n, "against") }),
  ];
  const find = (view: Parameters<typeof findItems>[1], me?: string) =>
    ids(findItems(items, view, me));

  it("finds every word typed, in the title or the description, in any case", () => {
    expect(find({ q: "VIDEO ninety", mine: null })).toEqual(["a"]);
    expect(find({ q: "  ", mine: null })).toEqual(["a", "b", "c"]);
    expect(find({ q: "video kit", mine: null })).toEqual([]);
  });

  it("keeps what the visitor proposed, by address in any case", () => {
    expect(find({ q: "", mine: "proposed" }, ME)).toEqual(["b"]);
  });

  it("keeps what the visitor holds a stake on, on either side", () => {
    expect(find({ q: "", mine: "backed" }, ME)).toEqual(["c"]);
  });

  it("finds nothing of the visitor's without a wallet", () => {
    expect(find({ q: "", mine: "proposed" })).toEqual([]);
  });
});
