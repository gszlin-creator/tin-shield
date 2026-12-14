# Tin Shield

A solo idle RPG in Kesh. Your bald goblin takes the last shift at the guild. Train a class, gather and craft supplies, then take a rescue downstairs whenever you like.

## First playable

Run `npm ci` on Node 22, then `npm run dev`. Open [Tin Shield locally](http://127.0.0.1:5174/tin-shield/).

- **Adventure** starts automatically. Training earns gold and class XP. The first two new patrols unlock after 5 and 15 wins. Choose **Bring Fen home** to pause training and play a short rescue.
- **Classes** lets you switch freely at home. Warden has a stronger basic hit, Ranger triggers skills quickly and Mystic specialises in bursts. Each has its own XP, skill selection and specialisation. Unlock an alternate skill at level 3, a choice of two paths at level 5 and a permanent shared damage bonus at level 10.
- **Trades** replaces the current activity. Mine ore, cut logs or fish. A bar takes two ore and one log. A meal takes two fish and one log. Eating it doubles class XP for ten wins. Processing stops when the next recipe cannot be paid.
- **Gear** previews a head, coat and shield together. Equip one slot or a complete set. Fen and Saff each unlock a set. You can also earn the gear without playing the story by spending bars and combat gold.
- **Journal** records the rescue and includes a confirmed reset. Saves live in the current browser under `tin-shield-solo-v1`. Idle progress settles for up to eight hours away. A rescue waits indefinitely at the current decision. Keep one tab open for a given save.

### Packaging and checks

`npm run build` creates a static production build in dist for the /tin-shield/ base path. `npm run pack` also assembles playtest/Tin-Shield.html with the game, art, fonts and font licences in one file. Open that file in a browser that allows local HTML. Local file storage depends on the browser. Use the development server for reliable repeat visits.

Run `npm test`, `npm run lint` and `npm run playtest`. The last command requires Playwright Chromium or PLAYTEST_CHROME pointing at a local browser. It runs the packed file in an isolated offline context at four sizes.

### Source

The game entry is src/watch/main.ts. See [the playable design notes](docs/WATCH.md) for progression, art and rig details. [The initial pitch](docs/PROPOSAL.md) and its UI study are historical. This repository began as an independent [Guild Street snapshot](https://github.com/gszlin-creator/guild-street/tree/e32ae6aa6d36af4d7d748ab9b74367ef4044b94c). The older game, its tests, renderer and design documents remain as reference. No deployment automation is enabled.
