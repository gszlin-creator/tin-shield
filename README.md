# Goblins!

Goblins! is the main project, a solo idle RPG in Kesh. Guild Street is a separate prototype kept for inspiration. You left your tribe to test a hunch that goblins could do better in Kesh. Train at the guild or follow a goblin branch. Your crew builds a warren beneath the Copper Kettle.

The published [test build](https://gszlin-creator.github.io/tin-shield/) follows main. The repository and deployment path retain the original name.

## Campaign build

Run `npm ci` on Node 22, then `npm run dev`. Open [Goblins! locally](http://127.0.0.1:5174/tin-shield/).

- **Adventure** starts training at Wet stairs. Clear five rats to meet Fen. Use Map to revisit stages or turn on automatic travel. Choose boss fights manually.
- **Hero** opens Goblindom. Follow the Adventurer branch into three classes and six specialisations, or try ten goblin evolutions across four branches. Train mastery to equip one of five resonances. Skills and Bloodline are shared menu tabs.
- **Den** houses the hearth and seven workshops. Spend Copper and Oak to expand them. The crew works one order at a time while the hero recovers. Select a quantity to queue the inputs automatically. Change a tool through Hoard → Den tools and return to the same trade.
- **Hoard** tracks one treasure per floor. Each find helps the whole tribe. Display treasures on the Shrine to activate branch powers and earn matching bonuses. Build up the three shelves using bars and runes from the Den.
- **Guild** holds the bag, consumables, bestiary, badges and rescue log. Reset is under Log and requires confirmation.

Saves use the existing tin-shield-solo-v1 browser key. Floor victory totals determine which treasures the tribe owns. Outfits in Hero → Bloodline are cosmetic. Use one tab per save. Up to eight hours settle on return. Interactive rescues suspend idle progress.

### Packaging and checks

`npm run build` creates a static production build in dist for the /tin-shield/ base path. `npm run pack` also assembles playtest/Tin-Shield.html with the game, art, fonts and font licences in one file. Open that file in a browser that allows local HTML. Local file storage depends on the browser. Use the development server for reliable repeat visits.

Run `npm test`, `npm run lint` and `npm run playtest`. The last command requires Playwright Chromium or PLAYTEST_CHROME pointing at a local browser. It runs phone touch checks against the production build and exercises the packed file in an isolated offline context at four sizes. Run this routine for every change before publishing. For a focused rerun after building, use `npm run playtest:touch`.

### Source

The game entry is src/watch/main.ts. See [the playable design notes](docs/WATCH.md) for progression, art and rig details. [The initial pitch](docs/PROPOSAL.md) and its UI study are historical. This repository began as an independent [Guild Street snapshot](https://github.com/gszlin-creator/guild-street/tree/e32ae6aa6d36af4d7d748ab9b74367ef4044b94c). The older game, its tests, renderer and design documents remain as reference. The published site uses a separate gh-pages branch.
