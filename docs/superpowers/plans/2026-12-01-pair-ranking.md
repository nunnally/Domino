# Pair ranking implementation plan

**Approved design:** Rank qualified pairs by exact wins/games descending, then games descending, then label. Minimum participation uses the existing `max(10, ceil(0.6 * R - 1.3 * sqrt(R)))`, with R calculated from the four most active pairs, not players. Empty periods have no ranked pair. Provisional pairs remain visible without official positions; guests stay excluded. Do not change scores or match data.

**Files:** `src/lib/stats.ts`, `src/lib/types.ts`, existing statistics/app tests, pair table, dashboard, Christmas pair award and house rules. Record the rationale in `changelog.md`, including that 200 wins and 400 losses is a péssimo 33.3% despite the absolute win count.

- [ ] Pin percentage ordering, qualification and the no-qualified dashboard state with failing tests.
- [ ] Share the activity minimum with individual ranking; expose pair qualification, align provisional labels, best/worst pair and Christmas selection/copy.
- [ ] Run root tests, lint and build, compare live standings with the approved preview and obtain a focused read-only review.
- [ ] Commit and push to existing main with GitHub Desktop; confirm publication. Exclude unrelated `ver_release_vars.sh`.
