# Renderer

The picture is built in `src/render`. It only reads `GameState`. It never changes gold, heroes, or the save.

## Painted Kesh and dungeon panel · December 2026

The active street uses Three.js and the art in public/kesh. The art sampler in kesh/art.ts derives the local grid from world dimensions before selecting atlas coordinates. Use RENDER.kesh.environmentPixels for scenery and RENDER.kesh.characterPixels for street, room, road and dungeon actors. Both currently use 28 cells per world unit. Keep the settings independent. The separate pixelsPerUnit controls adaptive framebuffer resolution. streetLamp shares a lit sprite and a flickering halo across foreground posts, background posts and crossings. The street uses a single orthographic frustum size per viewport. Glide interpolates horizontal position and terrace height with a fixed Z target, including across the canal.

The nine species share traveller definitions across streets, cards and adventures. The dungeon dock draws on a capped Canvas 2D surface. foes.webp supplies 13 enemies. blooms.webp supplies six garden enemies in two rows with hand-measured gutters. The stage and Pedia share enemyCell. gardens.webp has three horizontal strips, one per pair of floors, with the same mirrored scrolling and foot line as depths.webp. The ten road creatures use wild.webp. Pudding uses pudding.webp. Road and interior canvases use 224 × 90 scene cells at the current density. Follow the [panel environment standard](DESIGN.md#panel-environment-standard). The 8 × 3.2 unit road and room stages retain the painted background, with actors drawn at the shared character density. The kin, pair and folk sheets share the same loading path. Reuse that art for the Pedia and draw entries as they open. Keep discovery, skill triggers and rewards in the simulation so watching a battle has no influence on the result.

The wardrobe in `src/render/kesh/wardrobe.ts` bakes each outfit onto a copy of the painted sheet once, sharing that texture across all four walk frames and all views. The original sheet stays intact. When replacing art, check the palette masks against all four poses in each row. Preserve the alpha channel, dark ink and reflected light.

Dungeon combat closes ranks as each monster falls. Attacks track the engaged monster, including its hover and counter motion. The panel defers canvas resizing to the next draw to avoid blank frames. When any flare is open both renderers cap at 12 fps without lowering quality in response to that deliberate slowdown. The West Gate tab uses the road scene and stage of the running request.

The forge and alchemist use `src/render/kesh/workshop.ts`. Batch static geometry by material, reuse the two groups across street rebuilds and animate only the foam. The contact shadow belongs on the ground. Check the work surface against the worker's wrist and keep the front approach clear. The old flat prop cutouts are retired.

## Where to change the picture

| Concern | Module under src | Check |
| --- | --- | --- |
| Source bounds, sills, sampling and lamp sprites | render/kesh/art.ts | Quantise local coordinates before applying atlas offsets. Check both facings. |
| Species frame and contact | render/kesh/travellers.ts, render/config.ts | Keep the foot anchored and verify all four frames. |
| Road creatures and familiar | render/kesh/kin.ts, ui/scenes.ts, ui/familiar.ts | Measure each source crop. Check delayed loading in Pedia. |
| Hero close-ups and room scale | render/actors.ts, ui/fieldbook.ts | Use miniature in scenes and portrait on cards. |
| Facades and occupied yards | render/kesh/houses.ts, render/kesh/workshop.ts, render/yards.ts | Recheck doorway, worker and contact shadow at each level. |
| Route, elevation and camera | render/kesh/route.ts, render/kesh/terraces.ts, render/camera.ts, render/glide.ts | Check landings and midpoint of a swipe. |
| Canal and spillways | render/canal.ts, render/water.ts | Preserve the mill race and wheel alignment. |
| Dungeon | render/dungeon/stage.ts, render/dungeon/script.ts | Reuse one 2D canvas. Check all 20 floors and all three attack effects. |

See [character production](ART-STYLE.md) and [architecture](ARCHITECTURE.md). The earlier experimental streets and voxel pipeline are preserved in Git history. The offline tour in scripts/showcase.mjs embeds the WebP pages. Preserve its asset lookup when changing the loader.

## Street edges and foreground clarity

The compositor reconstructs world position from the depth texture and inverse view projection. Use orthographic depth conversion and measure foreground distance from RENDER.yard.laneZ. Foreground blur starts 2.15 units ahead of the local lane and reaches full strength at 5.65. The half-resolution image does most of the work, with a smaller contribution from the bloom texture at the nearest roofs. The far fade uses the smaller of view depth past focus and distance behind the lane. Simple mode scales both effects down. There is no screen-height mask. Keep bloom restrained to preserve the dark stone joints.

Parapet sections share endpoints across terrace joints. Preserve openings at the spillways and the paved strip behind each water channel. The shore tests cover geometry continuity. Check the guild, river and both gates after camera changes. Vacant sites have a visible stone rim and supplies so that unbuilt lots read as part of the street.
