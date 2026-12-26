import * as T from 'three'
import { Skin, eye } from './animals.ts'
import { V, pi, tau, sin, cos, clamp, dress, smooth } from './ocean.ts'
import { floor, Batch } from './world.ts'
import { beat, dolphin } from './reefArt.ts'
import { places, landings, isPlace, type Place } from './routes.ts'
import { BaitSchool, forage } from './ecology.ts'
import { note } from './audio.ts'
import { visible, type Target } from './life.ts'

type Pt = [number, number, number]
const gold = 0xffbd32,
  ivory = 0xfff3ac
function finish(s: Skin, g: T.Group, glow = false) {
  const part = new T.Group()
  s.attach(part)
  dress(part, true, glow)
  g.add(part)
  return part
}
function hue(a: number, b: number, f: number) {
  return new T.Color(a).lerp(new T.Color(b), clamp(f))
}
function bubbleRing(s: Skin, x: number, y: number, z: number, r: number, n: number) {
  for (let i = 0; i < n; i++) {
    const a = (tau * i) / n,
      b = 0.04 + 0.05 * (i % 4 === 0 ? 1 : 0.24)
    s.ell([x, y + r * cos(a), z + r * sin(a)], [b, b, b], i % 4 ? 0x48cde8 : 0xffce56, 6, 5)
  }
}
function lagoon(g: T.Group) {
  const s = new Skin()
  for (let i = -1; i <= 1; i++) bubbleRing(s, i * 4, 0.35 * i, 0, 1.28, 36)
  finish(s, g, true)
  const pod = [dolphin(), dolphin()]
  const bait = new BaitSchool(g)
  for (const body of pod) {
    body.userData.subject = 'dolphin'
    g.add(body)
  }
  pod[1].scale.setScalar(0.73)
  return (t: number, age: number, swimmer: T.Vector3, quiet: boolean) => {
    const pursuit = smooth(0, 1.5, age) * (1 - smooth(8.5, 11, age))
    for (const [i, body] of pod.entries()) {
      const a = t * 0.61 + i * 1.17
      const x = 5.9 * sin(a),
        z = 1.36 * (1 - cos(a))
      body.position.set(x, x * 0.088 + 0.35 * sin(2 * a), z)
      body.rotation.set(0, -Math.atan2(1.36 * sin(a), 5.9 * cos(a)), 0.17 * cos(a), 'YXZ')
      bait.follow(body, i, t, pursuit)
      body.children[0].rotation.x = tau * smooth(0.47 + i, 2.32 + i, age)
      beat(body, t + i, true)
    }
    return bait.update(t, age, pod, swimmer, quiet) ? bait.focus : undefined
  }
}
function forest(g: T.Group) {
  const kelp = new Batch(),
    s = new Skin()
  for (let i = 0; i < 44; i++) {
    const angle = i * 2.4,
      r = 2.2 + (4.4 * (i % 7)) / 7
    const x = r * cos(angle),
      z = r * sin(angle)
    if (x > -0.6 && Math.abs(z) < 1.7) continue
    const y = floor(x - 23, z + 20) + 9.06
    const h = Math.min(8.72 - y, 6.5 + 3 * cos(7 * i))
    const stalk = (u: number): Pt => [x + 0.32 * sin(7 * u + angle), y + h * u, z + 0.38 * u * u]
    const color = new T.Color(i % 2 ? 0x47ce78 : 0xa6cb33)
    for (let j = 0; j < 13; j++) {
      const u = 0.04 + j * 0.07,
        [ax, ay, az] = stalk(u)
      const side = j % 2 ? -1 : 1
      kelp.grid(
        3,
        7,
        (a, b) => {
          const w = (a - 0.5) * 0.46 * sin(pi * b)
          kelp.point(
            ax + w,
            ay + 0.83 * b + 0.18 * sin(pi * b) + 0.035 * sin(20 * b),
            az + side * (0.9 * b + 0.12 * sin(pi * b)),
            color,
            0.48 + a * 0.32 + b * 0.36,
            b * 1.45 + u,
          )
        },
        false,
      )
    }
    s.tube(stalk, 0.039, 0x68902c, 18, 5)
    for (let j = 0; j < 4; j++) s.ell(stalk(0.56 + 0.094 * j), [0.076, 0.12, 0.076], gold, 6, 5)
  }
  g.add(kelp.mesh('SWAY'))
  finish(s, g)
  const horse = seahorse(g)
  horse.userData.subject = 'horse'
  const feed = forage(g, horse)
  return (t: number, age: number, _swimmer: T.Vector3, quiet: boolean) => {
    horse.position.set(
      0.13 * cos(t),
      0.21 * sin(2 * t) + 0.33 * sin(pi * clamp(age / 1.7)),
      1.1 * sin(t * 0.76),
    )
    horse.rotation.set(0.12 * sin(t), pi * 0.5 + tau * smooth(0, 1.72, age), 0.15 * sin(1.54 * t))
    return feed(t, age, quiet) ? horse.position : undefined
  }
}
function rainbow(g: T.Group) {
  const coral = new Skin(),
    buds = new Skin()
  const colors = [0xff5273, 0xff8b26, 0xffe03b, 0x2bdf91, 0x13bfe3, 0x865df7, 0xeb56bf]
  for (let i = 0; i < 14; i++) {
    const side = i % 2 ? 1 : -1,
      a = (i >> 1) * 0.43,
      x = side * (1.38 + 0.56 * sin(a)),
      z = 1.25 * cos(a * 2)
    const base = floor(x - 0.25, z + 3.6) + 6.56,
      h = 1.3 + 0.37 * (i >> 1)
    const c = colors[i >> 1]
    const stalk = (u: number): Pt => [x + 0.16 * sin(7 * u + i), base + h * u, z + 0.19 * sin(6 * u)]
    coral.tube(
      stalk,
      (u) => 0.104 - 0.067 * u,
      (u) => hue(c, ivory, 0.42 * u),
      18,
      7,
    )
    for (let j = 1; j <= 7; j++) {
      const [px, py, pz] = stalk(j * 0.118)
      const stem = (u: number): Pt => [
        px + 0.39 * cos(j * 3) * sin(u * 1.5),
        py + 0.51 * u * u,
        pz + 0.25 * u * sin(4 * j + i),
      ]
      coral.tube(stem, (u) => 0.072 - 0.04 * u, c, 6, 5)
      buds.ell(stem(1), [0.054, 0.078, 0.054], c, 6, 5)
    }
  }
  finish(coral, g)
  const tips = finish(buds, g, true)
  return (t: number, age: number) => {
    tips.rotation.y = 0.011 * sin(2 * t)
    const mat = (tips.children[0] as T.Mesh).material as T.ShaderMaterial
    mat.uniforms.tint.value.setScalar(1 + 2.5 * (1 - smooth(1, 5, age)) * (0.6 + 0.4 * sin(age * 6)))
  }
}
function cavern(g: T.Group) {
  const gems = new Skin(),
    spark = new Skin()
  for (let i = 0; i < 66; i++) {
    const x = -9 + i * 0.23,
      z = (i % 2 === 0 ? -1 : 1) * (1.22 + 0.46 * cos(i * 3.72))
    const y = floor(x - 31, z - 2) + 13.8
    const h = 0.4 + 1.13 * (0.5 + 0.5 * sin(17 * i)),
      radius = 0.12 + 0.088 * sin(i * 4)
    const color = [0x773af5, 0x1688ff, 0x10e9c2, 0xe54beb][i % 4]
    for (let j = 0; j < 6; j++) {
      gems.grid(1, 2, (u, v) => {
        const a = (tau * (j + u)) / 6,
          r = v === 1 ? 0 : radius
        return [
          x + r * cos(a) + 0.3 * v * sin(i),
          y + (v === 0.5 ? 0.78 : v) * h,
          z + r * sin(a) - z * 0.15 * v,
          hue(color, 0xccffff, v === 1 ? 0.86 : 0.09 * (j % 3)),
        ]
      })
    }
    spark.ell([x, y + 1.35 + 0.95 * cos(i), z * 0.65], [0.039, 0.039, 0.039], 0x64ffee, 5, 4)
  }
  const rocks = finish(gems, g, true),
    lights = finish(spark, g, true)
  return (t: number, age: number) => {
    const mat = (rocks.children[0] as T.Mesh).material as T.ShaderMaterial
    mat.uniforms.tint.value.setRGB(0.78 + 0.25 * sin(2 * t), 0.86 + 1.4 * (1 - smooth(0, 5, age)), 1.11)
    lights.position.y = 0.22 * sin(t * 1.4)
    lights.position.x = 0.27 * sin(t * 0.69)
  }
}
function treasure(g: T.Group) {
  const base = new Skin(),
    lid = new Skin(),
    sparks = new Skin(),
    ribs = new Skin()
  const timber = 0x914025
  // Raised feet meet the uneven planks under the coffer.
  for (const x of [-0.67, 0.67])
    for (const z of [-0.33, 0.33]) base.tube((u) => [x, -0.76 + 0.5 * u, z], 0.105, timber, 3, 6)
  for (let i = 0; i < 3; i++) {
    const y = -0.29 + 0.185 * i
    base.grid(4, 1, (u, v) => {
      const x = [-0.79, 0.79, 0.79, -0.79, -0.79][u * 4],
        z = [-0.44, -0.44, 0.44, 0.44, -0.44][u * 4]
      return [x, y + 0.176 * v, z, i === 1 ? 0xa94823 : timber]
    })
  }
  for (let i = 0; i < 10; i++) {
    lid.grid(1, 1, (u, v) => {
      const a = (pi * (i + u)) / 10
      return [(v - 0.5) * 1.62, 0.435 * sin(a), 0.45 - 0.45 * cos(a), i % 2 ? 0xb34e26 : timber]
    })
  }
  for (const x of [-0.745, -0.46, 0.46, 0.745]) {
    for (const z of [-0.445, 0.445]) base.tube((u) => [x, -0.32 + 0.64 * u, z], 0.054, gold)
    lid.tube((u) => [x, 0.449 * sin(pi * u), 0.45 - 0.46 * cos(pi * u)], 0.056, gold, 16)
  }
  for (const z of [-0.45, 0.45])
    for (const y of [-0.295, 0.276]) base.tube((u) => [-0.81 + 1.62 * u, y, z], 0.054, gold)
  base.ell([0, 0.152, 0.48], [0.132, 0.149, 0.055], gold)
  base.ell([0, 0.17, 0.531], [0.032, 0.047, 0.015], 0x361920)
  for (let i = 0; i < 40; i++)
    base.ell(
      [0.64 * sin(i * 2.24), 0.25 + 0.045 * cos(i * 7), 0.325 * sin(4 * i)],
      [0.134, 0.04, 0.11],
      i % 6 ? gold : 0x21eddd,
      7,
      5,
    )
  for (let i = 0; i < 13; i++)
    sparks.ell(
      [0.52 * sin(i * 2.37), 0.11 * i, 0.27 * cos(i * 4)],
      [0.074, 0.088, 0.035],
      i % 3 ? gold : 0x40ffee,
      7,
      6,
    )
  for (let i = 0; i < 5; i++) {
    const z = -15.6 - i * 1.66,
      y = floor(18, z) + 11.94
    const span = (u: number): Pt => [
      2.22 * cos(u * pi),
      y - 0.43 + 5.35 * sin(pi * u),
      z + 27.6 + 0.24 * cos(pi * u),
    ]
    ribs.tube(span, 0.185, 0x85492e, 23, 8)
    for (const u of [0.2, 0.37, 0.63, 0.8]) ribs.ell(span(u), [0.235, 0.22, 0.21], 0xb88d4e, 7, 6)
    if (i % 2 === 0) ribs.ell([0, y + 4.58, z + 27.6], [0.13, 0.24, 0.13], gold)
  }
  finish(ribs, g)
  finish(base, g)
  const top = finish(lid, g),
    coins = finish(sparks, g, true)
  top.position.set(0, 0.28, -0.45)
  return (t: number, age: number) => {
    const open = smooth(0, 0.77, age) * (1 - smooth(8, 10, age))
    top.rotation.x = -1.46 * open
    coins.visible = open > 0.1
    coins.scale.setScalar(open)
    coins.position.y = 0.37 + sin(3 * t) * 0.094
    coins.rotation.y = t * 1.8
  }
}
export const stampKey = 'abyssal.pip.map.v1'
export class Islands {
  root = new T.Group()
  visited = new Set<Place>()
  spots: Target[] = []
  wildlife: Target[] = []
  private times = new Map<Place, number>()
  pursuit?: T.Vector3
  feeding?: T.Vector3
  private chase = new V()
  private meal = new V()
  private swimmer = new V()
  private animations = new Map<
    Place,
    (t: number, age: number, swimmer: T.Vector3, quiet: boolean) => void | T.Vector3
  >()
  constructor() {
    try {
      const saved = JSON.parse(localStorage.getItem(stampKey) || '[]')
      if (Array.isArray(saved)) for (const id of saved) if (isPlace(id)) this.visited.add(id)
    } catch {}
    const build = { rainbow, forest, lagoon, cave: cavern, ship: treasure }
    for (const id of places) {
      const body = new T.Group()
      body.position.copy(landings[id].point)
      this.animations.set(id, build[id](body))
      for (const animal of body.children) {
        if (animal.userData.subject)
          this.wildlife.push({
            id: animal.userData.subject,
            point: new T.Vector3(),
            r: 0.6,
            body: animal as T.Group,
          })
      }
      if (id === 'rainbow') this.wildlife.push({ id: 'coral', point: body.position, r: 1, body })
      this.root.add(body)
      this.spots.push({ id, point: body.position, r: id === 'forest' ? 0.85 : 1.16, body })
    }
  }
  reset() {
    this.times.clear()
  }
  celebrate(id: Place, t: number) {
    this.times.set(id, t)
  }
  play(id: Place, t: number, quiet: boolean) {
    if (t - (this.times.get(id) ?? -30) < 1.8) return false
    this.times.set(id, t)
    const first = !this.visited.has(id)
    if (first) {
      this.visited.add(id)
      try {
        localStorage.setItem(stampKey, JSON.stringify([...this.visited]))
      } catch {}
    }
    if (!quiet) {
      const tune = {
        rainbow: [523, 659, 784, 1046],
        forest: [880, 659, 880],
        lagoon: [990, 1620, 1270],
        ship: [392, 494, 587, 784, 988],
        cave: [659, 988, 1318, 1568, 1318],
      }
      const phrase = first && this.visited.size === 5 ? [523, 659, 784, 1046, 988, 1174, 1568] : tune[id]
      phrase.forEach((f, i) =>
        note(f, id === 'lagoon' ? f * 1.49 : f, id === 'cave' ? 1.7 : 0.66, 0.25, 0.15 * i),
      )
    }
    return true
  }
  update(eye: T.Vector3, t: number, arrive: (id: Place) => void, quiet = true) {
    this.pursuit = this.feeding = undefined
    for (const spot of this.spots) {
      const id = spot.id as Place
      const dist = eye.distanceTo(spot.point)
      spot.body!.visible = dist < (id === 'ship' ? 32 : 24)
      if (!spot.body!.visible) continue
      if (dist < 3.5 && visible(eye, spot.point)) arrive(id)
      const local = this.swimmer.subVectors(eye, spot.point)
      const sight = this.animations.get(id)!(t, t - (this.times.get(id) ?? -30), local, quiet || dist > 9)
      if (sight && id === 'lagoon') this.pursuit = this.chase.addVectors(spot.point, sight)
      if (sight && id === 'forest') this.feeding = this.meal.addVectors(spot.point, sight)
      for (const a of this.wildlife)
        if (a.body && a.body.parent === spot.body) a.point.addVectors(spot.point, a.body.position)
    }
  }
}

export function seahorse(g: T.Group) {
  const pony = new Skin()
  // Crested seahorse with a curled tail, a trumpet snout and scalloped back fin.
  pony.ell([0, 0, 0], [0.25, 0.37, 0.17], (_, a) => hue(0xff7d21, 0xffdf41, 0.54 + 0.4 * cos(a)))
  pony.tube(
    (u) => [-0.13 * sin(pi * u), 0.2 + 0.37 * u, 0],
    (u) => 0.153 - 0.064 * sin(u * pi),
    0xffa32c,
  )
  pony.ell([0.044, 0.56, 0], [0.234, 0.188, 0.168], 0xffba27)
  pony.tube(
    (u) => [0.18 + 0.29 * u, 0.525 - 0.09 * u, 0],
    (u) => 0.098 - 0.045 * sin(pi * u),
    0xffae28,
  )
  pony.ell([0.468, 0.434, 0], [0.018, 0.058, 0.061], 0x921c36)
  for (const side of [-1, 1]) eye(pony, 0.128, 0.592, 0.142 * side, 0.072, 0x483e86)
  for (let j = 0; j < 5; j++)
    pony.ell([-0.154 + 0.047 * j, 0.69 + 0.081 * sin(j * 0.88), 0], [0.048, 0.089, 0.051], 0xff7548)
  pony.tube(
    (u) => {
      const a = 6.1 * u,
        r = 0.32 * (1 - u) + 0.038
      return [0.29 - r * cos(a), -0.31 - r * sin(a), 0]
    },
    (u) => 0.108 - 0.092 * u,
    (u) => hue(gold, 0xf36958, u),
  )
  pony.grid(14, 4, (u, v) => [
    -0.15 - v * (0.165 + 0.04 * cos(u * 32)) * sin(u * pi) - 0.06,
    0.29 - 0.51 * u,
    0.035 * sin(u * pi),
    0xff6565,
  ])
  for (let i = 0; i < 5; i++) pony.ell([-0.09, 0.16 - i * 0.082, 0.15], [0.039, 0.024, 0.026], ivory, 6, 5)
  return finish(pony, g)
}
