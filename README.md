# Goblins!

[Play the test build](https://gszlin-creator.github.io/tin-shield/)

A single-player idle horde simulator in Kesh. You arrive in Kesh just as the town crier announces a newly discovered dungeon beneath the city. A stolen tarp under the Copper Kettle becomes the start of your warren. Rescue Pip, staff the Den and lead up to 600 goblins through the Drowned Cellars and Poison Gardens. The repository and deployment path retain the original Tin Shield name.

## First patrol

1. Open **Adventure**. The Chief fights automatically. Choose Block, Charge or Heal to boost a turn. Tap an order again to cancel it. The first win brings Pip home.
2. Open **Tribe**. Add a Raider, then welcome more goblins. Use Workers to send one to the Mine and one to the Yard. Release a goblin with the minus button to change jobs.
3. In **Den → Build**, spend 4 Copper, 6 Oak and 10 gold on the first bunkhouse upgrade. Fishers keep the larger tribe fed.
4. Clear floors to fill the **Hoard**. Display a treasure for an extra bonus. **Legacy** tracks milestones and research, with a confirmed reset under Settings.

Tap **Unroll the map** beneath any chapter title to explore Kesh. The first mine, yard or pool you staff becomes the first gallery beneath the hearth. Tap a room to return to work, or tap the leaf count to read the Chief’s running account.

Read the next three exchanges above Block, Charge and Heal. The up arrow shows damage dealt and the down arrow shows damage taken. Set recruitment priorities under **Tribe → Intake**. For optional boss rematches, open **Adventure → Map → Boss contracts**.

One browser tab per save. The horde uses goblins-tribe-v1 and starts fresh. Up to eight hours of progress settle on return.

## Development

Use Node 22, run `npm ci` and `npm run dev`, then follow Vite's local URL. The entry point is src/horde/main.ts. See [design guidelines](docs/DESIGN.md) and [simulation notes](docs/HORDE.md).

Run `npm test`, `npm run lint` and `npm run playtest` before publishing. Set PLAYTEST_CHROME to a local Chromium executable if needed. The playtest builds dist for /tin-shield/, tests phone gestures and exercises playtest/Tin-Shield.html offline. Use `npm run playtest:touch` to rerun gestures after building. Publish the tested dist to gh-pages.

The [historical archive](https://github.com/gszlin-creator/tin-shield/tree/1235e86/docs) contains the earlier solo game and Guild Street studies. The current game uses the Codex artwork.
