# Goblins!

[Play the test build](https://gszlin-creator.github.io/tin-shield/)

A single-player idle horde simulator in Kesh. You left your old tribe with an idea and an empty room under the Copper Kettle. Rescue Pip, staff the Den and lead up to 600 goblins through the Drowned Cellars and Poison Gardens. The repository and deployment path retain the original Tin Shield name.

## First patrol

1. Open **Adventure**. The Chief fights automatically. Use Charge to finish the rat sooner. The first win brings Pip home.
2. Open **Tribe**. Add a Raider, then welcome more goblins. Use Workers to send one to the Mine and one to the Yard. Release a goblin with the minus button to change jobs.
3. In **Den → Build**, spend 4 Copper, 6 Oak and 10 gold on the first bunkhouse upgrade. Fishers keep the larger tribe fed.
4. Clear floors to fill the **Hoard**. Display a treasure for an extra bonus. **Legacy** tracks milestones and research, with a confirmed reset under Settings.

One browser tab per save. The horde uses goblins-tribe-v1 and starts fresh. Up to eight hours of progress settle on return.

## Development

Use Node 22, run `npm ci` and `npm run dev`, then follow Vite's local URL. The entry point is src/horde/main.ts. See [the design and test notes](docs/HORDE.md).

Run `npm test`, `npm run lint` and `npm run playtest` before publishing. Set PLAYTEST_CHROME to a local Chromium executable if needed. The playtest builds dist for /tin-shield/, tests phone gestures and exercises playtest/Tin-Shield.html offline. Use `npm run playtest:touch` to rerun gestures after building. Publish the tested dist to gh-pages.

The [solo design](docs/WATCH.md), older playtest scripts and original Guild Street prototype code are historical references. The horde shares their pixel art, dungeon data and animation modules.
