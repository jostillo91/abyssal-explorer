import * as T from 'three'
import { albatross } from './albatross.ts'
import { caldera, lightStation } from './caldera.ts'
import { Batch, floor, boxes, resolve, rocks } from './world.ts'
import { V, dress, cos, sin, tau, surface, clamp } from './ocean.ts'
import { hatchPoints, landing, vessel, step, shipStart } from './voyage.ts'
import type { Run } from './progression.ts'
import { note } from './audio.ts'

const pipShip = new V().fromArray(shipStart)
const locations = [
  [151, -149],
  [162, -152],
  [182, -145],
  [192, -154],
  [173, -131],
  [144, -161],
  [161, -189],
  [180, -191],
  [200, -135],
  [199, -161],
]
const UP = new V(0, 1, 0)

function geode() {
  const rock = new Batch(),
    crystal = new Batch()
  const slate = new T.Color(0x495573),
    edge = new T.Color(0xa092ff),
    core = new T.Color(0x38efff),
    silver = new T.Color(0xe4ebff)
  for (let k = 0; k < 13; k++) {
    const theta = k * 2.4,
      d = k === 0 ? 0 : 1.24 * Math.sqrt(k / 12),
      x = d * cos(theta),
      z = d * sin(theta)
    const h = 1.53 - 0.7 * d + 0.28 * sin(k * 8)
    rock.grid(10, 6, (u, v) => {
      const a = u * tau,
        r = (0.79 + 0.11 * cos(3 * a + v * 5)) * sin(v * 2.7)
      rock.point(x + r * cos(a), -0.19 + h * cos(v * 2.7), z + r * sin(a), slate, 0.65 + 0.23 * sin(5 * a))
    })
    crystal.grid(6, 6, (u, v, j, l) => {
      const f = [0, 0.09, 0.78, 0.83, 0.85, 0.88, 1][l],
        r = (0.235 + 0.07 * sin(3 * k)) * (l === 6 ? 0.016 : l === 0 ? 0.37 : 1),
        a = u * tau + theta
      crystal.point(
        x + 0.48 * f * cos(theta) + r * cos(a),
        h * 0.43 + f * (2.58 - d * 1.15 + 0.42 * cos(k * 5)),
        z + 0.48 * f * sin(theta) + r * sin(a),
        l === 4 || l === 6 ? silver : k % 3 ? core : edge,
        (0.3 + 0.45 * f + 0.36 * cos(a)) ** 2,
      )
    })
  }
  const m = new T.Group()
  m.add(rock.mesh('STONE'), crystal.mesh('GLOW'))
  return m
}
// Small schools of luminous petal-shaped filter feeders return after the transmission.
function swarm() {
  const b = new Batch(),
    leaf = new T.Color(0xff639a),
    gold = new T.Color(0xffd968),
    mint = new T.Color(0x75ffe2)
  b.grid(8, 7, (u, v) => {
    const r = 0.072 * sin(v * Math.PI)
    b.point(0.6 * v - 0.27, r * cos(u * tau), r * sin(u * tau), gold)
  })
  for (const s of [-1, 1])
    for (let k = 0; k < 2; k++)
      b.grid(6, 8, (u, v) => {
        const wave = sin(v * Math.PI)
        b.point(
          (k ? 0.04 : -0.16) + 0.119 * cos(u * tau) * wave - 0.15 * v,
          0.17 * v + 0.023 * sin(u * tau) * wave,
          s * v * (k ? 0.43 : 0.32),
          v > 0.8 ? gold : k ? leaf : mint,
          0.31 + 0.84 * v,
        )
      })
  const model = b.mesh('GLOW')
  const m = new T.InstancedMesh(model.geometry, model.material, 78)
  m.frustumCulled = false
  return m
}
export class Shelf {
  bloom?: T.InstancedMesh
  particle = new T.Object3D()
  base?: T.Group
  boat?: T.Group
  applied = -1
  seams = locations.map(([x, z], id) => ({ p: new V(x, floor(x, z) + 1.3, z), id }))
  ore: T.Group[] = []
  sparks?: T.InstancedMesh
  burst = -1
  probe = new V()
  constructor(
    public scene: T.Scene,
    public r: Run,
    public pos: T.Vector3,
  ) {
    for (const [x, z, w, h, d] of [
      [170, -178, 18.6, 17, 18.6],
      [151, -178, 12.8, 11, 12.8],
      [189, -178, 12.8, 11, 12.8],
      [170, -178, 39, 3.6, 3.6],
    ]) {
      boxes.push(
        new T.Box3().setFromCenterAndSize(
          new V(x, h === 3.6 ? -48 : -54 + h / 2, z),
          new V(w + 0.7, h + 0.7, d + 0.7),
        ),
      )
    }
    for (const { p } of this.seams) rocks.push({ x: p.x, y: p.y - 1.22, z: p.z, w: 1.63, h: 1.3, d: 1.63 })
  }
  available(i: number) {
    return (this.r.seams[i]?.returnAt || 0) <= this.r.age
  }
  nearest() {
    let best = Infinity,
      pick
    for (const n of this.seams) {
      const d = n.p.distanceToSquared(this.pos)
      if (d < best && this.available(n.id)) {
        best = d
        pick = n
      }
    }
    return pick
  }
  pin(): [string, T.Vector3] {
    const r = this.r,
      i = step(r)
    if (r.track === 'albatross')
      return [r.flagship ? 'Albatross helm' : 'Board Albatross', r.flagship ? this.pos : landing(r)]
    if (r.track === 'ore' || (i === 0 && r.iridium < 2)) {
      const ore = this.nearest()
      if (ore) return ['Mine iridium', ore.p]
      return ['Seams recharging', this.seams[0].p]
    }
    return i === 0
      ? ['Turbine hall', hatchPoints[0]]
      : i === 1
        ? ['Seed nursery', hatchPoints[1]]
        : i === 2
          ? ['Grow a sunbell', hatchPoints[1]]
          : [i === 3 ? 'Wake the archive' : 'Caldera Station', hatchPoints[2]]
  }
  range() {
    return this.r.flagship ? 19 : this.r.aboard ? 8 : 5.8
  }
  action() {
    if (this.pos.x < 116) return ''
    const n = this.nearest()
    if (!n || n.p.distanceTo(this.pos) > this.range()) return ''
    const hits = this.r.seams[n.id]?.hits || 0
    return this.r.cutter ? 'Extract iridium' : 'Mine iridium · ' + hits + '/3'
  }
  strike() {
    if (!this.action()) return ''
    const r = this.r,
      { p, id } = this.nearest()!
    const state = (r.seams[id] ??= { hits: 0, returnAt: 0 })
    state.hits += r.cutter ? 3 : 1
    this.burst = 0
    this.probe.copy(p)
    note(208, 46, 0.34, 0.21)
    note(760, 250, 0.18, 0.07, 0.09)
    if (state.hits < 3) return 'Ore fractured · ' + state.hits + '/3'
    state.returnAt = r.age + 105
    state.hits = 0
    r.iridium += 2
    r.bag.quartz++
    r.bag.alloy++
    if (!r.caldera && r.track === 'ore') r.track = 'caldera'
    note(520, 1040, 0.58, 0.13, 0.15)
    return '+2 iridium · +1 quartz · +1 alloy'
  }
  boardable() {
    if (this.r.aboard) return false
    const p = this.local()
    p.x = Math.abs(p.x)
    return p.distanceTo(new V(3.5, 0, 4)) < 6.8
  }
  local() {
    return this.pos.clone().sub(vessel(this.r)).applyAxisAngle(UP, -this.r.course)
  }
  keepOutside(pip = false) {
    const p = pip ? this.pos.clone().sub(pipShip) : this.local()
    if (Math.abs(p.z) > 15 || Math.abs(p.x) > 5 || Math.abs(p.y) > 5) return
    const z = clamp(p.z, -10, 10)
    p.z -= z
    const d = p.length()
    if (d >= 4.05) return
    if (d < 0.01) p.set(1, 0, 0)
    p.setLength(4.05)
    p.z += z
    if (pip) this.pos.copy(p).add(pipShip)
    else this.pos.copy(p.applyAxisAngle(UP, this.r.course)).add(vessel(this.r))
  }
  board() {
    if (!this.boardable()) return false
    this.r.berth = -1
    this.r.aboard = this.r.flagship = true
    this.pos.fromArray(this.r.carrier)
    return true
  }
  park() {
    const r = this.r
    if (!r.flagship) return
    r.carrier = this.pos.toArray()
    r.flagship = r.aboard = false
    for (const side of [1, -1]) {
      this.pos.copy(new V(side * 5.7, 0, 4).applyAxisAngle(UP, r.course)).add(vessel(r))
      resolve(this.pos)
      if (this.boardable() && Math.abs(this.local().x) > 4) return
    }
    this.pos.copy(landing(r))
    resolve(this.pos)
  }
  // Use a chain of clearance probes to give the long hull room to turn.
  drive(yaw: number) {
    const p = this.pos,
      r = this.r
    // Keep both ends inside the eastern shelf at its north and south edges.
    if (p.x > 110) p.z = clamp(p.z, -227, -113)
    const q = this.probeHull,
      delta = this.delta
    for (const off of [0, -5.5, 5.5, -10, 10]) {
      q.set(-sin(yaw) * off, 0, -cos(yaw) * off).add(p)
      delta.copy(q)
      resolve(q, 3.45)
      p.add(q.sub(delta))
    }
    p.y = clamp(p.y, floor(p.x, p.z) + 3.75, -3.55)
    r.carrier[0] = p.x
    r.carrier[1] = p.y
    r.carrier[2] = p.z
    r.course = yaw
  }
  probeHull = new V()
  delta = new V()
  update(t: number, dt: number, pip = false) {
    const r = this.r,
      pos = this.pos
    const hull = pip ? pipShip : vessel(r)
    if (!this.boat && pos.distanceToSquared(hull) < 65 ** 2) {
      this.boat = albatross()
      dress(this.boat, true)
      this.scene.add(this.boat)
    }
    if (this.boat) {
      this.boat.position.copy(hull)
      this.boat.rotation.y = pip ? 0 : r.course
      this.boat.visible = (pip || !r.flagship) && pos.distanceToSquared(this.boat.position) < 60 ** 2
    }
    const near = pos.x > 98 && pos.z < -84 && pos.z > -251
    if (near && !this.base) {
      this.base = caldera()
      dress(this.base, true)
      this.base.position.set(170, -54, -178)
      this.scene.add(this.base)
      const sample = geode()
      for (const { p } of this.seams) {
        const g = sample.clone()
        g.position.copy(p)
        g.position.y -= 1.3
        this.ore.push(g)
        this.scene.add(g)
      }
      this.sparks = new T.InstancedMesh(
        new T.OctahedronGeometry(0.105),
        surface('GLOW', false, new T.Color(0x76faff)),
        28,
      )
      this.sparks.frustumCulled = false
      this.scene.add(this.sparks)
    }
    if (!this.base) return
    if ((pip || r.caldera === 3) && near) {
      if (!this.bloom) {
        this.bloom = swarm()
        this.scene.add(this.bloom)
      }
      this.bloom.visible = true
      const o = this.particle
      for (let i = 0; i < this.bloom.count; i++) {
        const a = t * 0.33 + 2.4 * i,
          size = 0.63 + 0.35 * sin(i * 11)
        o.position.set(
          170 + sin(a) * (7 + 3 * sin(i)),
          -46 + 2.9 * cos(1.4 * a + i) + 0.25 * sin(t * 3 + i),
          (i % 2 ? -192 : -163) + 4 * cos(a),
        )
        o.rotation.set(0.6 * sin(t * 5 + i), a, 0.21 * cos(a), 'YXZ')
        o.scale.set(size, size, (0.78 + 0.27 * cos(5 * t + i)) * size)
        o.updateMatrix()
        this.bloom.setMatrixAt(i, o.matrix)
      }
      this.bloom.instanceMatrix.needsUpdate = true
    } else if (this.bloom) this.bloom.visible = false
    this.base.visible = near && pos.distanceToSquared(this.base.position) < 75 ** 2
    if (this.applied !== r.caldera) {
      lightStation(this.base, r.caldera)
      this.applied = r.caldera
    }
    for (const [i, g] of this.ore.entries()) {
      g.visible = near && pos.distanceToSquared(g.position) < 43 ** 2
      if (!g.visible) continue
      const crystal = g.children[1]
      crystal.visible = pip || this.available(i)
      crystal.scale.y = (1 - 0.2 * (r.seams[i]?.hits || 0)) * (1 + 0.025 * sin(t * 3 + i))
    }
    const particles = this.sparks!
    particles.visible = !pip && this.burst >= 0 && near
    if (particles.visible) {
      const m = new T.Matrix4()
      const s = this.burst
      for (let j = 0; j < particles.count; j++) {
        const a = (tau * j) / particles.count,
          d = (0.4 + 3 * s) * (0.68 + 0.32 * sin(5 * j))
        m.makeScale(1 - s, 1 - s, 1 - s).setPosition(
          this.probe.x + cos(a) * d,
          this.probe.y + s * (3 + 2 * cos(j)) - 2 * s * s,
          this.probe.z + sin(a) * d,
        )
        particles.setMatrixAt(j, m)
      }
      particles.instanceMatrix.needsUpdate = true
      this.burst += dt * 1.54
      if (this.burst > 1) this.burst = -1
    }
  }
}
