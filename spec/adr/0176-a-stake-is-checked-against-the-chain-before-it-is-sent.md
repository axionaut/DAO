# 0176. A stake is checked against the chain before it is sent

**Status:** Proposed (Claude, 2026-12-24, asked for by Saulo).
**Date:** 2026-12-24
**Extends:** 0175 (a vote is sent as it is shown, or not at all)
**Details:** `apps/web/src/voting/use-held-check.ts`, `apps/web/src/voting/use-catch-up.ts`,
`apps/web/src/voting/still-syncing.tsx`, `heldShares` in `apps/web/src/voting/plan-vote.ts`,
`apps/web/src/intuition/use-intuition-query.ts`

## Context

A vote is planned from what the page says is held. With 2 held and 5 typed, it adds 3. The page reads the
indexer, which has a transaction a few seconds after the chain does, and now and then can't be reached.

After a vote landed, the page read everything again. When that failed for seven seconds, or the indexer was more
than a minute behind, the form was back on the holding from before the vote, and offered the stake just made. A
second press made it twice, without even a wallet to approve it when a browser key casts the vote. A page left
open in another tab could do the same.

When a later read failed, most lists also gave way to "couldn't be loaded", and the sliders that were set and not
sent went with them (reported by chenyiheng162-byte on PR 106).

## Decision

- **Nothing is sent from an old holding.** Before the wallet or the browser key is asked, the app reads from the
  chain what the wallet holds on every claim of the form, on both sides, in one request. Any difference stops the
  vote, which says so and stays in the form. Redeeming a stake is checked the same way.
- **The form stays closed until the page shows what was sent**, also when only part of a vote landed. The page looks
  again after 3 seconds, then every 15, and reads only what the wallet holds. After 10 seconds the form says why it
  waits.
- **A read that fails leaves what was there.** A view says it couldn't be loaded only when it has nothing to show.
  `useIntuitionQuery` decides it, so every view does the same.

The indexer and the chain gave the same shares for 2,420 holdings on testnet and mainnet, 1,913 of them empty
(2026-12-24). So the two are compared to the last share.

## Alternatives considered

- **Showing the holding the chain gives.** The form would be right at once, but not the totals and the activity
  around it. That is two sources to bring together, for a wait that usually takes a few seconds.
- **Reading every holding from the chain.** A list has up to 250 claims, and the RPC limits requests.
- **A condition in each view**, as the report proposed. It keeps the sliders. On the lists, where the error
  happened to take the form away, it would also have offered again the vote that landed.

## Consequences

- A vote waits for the RPC to answer before it is sent. It did already, to know the shares it gets.
- A new form that plans from what is held goes through `useHeldCheck`.
- A vote a delegate casts for someone changes what they hold. A vote being set on a page that doesn't show it yet
  is stopped too, which is right.
- When a transaction is sent and its receipt never comes, the form opens again. The check then stops a second one
  as soon as the first has landed.
