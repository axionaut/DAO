# 0143. A member is a row of the view, and their card is their page

**Status:** Proposed (Claude, 2026-12-23, asked for by Saulo). Amends 0084 for the Members page. The
page of one person was reworked the same day, see below.
**Date:** 2026-12-23
**Details:** `apps/web/src/members/members-page.tsx`, `apps/web/src/members/person-page.tsx`,
`apps/web/src/members/person-reputation.tsx`, `apps/web/src/members/member-properties.tsx`,
`apps/web/src/voting/stake-view.tsx`

## Context

ADR 0084 made every person on the Members page the onboarding's `DelegateCard`, because a bare row
hid what the Intuition graph says of them where one judges who should decide. The cards are tall.
With 12 members and 9 people nominated, the page ran for several screens, members in one list and
nominations in another below it, and nobody could be linked to.

The DAO's content types move onto one view (spec/brainstorm/dao-and-content-types.md), and a
membership is one of them. A nomination is its proposed stage, and a member is a live one.

## Decision

- **On the Members page a person is a row of the view**, under Members or Nominated, or a card of
  its board. The row carries what the delegate card leads with, so the context of 0084 stays where
  one judges. It shows two skills, how many trust them, the quests they voted on and the stakes on
  their membership. The search finds a person by name, address, skill or tool.
- **A person has a page, `/members/<address>`**, laid out as every item's (`ItemPage`). A row opens it,
  and a link to it can be shared. It works for any address, and offers to nominate someone who isn't
  yet. A panel says where they stand, who nominated them, the quests they voted on and the voices
  they carry. The main column has what others say of them, their activity on quests, and the staking
  on their membership alone. On a nomination that question comes first, since it is what there is to
  decide. A member's page ends with it.
- **What others say is a line per number**, "Trusted by 37, 2 members", with the first faces. A line
  opens onto the people behind it, and each name leads to their page.
- **"Stake on several"**, beside each stage's name, opens the sliders the page had, on the members or
  on the people nominated.
- **The interim rule is folded** to its first line, with the approvers inside.
- **"Voices I carry" and the onboarding keep the cards of 0084.**

## Alternatives considered

- **The delegate cards inside the view.** They hold buttons and links of their own, so a card can't
  be a link that `J` and `K` move through, and a screen holds four of them.
- **Bare rows, a name and a status.** What 0084 set out to avoid.
- **Rows that unfold into the card.** Nobody could be linked to, and the staking on one person would
  have no place.
- **The `DelegateCard` opened as the page of one person**, as it was first built. Its counts were four
  lists that scrolled inside the page, the names led nowhere, and the question one came for was two
  screens down.

## Consequences

- The page reads Atlas and the votes for the people nominated too, in the same batched requests.
- Members whose account has no name on Intuition are listed after the ones who have one, by how many
  quests they voted on.
- An approval has no date on the graph, so a member shows the day they were nominated.
