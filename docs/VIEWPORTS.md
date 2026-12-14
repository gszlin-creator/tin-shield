# Target screens

`node scripts/viewports.mjs` (after `npm run build`) screenshots each of these at CSS-pixel size and fails if the HUD, sheet, tab bar or dungeon dock spill off-screen. Sizes researched 2026-12-10.

| id | Screen | CSS px | Basis |
| --- | --- | --- | --- |
| iphone18 | iPhone 18 / 18 Pro | 402×874 | Published viewport (whatismyscreensize.com) |
| galaxy-bar | Galaxy S bar phone | 384×832 | Samsung S-series default viewport |
| small-bar | Small bar phone | 375×667 | Smallest common phone, worst case |
| duo-outer | iPhone Duo cover | 466×678 | 1398×2034 px panel at 3× (screensize.io gives the same; Apple publishes no CSS size) |
| duo-outer-safari | iPhone Duo cover with Safari bars | 466×540 | Short-window test case |
| duo-inner | iPhone Duo inner | 626×890 | 1878×2670 px at 3×, estimate |
| duo-inner-land | iPhone Duo inner, sideways | 890×626 | as above |
| fold8-outer | Galaxy Z Fold 8 cover | 475×751 | 1248×1972 px at 2.625, estimate |
| fold8-inner | Galaxy Z Fold 8 inner | 704×932 | 1848×2448 px at 2.625, estimate; sources disagree on the long side (2338 vs 2448) |
| fold8u-outer | Galaxy Z Fold 8 Ultra cover | 412×960 | 1080×2520 px, Samsung's usual 412-wide viewport |
| fold8u-inner | Galaxy Z Fold 8 Ultra inner | 859×954 | 2256×2504 px at 2.625, estimate |
| laptop | Laptop browser | 1280×800 | |
| desktop | Desktop browser | 1600×900 | |

Estimates assume Samsung's usual device pixel ratio (2.625) or Apple's 3×. Check them on hardware with `innerWidth`/`innerHeight` and update this table.

Layouts: under 760px tall the app adds `.short` (tighter HUD and tabs, sheet up to 46%, dungeon panel starts folded). At 700px wide with a width/height ratio of 0.78 or more it adds `.wide` (street left, menus in a 320–460px column).

The HD-2D preview uses the available app width after safe areas. At 688 CSS pixels it can fit a 368px street beside a 320px menu. The menu grows to 460px. Smaller windows keep the bottom sheet. Camera projection follows the actual canvas. The sizes in `scripts/screens.mjs` are test inputs only. The playtest resizes one session across the iPhone 18, Duo and both Fold 8 variants, plus narrow and landscape cases.
