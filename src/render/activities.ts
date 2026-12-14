import type { Clip, Key } from './motion'

/**
 * Idle activities for the jointed heroes: what they do in the yard while they wait.
 * Same key-pose format as the walk and attack in motion.ts (rotations in radians added
 * to the rest pose; negative x on a shoulder swings the arm forward and up, positive x on
 * a knee bends the shin back). Props are drawn separately and ride on a wrist or the pelvis.
 */

export type ActivityId = 'drink' | 'hammer' | 'stir' | 'fish'

const SEAT = -0.23

/** Seated on a bench: thighs forward, shins down, the mug lifted to the mouth now and then. */
const SIT: Key['pose'] = {
  hipL: [-1.5, 0, 0.06], kneeL: [1.5, 0, 0], ankleL: [-0.1, 0, 0],
  hipR: [-1.5, 0, -0.06], kneeR: [1.5, 0, 0], ankleR: [-0.1, 0, 0],
}

export const DRINK: Clip = {
  name: 'drink',
  seconds: 4.2,
  loop: true,
  keys: [
    { at: 0, ease: 'inout', hips: [0, SEAT, 0], pose: { ...SIT, shoulderR: [-0.55, 0, -0.1], elbowR: [-1.35, 0, 0], shoulderL: [-0.3, 0, 0.2], elbowL: [-1.0, 0, 0], waist: [0.06, 0, 0], head: [0, -0.15, 0] } },
    // The mug comes up, the head tips back.
    { at: 0.3, ease: 'inout', hips: [0, SEAT, 0], pose: { ...SIT, shoulderR: [-1.55, 0, -0.2], elbowR: [-1.9, 0, 0], wristR: [-0.4, 0, 0], shoulderL: [-0.3, 0, 0.2], elbowL: [-1.0, 0, 0], waist: [-0.08, 0, 0], head: [-0.38, 0, 0] } },
    { at: 0.5, ease: 'inout', hips: [0, SEAT, 0], pose: { ...SIT, shoulderR: [-1.55, 0, -0.2], elbowR: [-1.9, 0, 0], wristR: [-0.45, 0, 0], shoulderL: [-0.3, 0, 0.2], elbowL: [-1.0, 0, 0], waist: [-0.08, 0, 0], head: [-0.42, 0, 0] } },
    // Down again, a satisfied sway, then a laugh.
    { at: 0.62, ease: 'inout', hips: [0, SEAT, 0], pose: { ...SIT, shoulderR: [-0.55, 0, -0.1], elbowR: [-1.35, 0, 0], shoulderL: [-0.3, 0, 0.2], elbowL: [-1.0, 0, 0], waist: [0.1, 0.12, 0], head: [0.05, 0.25, 0] } },
    { at: 0.78, ease: 'inout', hips: [0, SEAT + 0.015, 0], pose: { ...SIT, shoulderR: [-0.6, 0, -0.1], elbowR: [-1.35, 0, 0], shoulderL: [-0.3, 0, 0.2], elbowL: [-1.0, 0, 0], waist: [-0.05, -0.1, 0], head: [-0.2, -0.2, 0] } },
    { at: 0.86, ease: 'inout', hips: [0, SEAT, 0], pose: { ...SIT, shoulderR: [-0.55, 0, -0.1], elbowR: [-1.35, 0, 0], shoulderL: [-0.3, 0, 0.2], elbowL: [-1.0, 0, 0], waist: [-0.03, -0.1, 0], head: [-0.18, -0.2, 0] } },
    { at: 1, ease: 'hold', hips: [0, SEAT, 0], pose: { ...SIT, shoulderR: [-0.55, 0, -0.1], elbowR: [-1.35, 0, 0], shoulderL: [-0.3, 0, 0.2], elbowL: [-1.0, 0, 0], waist: [0.06, 0, 0], head: [0, -0.15, 0] } },
  ],
}

const STAND: Key['pose'] = {
  hipL: [-0.15, 0, 0.12], kneeL: [0.2, 0, 0], ankleL: [0, 0, 0],
  hipR: [0.2, 0, -0.12], kneeR: [0.2, 0, 0], ankleR: [0.1, 0, 0],
}

/** A smith at the anvil: raise, strike, ring, raise. Tongs steady the work in the left hand. */
export const HAMMER: Clip = {
  name: 'hammer',
  seconds: 1.15,
  loop: true,
  hitAt: 0.5,
  hitStop: 0.06,
  keys: [
    { at: 0, ease: 'in', hips: [0, -0.02, 0], pose: { ...STAND, shoulderR: [-1.0, 0, -0.1], elbowR: [-1.1, 0, 0], wristR: [0.3, 0, 0], shoulderL: [-0.9, 0, 0.25], elbowL: [-0.5, 0, 0], waist: [0.3, 0, 0], head: [-0.2, 0, 0] } },
    // Up and back (anticipation).
    { at: 0.3, ease: 'in', hips: [0, 0.0, 0], pose: { ...STAND, shoulderR: [-2.5, 0, -0.1], elbowR: [-1.0, 0, 0], wristR: [0.6, 0, 0], shoulderL: [-0.9, 0, 0.25], elbowL: [-0.5, 0, 0], waist: [0.05, 0, 0], head: [-0.05, 0, 0] } },
    // Down on the iron.
    { at: 0.5, ease: 'out', hips: [0, -0.05, 0.02], pose: { ...STAND, kneeL: [0.45, 0, 0], kneeR: [0.45, 0, 0], shoulderR: [-0.85, 0, -0.1], elbowR: [-0.35, 0, 0], wristR: [-0.2, 0, 0], shoulderL: [-0.9, 0, 0.25], elbowL: [-0.5, 0, 0], waist: [0.45, 0, 0], head: [-0.3, 0, 0] } },
    { at: 0.72, ease: 'inout', hips: [0, -0.03, 0.01], pose: { ...STAND, shoulderR: [-0.95, 0, -0.1], elbowR: [-0.7, 0, 0], wristR: [0.1, 0, 0], shoulderL: [-0.9, 0, 0.25], elbowL: [-0.5, 0, 0], waist: [0.35, 0, 0], head: [-0.25, 0, 0] } },
    { at: 1, ease: 'hold', hips: [0, -0.02, 0], pose: { ...STAND, shoulderR: [-1.0, 0, -0.1], elbowR: [-1.1, 0, 0], wristR: [0.3, 0, 0], shoulderL: [-0.9, 0, 0.25], elbowL: [-0.5, 0, 0], waist: [0.3, 0, 0], head: [-0.2, 0, 0] } },
  ],
}

/** Stirring a cauldron: the spoon arm traces a slow circle, the other hand braces on the rim. */
function stirKey(at: number, angle: number): Key {
  const x = Math.sin(angle)
  const z = Math.cos(angle)
  return {
    at,
    ease: 'linear',
    hips: [0, -0.02, 0],
    pose: {
      ...STAND,
      shoulderR: [-0.95 + z * 0.14, x * 0.12, -0.25 + x * 0.2],
      elbowR: [-0.95 - z * 0.12, 0, 0],
      wristR: [0.15, 0, x * 0.3],
      shoulderL: [-0.6, 0, 0.3],
      elbowL: [-0.7, 0, 0],
      waist: [0.3, x * 0.12, 0],
      head: [-0.25, -x * 0.08, 0],
    },
  }
}

export const STIR: Clip = {
  name: 'stir',
  seconds: 2.6,
  loop: true,
  keys: [0, 1, 2, 3, 4].map((i) => stirKey(i / 4, (i / 4) * Math.PI * 2)),
}

/** Fishing from the quay: feet apart, both hands on the rod. Long waits, a flick, and a tug that bends the whole body. */
export const FISH: Clip = {
  name: 'fish',
  seconds: 7,
  loop: true,
  keys: [
    { at: 0, ease: 'inout', hips: [0, -0.01, 0], pose: { ...STAND, shoulderR: [-0.9, 0, -0.1], elbowR: [-0.8, 0, 0], shoulderL: [-0.8, 0, 0.15], elbowL: [-0.9, 0, 0], waist: [0.08, 0, 0], head: [0.1, 0.05, 0] } },
    { at: 0.35, ease: 'inout', hips: [0, -0.012, 0], pose: { ...STAND, shoulderR: [-0.92, 0, -0.1], elbowR: [-0.82, 0, 0], shoulderL: [-0.8, 0, 0.15], elbowL: [-0.9, 0, 0], waist: [0.1, 0.05, 0], head: [0.12, -0.18, 0] } },
    { at: 0.62, ease: 'inout', hips: [0, -0.01, 0], pose: { ...STAND, shoulderR: [-0.9, 0, -0.1], elbowR: [-0.8, 0, 0], shoulderL: [-0.8, 0, 0.15], elbowL: [-0.9, 0, 0], waist: [0.1, -0.05, 0], head: [0.1, 0.2, 0] } },
    // A bite: snap the rod up.
    { at: 0.72, ease: 'out', hips: [0, -0.03, 0], pose: { ...STAND, kneeL: [0.4, 0, 0], kneeR: [0.4, 0, 0], shoulderR: [-1.5, 0, -0.1], elbowR: [-0.5, 0, 0], shoulderL: [-1.3, 0, 0.15], elbowL: [-0.6, 0, 0], waist: [-0.15, 0, 0], head: [-0.15, 0, 0] } },
    { at: 0.8, ease: 'inout', hips: [0, -0.04, 0.01], pose: { ...STAND, kneeL: [0.45, 0, 0], kneeR: [0.45, 0, 0], shoulderR: [-1.2, 0, -0.1], elbowR: [-0.9, 0, 0], shoulderL: [-1.1, 0, 0.15], elbowL: [-0.9, 0, 0], waist: [0.15, 0, 0], head: [0.1, 0, 0] } },
    { at: 0.9, ease: 'inout', hips: [0, -0.01, 0], pose: { ...STAND, shoulderR: [-0.9, 0, -0.1], elbowR: [-0.8, 0, 0], shoulderL: [-0.8, 0, 0.15], elbowL: [-0.9, 0, 0], waist: [0.08, 0, 0], head: [0.1, 0.05, 0] } },
    { at: 1, ease: 'hold', hips: [0, -0.01, 0], pose: { ...STAND, shoulderR: [-0.9, 0, -0.1], elbowR: [-0.8, 0, 0], shoulderL: [-0.8, 0, 0.15], elbowL: [-0.9, 0, 0], waist: [0.08, 0, 0], head: [0.1, 0.05, 0] } },
  ],
}

export const ACTIVITIES: Record<ActivityId, Clip> = { drink: DRINK, hammer: HAMMER, stir: STIR, fish: FISH }

/**
 * Where in a clip to sample at `seconds` of looping time. Clips with a hit-stop hold the
 * strike pose for that long (the stop is extra time, not part of the clip). `since` is the
 * time since the hit, or -1 when the clip has none.
 */
export function activityPhase(clip: Clip, seconds: number): { u: number; since: number } {
  const stop = clip.hitStop ?? 0
  const total = clip.seconds + stop
  const local = ((seconds % total) + total) % total
  if (clip.hitAt === undefined) return { u: Math.min(1, local / clip.seconds), since: -1 }
  const hit = clip.hitAt * clip.seconds
  if (local <= hit) return { u: local / clip.seconds, since: -1 }
  if (local < hit + stop) return { u: clip.hitAt, since: local - hit }
  return { u: Math.min(1, (local - stop) / clip.seconds), since: local - hit }
}
