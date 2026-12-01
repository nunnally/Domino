# Ranking activity offset implementation plan

**Goal:** Apply the approved minimum `max(10, ceil(0.6 * R - 1.3 * sqrt(R)))`, with R the existing top-four activity reference; preserve zero for an empty period and leave all Score calculations unchanged.

**Architecture:** Keep qualification in `src/lib/stats.ts`; update the explanatory house rule and existing tests. No database migration or new dependency is needed.

**Execution:** Inline, as requested by the user. Publish all pending application changes, including Christmas, to the existing primary branch `main`. Exclude the unrelated local `ver_release_vars.sh`.

- [x] Update the existing qualification expectation and add reference-value cases (156→78, 200→102, 300→158); run them before implementation.
- [x] Add a configurable offset coefficient of 1.3, implement the formula, and update the regimento explanation.
- [x] Verify live qualification after the user's duplicate deletion, tests, lint and build; update changelog without mentioning the requested personal match.
- [ ] Review and commit the scoped changes, push main using GitHub Desktop if needed, and confirm deployment.

Verification: the four changed assertions failed against the old rule and passed with the new rule; 94 tests passed with the local nested `.kilo` worktree excluded. Node 25 required `NODE_OPTIONS=--no-experimental-webstorage` for browser-storage tests; deployment uses Node 22. ESLint reported zero errors/warnings with the repository root pinned and `.kilo` excluded. Production build passed. Live readback confirmed the duplicate is absent and Thaís has 77 games against a minimum of 77.
