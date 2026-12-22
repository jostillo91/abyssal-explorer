import { missing } from './descent.ts'
import { Reach } from './reach.ts'
import { Bays, hitVehicle } from './yard.ts'
import { Shelf } from './shelf.ts'
import { Grid, clearLink, habitable } from './network.ts'
import { dock } from './extensions.ts'
import { DeepSea } from './hadal.ts'
import { field, vaultArea, buried } from './vaults.ts'
import * as T from 'three'
import { V, cos, sin, tau, daylight, dress, torch, clamp, surface } from './ocean.ts'
import { boxes, rocks, floor, resolve, Batch, neighborhood } from './world.ts'
import { targets, visible } from './life.ts'
import { leviathan, animateLeviathan } from './leviathan.ts'
import { pod, sub, habitat, station } from './habitat.ts'
import { note } from './audio.ts'
import {
  materials,
  recipes,
  records,
  make,
  has,
  type Run,
  type Ore,
  type Placed,
  type Module,
} from './progression.ts'

export type Point = T.Vector3
export const podPoint = new V(0, -3.2, 19)
export const biomes = [
  'Sunveil Reef',
  'Meridian Wreck',
  'Lantern Grotto',
  'Starfall Basin',
  'Ribbon Forest',
  'Cinder Vents',
  'Siren Trench',
]
export function region(p: Point) {
  if (Math.hypot(p.x - 26, p.z + 58) < 19) return 'Bellfall Chasm'
  if (p.x > 116) return p.z < -150 ? 'Caldera Station' : 'Lantern Quarry'
  if (p.z < -757 && p.x < -46) return 'Western rift'
  if (p.z < -650) return Math.hypot(p.x, p.z + 730) < 34 ? 'Aurora Yard' : 'Nocturne Reach'
  if (p.z < -550) return 'Midnight Array'
  if (p.z < -475) return 'Ember Rift'
  if (p.z < -355) return 'Ghost Forest'
  if (Math.hypot(p.x - 86, p.z - 6) < 24) return 'Tidewatch'
  return biomes[
    p.z < -247
      ? 6
      : p.z < -168
        ? 5
        : p.z < -92
          ? 4
          : p.z < -39
            ? 3
            : p.x < -17 && Math.abs(p.z + 2) < 10
              ? 2
              : p.x > 6 && p.z < -14
                ? 1
                : 0
  ]
}
type Node = { p: Point; id: number; kind: Ore; obj?: T.Mesh }
export const colors: Record<Ore, string> = {
  alloy: '#ff9e51',
  quartz: '#6eeaff',
  frond: '#b9ef64',
  fruit: '#ff72a9',
  ember: '#ff5025',
}
function crystal(id: Ore) {
  const b = new Batch(),
    c = new T.Color(colors[id])
  const count = id === 'fruit' ? 6 : id === 'frond' ? 9 : id === 'alloy' ? 4 : 5
  for (let i = 0; i < count; i++) {
    const a = i * 2.4,
      h = (i === 0 ? 1 : 0.51 + 0.21 * cos(i * 7)) * (id === 'frond' ? 1.6 : id === 'alloy' ? 0.74 : 1)
    b.grid(id === 'alloy' ? 4 : 7, id === 'fruit' ? 8 : 5, (u, v) => {
      let r =
        0.125 *
        (id === 'fruit'
          ? sin(v * Math.PI)
          : id === 'frond'
            ? 0.45 * sin(v * Math.PI)
            : v === 1
              ? 0.015
              : 0.97)
      const d = i === 0 ? 0 : 0.11 + 0.24 * v
      b.point(
        d * cos(a) + r * cos(u * tau),
        v * h - 0.13,
        d * sin(a) + r * sin(u * tau),
        c,
        0.16 + v * 0.65 + 0.14 * cos(u * tau),
      )
    })
  }
  return b.mesh('GLOW')
}
const bottom = (x: number, z: number, height = 0) => new V(x, floor(x, z) + height, z)
function heightAt(x: number, z: number) {
  let y = floor(x, z)
  for (const a of neighborhood(x, z)) {
    const f = 1 - ((x - a.x) / a.w) ** 2 - ((z - a.z) / a.d) ** 2
    if (f > 0) y = Math.max(y, a.y + a.h * Math.sqrt(f))
  }
  return y
}
export class Expedition {
  reach: Reach
  bays: Bays
  shelf: Shelf
  grid: Grid
  deep: DeepSea
  signals = [bottom(0, -134, 1.55), bottom(-25, -206.55, 1.85), bottom(10, -298.55, 1.85), podPoint]
  points: Node[] = []
  models = new Map<Ore, T.Mesh>()
  modules: T.Group[] = []
  colliders: T.Box3[] = []
  template = new Map<Module, T.Group>()
  buoy = pod()
  ship = sub()
  beast = leviathan()
  jaw = new V(-6, -139, -290)
  heading = new V(1, 0, 0)
  tracked?: Node
  building?: Module
  ghost = new T.Group()
  spot = new V()
  issue = ''
  risk = ''
  hit = 0
  private fear = 0
  private hurt = 0
  private call = 0
  private lobes: T.Mesh[] = []
  constructor(
    public scene: T.Scene,
    public r: Run,
    public pos: Point,
  ) {
    this.reach = new Reach(scene, r, pos)
    this.shelf = new Shelf(scene, r, pos)
    this.grid = new Grid(scene, r)
    this.deep = new DeepSea(scene, r, pos)
    dress(this.buoy, true)
    this.buoy.position.set(0, 0, 19)
    scene.add(this.buoy)
    this.block(new V(0, -0.85, 19), 4.6, 3.25, 4.6)
    dress(this.ship, true)
    scene.add(this.ship)
    dress(this.beast, true)
    scene.add(this.beast)
    this.beast.position.set(-14, -139, -290)
    targets.push({ id: 'siren', point: this.jaw, r: 4.8 })
    for (const [x, z] of [
      [-25, -211],
      [10, -303],
    ]) {
      const g = station()
      g.position.copy(bottom(x, z))
      dress(g, true)
      if (z < -250) {
        g.scale.y = 1.18
        g.children.forEach((o) => {
          if (o instanceof T.Mesh && o.material.name === 'GLOW') o.material.uniforms.tint.value.set('#ef73ff')
        })
      }
      g.userData.site = true
      scene.add(g)
      this.block(bottom(x, z, 3), 5.8, 6, 5.8)
      this.block(bottom(x, z, 9), 2, 7, 2)
    }
    const broken = sub()
    broken.position.copy(bottom(0, -135, 0.6))
    broken.rotation.set(0.51, 0.41, -0.24)
    dress(broken)
    broken.userData.site = true
    scene.add(broken)
    this.block(bottom(0, -135, 0.7), 3.2, 2.2, 2.1)
    this.signals.forEach((p, i) => {
      const m = new T.Mesh(
        new T.TorusGeometry(0.47, 0.037, 8, 40),
        surface('GLOW', false, new T.Color('#ffb648')),
      )
      m.position.copy(p)
      m.rotation.x = i === 3 ? Math.PI * 0.5 : 0
      const heart = new T.Mesh(new T.OctahedronGeometry(0.19), m.material)
      m.add(heart)
      scene.add(m)
      this.lobes.push(m)
    })
    for (const a of r.structures) this.addModule(a)
    this.bays = new Bays(this)
    this.grid.rebuild()
    for (const k of Object.keys(materials) as Ore[]) this.models.set(k, crystal(k))
    // Harvest IDs and locations remain stable regardless of which chunks are loaded.
    const add = (kind: Ore, x: number, z: number, y = heightAt(x, z)) => {
      if (y > -0.96) return
      this.points.push({ id: this.points.length, kind, p: new V(x, y + 0.11, z) })
    }
    add('alloy', -0.64, 9.3)
    add('frond', 1.05, 8.2)
    add('quartz', -0.91, 5.35)
    add('alloy', 0.04, 2.6)
    add('fruit', 1.23, 1.1)
    add('quartz', 1.21, -2.4)
    add('frond', -1.23, -3.8)
    let seed = 7365
    const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
    for (let i = 0; i < 940; i++) {
      const x = (rand() - 0.5) * (i < 380 ? 50 : 210),
        z = i < 130 ? 34 - rand() * 106 : 28 - 375 * rand()
      const type: Ore =
        z < -174 && z > -245 && rand() < 0.42
          ? 'ember'
          : (['quartz', 'alloy', 'fruit', 'frond', 'alloy'] as Ore[])[i % 5]
      if (z < -92 || Math.abs(x) > 2.4 || z > 13) add(type, x, z)
    }
    for (let i = 0; i < 3; i++) {
      const p = this.signals[i]
      for (let j = 0; j < 10; j++) {
        const t = (j * tau) / 10 + 0.17 * sin(j * 10),
          k = (['quartz', 'alloy', i === 1 ? 'ember' : 'frond', 'fruit', 'alloy'] as Ore[])[j % 5]
        add(k, p.x + cos(t) * (5.2 + sin(j * 6)), p.z + sin(t) * (4.9 + cos(j * 2)))
      }
    }
    // Appended resources keep the original save IDs stable.
    for (let i = 0; i < 325; i++) {
      const z = -354 - rand() * 287,
        x = (rand() - 0.5) * (i % 2 ? 56 : 208)
      add((['alloy', 'quartz', 'ember', 'fruit', 'frond'] as Ore[])[i % 5], x, z)
    }
    // Salvage left by Tidewatch's construction crew.
    for (let i = 0; i < 18; i++) {
      const x = 73 + i * 1.24,
        z = 14 + 3 * sin(i * 1.15)
      add((['quartz', 'alloy', 'frond', 'alloy', 'fruit'] as Ore[])[i % 5], x, z)
    }
    for (let j = 0; j < 150; j++) {
      const x = (rand() - 0.5) * 66,
        z = -717 - 180 * rand()
      if (Math.abs(x) > 10 || z < -760)
        add((['alloy', 'quartz', 'frond', 'ember', 'fruit'] as Ore[])[j % 5], x, z)
    }
    add('alloy', 23.8, -42.5)
    add('alloy', 28.6, -41.6)
    add('quartz', 26.9, -41)
    add('frond', 24.6, -40)
    this.ghost.visible = false
    scene.add(this.ghost)
  }
  block(p: Point, w: number, h: number, d: number) {
    const box = new T.Box3().setFromCenterAndSize(p, new V(w, h, d)).expandByScalar(0.28)
    boxes.push(box)
    return box
  }
  available(n: Node) {
    return !(this.r.harvest[n.id] > this.r.age) && field(n.p.x, n.p.y, n.p.z) > 0
  }
  nearest(kind?: Ore) {
    let best: Node | undefined,
      min = Infinity
    for (const n of this.points) {
      if ((kind && kind !== n.kind) || !this.available(n)) continue
      const d = this.pos.distanceToSquared(n.p)
      if (d < min) {
        best = n
        min = d
      }
    }
    return best
  }
  moduleModel(k: Module) {
    if (!this.template.has(k)) {
      const g = k === 'dock' ? dock() : habitat(k)
      dress(g, true)
      this.template.set(k, g)
    }
    return this.template.get(k)!.clone()
  }
  addModule(a: Placed) {
    const g = this.moduleModel(a.kind)
    g.position.set(a.x, a.y, a.z)
    this.modules.push(g)
    g.userData.site = true
    this.scene.add(g)
    const h = a.kind === 'relay' ? 5.1 : a.kind === 'dock' ? 4.8 : a.kind === 'locker' ? 1.45 : 3.66,
      w = a.kind === 'dock' ? 7.45 : a.kind === 'locker' ? 1.62 : 3.9
    this.colliders.push(this.block(g.position.clone().add(new V(0, h * 0.5, 0)), w, h, w))
  }
  // Mesh clones share geometry and materials with the templates.
  packUp(i: number) {
    const r = this.r,
      a = r.structures[i]
    if (
      !a ||
      a.fixed ||
      r.docked === i ||
      r.berth === i ||
      (!buried(a) && this.pos.distanceTo(new V(a.x, a.y + 1.5, a.z)) > 7)
    )
      return false
    if (a.bay) {
      this.bays.remove(a)
      r.bag.alloy += 5
      r.bag.quartz += 3
    }
    if (r.berth > i) r.berth--
    this.modules.splice(i, 1)[0].removeFromParent()
    const slot = boxes.indexOf(this.colliders.splice(i, 1)[0])
    if (slot >= 0) boxes.splice(slot, 1)
    r.structures.splice(i, 1)
    if (r.docked > i) r.docked--
    this.grid.rebuild()
    const target = Number(r.track.slice(4))
    if (r.track.startsWith('base') && target >= i) r.track = target === i ? 'story' : 'base' + (target - 1)
    for (const [k, n] of Object.entries(recipes[a.kind].cost)) r.bag[k as Ore] += n
    if (a.kind === 'locker' && !r.structures.some((b) => b.kind === 'locker')) {
      for (const k of Object.keys(r.locker) as Ore[]) {
        r.bag[k] += r.locker[k]
        r.locker[k] = 0
      }
    }
    return true
  }
  near(kind: Module, radius = 5.6) {
    return this.r.structures.find(
      (a) => a.kind === kind && new V(a.x, a.y + 1.5, a.z).distanceTo(this.pos) < radius,
    )
  }
  powered(a: Placed) {
    return (
      this.grid.power.has(this.r.structures.indexOf(a)) ||
      this.r.structures.some(
        (b) => b.kind === 'generator' && Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) < 20,
      )
    )
  }
  startBuild(kind: Module) {
    this.cancel()
    this.building = kind
    this.issue = 'Choose a site'
    const preview = this.moduleModel(kind)
    preview.traverse((o) => {
      if (o instanceof T.Mesh) o.material = surface('GLOW', false, new T.Color('#42ffe3'), 0.48)
    })
    this.ghost.add(preview)
    this.ghost.visible = true
  }
  cancel() {
    this.building = undefined
    this.ghost.visible = false
    this.ghost.traverse((o) => {
      if (o instanceof T.Mesh) o.material.dispose()
    })
    this.ghost.clear()
  }
  preview(yaw: number) {
    const big = this.building === 'dock',
      d = big ? 9 : 6
    const p = this.spot.copy(bottom(this.pos.x - d * sin(yaw), this.pos.z - d * cos(yaw)))
    const small = this.building === 'locker'
    const box = new T.Box3().setFromCenterAndSize(
      p.clone().add(new V(0, 2, 0)),
      big ? new V(8.4, 5.7, 8.9) : small ? new V(2.35, 4.3, 1.8) : new V(4.7, 4.3, 4.7),
    )
    this.issue = vaultArea(p.x, p.z, 2)
      ? 'Outside the vaults only'
      : this.pos.y - p.y > 12
        ? 'Move closer to the floor'
        : p.x < -106 || p.x > (p.z <= -109 && p.z >= -230 ? 216 : 106) || p.z < -914 || p.z > 35
          ? 'Outside build area'
          : this.reach.points.some((q) => q.distanceTo(p) < 9) ||
              this.deep.points.some((q) => q.distanceTo(p) < 10) ||
              this.signals.slice(0, 3).some((a) => a.distanceTo(p) < 7) ||
              boxes.some((b) => b.intersectsBox(box)) ||
              this.grid.links.some(
                ({ line }) => box.distanceToPoint(line.closestPointToPoint(p, true, new V())) < 1.36,
              )
            ? 'Structure nearby'
            : rocks.some(
                  (a) =>
                    a.w > 0.72 &&
                    a.y + a.h > p.y + 0.82 &&
                    Math.hypot(
                      (p.x - a.x) / (a.w + (big ? 4 : small ? 0.9 : 1.9)),
                      (p.z - a.z) / (a.d + (big ? 4 : small ? 0.8 : 1.9)),
                    ) < 1,
                )
              ? 'Find open sand'
              : [
                    [2, 2],
                    [2, -2],
                    [-2, 2],
                    [-2, -2],
                  ].some(
                    ([x, z]) =>
                      Math.abs(
                        floor(
                          p.x + x * (big ? 2 : small ? 0.55 : 1),
                          p.z + z * (big ? 2 : small ? 0.55 : 1),
                        ) - p.y,
                      ) > 1.66,
                  )
                ? 'Too steep'
                : ''
    this.ghost.position.copy(p)
    this.ghost.traverse((o) => {
      if (o instanceof T.Mesh) o.material.uniforms.tint.value.set(this.issue ? '#ff3d42' : '#4cfff1')
    })
  }
  action() {
    if (this.building) {
      if (this.issue) return this.issue
      const candidate = { kind: this.building, x: this.spot.x, y: this.spot.y, z: this.spot.z }
      const joins =
        habitable(candidate) && this.r.structures.some((a) => clearLink(a, candidate, this.r.structures))
      return 'Place ' + recipes[this.building].name + (joins ? ' + corridor' : '')
    }
    if (this.r.stage < 4 && this.pos.distanceTo(this.signals[this.r.stage]) < 6)
      return this.r.stage === 3 ? 'Transmit rescue call' : 'Access signal'
    if (this.pos.distanceTo(podPoint) < 6.6 && this.pos.y > -7)
      return daylight.value < 0.55 ? 'Rest until morning' : 'Rest at pod'
    const lock = this.near('locker', 3.5),
      lab = this.near('lab', 4.3)
    if (
      lock &&
      (!lab ||
        this.pos.distanceTo(new V(lock.x, lock.y + 1, lock.z)) <
          this.pos.distanceTo(new V(lab.x, lab.y + 1, lab.z)))
    )
      return 'Cargo locker'
    if (lab) return 'Harvest lab'
    const preference =
      this.r.track === 'bell' && this.r.bell === 2 && !has(this.r, 'suit')
        ? missing(this.r, 'suit')
        : this.r.track === 'story' && this.r.stage === 1 && !has(this.r, 'sub')
          ? missing(this.r, 'sub')
          : this.r.track
    const n = this.points
      .filter((o) => o.p.distanceToSquared(this.pos) < 29 && this.available(o))
      .sort(
        (a, b) =>
          Number(b.kind === preference) - Number(a.kind === preference) ||
          a.p.distanceToSquared(this.pos) - b.p.distanceToSquared(this.pos),
      )
      .find((o) => visible(this.pos, o.p.clone().add(new V(0, 0.42, 0))))
    if (n) {
      this.tracked = n
      return 'Gather ' + materials[n.kind]
    }
    if (this.r.parked && this.ship.position.distanceTo(this.pos) < 5) return 'Board Petrel'
    return ''
  }
  use(): string {
    const r = this.r,
      act = this.action()
    if (this.building) {
      const kind = this.building
      if (this.issue) return this.issue
      if (!make(r, kind)) return 'More supplies needed'
      const a = { kind, x: this.spot.x, y: this.spot.y, z: this.spot.z }
      this.addModule(a)
      r.structures.push(a)
      this.grid.rebuild()
      this.cancel()
      return recipes[kind].name + ' deployed'
    }
    if (act === 'Access signal' || act === 'Transmit rescue call') {
      if (r.stage === 2 && !has(r, 'beacon')) return 'Craft the amplifier in Gear'
      const entry = records[r.stage++]
      r.track = 'story'
      r.bag.alloy += 3
      r.bag.quartz += 2
      r.bag.frond += 2
      if (r.stage === 2) r.bag.ember++
      note(392, 392, 1.5)
      note(587, 587, 1.4, 0.08, 0.2)
      note(784, 784, 1.3, 0.07, 0.4)
      return entry[0]
    }
    if (act === 'Rest at pod' || act === 'Rest until morning') {
      if (act === 'Rest until morning') r.age = Math.ceil(r.age / 720) * 720
      r.health = r.food = r.water = 100
      return 'Pod supplies replenished'
    }
    if (act === 'Harvest lab') {
      if (!this.powered(this.near('lab')!)) return 'Build a generator within 20 m'
      r.food = r.water = 100
      return 'Food and water replenished'
    }
    if (act === 'Cargo locker') return act
    if (act === 'Board Petrel') return this.vehicle()
    if (act && this.tracked) {
      const n = this.tracked
      r.harvest[n.id] = r.age + 90
      const amount = n.kind === 'alloy' || n.kind === 'quartz' || n.kind === 'frond' ? 2 : 1
      r.bag[n.kind] += amount
      return '+' + amount + ' ' + materials[n.kind] + '  ·  ' + r.bag[n.kind] + ' carried'
    }
    return 'Move within 5 m · Track materials in Gear'
  }
  vehicle() {
    const r = this.r
    if (r.flagship) {
      this.shelf.park()
      return 'Albatross anchored'
    }
    if (!has(r, 'sub')) return 'Petrel plans missing'
    if (r.aboard) {
      const p = this.pos.clone()
      resolve(p, 1.35)
      r.parked = p.toArray()
      this.pos.x += 2.8
      resolve(this.pos)
      r.aboard = false
      return 'Petrel parked'
    }
    r.parked = null
    r.docked = -1
    r.aboard = true
    resolve(this.pos, 1.4)
    return 'Petrel online'
  }
  repel() {
    if (this.jaw.distanceTo(this.pos) < 32) {
      this.fear = 7
      note(111, 47, 1.55, 0.26)
    }
  }
  // Render scenery without running campaign simulation, rewards or predator AI.
  visitWithPip(t: number) {
    this.beast.visible = this.ship.visible = false
    for (const marker of this.lobes) marker.visible = false
    this.shelf.update(t, 0, true)
    this.bays.update(t)
    this.deep.update(t, 0, false, true)
    this.reach.update(t, 0, false, true)
  }
  update(t: number, dt: number, yaw: number, survival: boolean) {
    const r = this.r,
      cam = this.pos
    const beforeAge = r.age
    r.age += dt
    if (r.symbiosis && r.aboard && Math.floor(beforeAge) < Math.floor(r.age)) {
      const key = r.flagship ? 'hull' : 'skiff'
      r[key] = Math.min(100, r[key] + 2)
    }
    this.shelf.update(t, dt)
    this.bays.update(t)
    r.maxDepth = Math.max(r.maxDepth, -cam.y)
    daylight.value = clamp(0.55 + 0.68 * cos((r.age * tau) / 720), 0.095, 1)
    this.buoy.position.y = 0.104 * sin(t * 0.77)
    this.ship.visible = !!r.parked
    if (r.parked) this.ship.position.fromArray(r.parked)
    this.lobes.forEach((m, i) => {
      m.visible = i === r.stage && m.position.distanceTo(cam) < 48
      m.children[0].rotation.set(t, 0.8 * t, 0)
    })
    for (const n of this.points) {
      const close = cam.distanceToSquared(n.p) < 22 ** 2 && this.available(n)
      if (close && n.p.z < -92 && Math.abs(heightAt(n.p.x, n.p.z) - n.p.y) > 0.4)
        n.p.y = heightAt(n.p.x, n.p.z) + 0.11
      if (close && !n.obj) {
        n.obj = this.models.get(n.kind)!.clone()
        n.obj.position.copy(n.p)
        n.obj.rotation.y = n.id
        this.scene.add(n.obj)
      }
      if (n.obj && !close) {
        this.scene.remove(n.obj)
        n.obj = undefined
      }
    }
    if (this.building) this.preview(yaw)
    this.risk = this.deep.update(t, dt, survival)
    this.risk = this.reach.update(t, dt, survival) || this.risk
    if (this.reach.flash) this.hit = Math.max(this.hit, this.reach.flash)
    if (this.deep.struck) this.hit = 1
    this.hit = Math.max(0, this.hit - dt * 2)
    this.hurt -= dt
    this.call -= dt
    this.fear -= dt
    const g = this.beast,
      p = g.position
    const home = new V(10, -139, -301),
      a = r.age * 0.16
    const alert =
      survival &&
      cam.distanceTo(home) < 47 &&
      this.fear <= 0 &&
      p.distanceTo(cam) < (torch.value || r.aboard ? 38 : 24)
    const goal = alert ? cam.clone() : home.clone().add(new V(21 * sin(a), 4 * cos(a * 1.7), 15 * cos(a)))
    if (this.fear > 0) goal.subVectors(p, cam).normalize().multiplyScalar(25).add(p)
    const dir = goal.sub(p).normalize()
    this.heading.lerp(dir, 1 - Math.exp(-dt * (alert ? 2.5 : 1.1))).normalize()
    p.addScaledVector(this.heading, dt * (alert ? 8.2 : this.fear > 0 ? 7 : 4))
    p.y = Math.max(p.y, floor(p.x, p.z) + 4)
    this.jaw.copy(p).addScaledVector(this.heading, 8.4)
    g.visible = cam.distanceTo(p) < 50
    if (g.visible) {
      const h = this.heading
      g.rotation.set(0.09 * sin(t), -Math.atan2(h.z, h.x), Math.asin(clamp(h.y, -1, 1)), 'YZX')
      g.userData.aggression = alert ? 1 : 0
      animateLeviathan(g, t)
      if (alert) {
        this.risk = 'Crown siren · Scan to repel'
        if (this.call <= 0) {
          note(92, 36, 2, 0.44)
          this.call = 4
        }
        if (dt > 0 && this.jaw.distanceTo(cam) < 4.6 && this.hurt <= 0) {
          hitVehicle(r, (r.aboard ? 28 : 38) * (has(r, 'shield') ? 0.5 : 1))
          this.hit = 1
          this.hurt = 5
          this.fear = 5
        }
      }
    }
  }
}
