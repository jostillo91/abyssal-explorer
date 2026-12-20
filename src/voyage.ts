// Progress stored in the original dive save. Times use the same expedition clock as resources.
import { V } from './ocean.ts'
import type { Run } from './progression.ts'
export const wings = ['turbine', 'nursery', 'archive'] as const
export type Wing = (typeof wings)[number]
export const isWing = (kind?: string): kind is Wing => wings.some((w) => w === kind)
export const hatchPoints = [new V(151, -48, -171), new V(189, -48, -171), new V(170, -48, -168)]
export const wingNames = { turbine: 'Turbine hall', nursery: 'Seed nursery', archive: 'Signal archive' }
export type Crop = 'frond' | 'fruit' | 'sunbell'
export type Bed = { crop: Crop; start: number; ready: number }
export type Garden = Array<Bed | null>
export const garden = (): Garden => [null, null, null]
export const plants = {
  frond: { name: 'Kelp', time: 28, yield: 4 },
  fruit: { name: 'Pearlfruit', time: 42, yield: 4 },
  sunbell: { name: 'Sunbell', time: 32, yield: 2 },
}
export const shipStart = [151, -42, -131]
export const vessel = (r: Run) => new V().fromArray(r.carrier)
export function landing(r: Run) {
  return new V(8.4, 1.25, 5.2).applyAxisAngle(new V(0, 1, 0), r.course).add(vessel(r))
}
export function atWing(pos: InstanceType<typeof V>) {
  return wings.find((_, i) => pos.distanceTo(hatchPoints[i]) < 6.3)
}
export function plant(r: Run, bed: Garden, i: number, crop: Crop) {
  if (bed[i] || i < 0 || i >= bed.length || !Number.isInteger(i)) return false
  if (crop === 'sunbell') {
    if (r.caldera < 2) return false
  } else {
    if (r.bag[crop] < 1) return false
    r.bag[crop]--
  }
  bed[i] = { crop, start: r.age, ready: r.age + plants[crop].time * (r.climate ? 0.5 : 1) }
  return true
}
export function reap(r: Run, bed: Garden, i: number) {
  const a = bed[i]
  if (!a || a.ready > r.age) return false
  const n = plants[a.crop].yield
  if (a.crop === 'sunbell') r.sunbells += n
  else r.bag[a.crop] += n
  bed[i] = null
  return true
}
export const tasks = [
  'Restore the turbine',
  'Recover the seeds',
  'Grow a sunbell',
  'Wake the archive',
  'Station online',
]
export const files = [
  [
    'Shift 81 · Engineer Nia Sol',
    'The heat exchangers cracked at midnight. I stripped the last iridium out of the seed bank to keep the lift running. We took the crew up. Every seed stayed behind.',
  ],
  [
    'Shift 82 · Botanist Lio Wen',
    'I left a live cutting in the nursery. Sunbells store the reef’s morning chorus in their petals. Grow one and bring the flower to the archive. It will know what to play.',
  ],
  [
    'Shift 83 · Automatic transcript',
    'First light in 2,416 days. A flower opened in the dark and the missing reef answered from beyond the breakwater. The archive has released its pollinators. Climate controls are now running at double speed.',
  ],
]
export function step(r: Run) {
  return r.caldera < 2 ? r.caldera : r.caldera === 3 ? 4 : r.sunbells ? 3 : 2
}
export function useConsole(r: Run, w: Wing) {
  const index = wings.indexOf(w)
  if (r.caldera !== index) return false
  if (index === 0) {
    if (r.iridium < 2) return false
    r.iridium -= 2
  }
  if (index === 2) {
    if (!r.sunbells) return false
    r.sunbells--
    r.climate = true
  }
  r.caldera++
  r.track = r.caldera === 3 ? 'albatross' : 'caldera'
  return true
}
export function refine(r: Run, action: string) {
  if (action === 'smelt' && r.iridium >= 1) {
    r.iridium--
    r.bag.alloy += 3
    r.bag.quartz += 2
    return true
  }
  if (action === 'drive' && !r.drive && r.iridium >= 3 && r.bag.alloy >= 2) {
    r.iridium -= 3
    r.bag.alloy -= 2
    r.drive = true
    return true
  }
  if (action === 'cutter' && !r.cutter && r.iridium >= 2 && r.bag.quartz >= 1) {
    r.iridium -= 2
    r.bag.quartz--
    r.cutter = true
    return true
  }
  if (action === 'restore' && r.sunbells > 0 && !(r.caldera === 2 && r.sunbells === 1)) {
    r.sunbells--
    r.health = r.water = r.food = 100
    return true
  }
  return false
}
