import { hitVehicle } from './yard.ts'
import * as T from 'three'
import { V, sin, cos, tau, clamp, dress, surface, torch } from './ocean.ts'
import { Batch, floor, rocks } from './world.ts'
import { targets } from './life.ts'
import { phantom, animatePhantom } from './phantom.ts'
import { note } from './audio.ts'
import { has, type Run } from './progression.ts'

export const receivers = [new V(0, -237, -416), new V(25, -347, -515), new V(-12, -447, -605)]
export const calls = ['Tune the forest receiver', 'Align the rift receiver', 'Answer the abyss']
export const logs = [
  [
    'Ghost Forest',
    'The trees are singing in time with a faint pulse below the red shelf. The other receiver is 110 meters deeper.',
  ],
  [
    'Ember Rift',
    'The pattern changed the moment we listened. It is a migration call. A third receiver sits at the very bottom.',
  ],
  [
    'The return call',
    'A school of young squid surfaced around the receiver. We sent their song back up the rift. Your scanner now broadcasts it for longer, keeping deep predators away.',
  ],
]
// Broken hydrothermal chimneys and the submerged arc of the listening array.
function landmark(i: number, b: Batch, glow: Batch) {
  if (i === 1) {
    const basalt = new T.Color(0x523346),
      lava = new T.Color(0xff6822),
      gold = new T.Color(0xffca4a)
    for (const side of [-1, 1])
      for (let k = 0; k < 8; k++) {
        const x = side * (4.7 + 2.5 * sin(k * 0.89) ** 2 + 0.25 * k),
          z = 1 - k * 1.55
        const h = 6 + 3.7 * sin(1.82 * k + side) + k * 0.68,
          r = 1.1 + 0.37 * cos(k)
        const rad = (u: number, v: number) =>
          r * (1 - 0.68 * v + 0.08 * cos(5 * u * tau + v) + 0.04 * sin(v * 18 + u * tau * 3))
        const cx = (v: number) => x + 0.59 * v * sin(k + side)
        b.grid(14, 14, (u, v) =>
          b.point(
            cx(v) + rad(u, v) * cos(tau * u),
            -5 + h * v,
            z + rad(u, v) * sin(tau * u),
            basalt,
            0.54 + v + 0.27 * cos(5 * u * tau),
          ),
        )
        for (let j = 0; j < 5; j++)
          glow.grid(4, 14, (u, v) => {
            const a = tau * (j / 5 + 0.022 * sin(9 * v + j + k) + 0.009 * cos(tau * u))
            const radius = rad(a / tau, v) + 0.028 + 0.045 * sin(tau * u)
            glow.point(cx(v) + radius * cos(a), -5 + h * v, z + radius * sin(a), lava, 0.27 + v)
          })
        glow.grid(14, 3, (u, v) =>
          glow.point(
            cx(1) + rad(u, 1) * v * cos(tau * u),
            h - 5 + 0.12 * (1 - v),
            z + rad(u, 1) * v * sin(tau * u),
            gold,
            1.55 - v,
          ),
        )
        rocks.push({
          x: x + sin(k + side) * 0.3,
          y: receivers[i].y - 5 + h * 0.46,
          z: z + receivers[i].z,
          w: r * 0.84,
          d: r * 0.84,
          h: h * 0.6,
        })
      }
  }
  if (i === 2) {
    const slate = new T.Color(0x684e95),
      pearl = new T.Color(0xff77dc),
      lilac = new T.Color(0x85eaff)
    for (let k = 0; k < 3; k++) {
      const r = 5.2 + k * 2.6,
        z = -2.3 - k * 3.3
      for (let j = 0; j < 24; j++) {
        const start = (tau * j) / 24
        for (let l = 0; l < 4; l++) {
          const m = l ? glow : b,
            w = l === 0 ? 0.38 : l === 3 ? 0.055 : 0.033
          m.grid(8, 6, (u, v) => {
            const angle = start + (tau * (v * 0.94 + 0.03)) / 24
            const radius = r + w * cos(tau * u) + (l === 1 ? -0.51 : l === 2 ? 0.51 : 0)
            m.point(
              radius * cos(angle),
              radius * sin(angle) - 0.65,
              z + w * sin(tau * u) + (l === 3 ? 0.38 : 0),
              l ? (j % 3 ? pearl : lilac) : slate,
              0.89 + 0.25 * sin(tau * u),
            )
          })
        }
        const a = start + tau / 48
        rocks.push({
          x: receivers[i].x + r * cos(a),
          y: receivers[i].y + r * sin(a) - 0.65,
          z: receivers[i].z + z,
          w: r * 0.14,
          h: r * 0.14,
          d: 0.42,
        })
      }
    }
  }
}
// One shared mesh for the hatchlings that gather when the last receiver wakes.
function brood() {
  const b = new Batch(),
    pink = new T.Color(0xff638e),
    ice = new T.Color(0x80ffff),
    plum = new T.Color(0x5c2674)
  b.grid(12, 12, (u, v) => {
    const r = 0.16 * Math.pow(Math.max(0, sin(v * Math.PI)), 0.62)
    b.point(0.83 * v - 0.22, cos(tau * u) * r, sin(tau * u) * r, pink, 0.51 + v * 0.56)
  })
  for (const s of [-1, 1]) {
    b.grid(8, 6, (u, v) =>
      b.point(
        0.1 + 0.45 * v,
        0.018 * cos(tau * u),
        s * (0.045 + 0.245 * sin(v * Math.PI) * (0.55 + 0.45 * sin(tau * u))),
        pink,
        0.7,
      ),
    )
    for (const [r, c] of [
      [0.057, ice],
      [0.038, plum],
    ] as const)
      b.grid(8, 6, (u, v) =>
        b.point(
          -0.035 + r * cos(tau * u) * sin(v * Math.PI),
          r * sin(tau * u) * sin(v * Math.PI),
          s * (0.137 + r * cos(v * Math.PI) + (c === plum ? 0.034 : 0)),
          c,
        ),
      )
  }
  for (let j = 0; j < 6; j++)
    b.grid(4, 7, (u, v) => {
      const a = (j * tau) / 6,
        r = 0.067 + 0.046 * sin(5 * v + j)
      b.point(
        -0.115 - v * (j === 1 ? 0.68 : 0.37),
        r * cos(a) + 0.013 * cos(tau * u),
        r * sin(a) + 0.013 * sin(tau * u),
        j % 2 ? ice : pink,
        1 - 0.74 * v,
      )
    })
  const model = b.mesh('GLOW')
  const school = new T.InstancedMesh(model.geometry, model.material, 17)
  school.frustumCulled = false
  school.visible = false
  return school
}

function receiver(i: number) {
  const b = new Batch(),
    glow = new Batch()
  const color = new T.Color([0x49faff, 0xffb257, 0xff68ad][i]),
    dark = new T.Color(0x283545),
    shell = new T.Color(0xb5d1ce)
  function ring(y: number, r: number, h: number, c: T.Color, lit = false) {
    const m = lit ? glow : b
    m.grid(32, 7, (u, v) => {
      const rad = r + h * cos(v * tau)
      m.point(rad * cos(u * tau), y + h * sin(v * tau), rad * sin(u * tau), c, 0.75 + 0.22 * cos(v * tau))
    })
  }
  for (let j = 0; j < 6; j++) {
    const a = (j * tau) / 6
    for (let k = 0; k < 2; k++) {
      const m = k ? glow : b
      m.grid(8, 10, (u, v) => {
        const r = 1.75 + 1.18 * cos(v * 4) + (k ? -0.18 : 0),
          width = k ? 0.047 : 0.19
        m.point(
          (r + width * cos(tau * u)) * cos(a) - width * sin(tau * u) * sin(a),
          -4.26 + v * (6.1 + 0.61 * cos(3 * a)),
          (r + width * cos(tau * u)) * sin(a) + width * sin(tau * u) * cos(a),
          k ? color : dark,
          0.65 + 0.32 * v,
        )
      })
    }
  }
  ring(-3.7, 2.97, 0.39, dark)
  ring(-3.34, 2.95, 0.072, color, true)
  ring(-2.98, 2.86, 0.16, shell)
  ring(-1.34, 1.4, 0.27, dark)
  ring(-1.14, 1.35, 0.055, color, true)
  ring(0.76, 0.6, 0.14, shell)
  ring(0.91, 0.59, 0.038, color, true)
  const g = new T.Group()
  landmark(i, b, glow)
  g.add(b.mesh('ANIMAL'), glow.mesh('GLOW'))
  const orb = new T.Group()
  const metal = surface('GLOW', false, color)
  for (let j = 0; j < 3; j++) {
    const arc = new T.Mesh(new T.TorusGeometry(0.42 + 0.15 * j, 0.024, 6, 48, tau * 0.87), metal)
    arc.rotation.set(0.49 * j, 0.2 * j, 2.04 * j)
    orb.add(arc)
  }
  orb.add(new T.Mesh(new T.IcosahedronGeometry(0.205, 2), metal))
  g.add(orb)
  g.position.copy(receivers[i])
  return g
}

class Hunter {
  mesh: T.Group
  eye = new V()
  heading = new V(1, 0, 0)
  fear = 0
  chase = 0
  constructor(
    public home: T.Vector3,
    public squid: boolean,
    scene: T.Scene,
  ) {
    this.mesh = phantom(squid)
    dress(this.mesh, true)
    this.mesh.position.copy(home).x -= squid ? 12 : 6
    this.eye.copy(this.mesh.position)
    targets.push({ id: squid ? 'squid' : 'eel', point: this.eye, r: squid ? 3.85 : 1.53 })
    scene.add(this.mesh)
  }
}
export class DeepSea {
  young = brood()
  points = receivers
  stations = receivers.map((_, i) => receiver(i))
  hunters: Hunter[]
  cooldown = 0
  struck = false
  constructor(
    public scene: T.Scene,
    public r: Run,
    public pos: T.Vector3,
  ) {
    this.stations.forEach((g) => {
      scene.add(g)
      rocks.push({ x: g.position.x, y: g.position.y - 1.9, z: g.position.z, w: 1.55, d: 1.55, h: 2.75 })
    })
    this.stations[2].add(this.young)
    this.hunters = [
      new Hunter(new V(0, -233, -417), false, scene),
      new Hunter(new V(25, -342, -517), false, scene),
      new Hunter(new V(-12, -441, -607), true, scene),
    ]
  }
  action() {
    const i = this.r.array
    return i < 3 && this.points[i].distanceTo(this.pos) < 6.6 ? calls[i] : ''
  }
  tune() {
    const r = this.r
    if (!this.action()) return false
    r.array++
    r.track = r.array === 3 ? 'watch' : 'array'
    r.bag.ember += 2
    r.health = Math.min(r.health + 30, 100)
    this.repel()
    for (let k = 0; k < 4; k++) note(165 * 2 ** (k * 0.4), 165 * 2 ** (k * 0.4), 1.9, 0.095, k * 0.17)
    return true
  }
  repel() {
    let success = false
    for (const a of this.hunters)
      if (a.mesh.position.distanceTo(this.pos) < 47) {
        a.fear = this.r.array === 3 ? 15 : 7
        a.chase = 0
        success = true
      }
    return success
  }
  update(t: number, dt: number, survival: boolean, pip = false) {
    if (!pip) this.struck = false
    this.cooldown -= dt
    this.stations.forEach((g, i) => {
      g.visible = this.pos.distanceTo(g.position) < 48
      if (!g.visible) return
      const orb = g.children[2]
      orb.rotation.set(t * 0.4, t * 0.55, -t * 0.19)
      orb.scale.setScalar(this.r.array === i ? 1.08 + 0.09 * sin(t * 3) : 0.48)
    })
    this.young.visible = (pip || this.r.array === 3) && this.stations[2].visible
    if (this.young.visible) {
      const o = new T.Object3D()
      for (let j = 0; j < this.young.count; j++) {
        const a = t * (0.51 + 0.08 * cos(j)) + j * 2.4 + 0.044 * sin(4 * t + j),
          r = 2.5 + 0.85 * cos(j * 4)
        o.position.set(r * sin(a), 1.2 + 1.72 * sin(j * 2) + 0.59 * sin(t + j), r * cos(a))
        o.rotation.set(0.17 * sin(t + j), a, 0.34 * cos(t + j), 'YXZ')
        const scale = 0.72 + 0.26 * cos(j)
        o.scale.set(scale, scale * (1 + 0.14 * sin(4 * t + j)), scale)
        o.updateMatrix()
        this.young.setMatrixAt(j, o.matrix)
      }
      this.young.instanceMatrix.needsUpdate = true
    }
    if (pip) {
      for (const a of this.hunters) a.mesh.visible = false
      return ''
    }
    let warning = ''
    for (const a of this.hunters) {
      a.fear -= dt
      const g = a.mesh,
        p = g.position,
        big = a.squid,
        range = this.pos.distanceTo(a.home)
      g.visible = range < 62
      if (!g.visible) {
        a.chase = 0
        continue
      }
      const distance = p.distanceTo(this.pos)
      const active =
        survival && range < 43 && a.fear <= 0 && distance < (this.r.aboard || torch.value ? 37 : 24)
      if (active && a.chase === 0 && dt > 0) note(big ? 78 : 139, 36, 1.4, 0.22)
      a.chase = active ? a.chase + dt : 0
      const time = this.r.age * (big ? 0.158 : 0.29)
      const goal = a.home
        .clone()
        .add(new V((big ? 16 : 10) * sin(time), cos(time * 1.3) * 2.3, 8 * cos(time)))
      if (a.chase > 1.55) goal.copy(this.pos)
      if (a.fear > 0) goal.subVectors(p, this.pos).normalize().multiplyScalar(14).add(p)
      a.heading.lerp(goal.sub(p).normalize(), 1 - Math.exp(-dt * (active ? 3.4 : 1.52))).normalize()
      p.addScaledVector(a.heading, dt * (a.chase > 1.55 ? (big ? 9 : 7) : a.fear > 0 ? 4 : 3.2))
      p.y = Math.max(p.y, floor(p.x, p.z) + (big ? 4.5 : 1.6))
      const h = a.heading
      g.rotation.set(0.065 * sin(t), -Math.atan2(h.z, h.x), Math.asin(clamp(h.y, -1, 1)), 'YZX')
      a.eye.copy(p).addScaledVector(h, big ? 8 : 2.7)
      animatePhantom(g, t, active)
      if (active) {
        warning = (big ? 'Blood squid' : 'Gilt ribbon eel') + ' · Scan to repel'
        if (
          dt > 0 &&
          a.chase > 1.65 &&
          this.cooldown <= 0 &&
          (a.eye.distanceTo(this.pos) < (big ? 5 : 2.45) || distance < (big ? 7 : 2.5))
        ) {
          hitVehicle(this.r, (big ? 48 : 24) * (has(this.r, 'shield') ? 0.5 : 1) * (this.r.aboard ? 0.68 : 1))
          this.cooldown = 5
          this.struck = true
          a.fear = 6
          note(102, 25, 0.58, 0.32)
        }
      }
    }
    return warning
  }
}
