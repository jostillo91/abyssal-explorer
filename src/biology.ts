// Close-ups live in the reef scene, independently of either diver's saved pose.
import * as T from 'three'
import { animal, animateAnimal, Skin } from './animals.ts'
import { dress, pi, tau, cos, sin, smooth, clamp } from './ocean.ts'
import { dolphin, clownfish, beat } from './reefArt.ts'
import { seahorse } from './islands.ts'
import { note, echoClicks } from './audio.ts'

export const lessons = {
  turtle: ['Sea turtle breathing', 'learnTurtle', 8.9],
  dolphin: ['Dolphin echoes', 'learnDolphin', 9.8],
  clown: ['Clownfish and anemone', 'learnClown', 8.3],
  jelly: ['Jellyfish in motion', 'learnJelly', 7.9],
  manta: ['Manta ray feeding', 'learnManta', 8.5],
  horse: ['Seahorse camouflage', 'learnHorse', 7.9],
  coral: ['Coral polyps', 'learnCoral', 7.0],
} as const
export type AnimalID = keyof typeof lessons
export const friends = Object.keys(lessons) as AnimalID[]
export const favoritesKey = 'abyssal.pip.favorites.v1'
export const oceanKey = 'abyssal.pip.biology.v1'
export function isFriend(id: string): id is AnimalID {
  return friends.includes(id as AnimalID)
}
type Point = [number, number, number]
type Shot = (time: number, action: number, quiet: boolean, heading: number) => number | void
function model(parent: T.Group, s: Skin, glow = false) {
  const g = new T.Group()
  s.attach(g)
  dress(g, true, glow)
  parent.add(g)
  return g
}
function wild(parent: T.Group, id: string) {
  const g = animal(id)
  dress(g, true, id === 'jelly')
  parent.add(g)
  return g
}
// Small moving flecks in one draw call, with the same shading on the CPU renderer.
function drift(parent: T.Group, count: number, r: number, color: number) {
  const s = new Skin()
  for (let i = 0; i < count; i++) s.ell([0, 0, 0], [r, r, r], i % 4 ? color : 0xfff7bc, 5, 4)
  const g = model(parent, s, true),
    m = g.children[0] as T.Mesh
  m.frustumCulled = false
  m.geometry.boundingSphere!.radius = 6
  const p = m.geometry.attributes.position,
    rest = m.userData.rest
  return (place: (i: number) => [number, number, number, number]) => {
    const size = rest.length / count
    for (let i = 0; i < count; i++) {
      const [x, y, z, k] = place(i)
      for (let j = i * size; j < (i + 1) * size; j += 3) {
        p.array[j] = x + rest[j] * k
        p.array[j + 1] = y + rest[j + 1] * k
        p.array[j + 2] = z + rest[j + 2] * k
      }
    }
    p.needsUpdate = true
  }
}
function ring(parent: T.Group, color: number) {
  const skin = new Skin()
  skin.tube((u) => [cos(u * tau), sin(u * tau), 0], 0.054, color, 56, 5)
  return model(parent, skin, true)
}
function turtle(g: T.Group): Shot {
  const a = wild(g, 'turtle')
  a.scale.setScalar(1.24)
  const ripples = [ring(g, 0x8bfff8), ring(g, 0xffffff)]
  const air = drift(g, 22, 0.018, 0x96ffff)
  let breathing = false,
    ascent = 0,
    previous = 0
  return (t, tap, quiet) => {
    if (!t) {
      previous = ascent = 0
      breathing = false
    }
    // A tap swims up sooner. Hold at the surface through the spoken explanation.
    const dt = t - previous
    previous = t
    ascent += (tap < 1.65 ? 2.25 : 1) * dt
    const rise = smooth(0.65, 6.9, ascent) * (1 - smooth(9.2, 12.3, t))
    const again = smooth(0, 1.9, tap) * (1 - smooth(3, 5.6, tap)) * smooth(10, 13, t)
    const y = Math.max(rise, again)
    a.position.set(-0.24 + 0.14 * y, 0.08 * sin(t * 1.7) * (1 - y), 0)
    a.rotation.set(-0.17 * (1 - y), -0.49, 0.13 + 0.3 * y + 0.08 * sin(t * 1.4) * (1 - y), 'YXZ')
    animateAnimal(a, t * 1.1 + 0.4 * ascent)
    a.updateMatrix()
    const head = new T.Vector3(0.77, 0.078, 0).applyMatrix4(a.matrix)
    if (y > 0.991 && !breathing && !quiet) {
      note(350, 750, 0.3, 0.16)
      note(550, 1100, 0.4, 0.14, 0.12)
    }
    breathing = y > 0.991
    ripples.forEach((o, i) => {
      const q = (t * 0.88 + i * 0.5) % 1
      o.visible = breathing
      o.position.set(head.x, 0.457, head.z)
      o.rotation.x = -pi / 2
      o.scale.setScalar(0.165 + 0.56 * q)
    })
    air((i) => {
      const q = (i * 0.62 + t * 1.05) % 1
      return [
        head.x + q * (0.25 * sin(i) - 0.27),
        head.y + q * 0.7,
        head.z + 0.07 * cos(i),
        sin(pi * q) * (1 - y) * (0.7 + 0.44 * (i % 3)),
      ]
    })
    return y
  }
}
function sonar(g: T.Group): Shot {
  const a = dolphin(),
    fish = clownfish()
  g.add(a, fish)
  a.scale.setScalar(0.64)
  fish.scale.setScalar(0.44)
  const arcs = [ring(g, 0xa3ffff), ring(g, 0xa3ffff), ring(g, 0xffda61)]
  let last = 3
  return (t, tap, quiet) => {
    const q = Math.min(t, tap) % 3.1
    a.position.set(-0.59, 0.05 * sin(t * 1.5), 0)
    a.rotation.y = -0.26 + 0.13 * sin(t)
    fish.position.set(1.08, 0.21 * sin(t * 1.2), 0.12)
    fish.rotation.y = -pi + 0.4
    beat(a, t, true)
    beat(fish, t, false)
    if (!quiet && (last > q || (last < 1.45 && q >= 1.45))) {
      echoClicks(q >= 1.45)
    }
    last = t === 0 ? 3 : q
    arcs.forEach((o, i) => {
      const back = i === 2
      const f = back ? (q - 1.45) / 1.35 : (q - i * 0.25) / 1.38
      o.visible = f >= 0 && f <= 1
      const u = back ? 1 - f : f
      o.position.set(0.095 + 0.89 * u, T.MathUtils.lerp(a.position.y + 0.1, fish.position.y, u), 0.16)
      o.rotation.y = 1.13
      o.scale.setScalar(0.085 + 0.19 * clamp(f))
    })
  }
}
// A sloping reef face under the attached animals. The skirt extends out of view
// even on tall screens. Polyps, sponges and small fans share a single mesh.
function ledge(parent: T.Group, height: number) {
  const s = new Skin()
  s.grid(
    42,
    72,
    (u, v) => {
      const a = v * tau,
        f = sin(a * 7 + u * 6) * 0.036 + sin(a * 11 - u * 25) * 0.035
      const radius = Math.min(1, Math.sqrt(u * 5)) * (1 + f)
      const ridge = 0.07 * sin(31 * a + 3 * u) + 0.04 * sin(59 * u + 4 * a)
      const stone = new T.Color(0x282042).lerp(
        new T.Color(0xbd7868),
        clamp(0.64 - u + 0.25 * cos(a * 8 + u * 28) + ridge),
      )
      return [
        (2.03 + 2 * u) * cos(a) * radius,
        height - u * u * 6 + f + ridge,
        (1.05 + 0.9 * u) * sin(a) * radius,
        stone,
      ]
    },
    true,
    true,
  )
  for (let i = 0; i < 44; i++) {
    const a = i * 2.4,
      r = 0.74 + 0.16 * cos(13 * i)
    const x = 1.96 * r * cos(a),
      z = r * sin(a),
      y = height - 0.09 + 0.06 * sin(7 * i)
    s.ell([x, y, z], [0.23, 0.14, 0.19], i % 3 ? 0x764454 : 0xb15b4d, 8, 6)
    if (i % 2) {
      for (let j = 0; j < 5; j++) {
        const d = (tau * j) / 5,
          h = 0.21 + 0.14 * sin(i + j)
        s.tube(
          (u) => [x + cos(d) * 0.19 * u, y + h * u, z + sin(d) * 0.19 * u],
          (u) => 0.049 + 0.025 * u,
          (u) => new T.Color(0x6f3159).lerp(new T.Color(0xff9273), u * u),
          5,
          6,
        )
        s.ell([x + cos(d) * 0.19, y + h, z + sin(d) * 0.19], [0.068, 0.009, 0.068], 0x6a2640, 6, 4)
      }
    } else {
      for (let j = 0; j < 7; j++) {
        const h = 0.16 + 0.24 * cos(j * 0.84) ** 2
        s.grid(7, 3, (u, v) => [
          x + sin(j * 4) * u * 0.23 + (v - 0.5) * sin(pi * u) * 0.1,
          y + u * h,
          z + cos(j * 4) * u * 0.2 + 0.032 * sin(pi * v),
          new T.Color(0x087366).lerp(new T.Color(0x8ce0a6), u),
        ])
      }
    }
  }
  model(parent, s)
}
function anemone(g: T.Group): Shot {
  const a = clownfish()
  g.add(a)
  a.scale.setScalar(1.33)
  ledge(g, -0.92)
  const parts: T.Group[] = []
  for (let j = 0; j < 4; j++) {
    const s = new Skin()
    if (j === 0) s.ell([0, -1.14, 0], [1.02, 0.43, 0.63], 0xae316e)
    for (let i = 0; i < 16; i++) {
      const angle = i * 2.4 + j * 1.63,
        r = 0.18 + 0.74 * Math.sqrt(i / 16)
      const tentacle = (u: number): Point => [
        r * cos(angle) * (0.74 + 0.46 * u) + 0.08 * sin(u * 7 + angle),
        -1.02 + u * (1.12 + 0.16 * sin(i * 7 + j) + 0.12 * r),
        r * sin(angle) * (0.39 + 0.2 * u),
      ]
      s.tube(
        tentacle,
        (u) => 0.077 - 0.033 * u,
        (u) => new T.Color(0xba327e).lerp(new T.Color(0xffba97), u * u),
        14,
        7,
      )
      s.ell(tentacle(1), [0.068, 0.089, 0.068], i % 2 ? 0xffec98 : 0xffac7a, 8, 7)
    }
    parts.push(model(g, s))
  }
  return (t, tap, _quiet, heading) => {
    const peek = smooth(1.4, 3.4, t) * (1 - smooth(5, 7.8, t))
    const u = Math.max(
      0.74 * smooth(0, 0.4, Math.abs(sin(heading * 0.5))),
      peek,
      smooth(0, 0.65, tap) * (1 - smooth(1.8, 2.9, tap)),
    )
    a.position.set(0.23 * sin(1.82 * t), 0.099 + 0.5 * u + 0.07 * cos(t * 2), 0.01 + 0.3 * u)
    a.rotation.set(0.13, -0.6 + 0.39 * sin(t * 1.8), 0.07 * sin(3 * t))
    beat(a, t, false)
    parts.forEach((p, i) => {
      p.rotation.z = 0.095 * sin(t * 1.6 + i)
      p.position.x = 0.07 * cos(t * 2.3 + i)
    })
  }
}
function jelly(g: T.Group): Shot {
  const a = wild(g, 'jelly'),
    jet = drift(g, 34, 0.017, 0x72faff)
  return (t, tap) => {
    const phase = (Math.min(t, tap) % 2.45) / 2.45
    const thrust = smooth(0, 0.34, phase) * (1 - smooth(0.42, 1, phase))
    a.position.set(0.14 * cos(t), 0.14 + 0.38 * thrust, 0)
    a.rotation.y = t * 0.41
    a.scale.set(1.28 - 0.17 * thrust, 1.05 + 0.09 * thrust, 1.28 - 0.17 * thrust)
    animateAnimal(a, (tau * phase + pi * 0.6) / 3.34)
    jet((i) => {
      const q = clamp((phase - (i % 7) * 0.024) * 1.7)
      return [
        a.position.x + (0.22 + 0.3 * q) * sin(i * 2.4),
        a.position.y - 0.13 - 1.29 * q,
        0.18 + 0.19 * cos(i * 2.4),
        sin(q * pi),
      ]
    })
  }
}
function manta(g: T.Group): Shot {
  const a = wild(g, 'manta'),
    food = drift(g, 72, 0.016, 0xffce49)
  a.scale.setScalar(0.46)
  return (t, tap) => {
    a.rotation.set(0.1 * sin(t), -pi / 2 + 0.29 * sin(t * 0.8), 0.06, 'YXZ')
    a.position.set(0, 0.14 + 0.09 * cos(1.66 * t), -0.2)
    animateAnimal(a, t)
    const mouth = new T.Vector3(1.24, -0.04, 0)
    a.updateMatrix()
    mouth.applyMatrix4(a.matrix)
    food((i) => {
      const boost = i >= 36
      const q = boost ? clamp((tap - (i % 8) * 0.08) / 1.5) : (t * 0.38 + i * 0.618) % 1
      const k = 1 - q
      return [
        mouth.x + k * (1.2 * sin(i * 2.39) + 0.18 * cos(t + i)),
        mouth.y - k * (0.49 + 0.36 * cos(i * 8)),
        mouth.z + k * 0.72,
        Math.pow(sin(q * pi), 0.5) * (boost ? 1.15 : 0.82),
      ]
    })
  }
}
function weeds(g: T.Group): Shot {
  const a = seahorse(g),
    s = new Skin()
  for (let i = 0; i < 27; i++) {
    const x = 1.36 * sin(i * 2.4),
      z = -0.32 + 0.19 * cos(i)
    const stalk = (u: number): Point => [x + 0.11 * sin(7 * u + i), -1.97 + u * (2.29 + 0.77 * sin(7 * i)), z]
    s.tube(stalk, 0.017, 0xff9419, 15, 5)
    for (let j = 0; j < 8; j++) {
      const [x, y, z] = stalk(0.22 + j * 0.097),
        d = j % 2 ? 1 : -1
      s.grid(9, 3, (u, v) => [
        x + u * d * 0.127,
        y + u * 0.204 + (v - 0.5) * sin(pi * u) * 0.122,
        z + 0.046 * sin(pi * v + u),
        new T.Color(0xe9541e).lerp(new T.Color(0xffda3f), u),
      ])
    }
  }
  ledge(g, -1.32)
  const grass = model(g, s)
  // Enlarged shrimp for a short, tap-triggered suction feeding demonstration.
  const shrimp = new Skin()
  for (let j = 0; j < 6; j++)
    shrimp.ell(
      [0.024 * j, 0.031 * Math.sin(0.75 * j), 0],
      [0.032, 0.036 - 0.003 * j, 0.024],
      j % 2 ? 0xffa394 : 0xffedbb,
      8,
      6,
    )
  for (const sign of [-1, 1]) {
    shrimp.ell([-0.015, 0.018, sign * 0.021], [0.013, 0.013, 0.013], 0x142457, 7, 5)
    shrimp.tube((u) => [-0.13 * u, 0.09 * u - 0.05 * u * u, sign * 0.046 * u], 0.005, 0xffefa0, 8, 4)
    shrimp.ell([0.14, -0.027, sign * 0.014], [0.029, 0.015, 0.016], 0xff776c, 7, 5)
  }
  const prey = model(g, shrimp, true)
  const snout = new T.Vector3()
  const up = new T.Vector3(0, 1, 0)
  const offset = new T.Vector3()
  let caught = false
  return (t, tap, quiet, heading) => {
    // Keep the kelp behind the animal while the child turns it in place.
    grass.rotation.order = 'YXZ'
    grass.rotation.y = -heading
    const out = Math.max(
      smooth(0, 0.4, Math.abs(sin(heading * 0.5))),
      smooth(3.8, 5.8, t) * (1 - smooth(7.8, 10, t)),
      smooth(0, 0.7, tap) * (1 - smooth(2, 3, tap)),
    )
    grass.rotation.z = 0.05 * sin(1.67 * t)
    a.scale.setScalar(0.73 + 0.27 * out)
    a.position
      .set(0.085 * cos(t) - 0.21 + 0.24 * out, 0.11 + 0.095 * sin(1.62 * t), 0.07 + 0.47 * out)
      .applyAxisAngle(up, -heading)
    a.rotation.set(
      0,
      -0.41 + 0.29 * sin(t * 1.4),
      0.16 * cos(1.83 * t) + 0.12 * smooth(1.04, 1.25, tap) * (1 - smooth(1.33, 1.7, tap)),
    )
    prey.visible = tap < 1.36
    if (tap < 1.22) caught = false
    if (prey.visible) {
      a.updateMatrix()
      snout.set(0.468, 0.434, 0).applyMatrix4(a.matrix)
      const d = 1 - smooth(1.04, 1.36, tap)
      offset.set(0.69 - 0.27 * tap, 0.13 * sin(6 * tap) + 0.12, 0.08)
      prey.position.copy(snout).addScaledVector(offset, d)
      prey.rotation.z = 0.2 * cos(9 * tap)
      prey.scale.setScalar(smooth(0, 0.24, tap) * (1 - smooth(1.23, 1.36, tap)))
    }
    if (!caught && tap >= 1.22 && tap < 1.65) {
      caught = true
      if (!quiet) note(920, 320, 0.11, 0.13)
    }
  }
}
function colony(g: T.Group): Shot {
  const colony = new Skin(),
    arms = new Skin()
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12
    arms.tube(
      (u) => [
        (0.124 + 0.22 * u) * cos(a),
        0.39 * u + 0.039 * sin(6 * u + i) * u,
        (0.124 + 0.22 * u) * sin(a),
      ],
      (u) => 0.049 - 0.031 * u,
      (u) => new T.Color(0xff5739).lerp(new T.Color(0xfff282), u),
      13,
      6,
    )
    arms.ell(
      [0.344 * cos(a), 0.39 + 0.039 * sin(6 + i), 0.344 * sin(a)],
      [0.032, 0.04, 0.032],
      0xffef9a,
      6,
      5,
    )
  }
  const crowns: T.Group[] = []
  for (let i = 0; i < 10; i++) {
    const x = i ? 1.12 * cos(i * 2.4) : 0,
      y = i ? -0.44 + 0.14 * sin(i * 1.7) : -0.16,
      z = i ? 0.58 * sin(i * 2.4) : 0
    colony.tube(
      (u) => [x * (0.66 + 0.34 * u), -1.55 + (1.55 + y) * u, z * u],
      (u) => 0.32 - 0.073 * sin(pi * u),
      (u, v) => new T.Color(0xa42962).lerp(new T.Color(0xff8c51), 0.45 + 0.27 * sin(18 * v) + 0.23 * u),
      14,
      40,
    )
    colony.ell([x, y, z], [0.32, 0.092, 0.32], 0xff7851)
    colony.ell([x, y + 0.088, z], [0.091, 0.025, 0.091], 0x75234a)
    const part = i ? crowns[0].clone() : model(g, arms)
    if (i) g.add(part)
    part.position.set(x, y + 0.072, z)
    crowns.push(part)
  }
  ledge(g, -1.02)
  model(g, colony)
  const snack = drift(g, 8, 0.046, 0xffe46b)
  return (t, tap) => {
    const age = tap < 3.1 ? tap : (t + 1) % 5.2
    const curl = smooth(1.28, 1.86, age) * (1 - smooth(2.32, 3.06, age))
    crowns.forEach((o, i) => {
      const k = i ? 0.12 * sin(2 * t + i) : curl
      o.scale.set(1 - 0.8 * k, 1 - 0.67 * k, 1 - 0.8 * k)
      o.rotation.z = 0.095 * sin(2 * t + i)
    })
    snack((i) => {
      const q = clamp((age - i * 0.031) / 2.12)
      return [
        (1 - q) * (0.24 * sin(i * 2.3) + 0.35 * cos(q * 5)),
        -0.005 + 1.08 * (1 - q),
        0.11 * cos(i * 2) * (1 - q),
        sin(q * pi),
      ]
    })
  }
}
// Distinct viewing directions keep the surface station out of the frame.
const bearing: Record<AnimalID, number> = {
  turtle: 2.65,
  dolphin: -1.2,
  clown: 0.99,
  horse: -1.62,
  coral: 1.55,
  jelly: 2.1,
  manta: -2.5,
}
const shots: Record<AnimalID, (g: T.Group) => Shot> = {
  turtle,
  dolphin: sonar,
  clown: anemone,
  jelly,
  manta,
  horse: weeds,
  coral: colony,
}
export class LivingOcean {
  root = new T.Group()
  saved = new Set<AnimalID>()
  id: AnimalID = 'turtle'
  age = 0
  action = 100
  done = false
  favorites = new Set<AnimalID>()
  private heading = 0
  private pitch = 0
  private spinRemaining = 0
  private shot?: Shot
  private cache = new Map<AnimalID, [T.Group, Shot]>()
  constructor() {
    this.root.visible = false
    for (const [key, target] of [
      [oceanKey, this.saved],
      [favoritesKey, this.favorites],
    ] as const) {
      try {
        const data = JSON.parse(localStorage.getItem(key) ?? '[]')
        if (Array.isArray(data)) for (const id of data) if (isFriend(id)) target.add(id)
      } catch {}
    }
  }
  list(onlyFavorites: boolean) {
    return onlyFavorites && this.favorites.size ? friends.filter((id) => this.favorites.has(id)) : friends
  }
  favorite() {
    const liked = !this.favorites.delete(this.id)
    if (liked) this.favorites.add(this.id)
    try {
      localStorage.setItem(favoritesKey, JSON.stringify([...this.favorites]))
    } catch {}
    return liked
  }
  turn(dx: number, dy: number) {
    this.spinRemaining = 0
    this.heading = (this.heading + dx) % tau
    this.pitch = clamp(this.pitch + dy, -0.78, 0.48)
  }
  spin(reduced: boolean) {
    if (reduced) this.turn(pi / 2, 0)
    else this.spinRemaining = this.spinRemaining ? 0 : tau
  }
  get spinning() {
    return this.spinRemaining > 0
  }
  begin(id: AnimalID) {
    this.id = id
    this.spinRemaining = this.heading = this.pitch = 0
    this.root.clear()
    let entry = this.cache.get(id)
    if (!entry) {
      const group = new T.Group()
      entry = [group, shots[id](group)]
      group.traverse((o) => {
        if (o instanceof T.Mesh && o.material.name === 'ANIMAL') o.material.defines.FRY = 1
      })
      this.cache.set(id, entry)
    }
    this.root.add(entry[0])
    this.shot = entry[1]
    this.shot(0, 100, true, 0)
    this.age = 0
    this.action = 100
    this.done = false
  }
  tap() {
    if (this.action < 0.42) return false
    this.action = 0
    return true
  }
  frame(cam: T.PerspectiveCamera, dt: number, quiet: boolean, reduced: boolean) {
    if (!this.shot) return false
    this.age += dt
    this.action += dt
    // Rotate the encounter around its anchor. The surrounding sea stays still.
    if (this.spinRemaining > 0) {
      const step = Math.min(this.spinRemaining, Math.min(dt, 0.12) * 1.42)
      this.spinRemaining -= step
      this.heading = (this.heading + step) % tau
    }
    const rise = this.shot(this.age, this.action, quiet, this.heading) ?? 0
    const distance = 2.65
    const halfHeight = distance * Math.tan((cam.fov * pi) / 360)
    const size = halfHeight * Math.min(cam.aspect / 1.62, 1 / 1.36)
    // Keep the animal in frame on narrow phones. At the surface its nostrils break the water.
    const depth = this.id === 'turtle' ? 4.8 * (1 - rise) + 0.457 * size : 4.8
    this.root.scale.setScalar(size)
    this.root.position.set(0, -depth, 9.35)
    const yaw = bearing[this.id]
    this.root.rotation.y = yaw + this.heading
    const base = this.id === 'coral' ? -0.31 : this.id === 'turtle' ? 0.12 + 0.15 * rise : -0.04
    const anchored = ['clown', 'horse', 'coral'].includes(this.id)
    // Keep the eye above the reef ledge and below the waterline.
    const minimum = Math.max(anchored ? -0.89 : -1.03, -Math.asin(clamp((depth - 0.14) / distance)))
    const tilt = clamp(base + this.pitch, minimum, anchored ? 0 : 0.64)
    cam.position.set(
      reduced ? 0 : 0.095 * sin(this.age * 0.55),
      -depth - Math.sin(tilt) * distance,
      9.35 + distance * cos(tilt),
    )
    cam.position
      .sub(this.root.position)
      .applyAxisAngle(new T.Vector3(0, 1, 0), yaw)
      .add(this.root.position)
    cam.rotation.set(tilt, yaw, 0, 'YXZ')
    if (!this.done && this.age >= lessons[this.id][2]) {
      this.done = true
      if (!this.saved.has(this.id)) {
        this.saved.add(this.id)
        try {
          localStorage.setItem(oceanKey, JSON.stringify([...this.saved]))
        } catch {}
        return true
      }
    }
    return false
  }
}
