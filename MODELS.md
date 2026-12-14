# Swapping a voxel model

Street buildings and heroes can be MagicaVoxel files. The game loads whatever is listed in `src/render/modelFiles.ts`. If a file is missing, that building or hero stays on the procedural model.

## Edit one

1. Open the `.vox` in [MagicaVoxel](https://ephtracy.github.io/). Models live in `public/models/`.
2. Keep the front of a building toward +Y, and up as +Z. A hero faces +Y as well. One voxel is one block.
3. Glowing voxels use palette index 12 (windows) or 13 (lanterns). Other indices are plain colour. The list is in the `.json` beside the file, under `emissive`.
4. Gear is its own file. `origin` in its `.json` is the voxel that sits on the body socket. `goblin.json` names the sockets `handR`, `handL`, and `head` in voxel coordinates `(x, y, z-up)`.
5. A hero can list moving `parts` in its `.json`: each has a `box` `[x0, y0, z0, x1, y1, z1)` in voxel coordinates and a `pivot` (the joint). The walk swings `legL`, `legR`, `armL`, `armR`, and tilts `head`. Gear follows the part that holds its socket.
6. Save the `.vox` back into the same path. Reload the game. No rebuild is required for a model swap during `npm run dev`.

To change which file a building level or a species uses, edit the maps at the top of `src/render/modelFiles.ts`.

## Regenerate the slice

The inn, the goblin, and the knife, shield, and helmet are also drawn by a script, so the first versions can be re-run:

```bash
python3 scripts/models/build_vox.py
```

That writes both the `.vox` and the `.json`. After that, MagicaVoxel is the easier way to nudge a shape.

## Heroes and kit for every species

`python3 scripts/models/build_heroes.py` writes the human, burrowkin, corvi, mirefolk and stonebound heroes into `public/models/heroes/`, and five tiers of race-styled kit for all six species into `public/models/gear/<species>/`: `weapon-<t>`, `shield-<t>`, `helm-<t>`, `chest-<t>`, and `pauldron-<t>` (tier 2 and up). Every hero shares the goblin's skeleton and part boxes, so the walk and the kit line up.

Sockets: `handR` (weapon), `handL` (shield), `head` (the brow, where the helm's lowest voxel sits), `chest` (front of the tunic at belt height), and `shoulderL`/`shoulderR` (pauldrons, they ride the arms). `src/render/modelFiles.ts` `gearFor` picks the files from the hero's species and the tier of each worn item.

To look at them: `npm run build`, then `node scripts/gallery.mjs` (shots in `playtest/gallery/`), or open the site with `?gallery&tier=3`.
