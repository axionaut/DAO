import type { Support } from "@intuition-box/core/dao/support";
import { NoValue } from "@intuition-box/ui/no-value";
import { Skeleton } from "@waveso/ui/skeleton";
import { formatEther } from "viem";

import { fmtTrust } from "./amount";

export interface SupportBarProps {
  /** Undefined while the stakes are read, null when they can't be. */
  support?: Support | null;
}

/** Three figures are enough to compare a list, and the unit is the same all down it. */
const short = (wei: bigint) =>
  Number(formatEther(wei)).toLocaleString(undefined, {
    notation: "compact",
    maximumSignificantDigits: 3,
  });

/** The sides that hold something, "0.189 FOR, 0.0196 AGAINST". */
const sidesOf = (
  { for: pro, against }: Support,
  amount: (wei: bigint) => string,
) =>
  [
    pro > 0n && `${amount(pro)} FOR`,
    against > 0n && `${amount(against)} AGAINST`,
  ]
    .filter(Boolean)
    .join(", ");

/** The part of the stake that is FOR, in whole percents. */
const forPercent = ({ for: pro, against }: Support) =>
  Number((pro * 100n) / (pro + against));

/**
 * What is staked on a claim, in the space of a line: FOR against AGAINST as a
 * bar, the amounts beside it, and the visitor's own side when they hold one.
 */
export function SupportBar({ support }: SupportBarProps) {
  if (support === undefined)
    return <Skeleton className="h-4 w-28 rounded-sm" />;
  if (support === null) return <NoValue label="Support unknown" />;
  const total = support.for + support.against;
  if (total === 0n) return <span>No stake yet</span>;
  return (
    <span className="inline-flex items-center gap-2">
      <span
        aria-hidden
        className="flex h-1.5 w-8 shrink-0 overflow-hidden rounded-full bg-warning @2xl:w-12"
      >
        <span
          className="bg-primary"
          // computed at runtime from the stakes, so an inline style (CLAUDE.md)
          style={{ width: `${forPercent(support)}%` }}
        />
      </span>
      <span className="tabular-nums" title={sidesOf(support, fmtTrust)}>
        {sidesOf(support, short)}
      </span>
      {support.mine && (
        <span className="text-contrast">
          {support.mine === "for" ? "You’re FOR" : "You’re AGAINST"}
        </span>
      )}
    </span>
  );
}
