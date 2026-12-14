# Tin Shield

A proposed companion adventure set in Kesh. One goblin, two friends and the last shift at the guild.

**Start with the [gameplay and UI proposal](docs/PROPOSAL.md).** Open [the clickable design study](docs/study.html) locally in a browser after installing dependencies for the fonts. It uses staged examples and writes no saves.

## Development baseline

This independent snapshot comes from [Guild Street at e32ae6a](https://github.com/gszlin-creator/guild-street/tree/e32ae6aa6d36af4d7d748ab9b74367ef4044b94c). The running app is still the inherited management game. The companion campaign awaits design review. The inherited design and balance documents describe that baseline. See [World](docs/WORLD.md) and [Art style](docs/ART-STYLE.md) for shared references.

Use Node 22 and run `npm ci`, then `npm run dev`. Visit [the local baseline](http://127.0.0.1:5174/tin-shield/). Run `npm test`, `npm run lint` and `npm run build` to check the snapshot. The inherited browser tour requires Playwright Chromium.

The baseline uses tin-shield-save-v1 and its own settings. Give the future campaign a separate schema. No deployment automation or link to the Guild Street remote is configured.
