# Goblins! change routine

For every implementation change, run `npm run playtest` before publishing. This builds the game and includes the phone touch checks. Set `PLAYTEST_CHROME` to the local Chromium executable if needed.

Extend `scripts/playtest-touch.mjs` when adding a new gesture or scrolling surface. Check that swipes reach their intended destination and that taps, navigation and reading position stay stable during game updates. See the touch guidelines in `docs/DESIGN.md`.
