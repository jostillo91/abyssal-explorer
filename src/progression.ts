import { garden, shipStart, type Garden } from './voyage.ts'
// All inventory transactions and life support rules are independent of the renderer.
export const materials = {
  alloy: 'Alloy',
  quartz: 'Quartz',
  frond: 'Kelp',
  fruit: 'Pearlfruit',
  ember: 'Vent glass',
}
export type Ore = keyof typeof materials
export type Stock = Record<Ore, number>
export const blank = (): Stock => ({ alloy: 0, quartz: 0, frond: 0, fruit: 0, ember: 0 })
export type Module = 'refuge' | 'lab' | 'generator' | 'locker' | 'dock' | 'relay'
export type Decor = { theme: number; display: number }
export type Placed = {
  bay?: number
  beds?: Garden
  fixed?: boolean
  decor?: Decor
  kind: Module
  x: number
  y: number
  z: number
}
export type Recipe = {
  name: string
  info: string
  cost: Partial<Stock>
  type: 'gear' | 'base' | 'use'
  stage?: number
}
export const recipes: Record<string, Recipe> = {
  fins: { name: 'Current fins', info: 'Swim 35% faster', cost: { alloy: 2, frond: 1 }, type: 'gear' },
  tank: { name: 'Twin tank', info: 'Increase air to 240 s', cost: { alloy: 2, quartz: 1 }, type: 'gear' },
  scooter: {
    name: 'Drift scooter',
    info: 'Motorized sprint at 14 m/s',
    cost: { alloy: 3, quartz: 2, frond: 1 },
    type: 'gear',
  },
  suit: {
    name: 'Pressure suit',
    info: 'Dive past 65 m without injury',
    cost: { alloy: 3, frond: 2, quartz: 2 },
    type: 'gear',
  },
  sub: {
    name: 'Petrel submersible',
    info: 'Pressurized cabin, 21 m/s boost',
    cost: { alloy: 5, quartz: 3, frond: 2 },
    stage: 1,
    type: 'gear',
  },
  shield: {
    name: 'Thermal plating',
    info: 'Halve damage from predators',
    cost: { ember: 2, alloy: 2 },
    type: 'gear',
    stage: 2,
  },
  beacon: {
    name: 'Signal amplifier',
    info: 'Restore the trench transmitter',
    cost: { ember: 2, quartz: 2 },
    type: 'gear',
    stage: 2,
  },
  refuge: {
    name: 'Air shelter',
    info: 'Refill air at the hatch. Add power for healing.',
    cost: { alloy: 3, quartz: 1 },
    type: 'base',
  },
  generator: {
    name: 'Tidal generator',
    info: 'Powers nearby modules within 20 m',
    cost: { alloy: 2, frond: 1 },
    type: 'base',
  },
  lab: {
    name: 'Observation lab',
    info: 'Grow food and purify water with power',
    cost: { quartz: 2, frond: 2 },
    type: 'base',
  },
  relay: {
    name: 'Listening post',
    info: 'Transit between powered posts',
    cost: { alloy: 3, quartz: 2 },
    type: 'base',
  },
  dock: {
    name: 'Petrel dock',
    info: 'Powered berth and service room',
    cost: { alloy: 4, quartz: 2, frond: 1 },
    type: 'base',
  },
  locker: {
    name: 'Cargo locker',
    info: 'Store and retrieve supplies at any locker',
    cost: { alloy: 1 },
    type: 'base',
  },
  ration: { name: 'Kelp ration', info: '+55 nutrition', cost: { frond: 1 }, type: 'use' },
  drink: { name: 'Filtered water', info: '+65 hydration', cost: { fruit: 1 }, type: 'use' },
  kit: { name: 'Healing gel', info: '+50 health', cost: { fruit: 1, frond: 1 }, type: 'use' },
}
export function fresh() {
  return {
    bag: blank(),
    locker: blank(),
    gear: [] as string[],
    structures: [] as Placed[],
    harvest: {} as Record<string, number>,
    stage: 0,
    echoes: 0,
    docked: -1,
    berth: -1,
    hull: 100,
    skiff: 100,
    songs: 0,
    yardGrant: false,
    hullHits: 0,
    symbiosis: false,
    flagship: false,
    carrier: [...shipStart],
    course: 0,
    deckDecor: { theme: 0, display: 0 },
    caldera: 0,
    iridium: 0,
    sunbells: 0,
    climate: false,
    drive: false,
    cutter: false,
    seams: {} as Record<number, { hits: number; returnAt: number }>,
    beds: garden(),
    nursery: garden(),
    array: 0,
    podDecor: { theme: 0, display: 0 },
    subDecor: { theme: 0, display: 0 },
    age: 0,
    health: 100,
    food: 100,
    water: 100,
    aboard: false,
    parked: null as number[] | null,
    track: 'bell',
    bell: 0,
    visits: 129,
    command: false,
    legacyReach: false,
    maxDepth: 0,
    launches: 0,
  }
}
export type Run = ReturnType<typeof fresh>
export const has = (r: Run, id: string) => r.gear.includes(id)
export const tank = (r: Run) =>
  (has(r, 'tank') ? 240 : 120) + (r.echoes === 7 ? 90 : 0) + (r.bell === 3 ? 30 : 0)
export function affordable(r: Run, id: string) {
  const rec = recipes[id]
  return (
    rec &&
    (rec.stage || 0) <= r.stage &&
    !has(r, id) &&
    Object.entries(rec.cost).every(([k, n]) => r.bag[k as Ore] >= n)
  )
}
export function make(r: Run, id: string) {
  if (!affordable(r, id)) return false
  const rec = recipes[id]
  for (const [k, v] of Object.entries(rec.cost)) r.bag[k as Ore] -= v
  if (rec.type === 'gear') r.gear.push(id)
  if (id === 'ration') r.food = Math.min(100, r.food + 55)
  if (id === 'drink') r.water = Math.min(100, r.water + 65)
  if (id === 'kit') r.health = Math.min(100, r.health + 50)
  return true
}
export function speed(r: Run, boost: boolean) {
  if (r.aboard) {
    const integrity = r.flagship ? r.hull : r.skiff
    if (integrity <= 0) return 2.8
    if (integrity <= 35) return r.flagship ? 7 : 5
  }
  if (r.flagship) return boost ? (r.drive ? 30 : 23) : 12
  return r.aboard
    ? boost
      ? 21
      : 10
    : boost && has(r, 'scooter')
      ? 14
      : (boost ? 7.1 : 3.64) * (has(r, 'fins') ? 1.35 : 1)
}
export function lifeSupport(
  r: Run,
  dt: number,
  depth: number,
  air: number,
  boost: boolean,
  shelter: boolean,
) {
  let warning = ''
  const breathing = shelter || r.aboard || depth < 1
  air = Math.max(0, Math.min(tank(r), air + dt * (breathing ? 28 : boost && !has(r, 'scooter') ? -1.36 : -1)))
  r.food = Math.max(0, r.food - dt / 8)
  r.water = Math.max(0, r.water - dt / 6)
  if (!r.food || !r.water) {
    r.health -= dt * 1.4
    warning = 'Use rations or water in Gear'
  }
  if (depth > 65 && !r.aboard && !has(r, 'suit')) {
    r.health -= dt * 4
    warning = 'Pressure damage · Ascend above 65 m'
  }
  if (air < 22) warning = 'Low air · Surface or find shelter'
  if (!air) r.health -= dt * 11
  return { warning, air }
}
export const records = [
  [
    'Kelp recorder',
    'Our survey craft broke apart in the canopy. I sent the Petrel plans to your suit. The vent station still has power.',
  ],
  [
    'Thermal relay',
    'Those pulses repeat every seven seconds. Use two pieces of vent glass and two quartz to tune an amplifier. The source is below the luminous shelf.',
  ],
  [
    'Last transmission',
    'The siren was repeating our distress call. The crew followed its song to the surface. One last signal from your pod can bring them home.',
  ],
  [
    'Rescue confirmed',
    'All six crew accounted for. The Petrel picked up the last survivor at sunrise. The ocean is yours to explore.',
  ],
]
export function objective(r: Run) {
  return r.stage === 0
    ? 'Recover the kelp recorder'
    : r.stage === 1
      ? 'Restore the thermal relay'
      : r.stage === 2
        ? !has(r, 'beacon')
          ? 'Fabricate a signal amplifier'
          : 'Decode the trench signal'
        : r.stage === 3
          ? 'Transmit from the escape pod'
          : 'Rescue complete'
}
