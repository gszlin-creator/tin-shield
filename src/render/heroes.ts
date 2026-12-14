import { BoxGeometry, Group, Mesh, MeshBasicMaterial, Object3D, Quaternion, Vector3 } from 'three'
import type { GameState, Hero, Party } from '../sim/types'
import type { SpeciesId } from '../data/species'
import { ACTIVITIES, activityPhase } from './activities'
import { CANAL } from './buildings'
import { RENDER } from './config'
import { setDarkness } from './fade'
import { makeFigure, type Figure, type PoseKind } from './kesh/travellers'
import {
  along,
  assignStations,
  buildStations,
  workshopStation,
  loiterSpots,
  pathLength,
  plotCentre,
  routeBetween,
  routeToStair,
  stairWalk,
  type ActivityKind,
  type Placement,
  type Station,
  type Vec2,
} from './layout'
import { levelAt, placeWalker } from './kesh/route'
import { toonMaterial } from './toon'

export interface HeroActor {
  figure: Figure
  key: string
  phase: number
  /** Milliseconds since this actor was made; drives poses and glow. */
  clock: number
  wasAway: boolean
  cheerUntil: number
  /** Where the hero stands, which way they face, and how far they stand above the cobbles. */
  x: number
  z: number
  face: number
  lift: number
  /** The workstation they are at or walking to; null means loitering on the street. */
  station: Station | null
  atSpot: boolean
  path: Vec2[]
  pathDist: number
  outRoute: Vec2[] | null
  backRoute: Vec2[] | null
  seeded: boolean
  /** Set each frame for the walkers' sidestep and stone-following (avoid.ts): off for anyone on a mark, the stair or the quay. */
  free: boolean
  ground: boolean
  species: SpeciesId
  props: Record<ActivityKind, Object3D[]>
  fx: Fx
}

interface Fx {
  group: Group
  sparks: Mesh[]
  bobber: Mesh
  line: Mesh
}

/** Dev only: `?travel=0.9` puts every party on the march at that fraction; `?back=0.1` puts them on the walk home. */
const FORCED = (() => {
  const query = typeof location === 'undefined' ? new URLSearchParams() : new URLSearchParams(location.search)
  const go = query.get('travel')
  const back = query.get('back')
  if (go !== null && Number.isFinite(Number(go))) return { going: true, t: Number(go) }
  if (back !== null && Number.isFinite(Number(back))) return { going: false, t: Number(back) }
  return null
})()

const SPARK = new BoxGeometry(1, 1, 1)
const LINE = new BoxGeometry(0.008, 1, 0.008)
const UP = new Vector3(0, 1, 0)

function prop(parent: Object3D, w: number, h: number, d: number, color: number, x: number, y: number, z: number): Mesh {
  const mesh = new Mesh(new BoxGeometry(w, h, d), toonMaterial({ color }))
  mesh.position.set(x, y, z)
  mesh.castShadow = true
  mesh.visible = false
  parent.add(mesh)
  return mesh
}

/** Held tools, built once and shown only while their activity plays. */
function makeProps(figure: Figure): Record<ActivityKind, Object3D[]> {
  const c = RENDER.hero.props
  const { wristR, wristL } = figure
  return {
    drink: [prop(wristR,.14,.17,.14,c.mug,0,0,0),prop(wristR,.15,.04,.15,0xffedc6,0,.085,0)],
    hammer: [
      prop(wristR, 0.055, 0.4, 0.055, c.wood, 0, -0.2, 0.02),
      prop(wristR, 0.16, 0.13, 0.23, c.iron, 0, -0.4, 0.02),
      prop(wristL, 0.03, 0.26, 0.03, c.tongs, 0, -0.14, 0.04),
    ],
    stir: [prop(wristR, 0.048, 0.58, 0.048, c.spoon, 0, -0.19, 0.03)],
    fish: [prop(wristR, 0.035, 1.1, 0.035, c.rod, 0, -0.55, 0)],
  }
}

function makeFx(host: Group): Fx {
  const group = new Group()
  const sparks: Mesh[] = []
  for (let i = 0; i < RENDER.yard.sparks.count; i++) {
    const spark = new Mesh(SPARK, new MeshBasicMaterial({ color: 0xffc060, toneMapped: false }))
    spark.scale.setScalar(.058)
    spark.material.color.multiplyScalar(3)
    spark.visible = false
    group.add(spark)
    sparks.push(spark)
  }
  const bobber = new Mesh(SPARK, new MeshBasicMaterial({ color: RENDER.hero.props.bobber, toneMapped: false }))
  bobber.scale.setScalar(0.07)
  bobber.visible = false
  const line = new Mesh(LINE, new MeshBasicMaterial({ color: RENDER.hero.props.line }))
  line.visible = false
  group.add(bobber, line)
  host.add(group)
  return { group, sparks, bobber, line }
}

const STATIONS = buildStations()
const LOITER = loiterSpots()

interface Step {
  y: number
  dark: number
  hidden: boolean
  carry: boolean
  moving: boolean
}

export function stepHeroes(host: Group, actors: Map<string, HeroActor>, state: GameState, dt: number): void {
  const seen = new Set<string>()
  const stations = openStations(state)
  const home = state.heroes.filter((hero) => hero.status === 'home' && !hero.post)
  const held = new Map<string, string>()
  for (const hero of home) {
    const actor = actors.get(hero.id)
    if (actor && actor.station && !actor.atSpot) held.set(hero.id, actor.station.id)
  }
  const wants = assignStations(home.map((hero) => ({ id: hero.id, seed: hero.seed })), state.timeMs, stations, held)
  for (const hero of state.heroes) {
    if (hero.post || state.journey?.hero===hero.id || hero.status === 'dead' || hero.status === 'retired') continue
    seen.add(hero.id)
    const key = `${hero.species}:${hero.seed}:${hero.outfit}:${hero.weapon ?? ''}:${hero.armour ?? ''}:${hero.helm ?? ''}:${hero.offhand ?? ''}:${hero.classId}`
    let actor = actors.get(hero.id)
    if (!actor || actor.key !== key) {
      const old = actor
      if (old) {
        old.figure.dispose()
        host.remove(old.figure.root)
        host.remove(old.fx.group)
      }
      const figure = makeFigure({
        species: hero.species,
        seed: hero.seed,
        outfit: hero.outfit,
        weapon: hero.weapon,
        armour: hero.armour,
        helm: hero.helm,
        offhand: hero.offhand,
        classId: hero.classId,
      })
      host.add(figure.root)
      actor = {
        figure,
        key,
        phase: hero.seed,
        clock: old?.clock ?? 0,
        wasAway: hero.status === 'away',
        cheerUntil: 0,
        x: old?.x ?? 0,
        z: old?.z ?? 0,
        face: old?.face ?? RENDER.hero.faceIdle,
        lift: old?.lift ?? 0,
        station: old?.station ?? null,
        atSpot: old?.atSpot ?? true,
        path: old?.path ?? [],
        pathDist: old?.pathDist ?? 0,
        outRoute: old?.outRoute ?? null,
        backRoute: old?.backRoute ?? null,
        seeded: old?.seeded ?? false,
        free: true,
        ground: false,
        species: hero.species,
        props: makeProps(figure),
        fx: makeFx(host),
      }
      actors.set(hero.id, actor)
    }
    const index = home.indexOf(hero)
    const party = state.parties.find((item) => item.heroIds.includes(hero.id))
    const px = actor.x
    const pz = actor.z
    const place =
      hero.status === 'away' && party
        ? placeAway(actor, party, hero)
        : placeHome(actor, want(wants, hero), Math.max(0, index), dt, hero.status === 'home')
    const moved = Math.hypot(actor.x - px, actor.z - pz)
    actor.phase += moved * RENDER.hero.stride
    if (!place.moving) actor.phase += dt * RENDER.hero.idleRate
    const fig = actor.figure
    fig.root.visible = !place.hidden
    fig.root.position.set(actor.x, RENDER.hero.groundY + actor.lift + place.y, actor.z)
    fig.root.rotation.y = actor.face
    const onMark = actor.atSpot && actor.station !== null
    actor.ground = !onMark && place.y === 0 && actor.lift < 0.01 && !place.hidden
    actor.free = actor.ground
    fig.setStep(actor.phase, place.moving)
    fig.setCarry(place.carry)
    actor.clock += dt
    const away = hero.status === 'away'
    if (actor.wasAway && !away) actor.cheerUntil = actor.clock + RENDER.hero.cheerMs
    actor.wasAway = away
    if (!place.moving && !away && actor.atSpot && actor.station) work(actor, actor.station, hero.seed)
    else {
      showProps(actor, null)
      actor.fx.group.visible = false
      fig.setPose(...homePose(actor, hero.seed, place.moving || away))
    }
    fig.setGlow(actor.clock / 1000)
    setDarkness(fig.root, place.dark)
  }
  for (const [id, actor] of actors) {
    if (seen.has(id)) continue
    actor.figure.dispose()
    host.remove(actor.figure.root)
    host.remove(actor.fx.group)
    actors.delete(id)
  }
}

function want(wants: Map<string, Station | null>, hero: Hero): Station | null {
  const spot = wants.get(hero.id) ?? null
  if (hero.species === 'stonebound' && (spot?.building === 'forge' || spot?.building === 'alchemist')) {
    return workshopStation(spot.building, -Math.sign(spot.face), undefined, true)
  }
  return spot
}

function openStations(state: GameState): Station[] {
  return STATIONS.filter((station) => {
    if (!station.building) return true
    const built = state.buildings[station.building]
    return built.level > 0 && built.upgradingTo === 0
  })
}

function turn(actor: HeroActor, target: number, dt: number): void {
  let diff = (target - actor.face) % (Math.PI * 2)
  if (diff > Math.PI) diff -= Math.PI * 2
  if (diff < -Math.PI) diff += Math.PI * 2
  actor.face += diff * Math.min(1, (RENDER.hero.turnRate * dt) / 1000)
}

/** At home: walk to the workstation they were given (or a spot on the street) and stay there. */
function placeHome(actor: HeroActor, wanted: Station | null, index: number, dt: number, home: boolean): Step {
  const spec = RENDER.hero
  const loiter = LOITER[index % LOITER.length]
  const target: Vec2 = wanted ?? loiter
  if (!actor.seeded) {
    // First seen: already at the spot, not walking in from nowhere.
    actor.seeded = true
    actor.x = target.x
    actor.z = target.z
    actor.station = wanted
    actor.atSpot = true
    actor.face = wanted?.face ?? spec.faceIdle
    actor.lift = wanted?.lift ?? 0
  }
  if (actor.outRoute || actor.backRoute) {
    // Back from the stair: they stand where the walk home ended.
    actor.outRoute = null
    actor.backRoute = null
    actor.station = null
    actor.atSpot = true
    actor.path = []
    actor.face = spec.faceIdle
  }
  const onLoiter = !actor.station && actor.atSpot && Math.hypot(actor.x - loiter.x, actor.z - loiter.z) < 0.01
  if ((wanted?.id ?? null) !== (actor.station?.id ?? null) || (!wanted && actor.atSpot && !onLoiter)) {
    const fromAccess = actor.atSpot && actor.station ? actor.station.access : []
    actor.path = routeBetween({ x: actor.x, z: actor.z }, fromAccess, target, wanted?.access ?? [])
    actor.pathDist = 0
    actor.atSpot = false
    actor.station = wanted
  }
  if (!actor.atSpot) {
    const pace = actor.species === 'stonebound' ? spec.stoneboundPace : 1
    actor.pathDist += (spec.walkSpeed * pace * dt) / 1000
    const here = along(actor.path, actor.pathDist)
    actor.x = here.x
    actor.z = here.z
    turn(actor, here.face, dt)
    const onQuay = actor.station?.kind === 'fish' && actor.z < RENDER.quay.z1
    actor.lift += ((onQuay ? RENDER.quay.height : 0) - actor.lift) * Math.min(1, dt / 120)
    if (actor.pathDist >= pathLength(actor.path)) {
      actor.atSpot = true
      actor.path = []
      actor.lift = actor.station?.lift ?? 0
    }
  } else {
    turn(actor, actor.station?.face ?? spec.faceIdle, dt)
  }
  return { y: 0, dark: 0, hidden: false, carry: false, moving: !actor.atSpot && home }
}

/** Away: out along the lane and down the cellar stair, hidden below, and back up with the haul. */
function placeAway(actor: HeroActor, party: Party, hero: Hero): Step {
  const index = Math.max(0, party.heroIds.indexOf(hero.id))
  const out = (actor.outRoute ??= routeToStair({ x: actor.x, z: actor.z }, actor.atSpot && actor.station ? actor.station.access : []))
  const back = (actor.backRoute ??= routeToStair(LOITER[index % LOITER.length], []))
  if (party.phase === 'delving' && !FORCED) return { y: 0, dark: 1, hidden: true, carry: false, moving: false }
  const going = FORCED ? FORCED.going : party.phase !== 'returning'
  const t = FORCED ? FORCED.t : party.travelled
  const place: Placement = stairWalk(going ? out : back, t, going, index, party.heroIds.length)
  actor.x = place.x
  actor.z = place.z
  actor.face = place.face
  actor.lift = 0
  actor.atSpot = false
  actor.station = null
  actor.path = []
  const carry = !going && (party.gold > 0 || party.loot.length > 0)
  return { y: place.y, dark: place.dark, hidden: place.hidden, carry, moving: true }
}

/** Show the held tools of this activity and hide the hero's own weapon while they work. */
type Worker = Pick<HeroActor, 'figure' | 'clock' | 'props' | 'fx' | 'species'>

/** The same workstation clips drive local craftspeople and visiting heroes. */
export function createRegulars(host: Group) {
  const locals = STATIONS.flatMap((station,i)=>{
    const species=station.resident
    if (!species || !station.building) return []
    const seed=137*(i+1)
    const figure=makeFigure({species,seed,weapon:null,armour:null,classId:'scout',town:true})
    host.add(figure.root)
    figure.root.rotation.y=station.face
    figure.root.position.set(station.x,RENDER.hero.groundY,station.z)
    placeWalker(figure.root.position)
    const actor={figure,species,clock:0,props:makeProps(figure),fx:makeFx(host)}
    return [{actor,station,seed,building:station.building}]
  })
  return (state:GameState,dt:number)=>{
    for (const {actor,station,seed,building} of locals) {
      const built=state.buildings[building]
      const open=built.level>0 && !built.upgradingTo
      actor.figure.root.visible=actor.fx.group.visible=open
      if (!open) continue
      actor.clock+=dt
      actor.figure.setStep(0,false)
      work(actor,station,seed)
    }
  }
}

function showProps(actor: Worker, kind: ActivityKind | null): void {
  for (const [name, list] of Object.entries(actor.props)) for (const item of list) item.visible = name === kind
}

const tip = new Vector3()
const target = new Vector3()
const dir = new Vector3()
const turned = new Quaternion()

/** The workstation clip, the held tools, and the effects that go with them (sparks at the anvil, a line to the bobber). */
function work(actor: Worker, station: Station, seed: number): void {
  const clip = ACTIVITIES[station.kind]
  const offset = (seed % 997) / 100
  const { u, since } = activityPhase(clip, actor.clock / 1000 + offset)
  const swing = Math.sin(Math.PI*2*u)
  const hand=actor.figure.wristR
  const height=RENDER.sculpt.height[actor.species]
  const side=station.face<0 ? -1 : 1
  const reach=actor.species==='stonebound' ? RENDER.yard.stoneboundClearance : 0
  hand.rotation.x=0
  if (station.kind==='drink') {
    const sip=Math.min(1,u/.3,Math.max(0,(.64-u)/.14))
    hand.position.set(-side*.28,height*(.48+.27*sip),.39-.14*sip)
    hand.rotation.x=sip*.69
    actor.figure.setPose('cheer',sip*.18)
  } else if (station.kind==='hammer') {
    const strike=Math.sin(Math.PI*u)**6
    hand.position.set(-side*.45,.98-.24*strike,.52+reach)
    hand.rotation.x=-2.92+1.64*strike
    actor.figure.setPose('attack',strike*.14)
  } else if (station.kind==='stir') {
    hand.position.set(-side*(.42+.07*swing),.94+.06*swing,.61+reach+.09*Math.cos(2*Math.PI*u))
    hand.rotation.x=-.86+.16*swing
    actor.figure.setPose('attack',.06+.04*swing)
  } else {
    hand.position.set(-.12,height*.59,.32)
    hand.rotation.x=-2.2
  }
  showProps(actor, station.kind)
  const fx = actor.fx
  fx.group.visible = true
  const life = RENDER.yard.sparks.life
  const sparkOn = station.kind === 'hammer' && since >= 0 && since < life
  fx.sparks.forEach((spark, i) => {
    spark.visible = sparkOn
    if (!sparkOn) return
    const a = (i / fx.sparks.length) * Math.PI * 2
    spark.position.set(
      plotCentre('forge') + Math.cos(a) * since * 0.9,
      levelAt(plotCentre('forge')) + RENDER.hero.groundY + .78 + Math.sin(since * 5 + i) * 0.1 + since * 0.5 - since * since * 1.6,
      RENDER.yard.workshop.forge.z + .18 + Math.sin(a) * since * 0.7,
    )
  })
  const fishing = station.kind === 'fish'
  fx.bobber.visible = fishing
  fx.line.visible = fishing
  if (!fishing) return
  actor.figure.root.updateMatrixWorld(true)
  tip.set(0, -1.12, 0)
  actor.figure.wristR.localToWorld(tip)
  const bite = ((actor.clock / 1000 + offset) % clip.seconds) / clip.seconds
  target.set(CANAL.x0 + 0.6, RENDER.canal.waterY + 0.02, station.z + 0.1)
  target.y += bite > 0.72 && bite < 0.78 ? -0.07 : Math.sin(actor.clock / 420) * 0.012
  fx.bobber.position.copy(target)
  fx.line.position.copy(tip).add(target).multiplyScalar(0.5)
  fx.line.scale.set(1, tip.distanceTo(target), 1)
  dir.copy(target).sub(tip).normalize()
  turned.setFromUnitVectors(UP, dir)
  fx.line.quaternion.copy(turned)
}

/** At home, heroes cheer when they get back and now and then practise a swing. */
function homePose(actor: HeroActor, seed: number, moving: boolean): [PoseKind, number] {
  if (moving) return ['none', 0]
  const spec = RENDER.hero
  if (actor.clock < actor.cheerUntil) return ['cheer', 1 - (actor.cheerUntil - actor.clock) / spec.cheerMs]
  const cycle = (actor.clock + (seed % 997) * 13) % spec.spar.everyMs
  if (cycle < spec.spar.swingMs) return ['attack', cycle / spec.spar.swingMs]
  return ['none', 0]
}
