# The last shift · Solo build

## Two speeds

One activity progresses every two seconds. The patrol is deliberately safe training. Three painted areas pay increasing gold and XP. Every fifth opponent has twice the current area's HP. The meter below the scene tracks the action, while the small bars in Adventure count hits toward the next automatic skill. A profession takes the same time slot as combat. Switching to a trade preserves the current enemy.

A rescue suspends that clock. Choose a route, expose the latch or use a shield, and decide whether to spend the remaining light searching below the pump room. Defeat costs oil and gives a fresh attempt at the current encounter. Fen's return permanently lights the shortcut. Pip remains at the rope. Saff, the keeper of the second lamp, gets a place by the fire. The local story leaves the guild's deeper discoveries intact.

## Roles and rewards

| Class | First skill | Level 5 paths |
| --- | --- | --- |
| Warden | Shield echo every three hits | Bastion absorbs three more damage on a rescue brace. Vanguard adds five damage to training hits. |
| Ranger | Quickstep every two hits | Pathfinder adds one light. Falconer adds four gold per training victory. |
| Mystic | Starfall every four hits | Oracle adds two rescue HP. Invoker adds twelve damage to auto skills. |

A class uses one path at a time. Change paths at home without losing XP. Each third class level adds a point to rescue counters up to three points. Every fifth profession level adds one output per cycle. The Reed set costs three bars and 15 gold. The Sun set costs ten bars and 70 gold. Unlocks are permanent.

## Character art

The full-size source in public/kesh/watch.png is a transparent sheet of three aligned goblins. The rig in src/watch/rig.ts composes independent head, body and shield contours in a 540 × 680 space. It uses the same markup in combat, full-size previews and equipment wells. Preserve the eyes, shoulder, grip and soles when drawing another piece. Use the atlas offset and shield silhouette for registration. Keep equipment keys stable for saves.

This is a layered 2D rig for one facing and pose. A new pose needs corresponding art and socket coordinates. The hood, mantle and shield are separate choices. Feet, pack and cape currently belong to the coat. A future evolution can replace a body frame while retaining the same equipment anchors. No permanent species transformation is implemented in this slice.

The backdrop strips, foes and inhabitants come from Guild Street. The detailed goblin sheet and nine skill icons are new. Use the [shared art guidance](ART-STYLE.md) for future assets. Keep power differences legible through shape, text and numerical previews. Respect reduced motion and leave sound optional.
