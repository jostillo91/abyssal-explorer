import { vaultArea } from './vaults.ts'
// A rolling window of deterministic seabed tiles. The height field is independent
// of loaded geometry so navigation, construction and saves work outside the view.
import * as T from 'three'
import { Batch, floor, rocks, invalidateRocks } from './world.ts'
import { clamp, clock, cos, noise, pi, sin, smooth, surface, tau } from './ocean.ts'

const clearings = [
  [0, -134, -43],
  [-25, -211, -87],
  [10, -303, -151],
  [0, -416, -241],
  [25, -515, -351],
  [-12, -605, -451],
]
export function deepFloor(x: number, z: number) {
  const d = -z
  const depth = 26.25 + 16.75 * smooth(90, 125, d) + 44 * smooth(146, 199, d) + 64 * smooth(220, 292, d)
  const axis = 13 * sin(d * 0.042) + 7 * sin(x * 0.05 + d * 0.082)
  const ridges = smooth(17, 70, Math.abs(x - axis) + 12 * sin(0.12 * d)) * smooth(105, 275, d)
  const bumps = (noise(x * 0.046, z * 0.041) - 0.5) * 6 + (noise(x * 0.128, z * 0.115) - 0.5) * 1.1
  const hills = (noise(x * 0.016, z * 0.025) - 0.5) * 11 + 1.6 * sin(0.173 * x + 0.043 * d)
  let y =
    -depth +
    smooth(86, 120, d) * (bumps + hills) +
    ridges * (19 + 18 * noise(x * 0.031, z * 0.03)) +
    12 * smooth(318, 364, d)
  // The first slope starts beyond the old northern edge. A winding low
  // channel links the three shelves, with ridges rising high on both sides.
  if (d > 355) {
    const ribbon = smooth(355, 398, d)
    const rift = smooth(434, 497, d)
    const abyss = smooth(534, 587, d)
    const mid = 25 * rift - 37 * abyss + 7 * sin(0.061 * (d - 416))
    const cross = Math.abs(x - mid) + 3.4 * sin(0.13 * d + 0.08 * x)
    const wall = smooth(11, 39, cross) * (12 + 19 * rift + 8 * noise(x * 0.075, d * 0.06))
    const shelves = 3.5 * sin(0.11 * d + 0.027 * x) + 7 * noise(0.033 * x, 0.072 * d) - 3.5
    const bottom = -241 - 110 * rift - 100 * abyss + 12 * smooth(623, 663, d)
    y += ribbon * (bottom + wall + bumps + shelves - y)
  }
  // A sheer descent leads onto a broad shelf. The maintenance port and
  // resonators stand on the ancient lava flow through its center.
  if (d > 650) {
    const wall = smooth(32, 84, Math.abs(x + 9 * sin(d * 0.065)))
    const chasm = smooth(753, 801, d) * smooth(930, 870, d) * smooth(36, 68, -x)
    const plain = -590 + smooth(32, 54, Math.abs(x - 6)) * (hills + bumps + wall * 43) - chasm * 156
    y += (plain - y) * smooth(650, 708, d)
    y += (-706 - y) * (1 - smooth(15, 27, Math.hypot(x + 81, z + 854)))
  }
  // A sheltered volcanic shelf east of the original map.
  if (x > 110) {
    const blend = smooth(110, 139, x) * smooth(92, 121, d) * (1 - smooth(202, 246, d))
    const relief =
      smooth(26, 48, Math.hypot(x - 170, z + 178)) * (1 - smooth(18, 0, Math.hypot(x - 151, z + 149)))
    y += (-54 + relief * (bumps + 1.4) - y) * blend
  }
  for (const [cx, cz, h] of clearings) {
    const r2 = (x - cx) ** 2 + (z - cz) ** 2
    if (r2 < 576) return h + (y - h) * smooth(cz < -375 ? 14 : 11, 24, Math.sqrt(r2))
  }
  return y
}
function reserved(x: number, z: number, margin: number) {
  if (Math.hypot(x + 81, z + 854) < 17 + margin) return true
  if (z < -700 + margin && z > -896 - margin && Math.abs(x - 5) < 33 + margin) return true
  if (x > 130 - margin && x < 204 + margin && z < -112 + margin && z > -191 - margin) return true
  if (vaultArea(x, z, margin)) return true
  return clearings.some(([a, b]) => {
    const dz = z - b
    if (b < -375 && Math.abs(x - a) < 4 + margin && dz > 0 && dz < 18 + margin) return true
    return (x - a) ** 2 + dz ** 2 < ((b < -375 ? 11 : 10) + margin) ** 2
  })
}
type Rock = (typeof rocks)[number]
type Tile = { x: number; z: number; objects: (T.Mesh | T.Points)[]; bounds: Rock[] }
const loaded = new Map<number, Tile>()
const span = 28,
  edge = -92
const color = (hex: string) => new T.Color(hex)
const stone = color('#776e8c'),
  deepStone = color('#488695'),
  basalt = color('#75565d')
const moon = color('#a3ecff'),
  azure = color('#217ed8'),
  glacial = color('#526bf1'),
  trunk = color('#3462a4'),
  rose = color('#ff317e'),
  mauve = color('#9e4eea'),
  plum = color('#432c6e'),
  blush = color('#ff98c3')
const orange = color('#ff6e14'),
  ember = color('#ffca4b'),
  foam = color('#92ffeb')
let silkMaterial: T.ShaderMaterial | undefined
let plumeMaterial: T.ShaderMaterial | undefined
function smoke(points: number[]) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  g.computeBoundingSphere()
  if (g.boundingSphere) g.boundingSphere.radius += 9
  plumeMaterial ??= new T.ShaderMaterial({
    uniforms: { tm: clock },
    transparent: true,
    depthWrite: false,
    vertexShader: `
    uniform float tm;
    varying float strength;
    varying vec3 ash;
    void main(){
      float seed=float(gl_VertexID)*41.41+position.x;
      float life=fract(seed+tm*.146);
      float width=.1+life*1.26;
      vec3 p=position+vec3(cos(seed)*width+life*life*1.7,life*7.7,sin(seed)*width);
      vec4 mv=viewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*mv;
      gl_PointSize=min(150.,(490.+life*1630.)/max(.1,-mv.z));
      strength=(1.-life)*smoothstep(.8,3.,-mv.z)*(1.-smoothstep(12.,34.,-mv.z));
      ash=mix(vec3(1.,.29,.03),vec3(.019,.017,.039),smoothstep(.0,.15,life));
    }`,
    fragmentShader: `
      varying float strength;
      varying vec3 ash;
      void main(){
       vec2 p=gl_PointCoord*2.-1.;
       gl_FragColor=vec4(ash,strength*(1.-smoothstep(.0,1.,dot(p,p)))*.54);
      }`,
  })
  return new T.Points(g, plumeMaterial)
}
function tile(scene: T.Scene, i: number, j: number): Tile {
  const left = i * span,
    near = edge - j * span
  let seed = (Math.imul(i + 39, 875391) ^ Math.imul(j + 183, 33791)) >>> 0
  const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const range = (lo: number, hi: number) => lo + (hi - lo) * rnd()
  const xPos = () => left + span * rnd(),
    zPos = () => near - span * rnd()
  const out: Tile = { x: left + span / 2, z: near - span / 2, objects: [], bounds: [] }
  const bed = new Batch(),
    stones = new Batch(),
    blades = new Batch(),
    silk = new Batch(),
    light = new Batch()
  const plumes: number[] = []
  function collider(x: number, y: number, z: number, w: number, h: number, d = w) {
    const shape = { x, y, z, w, h, d }
    rocks.push(shape)
    out.bounds.push(shape)
  }
  function oval(
    b: Batch,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: T.Color,
    rough = 0,
    k = 1,
  ) {
    const n = w > 1.5 ? 13 : w > 0.55 ? 8 : w < 0.125 ? 4 : 5
    b.grid(n, Math.max(2, Math.ceil(n * 0.5)), (u, v) => {
      const a = u * tau,
        bend = sin(pi * v),
        ny = cos(pi * v)
      const r = bend * (1 + rough * (0.35 * sin(3 * a + y) + 0.32 * cos(ny * 8 + a) + 0.33 * range(-1, 1)))
      b.point(
        x + w * r * cos(a),
        y + h * ny,
        z + d * r * sin(a),
        c,
        k * (0.27 + 0.61 * (1 - v) + 0.12 * rnd()),
      )
    })
  }
  function crag(x: number, z: number, r: number, h: number) {
    const y = floor(x, z)
    const c = z < -470 ? plum : z < -375 ? trunk : z < -247 ? deepStone : z < -168 ? basalt : stone
    oval(stones, x, y, z, r, h, r * 0.79, c, 0.17, 1.3)
    if (r > 0.68) collider(x, y, z, r, h, r * 0.79)
    if (h > 4) {
      // Smaller shoulders at the foot break up the outline.
      for (let k = 0; k < 3; k++) {
        const ang = k * 2.4
        const a = x + r * 0.94 * cos(ang),
          b = z + r * 0.76 * sin(ang)
        const size = r * range(0.27, 0.5),
          height = h * range(0.27, 0.66)
        const base = floor(a, b)
        oval(stones, a, base, b, size, height, size, c, 0.19)
        collider(a, base, b, size, height)
      }
    }
  }
  const amber = color('#f6a447'),
    kelpLeaf = color('#659f4f'),
    kelpTip = color('#b6c954')
  function kelp(x: number, z: number, h: number) {
    const y = floor(x, z) - 0.27,
      phase = rnd() * tau
    const xAt = (v: number) => x + (sin(v * 6 + phase) - sin(phase)) * 0.06 * h + 0.74 * v
    const zAt = (v: number) => z + (cos(v * 8 + phase) - cos(phase)) * 0.037 * h
    blades.grid(4, 18, (u, v) => {
      const r = 0.115 - 0.092 * v
      blades.point(
        xAt(v) + r * cos(u * tau),
        y + v * h,
        zAt(v) + r * sin(u * tau),
        kelpLeaf,
        0.31 + 0.79 * v,
        v * 2,
      )
    })
    for (let n = 0; n < 17; n++) {
      const v = (n + 0.5) / 17,
        a = phase + n * 2.4,
        l = h * range(0.09, 0.21) * (0.49 + sin(pi * v) * 0.55)
      const xx = xAt(v),
        zz = zAt(v)
      const c = n % 4 ? kelpLeaf : kelpTip
      blades.grid(
        2,
        6,
        (u, t) => {
          const bulge = sin(t * pi) ** 0.64,
            d = l * t * 0.83
          const w = (u - 0.5) * 0.18 * l * bulge * (1 + 0.2 * sin(t * 14 + phase))
          const height = l * (0.63 * t + 0.089 * sin(t * 6) + 0.041 * cos(u * pi * 2) * bulge)
          blades.point(
            xx + d * cos(a) + w * sin(a),
            y + v * h + height,
            zz + d * sin(a) - w * cos(a),
            c,
            0.27 + 0.58 * v + 0.45 * t,
            v * 2 + 1.4 * t,
          )
        },
        false,
      )
      if (n % 3 === 0) oval(light, xx, y + v * h, zz, 0.119, 0.19, 0.119, amber, 0, 0.49)
    }
  }
  function smoker(x: number, z: number, h: number, r: number) {
    const y = floor(x, z)
    const ring = [1.7, 1.25, 1, 0.84, 0.92, 0.69, 0.82, 0.49, 0.46]
    const tint = color('#a36544')
    stones.grid(13, 8, (u, v, i, j) => {
      const a = u * tau
      const radius = r * ring[j] * (1 + 0.085 * cos(a * 5) + 0.05 * cos(a * 2)) * range(0.94, 1.06)
      const height = h * [-0.45, 0.04, 0.19, 0.34, 0.4, 0.72, 0.79, 0.93, 1][j]
      stones.point(
        x + radius * cos(a),
        y + height,
        z + radius * sin(a),
        j === 8 ? tint : basalt,
        range(0.55, 1.24),
      )
    })
    light.grid(13, 2, (u, v, i, j) => {
      const a = u * tau,
        w = r * [0.5, 0.37, 0.015][j]
      light.point(
        x + w * cos(a),
        y + h + [-0.038, 0.02, -0.05][j],
        z + w * sin(a),
        j === 1 ? ember : orange,
        0.56 + rnd() * 0.44,
      )
    })
    for (let k = 0; k < 3; k++) {
      const t = range(0, tau)
      light.grid(
        1,
        7,
        (u, v) => {
          const a = t + 0.27 * sin(v * 13) + u * 0.09,
            radius = r * ring[Math.round(v * 6) + 1] * 1.016
          light.point(
            x + cos(a) * radius,
            y + h * (0.06 + 0.8 * v),
            z + sin(a) * radius,
            orange,
            0.35 + 0.64 * rnd(),
          )
        },
        false,
      )
    }
    for (let k = 0; k < 26; k++) plumes.push(x, y + h, z)
    collider(x, y + h * 0.29, z, r * 1.11, h * 0.64)
    collider(x, y + h * 0.86, z, r * 0.69, h * 0.21)
  }
  function vent(x: number, z: number) {
    smoker(x, z, range(6.4, 10), range(1.2, 1.65))
    for (let i = 0; i < 5; i++) {
      const a = i * 2.4,
        b = range(1.32, 2.3)
      smoker(x + b * cos(a), z + b * sin(a), range(1.5, 5.1), range(0.34, 0.77))
    }
    for (let i = 0; i < 6; i++) {
      const a = (i * tau) / 6,
        stroke = rnd()
      light.grid(
        1,
        17,
        (u, v) => {
          const t = a + 0.12 * sin(11 * v + stroke * 5) + 0.045 * sin(v * 37),
            r = v * range(5.2, 5.34)
          const w = u * (1 - v) * range(0.09, 0.45),
            px = x + cos(t) * r + w * sin(t),
            pz = z + sin(t) * r - w * cos(t)
          light.point(px, floor(px, pz) + 0.058, pz, orange, (1 - v) * 1.4)
        },
        false,
      )
    }
  }
  const mint = color('#15dccc'),
    orchid = color('#a24df6'),
    cobalt = color('#2278ff')
  function canopy(x: number, z: number, h: number, r: number) {
    const y = floor(x, z),
      tilt = r * range(-0.25, 0.25)
    const shell = rnd() < 0.5 ? orchid : cobalt
    const ripples = rnd() * tau
    stones.grid(h > 2 ? 9 : 5, h > 2 ? 6 : 3, (u, v) => {
      const a = tau * u,
        w = r * (0.073 + 0.28 * (1 - sin(pi * v)) ** 4 + 0.013 * sin(5 * a))
      stones.point(
        x + tilt * v + w * cos(a),
        y + h * (v * 1.19 - 0.19),
        z + w * sin(a),
        deepStone,
        0.37 + 0.96 * v,
      )
    })
    const width = [0.05, 0.42, 0.72, 0.98, 1, 0.97, 0.76, 0.47, 0.02]
    const level = [-0.21, -0.17, -0.15, -0.08, 0.01, 0.083, 0.28, 0.41, 0.46]
    light.grid(h > 2 ? 24 : 8, h > 2 ? 8 : 4, (u, v, i, row) => {
      const j = h > 2 ? row : row * 2
      const a = tau * u,
        rad = r * width[j] * (1 + 0.061 * sin(6 * a + ripples) + 0.038 * cos(9 * a))
      const dy = r * (level[j] + width[j] * (0.13 * sin(a + ripples) + 0.063 * sin(5 * a)))
      const tint = j === 4 ? foam : j < 4 ? mint : shell
      const brightness = [0.06, 0.17, 0.24, 0.44, 0.88, 0.58, 0.4, 0.23, 0.11][j]
      light.point(
        x + tilt + rad * cos(a),
        y + h + dy,
        z + rad * sin(a),
        tint,
        brightness * (i % 2 === 0 ? 0.74 : 1),
      )
    })
    if (h > 2) {
      collider(x + tilt * 0.5, y + h * 0.5, z, 0.14 * r, 0.52 * h)
      collider(x + tilt, y + h + 0.075 * r, z, r, 0.39 * r)
      for (let i = 0; i < 12; i++) {
        const a = (tau * i) / 12,
          d = r * 0.77,
          l = h * range(0.07, 0.4)
        const xx = x + tilt + cos(a) * d,
          zz = z + sin(a) * d
        light.grid(
          1,
          5,
          (u, v) => {
            const w = (u - 0.5) * r * 0.019
            light.point(
              xx + w * cos(a) + 0.085 * r * sin(5 * v + a),
              y + h - r * 0.03 - v * l,
              zz + w * sin(a),
              mint,
              0.27 + 0.46 * v,
            )
          },
          false,
        )
        oval(
          light,
          xx + 0.085 * r * sin(5 + a),
          y + h - r * 0.03 - l,
          zz,
          0.023 * r,
          0.056 * r,
          0.023 * r,
          foam,
        )
      }
    }
  }
  // These colonies form a canopy of undulating, edge-lit membranes.
  // The individual strips share their roots with a single tapered trunk.
  function ribbonTree(x: number, z: number, h: number) {
    const y = floor(x, z),
      phase = rnd() * tau,
      r = h * 0.044
    const xx = (t: number) => x + 0.41 * t * sin(7 * t + phase)
    const zz = (t: number) => z + 0.48 * t * cos(5 * t + phase)
    const radius = (t: number) => r * (0.29 + 0.46 * (1 - t) + 0.82 * Math.exp(-t * 9))
    stones.grid(12, 14, (u, v) => {
      const t = 1.17 * v - 0.17,
        a = u * tau
      const w = radius(Math.max(0, t)) * (0.85 + 0.22 * cos(5 * a + 5 * t))
      stones.point(xx(t) + w * cos(a), y + t * h, zz(t) + w * sin(a), trunk, 0.3 + 0.64 * v)
    })
    collider(x, y + h * 0.32, z, r * 0.87, h * 0.58)
    collider(xx(0.88), y + h * 0.88, zz(0.88), r * 0.53, h * 0.16)
    for (let n = 0; n < 8; n++) {
      const a = phase + n * 2.4,
        base = 0.33 + n * 0.089,
        rad = range(1.7, 2.48),
        l = range(0.24, 0.49) * h
      const ox = xx(base),
        oy = y + base * h,
        oz = zz(base)
      const tint = n % 3 ? azure : glacial
      silk.grid(
        4,
        14,
        (u, t, i) => {
          const twist = a + sin(5 * t + n) * 0.42 + t * 0.45
          const bend = sin(pi * t),
            reach = rad * (1 - (1 - t) ** 2) + 0.24 * sin(8 * t)
          const w = 0.06 + 0.64 * bend * bend
          const offset = (u - 0.5) * w
          const rib = 0.17 * bend * cos(u * tau)
          const px = ox + cos(twist) * (reach + rib) - sin(twist) * offset
          const pz = oz + sin(twist) * (reach + rib) + cos(twist) * offset
          const py = oy + l * (0.67 * t + 0.36 * sin(t * pi * 0.88)) + 0.42 * offset
          const rim = i === 0 || i === 4
          const brightness = (0.13 + 0.5 * bend + 0.26 * t) * (rim ? 0.47 : i === 2 ? 0.13 : 0.026)
          silk.point(px, py, pz, rim ? moon : tint, brightness, t * 1.25)
        },
        false,
      )
      // Short seed chains and trailing filaments hang below the brighter fronds.
      const endX = ox + cos(a) * rad * 0.82,
        endZ = oz + sin(a) * rad * 0.82
      const length = range(1.8, 4.6)
      silk.grid(
        1,
        10,
        (u, t) => {
          const d = t < 0.31 ? 1 - ((0.31 - t) / 0.31) ** 2 : 1
          const w = (u - 0.5) * (0.038 + 0.09 * sin(t * pi) ** 3)
          silk.point(
            ox + (endX - ox) * d + w + 0.14 * sin(6 * t),
            oy + 1.2 * sin(t * pi) - length * t * t,
            oz + (endZ - oz) * d - w,
            azure,
            0.13 + 0.22 * sin(9 * pi * t) ** 8,
            t * 0.84,
          )
        },
        false,
      )
    }
  }
  // Fluted black coral needles with spiraling neon seams and a hollow rose crown.
  function spire(x: number, z: number, h: number, r: number) {
    const y = floor(x, z),
      phase = rnd() * tau,
      lean = r * 0.52
    const px = (t: number) => x + lean * cos(phase) * t * t
    const pz = (t: number) => z + lean * sin(phase) * t * t
    const width = (t: number) => r * (1.28 - 0.87 * t + 0.19 * cos(5.7 * t) + 0.045 * sin(t * 22))
    const skin = (t: number, a: number) =>
      width(t) * (0.86 + 0.088 * cos(7 * a - 3 * t) + 0.048 * cos(11 * a))
    stones.grid(18, 14, (u, v) => {
      const t = 1.16 * v - 0.16,
        a = u * tau,
        w = skin(t, a)
      stones.point(px(t) + w * cos(a), y + t * h, pz(t) + w * sin(a), plum, 0.32 + v * 0.64)
    })
    collider(x, y + h * 0.18, z, r * 1.24, h * 0.51)
    collider(px(0.66), y + h * 0.68, pz(0.66), r * 0.61, h * 0.43)
    for (let n = 0; n < 5; n++) {
      const ang = phase + (n * tau) / 5
      light.grid(
        2,
        17,
        (u, t, i) => {
          const a = ang + 0.45 * t + 0.09 * sin(10 * t + ang) + (u - 0.5) * (0.072 + 0.061 * t)
          const w = skin(t, a) * 1.06
          light.point(
            px(t) + w * cos(a),
            y + t * h,
            pz(t) + w * sin(a),
            i === 1 ? rose : mauve,
            0.14 + 0.47 * t,
          )
        },
        false,
      )
    }
    const tipX = px(1),
      tipZ = pz(1),
      tipY = y + h
    light.grid(24, 4, (u, v, i, j) => {
      const a = tau * u,
        w = r * [0.59, 0.64, 0.54, 0.35, 0.001][j]
      const yy = tipY + r * [-0.22, 0.045, 0.12, -0.11, -0.15][j] + sin(a * 6) * 0.08 * w
      light.point(
        tipX + w * cos(a),
        yy,
        tipZ + w * sin(a),
        j === 2 ? blush : rose,
        [0.02, 0.38, 0.72, 0.12, 0.022][j],
      )
    })
    for (let n = 0; n < 11; n++) {
      const a = phase + (n * tau) / 11,
        l = r * range(0.85, 2.7)
      silk.grid(
        2,
        6,
        (u, t, i) => {
          const b = a + 0.46 * t,
            d = r * (0.46 + sin(1.79 * t) * 0.79),
            w = (u - 0.5) * r * 0.37 * (1 - t * t)
          silk.point(
            tipX + d * cos(b) + w * sin(b),
            tipY + t * t * l - 0.17 * r,
            tipZ + d * sin(b) - w * cos(b),
            i === 1 ? rose : mauve,
            0.04 + 0.37 * t,
            t * 0.86,
          )
        },
        false,
      )
    }
    // Smaller sibling growths occupy the base around the main spire.
    for (let n = 0; n < 5; n++) {
      const a = n * 2.4 + phase,
        xx = x + r * 1.13 * cos(a),
        zz = z + r * 1.13 * sin(a),
        yy = floor(xx, zz)
      const length = h * range(0.11, 0.33)
      light.grid(7, 5, (u, v, i, j) => {
        const d = r * [0.32, 0.29, 0.22, 0.2, 0.16, 0.008][j]
        light.point(
          xx + cos(u * tau) * d + 0.45 * v * cos(a),
          yy + length * (1.2 * v - 0.2),
          zz + sin(u * tau) * d + 0.45 * v * sin(a),
          j > 3 ? rose : mauve,
          [0.002, 0.005, 0.01, 0.05, 0.34, 0.66][j],
        )
      })
    }
  }
  function bouquet(x: number, z: number, pink: boolean) {
    const y = floor(x, z) - 0.07
    for (let k = 0; k < 12; k++) {
      const a = k * 2.4,
        h = range(0.58, 2.27),
        radius = range(0.36, 1.24)
      const c = pink ? rose : azure
      silk.grid(
        2,
        6,
        (u, v, i) => {
          const w = (u - 0.5) * 0.28 * sin(v * pi) ** 0.56,
            d = radius * v ** 0.62
          silk.point(
            x + cos(a) * d + sin(a) * w,
            y + h * v,
            z + sin(a) * d - cos(a) * w,
            i === 1 ? c : pink ? mauve : moon,
            0.018 + v ** 4 * 0.56,
            v * 0.74,
          )
        },
        false,
      )
    }
  }
  // Deep walls carry taller pinnacles. Keep landmarks open even on tile borders.
  for (let n = 0; n < 31; n++) {
    const x = xPos(),
      z = zPos(),
      big = n < 4,
      r = big ? range(1.76, 4.9) : range(0.14, 0.77)
    if (!reserved(x, z, 1.62 * r)) crag(x, z, r, big ? r * range(1.4, 4.9) : r * range(0.6, 1.3))
  }
  for (let n = 0; n < 11; n++) {
    const x = xPos(),
      z = zPos()
    if (reserved(x, z, z < -247 ? 7.6 : 5)) continue
    if (z < -375) {
      if (n < 6 && z > -470) ribbonTree(x, z, range(10, 23))
      else if (n < 6) spire(x, z, range(8, 26), range(1.1, 2.2))
      else bouquet(x, z, z < -470)
    } else if (z > -168) {
      kelp(x, z, range(8, 21))
      kelp(x + 1.1, z - 0.73, range(3, 11))
    } else if (z > -247) {
      if (n < 4) vent(x, z)
      else
        for (let s = 0; s < 7; s++) {
          const xx = x + range(-1, 1),
            zz = z + range(-1, 1)
          oval(
            light,
            xx,
            floor(xx, zz),
            zz,
            0.26,
            range(0.24, 0.95),
            0.26,
            s % 3 ? orange : ember,
            0.18,
            0.65,
          )
        }
    } else {
      const h = range(3.5, 13)
      canopy(x, z, h, h * range(0.26, 0.46))
      for (let k = 0; k < 3; k++) {
        const a = 2.4 * k,
          d = range(0.72, 2.65)
        canopy(x + cos(a) * d, z + sin(a) * d, range(0.5, 1.9), range(0.34, 0.91))
      }
    }
  }
  // Low tide gardens trace the path between pearls. Their glowing roe and
  // flowering fronds sit below the research ship's keel.
  if (near < -729 && near > -913 && left >= -56 && left <= 28) {
    const turquoise = color('#12d5ce'),
      opal = color('#fed9af')
    for (let n = 0; n < 23; n++) {
      const x = xPos(),
        z = zPos(),
        y = floor(x, z)
      if (z > -753 || Math.abs(x) > 32 || Math.abs(x) < 2.2 || !reserved(x, z, 0)) continue
      const wide = range(0.5, 1.72),
        tall = wide * 0.39
      oval(stones, x, y, z, wide, tall, wide * 0.81, deepStone, 0.42, 1.6)
      if (n % 3 === 0) bouquet(x + 0.63 * wide, z + 0.2, n % 2 === 0)
      for (let k = 0; k < 7; k++) {
        const a = k * 2.4,
          d = wide * (0.32 + 0.106 * k)
        const X = x + d * cos(a),
          Z = z + 0.78 * d * sin(a),
          h = tall * Math.sqrt(1 - (d / wide) ** 2)
        if (k < 4) {
          const w = range(0.14, 0.36)
          oval(stones, X, y + h, Z, w, w * 0.46, w, n % 2 ? rose : plum, 0.33, 1.4)
          oval(
            light,
            X,
            y + h + w * 0.4,
            Z,
            w * 0.65,
            w * 0.19,
            w * 0.61,
            n % 2 ? rose : turquoise,
            0.1,
            0.38,
          )
        } else {
          const s = range(0.063, 0.16)
          oval(light, X, y + h + 0.032, Z, s, s * 1.39, s, n % 2 ? opal : moon, 0.14, 1.26)
        }
      }
    }
  }
  // Living screen around the derelict. Leave a clear path down each hatch axis.
  if (left > 100) {
    for (let j = 0; j < 12; j++)
      for (const sign of [-1, 1]) {
        const x = 170 + sign * (31 + 2 * cos(j)),
          z = -132 - j * 5
        if (x >= left && x < left + span && z <= near && z > near - span) ribbonTree(x, z, range(8, 20))
      }
    for (let j = 0; j < 32; j++) {
      const x = xPos(),
        z = zPos()
      if (z < -110 && z > -204) bouquet(x, z, j % 5 === 0)
    }
  }
  // Frame the three landmarks without blocking the approach to the terminal.
  const contains = (x: number, z: number) => x >= left && x < left + span && z <= near && z > near - span
  for (const sign of [-1, 1]) {
    for (let j = 0; j < 38; j++) {
      const x = sign * (4.4 + 3.1 * cos(j * 3.2) ** 2 + 1.23 * sin(j * 2.1)),
        z = -127 - j * 0.48
      if (contains(x, z)) kelp(x, z, range(3, 16))
    }
    for (const [x, z] of [
      [-25 + sign * 7, -208],
      [-25 + sign * 10, -216],
      [-25 + sign * 5, -221],
    ]) {
      if (contains(x, z)) vent(x, z)
    }
    for (let j = 0; j < 12; j++) {
      const x = 10 + sign * (6.8 + 1.68 * sin(j * 5)),
        z = -297 - 1.36 * j
      if (contains(x, z))
        canopy(x, z, j % 3 ? range(0.7, 3) : range(4.5, 10), j % 3 ? range(0.4, 1.22) : range(1.34, 3.5))
    }
  }
  for (const [cx, cz] of clearings) {
    if (cz > -375) continue
    for (const sign of [-1, 1]) {
      // A luminous colonnade frames each arrival from the south.
      for (let k = 0; k < 4; k++) {
        const x = cx + sign * (14.6 + 1.4 * sin(k * 2.7)),
          z = cz + 10 - k * 8
        if (!contains(x, z)) continue
        if (cz > -470) ribbonTree(x, z, range(13, 21))
        else spire(x, z, range(13, 26), range(1.6, 2.1))
      }
      for (let k = 0; k < 9; k++) {
        const x = cx + sign * (12.6 + 0.4 * sin(k * 2.2)),
          z = cz + 13 - k * 3
        if (contains(x, z)) bouquet(x, z, cz < -470)
      }
    }
  }
  const gravel = color('#8aa5a5'),
    iron = color('#bb826e'),
    silt = color('#867aa5'),
    ice = color('#4175ab'),
    beryl = color('#773883')
  bed.grid(
    24,
    24,
    (u, v) => {
      const x = left + span * u,
        z = near - span + span * v
      const c = gravel
        .clone()
        .lerp(iron, smooth(-149, -181, z))
        .lerp(silt, smooth(-230, -255, z))
        .lerp(ice, smooth(-375, -389, z))
        .lerp(beryl, smooth(-457, -482, z))
        .lerp(ice, smooth(-650, -718, z))
      let occlusion = 1
      for (const a of out.bounds) {
        if (Math.abs(a.x - x) > a.w + 1) continue
        const radius = ((x - a.x) / (a.w + 0.3)) ** 2 + ((z - a.z) / (a.d + 0.3)) ** 2
        occlusion = Math.min(occlusion, clamp(0.51 * radius, 0.21, 1))
      }
      bed.point(x, floor(x, z), z, c, occlusion * (0.47 + 0.46 * noise(x * 0.32, z * 0.28)))
    },
    false,
  )
  for (const [batch, type] of [
    [bed, 'SAND'],
    [stones, 'STONE'],
    [blades, 'SWAY'],
    [light, 'GLOW'],
  ] as const) {
    if (batch.indices.length) out.objects.push(batch.mesh(type))
  }
  if (silk.indices.length) {
    if (!silkMaterial) {
      silkMaterial = surface('GLOW')
      silkMaterial.defines.SWAY = 1
    }
    const mesh = silk.mesh('GLOW')
    mesh.material = silkMaterial
    out.objects.push(mesh)
  }
  if (plumes.length) out.objects.push(smoke(plumes))
  for (const object of out.objects) {
    object.userData.chunk = true
    scene.add(object)
  }
  return out
}
export function stream(scene: T.Scene, cam: T.Vector3) {
  if (cam.z > -23 && !loaded.size) return
  // An extra tile of hysteresis prevents repeated resource creation at boundaries.
  for (const [key, t] of loaded) {
    if ((t.x - cam.x) ** 2 + (t.z - cam.z) ** 2 < 96 * 96) continue
    for (const o of t.objects) {
      o.removeFromParent()
      o.geometry.dispose()
    }
    for (const b of t.bounds) {
      const index = rocks.indexOf(b)
      if (index >= 0) rocks.splice(index, 1)
    }
    invalidateRocks()
    loaded.delete(key)
  }
  const cx = Math.floor(cam.x / span),
    cz = Math.floor((edge - cam.z) / span)
  let prefetch: [number, number, number] | undefined
  let best = 76 * 76
  for (let i = Math.max(cx - 3, -6); i <= Math.min(cx + 3, 9); i++) {
    for (let j = Math.max(cz - 3, 0); j <= Math.min(cz + 3, 32); j++) {
      const key = (i + 6) * 40 + j
      if (loaded.has(key)) continue
      const dx = (i + 0.5) * span - cam.x,
        dz = edge - (j + 0.5) * span - cam.z
      const dist = dx * dx + dz * dz
      if (dist <= 42 * 42) loaded.set(key, tile(scene, i, j))
      else if (dist < best) {
        best = dist
        prefetch = [key, i, j]
      }
    }
  }
  // Prioritize safety on teleports and spread distant scenery over subsequent frames.
  if (prefetch) loaded.set(prefetch[0], tile(scene, prefetch[1], prefetch[2]))
}
