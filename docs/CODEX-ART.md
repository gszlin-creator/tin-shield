# Goblins! · Codex art direction

[The original full-body Chief](art/codex-chief.png) is the gold standard for Codex character art. Use this image directly when drawing new poses, costumes and characters. It takes precedence over the later compact studies and experimental animation sheets.

![The Chief grinning with his chin up, hands on hips and a red plume sweeping left](art/codex-chief.png)

## Production reference

Use [the illuminated Den](art/codex-den.png) for the full composition, lettering hierarchy, tools, smaller goblins and scale of the marginal jokes. Use the Chief’s painting for their ink and pigment. Start with torn, borrowed materials. Reserve rich blue and gilding for navigation, the Chief and earned flourishes. The [production guidelines](DESIGN.md) govern scene growth. The segmented rig below is an earlier experiment. Use the three Folio methods for new work.

## What to preserve

- **Ink.** Follow the uneven dark brown strokes around the ear, grin, elbows and boots. Let the pen taper and catch on the paper. Keep the silhouette clear at phone size.
- **Watercolour.** Match the variation within the red cape and the blue tabard. Let light washes show through, with pigment gathering in folds. Leave quieter areas between brush marks. Avoid a uniform fill or exaggerated blooms.
- **Colour.** Take the yellow-green skin, warm pink ear, scarlet plume, muted indigo tunic, blue and gold crescent and weathered leather directly from the painting.
- **Character.** The Chief lifts his chin and plants his feet as if his plan has already worked. Preserve that confidence in his movement. Give other goblins their own expressive gestures.

## What can change

Proportions are flexible. The long limbs in this illustration work well for the Chief. Let a character’s job and action guide the silhouette. Give hands, costume, tools and boots the same pen and wash treatment as the face.

Check the complete pose beside this painting at full size and at gameplay scale before separating it into animation parts. Compare the assembled rig against the same reference again in motion.

## Folio I · The Chief in motion

[Open the interactive study](https://gszlin-creator.github.io/tin-shield/codex/) or [watch all five loops](https://gszlin-creator.github.io/tin-shield/codex/study.mp4). This folio runs separately from the campaign and never accesses a save.

Use **Original** to compare with the untouched painting. Tap it again to return. Pick Idle, Walk, Mine, Carry or Hoist to repeat one action. Pause and Step advance the review one pose at a time. Auto cycles through the five actions. Reduced motion starts paused.

The source in `public/codex/chief.png` must match the approved plate byte for byte. The rig clips the painting once at load time. Small samples of the painted folds fill the hidden areas under the hands and sleeves. The joints follow the feet and tool grips. Check the grin at the top of the swing, the breeches on impact and the trailing plume at both ends of the walk. New angles will need their own drawings, particularly the hands and the turn.

Keep the stepped cadence of 16 poses per second. The footer measures browser frame callbacks and average JavaScript drawing time per callback, including skipped repaints. It excludes final GPU composition. The 7 and 25 settings repeat the same rig at different phases to test crowd readability and cost. Check these settings on hardware before picking a crowd limit.

## Folio II · Comparing painted poses

[Compare the three styles](https://gszlin-creator.github.io/tin-shield/folio/) or [watch the synchronized loops](https://gszlin-creator.github.io/tin-shield/folio/compare.mp4). Tap a panel to see one style at full width. Tap again to return. The crowd count applies per panel.

Keep the closed-eye grin as the default. For an open eye, follow the small goblins in the full Den mockup. Tuck a tiny dark brown mark into the arch of the eyelid. Leave the yellow-green wash visible around it. Avoid large round whites. Check at both full width and three across.

All three styles use the same transparent watercolour atlas. The original plate remains the reference. The new drawings have fixed anatomy. A holds one pose per activity with small gestures and ink effects. B uses two idle expressions, four walk drawings and three mining poses. C adds lift, a shorter impact hold, dust, arcs and sparks. The study runs on a shared 16 Hz clock, with phase offsets in crowds.

Run `FOLIO_BENCH=1 node scripts/playtest-folio.mjs` after building. Set PLAYTEST_CHROME to a local Chromium executable if needed. This measures three seconds of mining per isolated style and count at normal CPU speed and 4× slowdown. The columns give slowdown, style, population, browser callbacks per second, canvas repaints per second and footer readings. The footer reports callback rate and mean JavaScript drawing cost per callback including skipped repaints. Real devices also need thermal and battery checks.

### Initial mining sample

Chromium, 390 × 844 CSS pixels, emulated DPR 3 with the canvas capped at 2×. Every unthrottled run measured 60 browser callbacks per second. At 4× CPU slowdown the following values are average JavaScript milliseconds per callback from the last footer sample, rounded to two decimals.

| Style | 1 Chief | 25 Chiefs | 100 Chiefs |
| --- | ---: | ---: | ---: |
| Living | 0.14 | 0.24 | 0.53 |
| Painted | 0.03 | 0.09 | 0.11 |
| Hybrid | 0.03 | 0.13 | 0.40 |

Use painted poses as the starting point for busy scenes. Sharing the atlas with Hybrid lets us reserve accents for important actions. Living saves drawing work for the illustrator, but its procedural accents still cost rendering time. Treat the short samples as directional.

## Mobile page furniture

Treat the Den painting as a composition reference. Draw or source each object in full on transparency. A hand, rope, beam or feather must end naturally or meet a visible support. A second parchment rectangle, hard seam, neighbouring sprite or severed border fails review.

- Use Alegreya Variable for controls and copy, with lining tabular numerals for changing values. Use Codex for the chapter title alone.
- Keep the painted scribe beside the title, the books and quill on the Chronicle control, and a thin gilded stop between them. The number of leaves stays live text. Keep the brightness change on the ink silhouette.
- The briar is one continuous ink line with small lapis flowers and intermittent gold leaves. Preserve the quiet gaps and offset the facing margin. Carry the same parchment through the dock. Separate whole icons with fine vertical ink lines. Carry the same midnight lapis wash through the current destination and active local tab.
- Match the planned room to its tool. Keep one winding mechanism aligned with the ropes. Check the lift at both ends of travel. Inspect the Chronicle snail, selected Hoard relic, map, doors and all five tabs at 320 and 390 CSS pixels and again at desktop width.

## Crowd and civic plates

The 768 × 256 road has a narrow ground plane. Place back feet around 201–211 and front feet around 232–241. Use a contact shadow, a small staggered hop and a wave of forward motion on attack. Stack rests the smallest rider on a carrier. Swarm and Goblintide surge forward in staggered waves. Ranged roles hold ground. Keep poses intact and freeze on the resting silhouette for reduced motion. At party scale the Captain uses 137 units, a Raider 96, a Hobgoblin 131, a Bugbear 150 and a Fomirelin 171. The largest crowd uses nine representatives plus the leader.

Bugbears share Brindle’s broad black bear nose, short cream muzzle and russet fur. Check the idle, club strike, both seated pictures and both heavy orders against the council portrait at phone size. Preserve the nose silhouette when reducing the Warband icons.

Brace and Counter use transparent 3 × 3 sheets in troop order with the Chief last. Plant the defensive pose before contact. Counter starts behind cover, then breaks into the painted attack. Let raiders leap, let big units wind up and let archers and shamans send one arrow or sunbolt per represented role. The solo Chief closes the extra distance. Use whole drawings, ground shadows and short impact marks. Reduced motion holds the resting pose.

Use standards.webp for the three successive pennants. Their unequal silhouettes need the individual clipping boundaries in scene.ts. The first two strips in halls.webp depict the Kin Hall and ridge. Use vault.webp for the Hoard. The Foundry stays in the Den. The rows of works.webp hold local finds, civic landmarks and crafted pieces. Reflect construction in the host room and ridge. Keep an uncovered patch of hillside for future building sites. Use wash.svg over paper for health tracks. Use the painted atlas ink.webp for selection. The lapis band marks selections, the vermilion band marks primary actions and the gilt line crowns the dock. Keep labels live and centred within the pigment. Preserve the ragged bristle edges and leave the inactive icons directly on parchment.

Use the midnight lapis sample D as the reference for painted controls. Keep a densely painted centre with visible pooling, fading at the bristle tips. Match the depth of pigment in the vermilion actions and the green and red health bars. Use cream lettering (#ffedb3) with a dark ink shadow and a fine pen stroke on selected choices. Leave the icon colours untouched. Check a long label and the smallest dock item as well as a full-width wash. Add study books in two rows of seven within the illustrated shelf.


## Growth of the warren

Each site has five panoramic paintings. Read the two-column sheets in site order from Hearth to Command tent. The twelfth cell shows the bunkhouse for the building list. Use outpost.webp for the first rough camp, camp.webp for lashed timber and improvised tools, the original den.webp and districts.webp for established rooms, workshops.webp for production at scale and citadel.webp for the great civic halls. Keep landmarks, working goblins and ambient effects separate. The room, gallery and fixed preview use the same painter. Compare every pair of stages at phone thumbnail size in the warren playtest.

Keep the lift on its own narrow margin. The brass hub belongs to the wooden crossbeam. The rope travels with the bucket and stays attached at the ring while the bucket sways. Keep passengers in view during the landing pauses. Freeze the whole assembly at the upper landing for reduced motion.

The Hoard grows from a box of buttons and a stolen spoon to chests, pearls and a crown beneath golden arches. Keep the foreground open for the keeper and discoveries. Animate small glints on metal. Store permanent growth in campaign trophies so that buying a room never empties the vault.

## Tribe at rest

The gathering outside the Copper Kettle Inn uses the leisure plate. Read its 4 × 4 cells in pairs, in troop order. A Raider drinks, a Shield yawns, an Archer strums, a Shaman tends a light, a Hob eats, a Bugbear helps itself to honey, a Fomirelin smells a flower and a Lord laughs. Keep gestures on separate clocks with the seat and contact shadow planted. With reduced motion use the first illustration of each pair.

The Chief sits in the middle. Reserve places by the fire for different folk before weighting additional onlookers by the roster. A mature crowd can show up to 32 companions. Place taller onlookers in the gaps and keep the front edge uneven. Combat formations and shoulder riders belong on patrol.

## Named goblins

The portraits and colours use 2 × 2 transparent sheets in reading order. Pip wears a patched red hat and carries a spoon. Fen wears a pot helm and blue scarf. Brindle has a red kerchief, shaggy cinnamon fur and a nose for honey. Saff wears purple, brass spectacles and a white quill. Keep the curved eyes and broken sepia contours legible at the smallest roster size.

The six episodes use a two-column, three-row sheet. Pair Pip with each of the others, then Fen with Brindle and Saff, then Brindle with Saff. One shared prop carries the incident. Let the ink sit directly on the page. Use the same small painting in the Chronicle. Draw earned colours between the standing crowd and the seated circle in Tribe, and ahead of the pack behind the Chief on patrol.

## River quay

The quay is a side passage beyond the fishing pool. Use the five original paintings in `quay.webp` for the entrance, room and construction preview. Preserve the stone arch, skyline, patches of turquoise and bare strip of ground. The changing pier and increasingly ambitious boats carry the progression. Row boundaries are 0, 302, 609, 919, 1206 and 1536 in the source. Crop inside the canvas renderer so the same plate serves the two views.

The waiting hand sits on the dry foreground and leaves on dispatch. Draw the selected hero colours or captain standard at the pier. Water catches short warm highlights. The answering lamp lights after its commission. Hold a single frame with reduced motion. Load the quay only where it appears. Do not animate a whole background to suggest a current.

See [the river study](RIVER.md) for captures at 390 CSS pixels.
