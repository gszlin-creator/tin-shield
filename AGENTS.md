# Goblins! change routine

For every implementation change, run `npm run playtest` before publishing. This builds the game and includes the phone touch checks. Set `PLAYTEST_CHROME` to the local Chromium executable if needed.

Extend `scripts/playtest-touch.mjs` when adding a new gesture or scrolling surface. Check that swipes reach their intended destination and that taps, navigation and reading position stay stable during game updates. See the touch guidelines in `docs/DESIGN.md`.

## Expansion loop

When the user requests an **expansion loop**, read docs/EXPANSION-IDEAS.md, docs/DESIGN.md and current campaign notes. Implement the agreed brainstorm as a connected playable pass. Do about twenty focused iterations per loop. Playtest, find a weakness or opportunity, act on it and check again. Allow inventive side stories and useful repeatable content. Keep a short record of changes and evidence. Include mechanical depth, story consequences, Pip lessons, the ink and watercolour art standard, desktop and mobile navigation, accessible touch controls, save/reload and balance. Checkpoint each loop, update the design notes, run lint, unit tests and the release routine above, then publish the verified game to main and gh-pages unless instructed otherwise. For multiple loops publish the final tested build. Verify deployment and report gaps, especially where device tests are emulated.

When asked for saved brainstorm items or **expansion ideas**, read docs/EXPANSION-IDEAS.md and report the ideas with context and status. Record new suggestions there. A brainstorm alone does not authorise implementation. Honour explicit requests to include particular ideas in the active pass.

## Review loop

When the user requests a **review loop**, run twenty focused, evidence-led iterations on the agreed existing features. This is a refinement pass. Do not add new features, systems, content, currencies, destinations or unlocks. Park promising expansion ideas in docs/EXPANSION-IDEAS.md as proposals for later approval.

1. Read the design notes and previous loop results. Choose the journeys or systems under review, reproduce current behaviour and record a baseline.
2. For each of twenty iterations, identify one concrete issue or question, inspect or playtest it, make the smallest justified refinement, then retest. Preserve a good result when the evidence supports it. Record the evidence, decision and outcome. Do not pad the count with unrelated edits.
3. Cover clarity, interaction and visual hierarchy, balance, accessibility, tone, navigation, performance, saved state and edge cases where relevant. Check small phones and desktop, fresh and established saves. Keep the ink and watercolour design language.
4. Verify the full result, update the review log and design notes, lint, unit test, run npm run playtest, checkpoint and publish under the normal release rules. Report the remaining rough edges. An expansion loop may introduce approved features. A review loop only improves what already exists.
