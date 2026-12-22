import * as T from 'three'
import { V, sin, cos, clamp, torch } from './ocean.ts'
import { nocturne, resonator } from './nocturne.ts'
import { oracle } from './oracle.ts'
import { Batch, floor, boxes } from './world.ts'
import { targets } from './life.ts'
import { el } from './ui.ts'
import { note, chorus } from './audio.ts'
import { hitVehicle } from './yard.ts'
import type { Run } from './progression.ts'

export const cradle = new V(-81, -700, -854)
export const verses = ['First light', 'The crossing', 'Homecoming']
export const replies = [
  'The first pearl holds a trace of the same call that woke Caldera. Something very large is answering.',
  'The pulses mark the safe passage through the nursery. The Oracle is guarding the eggs below the shelf.',
  'The last note settles over the eggs. The young emerge and the Oracle returns to its patrol. Both submersibles now absorb 45% of incoming damage.',
]
const tones = ['Low', 'Mid', 'High'],
  frequencies = [220, 330, 440]
const patterns = [
  [0, 2, 1],
  [1, 0, 2, 1],
  [2, 1, 0, 1, 2],
]
export function sound(i: number, delay = 0) {
  const f = frequencies[i]
  note(f, f * 0.998, 1.15, 0.15, delay)
  note(f * 1.5, f * 1.49, 1.62, 0.04, delay + 0.04)
}
const home = new V(0, -578, -827)
// The last call awakens the nursery. Tiny juvenile rays trail a pair of
// luminous streamers behind their wings, all drawn in one instanced pass.
function nursery() {
  const b = new Batch(),
    ice = new T.Color('#efffea'),
    gold = new T.Color('#ff9963'),
    violet = new T.Color('#926aff')
  b.grid(10, 9, (u, v) => {
    const h = Math.sin(v * Math.PI),
      a = 2 * Math.PI * u
    b.point(0.115 * h * cos(a), 0.076 * h * sin(a), v * 0.54 - 0.35, ice, 0.38 + 0.66 * h)
  })
  for (const side of [-1, 1]) {
    b.grid(
      6,
      6,
      (u, v) => {
        b.point(
          side * (0.07 + v * 0.57),
          0.035 * sin(u * Math.PI) + 0.17 * v * v,
          -0.29 + v * 0.39 + (0.47 - 0.41 * v) * u,
          u < 0.2 ? gold : violet,
          0.29 + 0.6 * v,
        )
      },
      false,
    )
    b.grid(4, 7, (u, v) =>
      b.point(
        0.055 * side + 0.018 * (1 - v) * sin(u * 6.28),
        0.016 * cos(u * 6.28) - 0.08 * sin(v * 5),
        0.07 + v * 0.83,
        gold,
        0.82,
      ),
    )
  }
  const m = b.mesh('GLOW')
  const school = new T.InstancedMesh(m.geometry, m.material, 48)
  school.frustumCulled = false
  return school
}
export class Reach {
  points = [new V(0, -587.54, -797), new V(-11, -587.54, -833), new V(9, -587.54, -869)]
  head = new V(-1, -577, -807)
  body = new V(-11, -577, -807)
  heading = new V(1, 0, 0)
  relic?: T.Group
  young?: T.InstancedMesh
  pulse = new T.Object3D()
  wild?: ReturnType<typeof oracle>
  flora: T.Group[] = []
  pearls: T.Group[] = []
  alarm = 0
  retreat = 0
  flash = 0
  played = 0
  nextCall = 0
  time = 0
  constructor(
    public scene: T.Scene,
    public r: Run,
    public pos: T.Vector3,
  ) {
    targets.push({ id: 'oracle', point: this.head, r: 4.2 }, { id: 'oracle', point: this.body, r: 6.2 })
    for (const p of this.points)
      boxes.push(new T.Box3().setFromCenterAndSize(p.clone().add(new V(0, -0.73, 0)), new V(2.8, 4.2, 2.8)))
  }
  setup() {
    const f = [nocturne(3), nocturne(47), nocturne(86)],
      m = resonator()
    for (const p of this.points) {
      const a = m.clone()
      a.position.set(p.x, -590, p.z)
      this.pearls.push(a)
      this.scene.add(a)
    }
    for (let i = 0; i < 19; i++)
      for (const side of [-1, 1]) {
        const a = f[(i + side + 1) % 3].clone(),
          z = -754 - i * 8.2 + side * 2
        const x = side * (12 + 6 * cos(i * 2.7) + 6) + (z > -810 ? 0 : 6 * sin(z * 0.072))
        a.position.set(x, floor(x, z) - 0.18, z)
        a.rotation.y = 3.23 * i + side
        a.scale.setScalar(0.78 + 0.39 * cos(i * 4 + side) ** 2)
        this.flora.push(a)
        this.scene.add(a)
      }
    // The ancient mother pearl sits below the western scarp, surrounded by
    // a spiral of glass flowers that act as a beacon on descent.
    this.relic = m.clone()
    this.relic.scale.setScalar(2.44)
    this.relic.position.set(-81, -706, -854)
    this.scene.add(this.relic)
    for (let i = 0; i < 7; i++) {
      const a = f[i % 3].clone(),
        angle = (i * 2 * Math.PI) / 7
      a.position.set(-81 + 11 * sin(angle), -706, -854 + 11 * cos(angle))
      a.scale.setScalar(0.72 + 0.44 * cos(angle) ** 2)
      a.rotation.y = angle
      this.scene.add(a)
      this.flora.push(a)
    }
    this.wild = oracle()
    this.scene.add(this.wild.root)
  }
  traceable() {
    return (
      this.r.songs === 3 && !this.r.symbiosis && this.pos.distanceTo(cradle) < (this.r.flagship ? 22 : 10)
    )
  }
  sample() {
    if (!this.traceable()) return false
    this.r.symbiosis = true
    this.r.track = 'yard'
    this.r.hull = this.r.skiff = 100
    chorus()
    return true
  }
  action() {
    const s = this.r.songs
    if (s >= 3 || this.points[s].distanceTo(this.pos) > (this.r.flagship ? 20 : this.r.aboard ? 10 : 6))
      return ''
    return 'Echo ' + (s + 1) + ' · ' + verses[s]
  }
  play() {
    patterns[this.r.songs]?.forEach((n, i) => sound(n, i * 0.49))
  }
  // Chorus input is only accepted while the corresponding pearl is in range.
  answer(n: number) {
    if (!this.action() || !tones[n]) return false
    const r = this.r
    if (patterns[r.songs][this.played] !== n) {
      this.played = 0
      note(150, 80, 0.48)
      return false
    }
    sound(n)
    if (++this.played === patterns[r.songs].length) {
      r.songs++
      this.played = 0
      r.bag.ember += 2
      r.bag.alloy += 2
      r.track = r.songs === 3 ? 'yard' : 'reach'
      this.retreat = 7
      this.alarm = 0
      if (r.songs === 3) chorus()
      else note(660, 990, 1.67, 0.13, 0.22)
      return true
    }
    return false
  }
  screen(missed = false) {
    const s = this.r.songs
    el('decor').innerHTML =
      '<div class="roomline"><strong>' +
      verses[s] +
      '</strong><small>Echo ' +
      (s + 1) +
      ' of 3</small></div><p>' +
      (missed ? 'The pearl went quiet. Start again.' : 'Repeat the pearl’s call from left to right.') +
      '</p><div class="melody">' +
      patterns[s]
        .map(
          (v, i) =>
            '<span class="' +
            (i < this.played ? 'lit' : i === this.played ? 'next' : '') +
            '"><i style="height:' +
            (10 + v * 13) +
            'px"></i>' +
            tones[v] +
            '</span>',
        )
        .join('') +
      '</div><div class="bearings">' +
      tones.map((v, i) => '<button data-tone="' + i + '">' + v + '</button>').join('') +
      '</div><button class="connection" data-replay="1">Listen again</button><button class="connection" data-return="1">Return to dive</button>'
  }
  repel() {
    if (!this.wild || this.body.distanceTo(this.pos) > 52) return false
    this.retreat = this.r.array === 3 ? 15 : 8
    this.alarm = 0
    note(132, 45, 2, 0.18)
    return true
  }
  update(t: number, dt: number, survival: boolean, pip = false) {
    const r = this.r,
      p = this.pos
    this.flash = Math.max(0, this.flash - 2 * dt)
    const near = p.z < -705 && p.y < -515
    if (!this.wild) {
      if (!near) return ''
      this.setup()
    }
    const animal = this.wild!
    const pearl = this.relic!
    pearl.visible = p.distanceToSquared(cradle) < 72 ** 2
    if (pearl.visible) {
      const orbit = pearl.getObjectByName('orbits')!
      orbit.rotation.set(0.25 * sin(t * 0.41), t * 0.36, 0)
      orbit.position.y = 2.46 + 0.16 * cos(t * 0.92)
    }
    for (const a of this.flora) a.visible = near && a.position.distanceToSquared(p) < 31 ** 2
    for (const [i, a] of this.pearls.entries()) {
      a.visible = near && a.position.distanceToSquared(p) < 58 ** 2
      if (!a.visible) continue
      const rings = a.getObjectByName('orbits')!
      rings.rotation.y = Math.sin(t * 0.67) * 0.43 + (i < r.songs ? t * 0.83 : 0)
      rings.position.y = 2.46 + 0.085 * sin(t * 1.5)
      rings.scale.setScalar(i === r.songs ? 1 + 0.08 * sin(t * 3) : i < r.songs ? 0.53 : 0.82)
    }
    if (near && (pip || r.songs === 3) && !this.young) {
      this.young = nursery()
      this.scene.add(this.young)
    }
    if (this.young) {
      this.young.visible = (pip || r.songs === 3) && near && p.z < -751
      if (this.young.visible) {
        const fish = this.pulse
        for (let i = 0; i < this.young.count; i++) {
          const q = this.points[i % 3],
            theta = i * 2.4 + t * (0.33 + 0.06 * sin(i)),
            rad = 4 + cos(i * 34) * 1.9
          fish.position.copy(q)
          fish.position.x += sin(theta) * rad
          fish.position.y += 1.2 + sin(t * 0.83 + i * 0.43) * 1.46
          fish.position.z += cos(theta) * rad
          fish.rotation.set(0.17 * cos(t + i), theta - Math.PI * 0.5, 0.31 * cos(t * 1.3 + i), 'YXZ')
          const s = 0.46 + 0.16 * cos(i)
          fish.scale.set(s, s * (1 + 0.93 * cos(4 * t + i)), s)
          fish.updateMatrix()
          this.young.setMatrixAt(i, fish.matrix)
        }
        this.young.instanceMatrix.needsUpdate = true
      }
    }
    if (pip) {
      animal.root.visible = false
      return ''
    }
    const dist = p.distanceTo(home),
      h = this.heading,
      b = this.body
    animal.root.visible = near && dist < 88
    if (!animal.root.visible) {
      this.alarm = 0
      return ''
    }
    this.time += dt
    this.retreat -= dt
    this.nextCall -= dt
    const a = this.time * 0.14
    const calm = !survival || r.songs === 3
    const aware =
      !calm && dist < 48 && this.retreat <= 0 && b.distanceTo(p) < (torch.value || r.aboard ? 44 : 27)
    if (aware && !this.alarm && dt) note(161, 39, 2.15, 0.34)
    this.alarm = aware ? this.alarm + dt : 0
    const charge = this.alarm > 2.65
    const goal = new V(21 * sin(a + 0.64), 3 * cos(a * 2), 26 * cos(a)).add(home)
    if (charge) goal.copy(p)
    else if (this.retreat > 0) goal.subVectors(b, p).normalize().multiplyScalar(14).add(b)
    const dir = goal.sub(b).normalize()
    // Turn away from the boundary even when the target is directly behind.
    if (h.dot(dir) < -0.92) {
      dir.x += h.z * 0.54
      dir.z -= h.x * 0.54
      dir.normalize()
    }
    h.lerp(dir, 1 - Math.exp(-dt * (charge ? 2.65 : 1.02))).normalize()
    b.addScaledVector(h, dt * (charge ? 11 : this.retreat > 0 ? 6 : 3.8))
    b.y = Math.max(floor(b.x, b.z) + 6, b.y)
    this.head.copy(b).addScaledVector(h, 10)
    animal.root.position.copy(b)
    animal.root.rotation.set(Math.asin(clamp(h.y, -1, 1)), Math.atan2(-h.x, -h.z), 0.072 * sin(t), 'YXZ')
    animal.animate(t, clamp(this.alarm / 2))
    if (near && this.nextCall <= 0 && dt && !aware) {
      note(99, 68, 4, 0.11)
      note(198, 131, 3, 0.03, 0.44)
      this.nextCall = 12
    }
    if (charge && dt > 0 && (this.head.distanceTo(p) < 5.3 || b.distanceTo(p) < 7)) {
      hitVehicle(r, (r.aboard ? 37 : 43) * (r.gear.includes('shield') ? 0.5 : 1))
      this.retreat = 6
      this.flash = 1
      this.alarm = 0
      note(87, 23, 0.74, 0.39)
      return r.aboard ? 'Impact · Check hull in Gear' : 'Oracle strike'
    }
    return aware ? (charge ? 'Oracle charging · Scan now' : 'Oracle warning · Scan to repel') : ''
  }
}
