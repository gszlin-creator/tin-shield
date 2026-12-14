/** Encounter weights drive both the dungeon choreography and the party matchup. */
export type MonsterId =
  | 'bellmoth' | 'snail' | 'porter' | 'lily' | 'gardener' | 'rue'
  | 'rat' | 'slime' | 'smuggler' | 'mimic' | 'eel' | 'king' | 'wisp' | 'warden'
  | 'acolyte' | 'candlewisp' | 'bellmimic' | 'pewcrab' | 'abbess'

/** How a monster moves when it is not being hit. */
export type MonsterGait = 'scurry' | 'hop' | 'stride' | 'lurk' | 'sway' | 'float' | 'loom'

export interface MonsterDef {
  id: MonsterId
  name: string
  /** Under public/models/. */
  file?: string
  gait: MonsterGait
  /** Multiplies the shared voxel size. 1 is hero density. */
  scale: number
  /** How many hits it takes, relative to a rat. Bosses soak more of the floor. */
  toughness: number
  /** Floats off the floor, in world units. */
  hover?: number
  blurb: string
}

export const MONSTERS: Record<MonsterId, MonsterDef> = {
  rat: { id: 'rat', name: 'Bilge rat', file: 'monsters/rat.vox', gait: 'scurry', scale: 1, toughness: 1, blurb: 'Fat on what the city drops.' },
  slime: { id: 'slime', name: 'Cask slime', file: 'monsters/slime.vox', gait: 'hop', scale: 1, toughness: 1.4, blurb: 'It ate the cask and kept the staves.' },
  smuggler: { id: 'smuggler', name: 'Drowned smuggler', file: 'monsters/smuggler.vox', gait: 'stride', scale: 1, toughness: 1.6, blurb: 'Still guarding a cargo nobody came for.' },
  mimic: { id: 'mimic', name: 'Crate mimic', file: 'monsters/mimic.vox', gait: 'lurk', scale: 1, toughness: 1.8, blurb: 'Stamped FRAGILE. It is not.' },
  eel: { id: 'eel', name: 'Sump eel', file: 'monsters/eel.vox', gait: 'sway', scale: 1, toughness: 1.5, blurb: 'Comes up through the drains when the lamps go by.' },
  king: { id: 'king', name: 'The Cellar King', file: 'monsters/king.vox', gait: 'loom', scale: 1, toughness: 5, blurb: 'A bloated rat-thing in a rusted crown.' },
  wisp: { id: 'wisp', name: 'Lamp wisp', file: 'monsters/wisp.vox', gait: 'float', scale: 1, toughness: 1.2, hover: 0.35, blurb: 'A lantern that went down with its keeper.' },
  acolyte: { id: 'acolyte', name: 'Barnacle acolyte', file: 'monsters/acolyte.vox', gait: 'stride', scale: 1, toughness: 1.5, blurb: 'Still swinging the censer for a service nobody attends.' },
  candlewisp: { id: 'candlewisp', name: 'Candle wisp', file: 'monsters/candlewisp.vox', gait: 'hop', scale: 1, toughness: 1.1, blurb: 'Every candle the choir left burning, stuck together.' },
  bellmimic: { id: 'bellmimic', name: 'Bell mimic', file: 'monsters/bellmimic.vox', gait: 'lurk', scale: 1, toughness: 2, blurb: 'It rings when it bites.' },
  pewcrab: { id: 'pewcrab', name: 'Pew crab', file: 'monsters/pewcrab.vox', gait: 'scurry', scale: 1, toughness: 1.6, blurb: 'Moved into the back row and will not be moved.' },
  abbess: { id: 'abbess', name: 'The Drowned Abbess', file: 'monsters/abbess.vox', gait: 'loom', scale: 1, toughness: 5, blurb: 'She still keeps the hours, and the great bell.' },
  warden: { id: 'warden', name: 'Gate warden', file: 'monsters/warden.vox', gait: 'loom', scale: 1, toughness: 3, blurb: 'Empty armour that still knows its post.' },
  bellmoth:{id:'bellmoth',name:'Bell moth',gait:'float',scale:1,toughness:1.3,hover:.46,blurb:'When the Chapel bell fell silent, the moths took up the note.'},
  snail:{id:'snail',name:'Indigo snail',gait:'sway',scale:1,toughness:2.1,blurb:'Its shell has grown around the glass of a hundred broken panes.'},
  porter:{id:'porter',name:'Wicker porter',gait:'stride',scale:1,toughness:2.5,blurb:'Still taking seedlings to a nursery that no longer has a roof.'},
  lily:{id:'lily',name:'Cistern lily',gait:'lurk',scale:1,toughness:2,blurb:'Its reflection opens a heartbeat before its mouth.'},
  gardener:{id:'gardener',name:'Masked gardener',gait:'stride',scale:1,toughness:1.8,blurb:'The long mask holds a sprig of clean rue.'},
  rue:{id:'rue',name:'Mother of Rue',gait:'loom',scale:1,toughness:6,blurb:'For forty years she has held the sluice shut. The roots have grown through her hands.'},
}

/** One fight on a floor: who stands in the corridor. */
export type Wave = MonsterId[]

/**
 * The fights on each floor, in order. A floor is split evenly between them.
 * Keep two to four waves; the last on a boss floor is the boss.
 */
export const FLOOR_WAVES: Record<number, Wave[]> = {
  1: [['rat'], ['rat', 'rat'], ['rat', 'rat', 'rat']],
  2: [['slime'], ['rat', 'slime'], ['slime', 'slime']],
  3: [['rat', 'rat'], ['smuggler'], ['smuggler', 'rat']],
  4: [['mimic'], ['eel', 'smuggler'], ['mimic', 'eel']],
  5: [['rat', 'rat', 'rat'], ['king']],
  6: [['eel', 'eel'], ['wisp', 'smuggler'], ['wisp', 'eel', 'wisp']],
  7: [['wisp', 'mimic'], ['eel', 'mimic'], ['wisp', 'wisp', 'smuggler']],
  8: [['wisp', 'warden'], ['eel', 'wisp'], ['warden']],
  // The Sunken Chapel. Each floor's roster from the gameplay design, split into waves.
  9: [['acolyte'], ['acolyte', 'candlewisp']],
  10: [['pewcrab'], ['pewcrab', 'acolyte']],
  11: [['candlewisp', 'candlewisp'], ['candlewisp', 'acolyte']],
  12: [['pewcrab', 'acolyte'], ['bellmimic']],
  13: [['acolyte', 'candlewisp'], ['candlewisp', 'acolyte'], ['bellmimic']],
  14: [['acolyte', 'acolyte'], ['abbess', 'acolyte', 'acolyte']],
  15: [['bellmoth'],['snail','bellmoth'],['bellmoth','bellmoth']],
  16: [['snail'],['bellmoth','snail'],['snail','snail']],
  17: [['porter'],['bellmoth','porter'],['porter','snail']],
  18: [['lily'],['lily','snail'],['bellmoth','lily']],
  19: [['gardener','porter'],['gardener','bellmoth'],['gardener','gardener']],
  20: [['porter','lily'],['gardener','bellmoth'],['rue']],
}

/** Floors are counted from the street down; the Sunken Chapel is floors 9 to 14 (see `dungeonOfFloor`). */

export function wavesFor(floor: number): Wave[] {
  const top = Math.max(...Object.keys(FLOOR_WAVES).map(Number))
  const n = Math.min(top, Math.max(1, Math.round(floor)))
  return FLOOR_WAVES[n] ?? FLOOR_WAVES[1]
}
