# Den motion studies

Open [the interactive comparison](https://gszlin-creator.github.io/tin-shield/den-lab/) or [watch all three in sync](https://gszlin-creator.github.io/tin-shield/den-lab/compare.mp4). This standalone experiment does not access the campaign or browser storage. Switch art during a cycle, pause to compare poses, or rebuild to watch the hoist assemble. Reduced motion starts paused.

## Shared workload

A CSS background holds each static room. A transparent canvas draws separate heads, articulated bodies, wheel, lift cage, ore and props. The three styles share poses and engine code. Inkworks uses 12 pose samples per second, Notebook 16 and Puppets 10. The wheel and hoist update on browser frames. The canvas caps rendering density at twice its CSS width. The seven-goblin scene adds eighteen runners in crowd mode. The comparison deliberately keeps all three styles available for instant switching. The video is a separate download.

## Measurements

FPS uses animation frame timestamps over intervals of at least 1.5 seconds. Draw reports mean JavaScript time issuing canvas commands. It excludes deferred rasterization and presentation. Compare readings after loading and after the build sequence has finished.

After building, run `PLAYTEST_CHROME=/usr/bin/chromium node scripts/playtest-den.mjs`. The same checks run under `npm run playtest`. Chromium emulates touch and viewport dimensions, then samples four seconds per configuration at 390 × 844, reporting frame rate and the 95th percentile frame interval. These checks cannot characterize mobile GPU costs, thermal throttling or battery use. Verify on physical devices before committing to a rendering budget.
