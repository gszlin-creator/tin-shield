# Goblins!

[Play the test build](https://gszlin-creator.github.io/tin-shield/)

A single-player idle horde simulator in Kesh. You arrive in Kesh just as the town crier announces a newly discovered dungeon beneath the city. A stolen tarp under the Copper Kettle becomes the start of your warren. Rescue Pip, staff the Den and lead up to 600 goblins through the Drowned Cellars and Poison Gardens. The repository and deployment path retain the original Tin Shield name.

## Play Brackenreach

Use **Find** to search by task, such as “recruit” or “send a boat”. Tap a resource for its breakdown. Back returns to the activity you left. On a keyboard, use 1–5 for the main tabs, / for Find and Escape to close or go back.

Open **Adventure → World map**. Choose All, Peaks, Plains or Coast to move the camera. Tap a city, then a landmark in its painting. Kesh has the Gate for raids, the Guild for local politics and the Inn for visits and introductions.

1. In Kesh, rescue Pip and take the bounty dispute to the Guild. Open **Tribe → Warband → Hearth callings** after floor 3. The Rogue, Cinder Caller and Bell Keeper become available on floors 3, 5 and 7. Keep a fighter assigned.
2. Patrol to floors 7, 13 and 19 for the three Kesh raids. Win at the frontier to open the next floor, or revisit the story on an established save. A field battle waits for orders while the warren works.
3. After the Old Gate, take 21 residents to the plains. Bring enough marching slots to each challenge. Unite the ferry tribes and challenge Gormund to open Highrook, Khazdrum and Stillwake.
4. Follow the river to the Outer Light, then visit Saltwick. Recover the captain’s ship and take passage to Ivara on Veyra.

[Campaign rules](docs/HORDE.md) · [Expansion Ideas](docs/EXPANSION-IDEAS.md) · [Expansion loops](docs/EXPANSION-LOOPS.md) · [Review loops](docs/REVIEW-LOOPS.md) · [Combat review](docs/COMBAT-REVIEW.md)

Search for **Tribe’s reach** to see your home, river connections and political influence on the same map. Check the named ruler before setting out. A trade partner still runs its own city.

**Council → Desk** gathers requests, receipts, supply gaps and field orders. Hear the first complaint at six residents in **Society**. After the Old Gate, **Trade** lets you repeat a route, meet Kesh buyers and fit out the boat. You can also reach the Desk from Den.

**[The river beneath Kesh](docs/RIVER.md)** opens after the Old Gate. Use **Council → River** to trade, read letters and grow a harbour. Under **Tribe → Warband → Drill yard**, compare four drills or save two exact lineups. **Tribe → Tactics** offers a longer regroup for wounded fighters.

**[Fireside Council](docs/FIRESIDE.md)** — After rescuing Pip, open **Tribe → Heroes**. Give two friends different posts and follow their story in **Bonds**.

Use the gear for **Settings**. Replay a lesson and Pip points to the control on its own page. You can turn his tips off. Reset save asks for confirmation and erases this device’s progress if accepted.

## First patrol

1. Open **Adventure**. The Chief fights automatically. During a heavy attack warning, choose Brace or Counter any time before impact. Tap again to use your standing tactic. The first win brings Pip home.
2. Open **Tribe**. Add a Raider, then welcome more goblins. Use Workers to send one to the Mine and one to the Yard. Release a goblin with the minus button to change jobs.
3. In **Den → Build**, spend 4 Copper, 6 Oak and 10 gold on the first bunkhouse upgrade. Fishers keep the larger tribe fed.
4. Visit **Hoard → Hunt** to repeat a floor for rare ingredients. Forge a relic in **Craft**, then display it on the shrine in **Collection**. Each floor also has a permanent trophy.
5. Raise the first standard under **Tribe → Warband → Captain** after floor 2. Visit **Den → Kin Hall** for Fen’s pact after floor 5. Open **Council → Research** to learn discoveries. The leaf counter opens **Chronicle**. The gear in the header opens **Settings**, including reset, sound and Pip’s field notes. A reset requires confirmation.

Use **Track** on a build, upgrade or discovery to follow its cost across pages. **Den → Stores** shows the next twenty seconds of supply and demand. Select a workshop supply to set a stock limit. [Read the interface study](docs/UI-RESEARCH.md).

In **Council → Research**, choose Industry, Military or Kin lab. Study either route to open the last discovery. You can come back for the other. After the Old Gate, Military’s Candle Choir lets you compare the next boss’s opening blows at Fen’s map table.

Build the **Command tent** after floor 5 and open it under **Den → Rooms**. Hold waits for you to challenge a boss. Challenge attacks after a win on the preceding patrol when the tribe is fed, at 80% health or better, and the warband meets its slot target. Choose extra slots and a retry limit. Set **Tribe → Intake** separately for automatic recruitment and jobs.

In **Den → Build**, the Bunkhouse expands capacity. **New rooms** lists unbuilt projects. **Upgrades** compares the current room with the next stage. After construction, tap the completion message to visit the room’s upgrades.

Tap **Warren plan** beneath any chapter title to choose a specialisation and commission permanent landmarks. The first mine, yard or pool you staff becomes the first gallery beneath the hearth. Tap a room to return to work, or tap the leaf count to read the Chief’s running account.

**Warband** shows the goblins needed for each role. Raiders, shields, archers and shamans take one slot. Hobs, bugbears and lords bring one helper each. A Fomirelin brings two. Helpers need beds and food and carry supplies on patrol. Only fighters count toward formations.

Before a new boss, read the patrol leader’s assessment. Ask a second hero for their take without changing posts. Use **Review tactics** to change formation or standing orders.

Open **Tactics** in Adventure for the next three exchanges and your standing tactic. Balanced handles heavy hits automatically from the first encounter. Set recruitment priorities under **Tribe → Intake**. For optional boss rematches, open **Adventure → Map → Boss contracts**.

One browser tab per save. The horde uses goblins-tribe-v1 and starts fresh. Up to eight hours of progress settle on return.

## Development

Use Node 22, run `npm ci` and `npm run dev`, then follow Vite's local URL. The entry point is src/horde/main.ts. See [design guidelines](docs/DESIGN.md) and [simulation notes](docs/HORDE.md).

Run `npm test`, `npm run lint` and `npm run playtest` before publishing. Set PLAYTEST_CHROME to a local Chromium executable if needed. The playtest builds dist for /tin-shield/, tests phone gestures and exercises playtest/Tin-Shield.html offline. Use `npm run playtest:touch` to rerun gestures after building. Publish the tested dist to gh-pages.

The [historical archive](https://github.com/gszlin-creator/tin-shield/tree/1235e86/docs) contains the earlier solo game and Guild Street studies. The current game uses the Codex artwork.
