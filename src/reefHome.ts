import { isNewcomer, coastal } from './coast.ts'
import * as T from 'three'
import { animal, animateAnimal, Skin } from './animals.ts'
import { sin, cos, pi, tau, dress } from './ocean.ts'
import { model, drift } from './biologyArt.ts'
import { friends, isFriend, type AnimalID } from './biology.ts'
import { dolphin, clownfish, beat, starfish, oyster } from './reefArt.ts'
import { seahorse } from './islands.ts'
import { planting } from './guardianArt.ts'

export const homeKey = 'abyssal.pip.reefHome.v1'
export const cottage = `<svg viewBox="0 0 100 100" aria-hidden="true">
<path d="M18 54Q12 28 50 25Q88 28 82 54V84Q51 94 18 84Z" fill="#ffbc50" stroke="#fff5c6" stroke-width="4"/>
<path d="M11 59Q5 33 23 34Q23 17 37 20Q50 1 63 20Q77 17 77 34Q95 33 89 59Q50 39 11 59Z" fill="#ff6386" stroke="#ffe2bf" stroke-width="5"/>
<path d="M24 35L39 48M38 20L46 47M62 20L54 47M76 35L61 48" fill="none" stroke="#ffb2ab" stroke-width="5"/>
<circle cx="50" cy="67" r="15" fill="#087dad" stroke="#fffbdd" stroke-width="5"/><ellipse cx="46" cy="62" rx="5" ry="3" fill="white"/></svg>`

type Discoveries = {
  guardians?: number
  reunited?: boolean
  seen: ReadonlySet<AnimalID>
  favorites: ReadonlySet<AnimalID>
  hearts: ReadonlySet<string>
  garden: boolean
  charted: boolean
  deep: boolean
  stories?: ReadonlySet<string>
}
export const furniture = ['lamp', 'souvenir', 'planter'] as const
type Item = (typeof furniture)[number]
const themes = ['lagoon', 'orchid', 'sunset', 'mint']
const paints = [0x116492, 0x70479c, 0xb44857, 0x0c8273]
const bulbs = [0x6dfaff, 0xff89e2, 0xffb63a, 0x57ffad]
const brass = 0xe89941,
  ivory = 0xffe9a1,
  trim = 0x342442

// Layout is in half-screen heights at the window plane. The buttons follow
// the same anchors through a rotation, even on tall, narrow phones.
export function roomLayout(aspect: number) {
  const radius = Math.min(0.445, aspect * 0.74)
  const y = 0.175
  const gap = Math.min(0.57, aspect * 0.632)
  const size = Math.min(0.185, aspect * 0.246)
  const shelf = -0.59
  return { radius, y, gap, size, shelf }
}
function ring(s: Skin, r: number, z: number, w: number, color: number) {
  s.tube((u) => [r * cos(tau * u), r * sin(tau * u), z], w, color, 80, 8)
}
// Change vertex colours so the WebGL and software renderers see the same paint.
function dye(group: T.Group) {
  const attr = (group.children[0] as T.Mesh).geometry.attributes.color
  const base = attr.array.slice()
  return (hex: number) => {
    const c = new T.Color(hex)
    for (let i = 0; i < attr.count; i++)
      attr.setXYZ(i, c.r * base[3 * i], c.g * base[3 * i + 1], c.b * base[3 * i + 2])
    attr.needsUpdate = true
  }
}
function cabin(parent: T.Group) {
  const planks = new Skin(),
    rim = new Skin(),
    gleam = new Skin()
  // Fluted enamel panels around a recessed brass porthole.
  planks.grid(
    11,
    144,
    (u, v) => {
      const a = tau * v,
        r = 1.08 + u * u * 30
      const light = 0.33 + 0.55 * Math.exp(-u * 6) + 0.17 * cos(18 * a) + 0.07 * sin(36 * a)
      return [r * cos(a), r * sin(a), -0.075, new T.Color(0xffffff).multiplyScalar(light)]
    },
    false,
    true,
  )
  const walls = model(parent, planks)
  ring(rim, 1.1, 0, 0.13, trim)
  ring(rim, 1.1, 0.044, 0.102, brass)
  ring(rim, 1.19, 0.074, 0.025, ivory)
  ring(rim, 1.015, 0.091, 0.025, 0xffc454)
  ring(gleam, 0.99, 0.055, 0.011, 0x75ffff)
  for (let i = 0; i < 24; i++) {
    const a = (i * tau) / 24
    rim.ell([1.1 * cos(a), 1.1 * sin(a), 0.144], [0.041, 0.041, 0.023], 0x84432d, 9, 5)
    rim.ell([1.1 * cos(a), 1.1 * sin(a), 0.16], [0.029, 0.029, 0.024], ivory, 8, 5)
  }
  for (let i = 0; i < 18; i++) {
    const a = (i * tau) / 18
    rim.tube((u) => [(1.22 + 5 * u) * cos(a), (1.22 + 5 * u) * sin(a), -0.077], 0.012, 0x163350, 4, 5)
  }
  for (const r of [1.36, 1.41, 2.74]) ring(rim, r, -0.066, 0.013, 0x43839d)
  model(parent, rim)
  model(parent, gleam, true)
  return dye(walls)
}
function rail(parent: T.Group) {
  const wood = new Skin(),
    lights = new Skin()
  for (const [y, z, w, c] of [
    [0, 0, 0.071, 0x904432],
    [-0.072, 0.015, 0.043, 0x4e2435],
    [0.045, 0.026, 0.018, 0xffbc67],
    [-0.11, 0.01, 0.014, brass],
  ]) {
    wood.tube((u) => [10 * u - 5, y, z], w, c, 25, 12)
  }
  for (let j = -6; j < 6; j++) {
    const cord = (u: number): [number, number, number] => [(j + u) * 0.49, 1.61 - 0.13 * sin(u * pi), 0.014]
    wood.tube(cord, 0.006, brass, 16, 5)
    for (let i = 0; i < 5; i++) {
      const [x, y, z] = cord(i / 5)
      lights.ell(
        [x, y - 0.018, z],
        [0.016, 0.024, 0.016],
        [ivory, 0x28efcf, 0xff845c][(i + 2 * Math.abs(j)) % 3],
        8,
        6,
      )
    }
  }
  model(parent, wood)
  model(parent, lights, true)
}
// Matching alcoves on wide displays. The edges crop away on a narrow phone.
function alcoves(parent: T.Group) {
  const s = new Skin()
  for (const side of [-1, 1]) {
    const x = side * 1.224
    for (const [w, c] of [
      [0.295, trim],
      [0.271, brass],
      [0.244, ivory],
      [0.22, 0x194367],
    ]) {
      s.ell([x, 0.21, 0.29 - w], [w, w, 0.029], c, 32, 20)
    }
    for (let i = 0; i < 8; i++) {
      const a = (tau * i) / 8
      s.tube((u) => [x + 0.18 * u * sin(a), 0.21 + 0.18 * u * cos(a), 0.127], 0.013, brass, 6, 7)
      s.ell([x + 0.18 * sin(a), 0.21 + 0.18 * cos(a), 0.127], [0.023, 0.023, 0.019], ivory, 8, 6)
    }
    s.ell([x, 0.21, 0.132], [0.065, 0.065, 0.038], brass)
    s.ell([x, 0.21, 0.164], [0.042, 0.042, 0.023], 0x2cfff1)
    // Velvet, shell-shaped window seats with piping and a pair of throw pillows.
    const y = -0.625
    for (let j = -4; j <= 4; j++) {
      const a = 0.273 * j
      const rib = (u: number): [number, number, number] => [
        x + 0.52 * u * sin(a),
        y + 0.42 * u * cos(a),
        0.013 + 0.03 * sin(u * pi),
      ]
      s.tube(rib, (u) => 0.036 + 0.048 * sin(u * pi * 0.77), j % 2 ? 0xc83e65 : 0xe35c73, 10, 9)
      s.ell(rib(1), [0.076, 0.071, 0.071], 0xff8b83)
      s.ell(rib(0.85), [0.014, 0.014, 0.016], ivory)
    }
    s.ell([x, y, 0.053], [0.491, 0.11, 0.201], 0xff945c, 26, 10)
    s.tube((u) => [x + 0.492 * cos(u * tau), y, 0.053 + 0.204 * sin(u * tau)], 0.009, ivory, 36, 6)
    for (const j of [-1, 1]) {
      s.ell([x + 0.234 * j, y + 0.112, 0.143], [0.143, 0.111, 0.071], j === side ? 0x22ccbf : 0xffdb77)
      s.ell([x + 0.234 * j, y + 0.112, 0.214], [0.016, 0.016, 0.011], ivory)
    }
    for (let i = 0; i < 3; i++) {
      const stem = (u: number): [number, number, number] => [
        side * (1.84 + 0.104 * i + 0.08 * sin(u * 7 + i)),
        u * (0.98 + 0.18 * i) - 0.74,
        0,
      ]
      s.tube(stem, 0.015, 0x148d85)
      for (let j = 0; j < 9; j++) {
        const [xx, yy, z] = stem(0.2 + 0.095 * j)
        s.grid(8, 4, (u, v) => [
          xx + u * 0.16 * (j % 2 ? -1 : 1),
          yy + 0.133 * u + 0.083 * (v - 0.5) * sin(pi * u),
          z + 0.026 * sin(pi * v),
          new T.Color(0x088482).lerp(new T.Color(0x7adb9b), u),
        ])
      }
    }
  }
  model(parent, s)
}
function lamp(g: T.Group) {
  const frame = new Skin(),
    light = new Skin()
  for (const side of [-1, 1]) {
    frame.ell([0, side * 0.53, 0], [0.46, 0.13, 0.46], brass)
    frame.ell([0, side * 0.61, 0], [0.37, 0.079, 0.37], ivory)
    frame.tube((u) => [side * (0.37 + 0.08 * sin(pi * u)), u - 0.5, 0.18], 0.037, brass, 12, 6)
  }
  frame.tube((u) => [0.17 * cos(pi * u), 0.62 + 0.18 * sin(pi * u), 0], 0.032, brass, 14, 7)
  light.ell([0, 0, 0], [0.42, 0.59, 0.42], 0xffffff, 20, 15)
  frame.ell([-0.19, 0.19, 0.37], [0.068, 0.13, 0.031], 0xffffff)
  model(g, frame)
  return dye(model(g, light, true))
}
function jewel(g: T.Group, i: number) {
  const s = new Skin()
  for (let j = -1; j <= 1; j++) {
    const tall = j === 0 ? 1.43 : 0.92
    const hue = [0x1484ff, 0xfc5683, 0x8a52ff][i]
    s.grid(
      4,
      6,
      (u, v) => {
        const r = u === 1 ? 0 : 0.235
        return [
          j * (0.31 + 0.23 * u) + r * cos(tau * v),
          -0.65 + tall * u,
          r * sin(tau * v),
          new T.Color(hue).lerp(new T.Color(0xfffad1), 0.2 * cos(v * 3 * pi) ** 2 + 0.8 * u * u),
        ]
      },
      false,
      true,
    )
  }
  model(g, s, true)
}
function treasure(id: string) {
  const g = new T.Group()
  if (id === 'nursery') {
    for (let i = 0; i < 2; i++) {
      const whale = new T.Group()
      coastal('whale', whale)(0, 100, true)
      whale.scale.setScalar(i ? 0.235 : 0.47)
      whale.position.set(i ? 0.15 : 0, i ? 0.43 : -0.04, i ? 0.15 : 0)
      g.add(whale)
    }
    const s = new Skin()
    s.ell([0, -0.5, 0], [0.72, 0.14, 0.47], 0x163660)
    s.ell([0, -0.41, 0], [0.67, 0.078, 0.45], 0xffcb63)
    model(g, s)
  } else if (id === 'Dot' || id === 'Sunny' || id === 'Poppy') {
    const a = id === 'Dot' ? clownfish() : id === 'Sunny' ? seahorse(g) : dolphin()
    if (!a.parent) g.add(a)
    a.scale.setScalar(id === 'Dot' ? 1.24 : id === 'Sunny' ? 0.74 : 0.58)
    a.rotation.y = -0.44
    a.position.y = 0.08
    const s = new Skin()
    s.ell([0, -0.56, 0], [0.61, 0.14, 0.42], 0x694388)
    s.ell([0, -0.48, 0], [0.56, 0.078, 0.42], 0xffcb63)
    for (let i = -2; i <= 2; i++)
      s.ell([0.172 * i, -0.531, 0.419 - 0.029 * i * i], [0.048, 0.048, 0.048], 0xfffae9)
    model(g, s)
  } else if (id === 'pearl') {
    const o = oyster()
    o.lid.rotation.x = -1.03
    o.pearl.position.y = 0.48
    o.g.scale.setScalar(0.87)
    o.g.position.y = -0.4
    o.g.rotation.x = 0.29
    g.add(o.g)
  } else if (id === 'star') {
    const a = starfish()
    a.scale.setScalar(1.12)
    g.add(a)
  } else if (id === 'guardian') {
    const a = animal('turtle')
    dress(a, true)
    a.scale.setScalar(0.81)
    a.rotation.set(0.42, -0.75, 0.03)
    g.add(a)
    const s = new Skin()
    s.ell([0, -0.47, 0], [0.6, 0.16, 0.48], brass)
    s.ell([0, -0.34, 0], [0.48, 0.08, 0.36], ivory)
    model(g, s)
  } else if (id === 'voyager') {
    const s = new Skin()
    s.ell([0, -0.31, 0], [0.73, 0.25, 0.32], 0x993731)
    s.ell([0, -0.22, 0], [0.74, 0.083, 0.33], brass)
    s.tube((u) => [0, u - 0.23, 0], 0.03, brass)
    for (const side of [-1, 1])
      s.grid(
        9,
        6,
        (u, v) => [
          side * (0.055 + 0.52 * (1 - u) * v),
          -0.12 + u * (side < 0 ? 0.82 : 0.63),
          0.18 * sin(v * pi),
          side < 0 ? ivory : 0xff7056,
        ],
        false,
      )
    model(g, s)
  } else jewel(g, id === 'rose' ? 1 : id === 'deep' ? 2 : 0)
  return g
}
function pot(id: string) {
  const g = new T.Group(),
    s = new Skin()
  s.ell([0, -0.5, 0], [0.48, 0.31, 0.41], 0x168fab)
  s.ell([0, -0.33, 0], [0.52, 0.092, 0.47], ivory)
  s.ell([0, -0.29, 0], [0.43, 0.044, 0.39], 0x342442)
  if (id === 'kelp') {
    for (let j = -5; j <= 5; j++)
      s.grid(14, 4, (u, v) => {
        const d = j * 0.103
        return [
          d * (0.28 + u) + 0.089 * sin(7 * u + j) + 0.14 * (v - 0.5) * sin(pi * u),
          -0.3 + u * (1.07 - 0.31 * Math.abs(d) + 0.12 * sin(j * 3)),
          0.12 * cos(j * 4 + u) + 0.061 * sin(v * pi),
          new T.Color(0x00838e).lerp(new T.Color(0xa7ff62), u),
        ]
      })
  } else {
    const a = planting(g, id === 'pink' ? 0 : id === 'gold' ? 1 : 2)
    a.scale.setScalar(id === 'gold' ? 0.75 : 0.91)
    a.position.y = -0.31
  }
  model(g, s)
  return g
}
function visitor(id: AnimalID) {
  const g = new T.Group()
  if (isNewcomer(id)) g.userData.animate = coastal(id, g)
  else if (id === 'horse') seahorse(g)
  else if (id === 'coral') planting(g, 0).position.y = -0.55
  else if (id === 'clown' || id === 'dolphin') g.add(id === 'clown' ? clownfish() : dolphin())
  else {
    const a = animal(id)
    dress(a, true, id === 'jelly')
    g.add(a)
  }
  return g
}
function brighten(g: T.Group) {
  g.traverse((o) => {
    if (o instanceof T.Mesh && o.material.name === 'ANIMAL') o.material.defines.FRY = 1
  })
}
export class ReefHome {
  root = new T.Group()
  private port = new T.Group()
  private shelf = new T.Group()
  private objects = furniture.map(() => new T.Group())
  private side = new T.Group()
  private newHome = true
  private stars: T.Group[] = []
  private store = new Map<string, T.Group>()
  private wall?: ReturnType<typeof dye>
  private light?: ReturnType<typeof dye>
  private bubbles?: ReturnType<typeof drift>
  private moment = [-10, -10, -10]
  private t = 0
  private arrived = 0
  private guest?: T.Group
  private options: Record<Item, string[]> = { lamp: themes, souvenir: [], planter: [] }
  chosen: Record<Item, string> = { lamp: 'lagoon', souvenir: 'blue', planter: 'kelp' }
  friend: AnimalID = 'turtle'
  visitors: AnimalID[] = []
  constructor() {
    this.root.visible = false
    try {
      const data = JSON.parse(localStorage.getItem(homeKey) ?? 'null')
      if (Array.isArray(data?.shown))
        for (const id of data.shown.slice(0, 16))
          if (typeof id === 'string' && id.length < 20) this.shown.add(id)
      if (isFriend(data?.friend)) {
        this.friend = data.friend
        this.newHome = false
      }
      for (const k of furniture) if (typeof data?.[k] === 'string') this.chosen[k] = data[k]
    } catch {}
  }
  private build() {
    this.root.add(this.port, this.shelf, this.side, ...this.objects)
    alcoves(this.side)
    this.wall = cabin(this.port)
    this.light = lamp(this.objects[0])
    rail(this.shelf)
    this.bubbles = drift(this.port, 17, 0.018, 0xb9ffff)
    for (let i = 0; i < friends.length; i++) {
      const a = (i - (friends.length - 1) / 2) * 0.222,
        x = 1.29 * sin(a),
        y = 1.29 * cos(a)
      const star = new Skin()
      star.grid(
        1,
        10,
        (u, v) => {
          const w = u * (Math.round(v * 10) % 2 ? 0.054 : 0.114)
          return [w * sin(tau * v), w * cos(tau * v), 0.038 * (1 - u), 0xffbc32]
        },
        false,
        true,
      )
      const part = model(this.port, star, true)
      part.position.set(x, y, 0.027)
      this.stars.push(part)
    }
    brighten(this.root)
  }
  private shown = new Set<string>()
  private rewards(d: Discoveries) {
    const souvenir: string[] = []
    if (d.hearts.has('pearl')) souvenir.push('pearl')
    if (d.hearts.has('star')) souvenir.push('star')
    if (d.charted) souvenir.push('voyager')
    if (d.deep) souvenir.push('deep')
    if (d.garden) souvenir.push('guardian')
    if (d.stories?.has('clown')) souvenir.push('Dot')
    if (d.stories?.has('horse')) souvenir.push('Sunny')
    if (d.stories?.has('dolphin')) souvenir.push('Poppy')
    if (d.reunited || (d.guardians ?? 0) >= 6) souvenir.push('nursery')
    const planter: string[] = []
    if (d.seen.has('coral')) planter.push('gold')
    if (d.garden) planter.push('aqua')
    return { souvenir, planter }
  }
  hasGift(d: Discoveries) {
    const { souvenir, planter } = this.rewards(d)
    return souvenir.some((id) => !this.shown.has(id)) || planter.some((id) => !this.shown.has(id))
  }
  gift(key: Item) {
    if (key !== 'lamp')
      return this.options[key]
        .slice(2)
        .reverse()
        .find((id) => !this.shown.has(id))
  }
  open(d: Discoveries) {
    if (!this.wall) this.build()
    this.visitors = [...new Set([...d.favorites, ...d.seen, ...friends])]
    this.stars.forEach((star, i) => (star.visible = i < d.seen.size))
    const earned = this.rewards(d)
    this.options.souvenir = ['blue', 'rose', ...earned.souvenir]
    this.options.planter = ['kelp', 'pink', ...earned.planter]
    if (this.newHome) {
      this.friend = this.visitors[0]
      if (this.options.souvenir.length > 2) this.chosen.souvenir = this.options.souvenir.at(-1)!
      if (this.options.planter.length > 2) this.chosen.planter = this.options.planter.at(-1)!
      this.newHome = false
    }
    for (const key of furniture) {
      if (!this.options[key].includes(this.chosen[key])) this.chosen[key] = this.options[key][0]
      this.display(key)
    }
    this.showFriend()
    this.save()
    this.root.visible = true
  }
  private save() {
    try {
      localStorage.setItem(
        homeKey,
        JSON.stringify({ ...this.chosen, friend: this.friend, shown: [...this.shown] }),
      )
    } catch {}
  }
  private cached(key: string, make: () => T.Group) {
    let item = this.store.get(key)
    if (!item) {
      item = make()
      brighten(item)
      this.store.set(key, item)
    }
    return item
  }
  private display(key: Item) {
    const obj = this.objects[furniture.indexOf(key)],
      id = this.chosen[key]
    if (key === 'lamp') {
      const i = themes.indexOf(id)
      this.wall!(paints[i])
      this.light!(bulbs[i])
    } else {
      if (this.options[key].indexOf(id) >= 2) this.shown.add(id)
      obj.clear()
      obj.add(this.cached(id, () => (key === 'planter' ? pot(id) : treasure(id))))
    }
  }
  swap(key: Item) {
    const list = this.options[key]
    this.chosen[key] = this.gift(key) ?? list[(list.indexOf(this.chosen[key]) + 1) % list.length]
    this.moment[furniture.indexOf(key)] = this.t
    this.display(key)
    this.save()
  }
  private showFriend() {
    this.guest?.removeFromParent()
    this.guest = this.cached(this.friend, () => visitor(this.friend))
    this.port.add(this.guest)
    this.arrived = this.t
  }
  next() {
    this.friend = this.visitors[(this.visitors.indexOf(this.friend) + 1) % this.visitors.length]
    this.showFriend()
    this.save()
  }
  frame(cam: T.PerspectiveCamera, dt: number, reduced: boolean) {
    const l = roomLayout(cam.aspect)
    const t = (this.t += dt)
    const d = 1.85
    cam.position.set(0, -4.65, 12)
    cam.rotation.set(0, 0, 0)
    this.root.position.set(0, -4.65, 12 - d)
    const tangent = Math.tan((cam.fov * pi) / 360)
    this.root.scale.setScalar(d * tangent)
    this.port.position.set(0, l.y, 0)
    this.port.scale.setScalar(l.radius)
    this.side.visible = cam.aspect > 0.82
    this.shelf.position.y = l.shelf - l.size * 0.99
    this.objects.forEach((o, i) => {
      const age = t - this.moment[i]
      const pop = reduced ? 0 : Math.exp(-6 * age) * sin(11 * age)
      const z = l.size * 0.59,
        k = 1 - z * tangent
      o.position.set((i - 1) * l.gap * k, l.shelf * k, z)
      o.scale.setScalar(l.size * k * (1 + 0.32 * pop))
      o.rotation.y = reduced ? 0 : 0.22 * sin(t + i) + pop
    })
    const a = this.guest!,
      id = this.friend
    const enter = reduced ? 0 : Math.max(0, 1 - (t - this.arrived) * 1.4) ** 2
    const scale = {
      turtle: 0.86,
      clown: 1.42,
      dolphin: 0.68,
      jelly: 0.87,
      horse: 0.93,
      manta: 0.32,
      coral: 0.92,
      octopus: 0.59,
      otter: 0.61,
      whale: 0.56,
    }[id]
    a.position.set(
      -1.98 * enter + (reduced || id === 'coral' ? 0 : 0.14 * sin(t)),
      id === 'jelly' ? 0.27 : id === 'coral' ? -0.07 : 0.056 * cos(t * 1.8),
      -0.79,
    )
    a.rotation.set(
      id === 'turtle' ? 0.24 : id === 'manta' ? 0.41 : 0,
      (id === 'manta' ? -1.57 : id === 'coral' ? 0 : -0.44) + 0.19 * sin(t * 0.95),
      0.044 * cos(t * 1.8),
      'YXZ',
    )
    a.scale.setScalar(scale * (1 + 0.79 * l.radius * tangent))
    const body = a.children[0] as T.Group
    if (isNewcomer(id)) a.userData.animate(t, 100, true)
    else if (id === 'clown' || id === 'dolphin') beat(body, t, id === 'dolphin')
    else if (id !== 'horse' && id !== 'coral') animateAnimal(body, t)
    this.bubbles?.((i) => {
      const age = (i * 0.311 + t * 0.135) % 1
      return [0.79 * sin(i * 2.4) + 0.04 * cos(t + i), 1.98 * age - 1, -0.21, sin(pi * age)]
    })
    return l
  }
}
