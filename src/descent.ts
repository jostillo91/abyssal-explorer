import { V } from './ocean.ts'
import { has, type Run, recipes, type Ore } from './progression.ts'
import { sites } from './ui.ts'

export const drops = [new V(0, -7.4, -6), new V(26, -21.3, -44), new V(26, -75.5, -58)]
export const prompts = ['Read distress buoy', 'Release sounding line', 'Recover bell transponder']
export const bearings = ['Distress buoy', 'Bellfall winch', 'Diving bell']
export const messages = [
  'Sol here. Our bell went over the east wall. Gather alloy along the orange floats. They lead past the wreck to a winch. Let the line out and tell me how far she fell.',
  'Line taut at 76 m. The starter suit is rated to 65. Fabricate a pressure suit in Gear before following the cable. The winch has topped up your tank.',
  'Something down here tapped the glass. Three knocks. I tapped back. It led us north through the kelp, right to the broken Petrel. Take my air reserve.',
]
export function missing(r: Run, id: 'suit' | 'sub') {
  return (Object.keys(recipes[id].cost) as Ore[]).find((k) => r.bag[k] < recipes[id].cost[k]!)
}
export function nextDrop(r: Run, p: InstanceType<typeof V>) {
  if (r.bell >= 3 || r.aboard || p.distanceTo(drops[r.bell]) > 4.9) return ''
  return prompts[r.bell]
}
export function recover(r: Run) {
  if (r.bell >= 3 || (r.bell === 2 && !has(r, 'suit'))) return false
  r.bell++
  r.track = r.bell === 3 ? 'story' : 'bell'
  if (r.bell === 1) {
    r.bag.alloy++
    r.bag.frond += 2
  }
  if (r.bell === 2) r.bag.quartz += 2
  if (r.bell === 3) {
    r.bag.alloy += 2
    r.bag.quartz++
  }
  return true
}
export function migrate(r: Run, old?: Partial<Run>) {
  if (!old || old.visits !== undefined) return
  if (!r.stage && !r.songs && !r.array && !r.caldera && r.track === 'story') r.track = 'bell'
  if (
    r.flagship ||
    r.berth >= 0 ||
    r.yardGrant ||
    r.songs ||
    r.drive ||
    r.carrier.some((v, i) => v !== [151, -42, -131][i])
  )
    r.command = true
  if (r.stage) for (let i = 1; i <= Math.min(6, r.stage + 3); i++) r.visits |= 1 << i
  for (let i = 0; i < r.array; i++) r.visits |= 1 << (10 + i)
  if (r.caldera || r.iridium || r.command) r.visits |= (1 << 14) | (1 << 15)
  if (r.command) r.visits |= 1 << 13
  if (r.yardGrant || r.songs || r.structures[r.berth]?.fixed) r.visits |= 1 << 16
  if (r.songs) {
    r.visits |= 1 << 17
    r.legacyReach = true
  }
}
export function visit(r: Run, p: InstanceType<typeof V>) {
  for (let i = 1; i < sites.length; i++) {
    if (r.visits & (1 << i)) continue
    const s = sites[i]
    if ((p.x - s.x) ** 2 + (p.y - s.y) ** 2 + (p.z - s.z) ** 2 < (i === 18 ? 12 : 23) ** 2) r.visits |= 1 << i
  }
}
export function lockReason(r: Run, i: number, survival: boolean) {
  if (!survival || i === 0 || i === 7) return ''
  if (i === 13) return r.command ? '' : 'Board in Lantern Quarry'
  if (i === 16 || i === 17) {
    if (!r.command) return 'Board the Albatross'
    if (i === 17 && !r.yardGrant && !r.legacyReach) return 'Dock at Aurora Yard'
  }
  if (!(r.visits & (1 << i))) return 'Explore first'
  if (i >= 5 && i <= 6 && !has(r, 'suit') && !has(r, 'sub')) return 'Pressure suit required'
  if (i >= 10 && i <= 12 && r.array < i - 9) return 'Tune receiver'
  return ''
}
