/** Tuning for the live dungeon panel. World units match the street: a hero is about 1.45 tall. */
export const DUNGEON_LOOK = {
  /** One monster voxel, the same as one goblin voxel (goblin is 28 voxels tall at 1.45). */
  voxel: 1.45 / 28,
  /** Render scale cap. The panel is small, so it never needs full phone density. */
  pixelRatioCap: 1.5,
  /** Frames per second the panel aims for. Half the street, to stay cheap. */
  fps: 30,
  clear: 0x0a1416,
  fog: { color: 0x0a1416, near: 7, far: 15 },
  camera: { fov: 28, x: 0.1, y: 1.5, z: 7.6, lookX: 0.1, lookY: 0.85, lookZ: 0 },
  hemi: { sky: 0x6a8c96, ground: 0x2a1e16, power: 1.1 },
  key: { color: 0xc8dcff, power: 0.8, x: -2, y: 5, z: 6 },
  lantern: { color: 0xffb060, power: 1.3, distance: 6, decay: 1.6, y: 1.6 },
  torch: { color: 0xff8a3c, power: 1.8, distance: 5.5, decay: 1.5 },
  flare: { color: 0xff4a3a, power: 7, distance: 7 },
  exposure: 1.1,
  /** Corridor repeats every `period` units. */
  period: 6,
  /** Shifts the corridor so a torch sits behind the party and the next one beyond the foes. */
  torchPhase: 2.2,
  /** Tiles built either side of the camera. */
  reach: 2,
  wallZ: -1.5,
  waterZ: [0.95, 2.6] as [number, number],
  waterY: -0.28,
  party: {
    /** Leader's x when the party stands still. */
    frontX: -0.45,
    spacing: 0.62,
    /** Share of a hero's widest half-size that must not overlap the next hero (wider heroes stand further apart). */
    footprint: 0.8,
    /** Alternate heroes step forward or back so they do not stand in one file. */
    zigzag: 0.32,
    /** Turn toward the camera so faces read. */
    turn: 0.5,
  },
  foes: {
    /** Where the front foe stands when it is close enough to fight. */
    engageX: 0.6,
    /** The front foe's near edge stands this far short of engageX. */
    front: 0.35,
    /** Length of corridor the queue may fill, in world units. Longer queues shrink to fit. */
    budget: 3.4,
    /** Smallest the shrink goes. */
    minFit: 0.6,
    /** Gap between one foe's back and the next one's front. */
    pad: 0.1,
    zigzag: 0.3,
    turn: 0.5,
  },
  swing: {
    /** Seconds between one hero's strikes. */
    period: 1.15,
    lunge: 0.32,
    /** Strike time when the blade lands (the rig freezes on contact from 0.4 to 0.52). */
    contact: 0.42,
    foePeriod: 1.7,
    foeLunge: 0.22,
  },
  /** Knee-deep water in the Sunken Chapel. */
  flood: { y: 0.2, alpha: 0.55 },
  /** Light falling from the chapel windows. */
  shaft: { width: 0.9, length: 2.8, lean: 0.6, opacity: 0.13 },
  bar: { width: 0.62, height: 0.06, lift: 0.18 },
  /** Height above a hero's feet where a speech bubble points. */
  bubbleLift: 1.55,
  sparks: 18,
  coins: 10,
}
