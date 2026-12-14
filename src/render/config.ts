/** Every render-only number. Gameplay balance stays in src/data. */
export const RENDER = {
  lookKey: 'tin-shield-graphics',
  clear: 0x141c2c,
  exposureBase: 1.22,
  pixelRatioCap: 1.35,
  /** Frame pacing and the quality governor (phone frame rate). */
  perf: {
    /** The sun shadow map is redrawn every Nth street frame. */
    shadowEvery: 3,
    /** Street frame rate while the dungeon panel is open and drawing. */
    panelFps: 30,
    flareFps: 12,
    /** Render scale tiers applied to the pixel ratio cap; the governor walks down when frames run long. */
    scales: [1, 0.8, 0.65, 0.5],
    govEveryMs: 1500,
    slowFactor: 1.3,
    fastFactor: 0.8,
    calmMs: 20000,
  },
  lightMoteCount: 28,
  fullMoteCount: 90,
  lampCount: 8,
  fullLampKeep: 8,
  lightLampKeep: 4,
  /** How far the camera slides before the point lights are handed to nearer lamps. */
  lampReaim: 0.5,
  /** A lamp's light fades in or out over this long when the camera pans past it. */
  lampFadeMs: 450,
  /** Building lanterns hang on the wall. Their light sits this far out (world units) so it does not burn the facade. */
  lanternOut: 0.45,
  nightStart: 18.4,
  nightEnd: 5.6,
  duskStart: 16.5,
  duskEnd: 20,
  dawnEnd: 8,
  kesh: {
    basin: { half: 5.6, near: 7.8, far: 12.6 },
    // Painted detail per world unit, independent of the adaptive render target.
    environmentPixels: 28,
    // Fixed reference density for painted actors, including dungeon and road enemies.
    characterPixels: 28,
    pixelsPerUnit: 40, maxRatio: 1.35, minRatio: .86, pavingY: .088,
    visitorSpeed: .58, visitorPause: 3, animationRate: 1.65,
  },
  terraces: {
    // World units. Setbacks and turns are relative to the centre of each plot.
    crossing: 3.6, stairGap: 1.26, guildRise: 1.52, guildLip: .66, guildCap: .02, width: 2.24,
    fronts: {
      guild: [0, 0], tavern: [.34, 0], alchemist: [-.32, 0],
      forge: [.38, 0], market: [-.2, 0], shrine: [-.52, 0], gate: [0, 0],
    },
  },
  glide: {
    durationMs: 400, zoomOut: 1.18, minHeight: 16, swipePx: 32, wheelPx: 32, wheelQuietMs: 175,
    blurWidth: 0.009, targetY: 2.55, targetZ: 2.35,
    // Compose by tracking the street. Every stop shares the painted perspective.
    offset: { west: 0, square: 0, guild: .44, tavern: -.16, alchemist: .18, canal: 0,
      forge: .12, market: .35, shrine: .48, gate: 0, east: 0 },
  },
  camera: {
    near: 1,
    far: 240,
    distance: 21,
    minAspect: 0.45,
    spanWide: 13,
    spanMid: 10,
    spanPhone: 7.6,
    aspectWide: 1.05,
    aspectMid: 0.8,
    pitchDeg: 25,
    lookY: 1.7,
    lookZ: 1.9,
    nudge: 0.35,
    damping: 0.9,
    stopSpeed: 0.0008,
    dragSlop: 8,
    wheelScale: 0.35,
    pixelDist: 11,
    minPad: -0.9,
    /** The 3D camera's left stop, measured from the left town wall: far enough to frame the gate and the square. */
    gateView: 1.45,
    maxPad: 1.4,
    hitPad: 0.3,
    fallbackX: 4,
    maxDt: 48,
    defaultDt: 16,
  },
  fill: { color: 0xffc080, night: 4, day: 0, y: 2.4, z: 4.2, distance: 18, decay: 2 },
  sun: { dayX: -6, duskX: 10, nightY: 6, dayY: 14, z: 8 },
  fog: { boot: 0x1a2433, bootDensity: 0.038, fog: 0.022, storm: 0.017, night: 0.014, day: 0.007 },
  exposure: { night: 1.0, dusk: 0.95, day: 0.9 },
  hemi: { bootSky: 0xd5e2f4, bootGround: 0x5a4034, boot: 0.85, night: 0.3, dusk: 0.6, day: 0.75, ground: 0x6a4a3a },
  sunBoot: { color: 0xfff0dc, power: 1.7 },
  lampBoot: { color: 0xffb060, distance: 8, decay: 2 },
  colors: {
    nightTop: 0x0c1424,
    duskTop: 0x6e4e72,
    dawnTop: 0xf0b48a,
    dayTop: 0x6aa4dc,
    nightHorizon: 0x1c2a40,
    duskHorizon: 0xf2b48a,
    dawnHorizon: 0xf8d2b0,
    dayHorizon: 0xf2e2c4,
    rainNightTop: 0x101820,
    rainDayTop: 0x5c6a78,
    rainNightHorizon: 0x1a222c,
    rainDayHorizon: 0x8a94a0,
    nightSun: 0x8aa8e0,
    warmSun: 0xffc48a,
    daySun: 0xffeccc,
    winterSun: 0xd5e4f4,
    autumnSun: 0xffe0c0,
    nightHemi: 0x3e5a8a,
    duskHemi: 0xd7c4b0,
    dayHemi: 0xfff0d6,
    sunNight: 0.55,
    sunDusk: 1.25,
    sunDay: 2.4,
    stormDim: 0.35,
    rainDim: 0.55,
  },
  /** Chibi heroes stand about a third as tall as a building. */
  figure: { procScale: 1.15, authoredHeight: 1.45 },
  /** Jointed voxel heroes (rig.ts). Lengths in world units; kit scales are world units per kit voxel. */
  /**
   * Character design language (docs/ART-STYLE.md): sculpted parts in src/render/sculpt.ts.
   * res is voxels per local unit (100, ~2.5x the old rig); no outlines; cavity shading baked in.
   */
  sculpt: {
    res: 100, outline: false, cavity: 0.4, cavityMin: 0.86, cavityMax: 1.06, grain: 0.03,
    /**
     * Per-species res override. Triangles grow with surface area, so the big stonebound (1.8 tall)
     * cost ~174k at 100; at 72 it is about half that, and coarser blocks suit stone.
     */
    resBy: { stonebound: 72 } as Partial<Record<string, number>>,
    /** Standing height of each sculpted species, world units (feet to the top of the head). */
    height: { elf:1.43, dwarf:1.02, drake:1.32, goblin: 1.0, human: 1.25, burrowkin: 0.9, mirefolk: 1.15, corvi: 1.4, stonebound: 1.8 },
  },
  /**
   * Which bodies heroes and villagers use: 'rig' (the jointed voxel rig, rig.ts, with .vox kit) or
   * 'sculpt' (the sculpted species in src/render/species, the new character design language).
   * `?figures=sculpt` or `?figures=rig` overrides it for one page load.
   */
  figures: 'sculpt' as 'rig' | 'sculpt',
  /**
   * Street buildings baked by scripts/arch/build.ts (src/render/arch.ts). `?arch=0` turns them off.
   * glow: brightness of unlit glow voxels; lampColor: tint of the baked lamp light; lampNight: its
   * strength at night (scaled by the street's lamp gain and flicker). decodeGamma/gain: how the
   * baked sRGB-times-occlusion texels become linear albedo; lampGain: baked lamp pool strength.
   */
  arch: { on: true, treeScale: 1.25, glow: 1.6, decodeGamma: 1.75, gain: 1.1, lampGain: 3.2, lampColor: [1.0, 0.62, 0.32], lampNight: 1.0, lampDay: 0.0 },
  rig: {
    res: 42,
    trunk: 0.32,
    upperArm: 0.2,
    foreArm: 0.18,
    hand: 0.1,
    thigh: 0.24,
    shin: 0.22,
    foot: 0.07,
    kitHeld: 0.034,
    /** The head a helm was drawn for, in kit voxels: width, height, depth. */
    helmFit: [9.5, 9, 7] as [number, number, number], helmWrap: 1.12,
    /** Baked shading on hero voxels: colour grain, darker undersides, and the lip under an overhang. */
    grain: 0.09, underside: 0.8, overhang: 0.88,
    kitBody: 0.036,
  },
  /** [tunic, leather] for voxel heroes. */
  outfits: {
    /** Palette slots of each species' tunic and breeches, so a villager can be repainted. Empty means leave as drawn. */
    clothSlots: {
      goblin: [18, 19],
      human: [67, 68],
      burrowkin: [74, 101],
      corvi: [81],
      mirefolk: [86, 87],
      stonebound: [], elf: [], dwarf: [], drake: [],
    },
    town: [
      [0x8a6a4a, 0x4a3020],
      [0x5a7aa0, 0x3a2a20],
      [0xb08a5a, 0x5a3a24],
      [0x7a4a6a, 0x3a2418],
      [0xd8c8a0, 0x6a4a2a],
      [0x5a7a4a, 0x3a3020],
    ],
  },
  hero: {
    homeX: 0.8,
    homeSpread: 0.48,
    /** The sculpted species are bulkier (a stonebound is 1.8 tall), so they stand further apart. */
    homeSpreadSculpt: 0.66,
    homeZ: 5.1,
    homeZStep: 0.45,
    gateZ: 5.3,
    marchDrop: 0.78,
    returnDrop: 0.22,
    dropDepth: 1.3,
    walkRate: 0.01,
    /** How long a hero cheers on getting home, in ms. */
    cheerMs: 2200,
    /** Heroes at home practise a swing now and then. */
    spar: { everyMs: 9000, swingMs: 1300 },
    idleRate: 0.0025,
    /** Distance between members of a marching party, along the route (sculpted bodies are ~0.45 deep). */
    lineGap: 0.85,
    faceIdle: 0.2,
    /** Where a hero's soles meet the cobbles (the sett tops are `ground.cobble.height` blocks). */
    groundY: 0.1,
    /** Walking in the yards and on the street: world units per second, and walk-cycle radians per world unit. */
    walkSpeed: 1.05,
    stoneboundPace: .55,
    stride: 6.5,
    /** Turning to face the workstation or the way of travel, per second (fraction). */
    turnRate: 9,
    /** How long a hero keeps a workstation before they may pick another, in game ms, plus a per-hero spread. */
    dwellMs: 90_000,
    dwellSpread: 0.6,
    /** A hero is not placed at a workstation straight away on load; they simply start there. */
    props: { mug: 0xc8b078, wood: 0x5a3e28, iron: 0x6a6e78, tongs: 0x3a3836, spoon: 0x7a5430, rod: 0x6a4a28, line: 0xe8e0d0, bobber: 0xff3a30 },
  },
  /** The yards: the buildings stand back, leaving a flagged yard for workstations between them and the street. */
  yard: {
    setBack: 2.9,
    /** Where the yards end and the street proper starts, and the lane heroes walk along. */
    kerbZ: 3.95,
    laneZ: 4.75,
    /** Flagstone tones, a shade lighter than the street cobbles. */
    flags: [0x9a8068, 0x8a7058, 0xa68a70],
    /** Idle-activity timing: sparks per hammer hit and how long they fly. */
    sparks: { count: 7, life: 0.45 },
    workshop: {
      forge: { z: 1.72, offset: 1.14 },
      alchemist: { z: 1.84, offset: 1.08 },
    },
    workerSetback: .22, stoneboundClearance: .33,
    tables: [-1.09, 1.09], tableZ: 2.06, seatOffset: .81,
  },
  /** The cellar stair: a trench in front of the gate house, running down toward the vault under it. */
  stair: {
    /** Front of the gate house model before the yards push it back (world z). */
    modelFront: 2.88,
    steps: 8,
    riser: .106,
    width: 1.52,
    headZ: 3.45,
    wall: 0x6a645a,
    tread: [0x78726a, 0x6a645a],
    dark: 0x07060a,
    /** Fraction of the stair, from the top, before the dark starts to take a hero, and where they are fully gone. */
    fadeFrom: 0.08,
    fadeTo: 0.55,
    /** The fraction of the march and of the walk home spent on the stair. */
    marchShare: 0.22,
    returnShare: 0.22,
  },
  /** Fishing quay on the near bank of the canal, and the barge moored beside it. */
  quay: { width: 1.8, z0: 0.2, z1: 3.3, height: 0.14, stone: 0x7a7266, spots: [1.15, 2.05], barge: { z0: -1.9, z1: 0.3 } },
  /**
   * Walkers sidestep each other (avoid.ts). `radii`: half body width per species in world units (a stonebound is 1.6 wide).
   * Two walkers keep (ra + rb) * room apart; `sweeps`: relaxation passes per frame; `look`: how far ahead of touching a sidestep starts; `tie`: the z gap inside which both pick a side by id; `give`: how much of the
   * shortfall each gives; `maxZ` + own radius: the largest sidestep; `rate`: easing per second; `heightRate`: how fast feet
   * follow the stone height; `footLift`: a hair of clearance.
   */
  avoid: {
    radii: { elf:.28, dwarf:.33, drake:.39, human: 0.27, burrowkin: 0.3, mirefolk: 0.32, corvi: 0.33, goblin: 0.27, stonebound: 0.55 },
    room: 1.0, sweeps: 8, look: 1.4, tie: 0.12, give: 1.1, maxZ: 0.9, rate: 12, heightRate: 16, footLift: 0.006,
  },
  /** Villagers pacing the legacy 2.5D street (src/render2d). The 3D street uses `travellers`. */
  town: {
    z: 4.7,
    zStep: 0.4,
    speed: 0.00085,
    minX: 1.2,
    endPad: 7,
    step: 0.009,
    spacing: 4.5,
    origin: 2,
  },
  /**
   * Travellers (townsfolk.ts): `count` villagers who come in through one town gate and leave by the other.
   * `first` are built straight away, the rest one every `joinMs`. speed in world units/s, stride in walk
   * radians per unit; lanes between laneZ0 and laneZ1; a pause of about pauseFor s every pauseEvery s;
   * awayMin-awayMax s out of sight between trips; `beyond`: how far past the wall they go to vanish.
   */
  travellers: {
    count: 18, first: 4, joinMs: 700, speed: 0.8, stride: 6.5, laneZ0: 4.13, laneZ1: 5.75,
    pauseEvery: 9, pauseFor: 2.5, awayMin: 4, awayMax: 25, beyond: 0.6,
  },
  /** The inn's name, painted over the board on tavern-*.vox. */
  sign: { x: 0.52, y: 1.24, z: 2.73, width: 0.98, height: 0.5 },
  /** Authored windows glow at night. By day they are tinted down to read as glass. */
  dayGlass: 0x5a6470,
  authoredLamp: { xScale: 0.32, y: 1.7, z: 3.3, color: 0xffb060, intensity: 3.5, distance: 5 },
  scaffold: { min: 0.2, span: 0.8 },
  post: {
    fullBloom: 1.55,
    lightBloom: 1.12,
    /** Linear luminance where bloom starts, and how soft the knee is. */
    threshold: .32,
    knee: .68,
    downscale: 4,
    blurPasses: 2,
    blurStep: 1.25,
    focusY: 0.46,
    // Depth from the local lane, in world units. Coping sits about 3 out.
    foregroundStart: 2.15,
    foregroundEnd: 5.65,
    foregroundBlur: .86,
    foregroundSoft: .12,
    /** Depth fade, in world units past the focus point. Mid is still readable, far is soft. */
    depthFade: 1,
    lightDepthFade: 0.6,
    fadeStart: 4,
    fadeMid: 8,
    fadeEnd: 17,
    midBlur: 0.42,
    farBlur: 0.74,
    hazeStrength: 0.19,
    haze: 0xd8c4a4,
    vignetteFar: .76,
    vignetteNear: .21,
    vignetteX: 1.0,
    vignetteY: 1.15,
    vignetteFloor: .46,
    /** Colour grade before tone mapping. Octopath runs warm and saturated. */
    saturation: 1.08,
    warmth: [1.02, .99, 1.04],
  },
  /** Light ramp for every toon material, 0-255. Fewer steps, flatter faces. */
  toon: { steps: [62, 132, 200, 255] },
  /** Hero and townsfolk shading: ramp, warm lights and cool shadows, rim light, outline. */
  heroShade: {
    steps: [92, 140, 200, 255],
    shadowTint: 0xc8bfe4,
    lightTint: 0xfff2e0,
    rim: 0xbcd0ff,
    rimStrength: 0.36,
    outline: 0x140e14,
    outlineWidth: 0.011,
  },
  shadow: { size: 1024, span: 9, near: 0.5, far: 60, bias: -0.0006, normalBias: 0.02, targetZ: 2.5 },
  streetLamp: {
    z: 4.3,
    height: 15,
    edgePad: 0.4,
    gapPad: 0.35,
    iron: 0x23201e,
    glass: 0xffe2a8,
    glow: 0xffa040,
    glowStrength: 3,
    light: 0xff9a40,
    intensity: 26,
    distance: 10,
  },
  /** Voxel flames in lamps and torches: outer, core, tip colours and brightness; size by day; how far the lamp light wavers. */
  flames: {
    colors: [0xff8a2a, 0xffe6a0, 0xff6a1e],
    glow: [2.2, 3, 1.8],
    day: 0.75,
    /** Point-light intensity wobble, as a fraction. Kept small so only the pool round each lamp moves. */
    lightSway: 0.06,
    lampSize: 0.2,
    torchSize: 0.24,
  },
  /** Scales every window, lantern, and forge light. Night is when the street is lit by them. */
  lampGain: { night: 1.88, day: .69 },
  motes: {
    rainColor: 0xb7c8dc,
    snowColor: 0xf4f7fb,
    emberColor: 0xffb060,
    rainSize: 0.09,
    snowSize: 0.08,
    emberSize: 0.055,
    rainOpacity: 0.75,
    emberOpacity: 0.8,
    rainFall: 0.01,
    snowFall: 0.0015,
    snowDrift: 0.0002,
    rainDrift: 0.0012,
    emberRise: 0.0018,
    dustRise: 0.00035,
    dustDrift: 0.00015,
    emberShare: 0.45,
  },
  ground: {
    slab: 0x241f1c,
    curb: 0x3c3832,
    gutter: 0x1a1714,
    /** The cobbles start this far back (world z), under the yards. */
    backZ: -3.6,
    cobbleA: 0x857a6c,
    cobbleB: 0x6c645a,
    cobbleC: 0x766a5e,
    wet: 0x4a5462,
    wetB: 0x3e4756,
    /**
     * Setts in block units. yaw/tilt: how far each stone has turned and settled (radians); sag: how deep
     * the slow dips in the street run (blocks); missing: share of stones gone (earth shows);
     * toneJitter: how far each stone's tone strays from its base.
     */
    cobble: {
      rowStep: 1.35, colStep: 1.9, gap: 0.2, sizeJitter: 0.35, height: 0.6, heightJitter: 0.3, posJitter: 0.15,
      yaw: 0.12, tilt: 0.06, sag: 0.25, missing: 0.025, toneJitter: 0.12, earth: 0x2a2420,
    },
    snow: 0xe7eef6,
    slabRough: 0.96,
    curbRough: 0.92,
    gutterRough: 0.75,
    cobbleRough: 0.58,
    wetRough: 0.2,
    cobbleMetal: 0.04,
    wetMetal: 0.24,
  },
  water: {
    cell: 0.08,
    speed: 0.9,
    glintRate: 6,
    deep: 0x2a4e62,
    shallow: 0x4e8aa0,
    foam: 0xd4e4ea,
    glint: 0xfff4d8,
    nightGlint: 0xffb460,
    nightLight: 0.4,
  },
  /** The canal that runs back from the viewer, under the street's bridge, past the mill. World units. */
  canal: {
    after: 'alchemist' as const,
    /** Plot gap the canal and mill sit in. */
    gap: 5.0,
    bankPad: 0.3,
    width: 1.7,
    near: 26,
    far: -5.2,
    waterY: -0.42,
    bedY: -1.1,
    bridgeZ0: 3.3,
    bridgeZ1: 6.4,
    deckY: 0.08,
    arch: 0.55,
    parapet: 0.32,
    hump: 0.14,
    stone: [0x8a8276, 0x7a7266, 0x968e80, 0x6e675e],
    mortar: 0x4a443e,
    wall: 0x5e574e,
    bed: 0x1e2226,
    millX: 0.2,
    /** Front of the mill. The race runs in front of it, the quay between the race and the street. */
    millZ: -1.3,
    raceLength: 1.3,
    raceWidth: 0.7,
    wheelRadius: 1.35, wheelWidth: .72, wheelDepth: .26, wheelZ: 1.27, paddles: 16,
    wheelSpin: 0.6,
  },
  /**
   * Light through the left gate onto the street (gatelight.ts): sheets of additive light slanting in,
   * reaching `reach` past the wall onto a pool on the cobbles. Tints by day and night; slow shimmer.
   */
  gateLight: {
    z: 2.65, height: 6.45, turn: .29, approach: 2.35, halfWidth: .78,
    sheets: 4, reach: 3.8, sheetAlpha: .56, poolAlpha: .52,
    day: 0xffcf89, night: 0xa4c8ff, nightGain: .57, shimmer: .08,
  },
  edges: {
    /** Street ends: the inner face of each town wall, past the first and last plot. World units. */
    /** The left end is the gate square (fountain, events stage; scripts/arch/square.ts) before the gate and the road out of the city (gatelight.ts). */
    leftPad: 12.6,
    /** Paving of the gate square (between the left wall and the guild): a ring of darker setts round the fountain. */
    square: { fx: 6.4, fz: 0.9, ring: [1.7, 1.95, 3.3, 3.5], ringTone: 0.72 },
    rightPad: 4.45,
    reach: 14,
    /** Town walls across each street end, in blocks (U). The street runs out through an arched gate. */
    wallThick: 9,
    wallHeight: 50,
    wallFrom: -70,
    wallTo: 112,
    gateZ0: 13,
    gateZ1: 47,
    gateHeight: 30,
    gateDark: 0x15161a,
    /** Beyond the left gate: bright open road, not darkness. */
    gateBeyond: 0xf0d8a8,
    gateBeyondNight: 0x4a5878,
    towerZ: -18,
    towerRadius: 11,
    slate: [0x3e4656, 0x4a5262, 0x353c4a],
    iron: 0x2e2c2c,
    flame: 0xffa040,
    /** Paving off the street: old flagstones and packed earth between them. */
    flags: [0x6e675e, 0x625c54, 0x7a7266, 0x58524a],
    earth: 0x4a4038,
    stones: [0x9a9284, 0x857d70, 0xada596, 0x746c62],
    /** Old gnarled trees pushing up through cracked cobbles. */
    bark: 0x5a4636,
    barkDark: 0x3c2e24,
    treeSize: 30,
    leavesSummer: [0x4e6a34, 0x3e5a2e, 0x566e3a],
    leavesSpring: [0x5a7a3c, 0x4a6a34, 0xc8a0a8],
    leavesAutumn: [0xa8662e, 0x8a4a26, 0xb8843a],
    leavesWinter: [0xd8e0e8, 0x3a4a38, 0xc8d2dc],
    wood: 0x6a4a30,
    woodLight: 0x8a6440,
  },
  city: {
    /** Rows of tall houses behind the street, nearest first. Storeys are counted, sizes in world units. */
    rows: [
      // Hard against the backs of the street buildings, no gap: taller, darker, and blurred so the plots stand out.
      // `model`/`scale`/`tint`: the baked blocks (scripts/arch/backrow.ts) that replace the box houses once loaded.
      { z: -4.6, lag: 0, seed: 5, depth: 2.4, width: [1.1, 1.9], storeys: [3, 5], towers: 0.05, bridges: 0.25, gap: 0, dim: 0.58, litShare: 0.35, model: 'back', scale: 1, tint: 0.62 },
      { z: -6.8, lag: 0.08, seed: 1, depth: 2.2, width: [1.2, 2.2], storeys: [3, 5], towers: 0.08, bridges: 0.35, gap: 0.2, dim: 0.8, litShare: 0.7, model: 'back', scale: 1.1, tint: 0.8 },
      { z: -12.5, lag: 0.2, seed: 2, depth: 2.6, width: [1.4, 2.6], storeys: [3, 5], towers: 0.16, bridges: 0.3, gap: 0.3, dim: 0.9, litShare: 1, model: 'far', scale: 1.35, tint: 0.9 },
    ],
    wall: { z: -20, lag: 0.34, height: 3.2, towerEvery: 9, tint: 0.9 },
    /** `baked`: how many baked pieces (towers, halls, house blocks) replace the box spires; `tint` dims them. */
    spires: { z: -30, lag: 0.5, spread: 18, height: 5, count: 110, baked: 40, tint: 0.95 },
    citadel: { z: -90, lag: 0.86, width: 50, rock: 5, tiers: 4, tierHeight: 4.5, stone: [0x8a90a2, 0x7a8092, 0x969cae], caps: [0x5c6278, 0x666c82] },
    storey: 0.72,
    windowSkip: 0.35,
    jetty: 0.12,
    lean: 0.16,
    windowGap: 0.42,
    walls: [0xe4d2b0, 0xd2b88e, 0xbfa684, 0xeadfc8, 0xa89880, 0xc8b49a, 0x9a8a78],
    stone: [0x8c8478, 0x7a7266, 0x9c9486, 0x6e675e],
    rock: [0x6a6258, 0x5a544c, 0x766e62],
    roofs: [0x4e5a6e, 0x5a6478, 0x44505e, 0x8c4436, 0x6a4a58, 0x3e4a5a],
    caps: [0x46526a, 0x5a6478, 0x7a3a32, 0x3a4458],
    planter: 0x5a3a24,
    shutters: [0x3e6a4a, 0x7a3a2e, 0x3a5a7a, 0x6a5a2a],
    door: 0x4a2e1c,
    glass: 0x2c3442,
    paving: 0x6a645c,
    bridge: 0x6a4a30,
    bridgeRoof: 0x4e5a6e,
    beam: 0x3e2a1c,
    chimney: 0x7a6a5c,
    wobble: 0.08,
    roofSteps: 6,
    spireSteps: 7,
    eave: 0.2,
    window: 0x3a2414,
    windowGlow: 0xffb15a,
    windowGlowStrength: 1.8,
    star: 0xf6f1e6,
    starSize: 0.14,
    starOpacity: 0.8,
    starCount: 70,
    skyHeight: 30,
    skyY: 8,
    placeholderTop: 0x1a2840,
    placeholderHorizon: 0xc4a07a,
  },
  portrait: {
    exposure: 1.15,
    fov: 30,
    width: 320,
    height: 420,
    hemiSky: 0xc5d4e8,
    hemiGround: 0x3a2a22,
    hemi: 0.7,
    sun: 0xffe0c0,
    sunPower: 1.7,
    lamp: 0xffb060,
    lampPower: 8,
    lampDistance: 8,
    lampDecay: 2,
  },
} as const

export type Look = 'full' | 'light'
