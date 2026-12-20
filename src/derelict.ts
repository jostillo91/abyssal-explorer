// Caldera's three pressure chambers share a service spine and pressure bulkheads.
// All coordinates are in deck space. Keep the windows empty for the ocean pass.
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

type Pt = [number, number, number]
const { PI, sin, cos } = Math,
  turn = PI * 2
const soot = 0x0a1220,
  black = 0x101d27,
  frame = 0x273845,
  steel = 0x556776,
  panel = 0x90a6ab,
  ice = 0xd5f9ff,
  copper = 0xb76e41,
  lemon = 0xffdb75,
  emergency = 0xff6035,
  cyan = 0x69f3ff,
  pearl = 0xc4d1c5,
  sides = [-1, 1]

export function derelict(kind: 'turbine' | 'nursery' | 'archive', powered: boolean): T.Group {
  const engine = kind === 'turbine',
    garden = kind === 'nursery'
  const motif = engine ? 0xffa137 : garden ? 0x57ffc2 : 0x86adff
  const enamel = engine ? 0xc46836 : garden ? 0x16786d : 0x435697
  const lamp = powered ? ice : engine ? 0xff933e : garden ? 0x68bf88 : 0x736ade
  const status = powered ? 0x72ffcd : emergency
  const metal: T.BufferGeometry[] = [],
    lights: T.BufferGeometry[] = []
  const axis = new T.Vector3(0, 1, 0)
  function part(g: T.BufferGeometry, p: Pt, tint: number, lit = false) {
    if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, k) => k))
    g.deleteAttribute('uv')
    g.translate(...p)
    const attr = g.attributes.position,
      n = g.attributes.normal
    const rgb = new Float32Array(attr.count * 3)
    const c = new T.Color(tint)
    for (let j = 0; j < attr.count; j++) {
      const x = attr.getX(j),
        y = attr.getY(j),
        z = attr.getZ(j)
      const edge = Math.min(1, Math.abs(x) / 4)
      const wear = 0.5 + 0.25 * cos(12 * x + 4 * z - y) + 0.25 * sin(z * 9 + x + y * 4)
      const light = lit
        ? 1
        : (0.8 + 0.15 * n.getY(j) + 0.12 * wear) *
          (powered ? 1 : 0.66) *
          (1 - edge * edge * 0.18) *
          (1 - 0.46 * Math.exp(-4 * Math.max(0, y)))
      rgb[j * 3] = c.r * light
      rgb[j * 3 + 1] = c.g * light
      rgb[j * 3 + 2] = c.b * light
    }
    g.setAttribute('color', new T.BufferAttribute(rgb, 3))
    ;(lit ? lights : metal).push(g)
  }
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
    lit = false,
    rz = 0,
    rx = 0,
    ry = 0,
  ) {
    const g = new T.BoxGeometry(w, h, d)
    if (rz) g.rotateZ(rz)
    if (rx) g.rotateX(rx)
    if (ry) g.rotateY(ry)
    part(g, [x, y, z], c, lit)
  }
  function pipe(a: Pt, b: Pt, r: number, c: number, lit = false, n = 8, rEnd = r) {
    const start = new T.Vector3(...a),
      delta = new T.Vector3(...b).sub(start)
    const center = start.addScaledVector(delta, 0.5).toArray()
    const g = new T.CylinderGeometry(rEnd, r, delta.length(), n)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(axis, delta.normalize()))
    part(g, center, c, lit)
  }
  function ring(p: Pt, r: number, w: number, c: number, lit = false, rx = 0, ry = 0) {
    part(new T.TorusGeometry(r, w, 6, 40).rotateX(rx).rotateY(ry), p, c, lit)
  }
  function cable(points: Pt[], r: number, color: number, lit = false) {
    const path = new T.CatmullRomCurve3(points.map((a) => new T.Vector3(...a)))
    part(new T.TubeGeometry(path, points.length * 3, r, 5, false), [0, 0, 0], color, lit)
  }
  function bulb(p: Pt, w: number, h: number, d: number, c: number, lit: boolean, angle = 0) {
    part(new T.SphereGeometry(1, 8, 5).scale(w, h, d).rotateZ(angle), p, c, lit)
  }

  // Inset service plates and flush deck guides.
  box(0, -0.117, 0, 8, 0.17, 12, soot)
  box(0, 4.29, 0, 8, 0.18, 12, soot)
  for (let j = 0; j < 12; j++) {
    const z = j - 5.5
    box(0, -0.036, z, 1.91, 0.066, 0.978, j % 3 ? steel : 0x657680)
    box(0, 4.13, z, 1.25, 0.15, 0.962, frame)
    for (const s of sides) {
      box(s * 1.83, -0.038, z, 1.63, 0.065, 0.974, frame)
      box(s * 3.34, -0.032, z, 1.31, 0.059, 0.99, black)
      box(s * 1.135, 0.002, z, 0.056, 0.009, 0.928, enamel)
      box(s * 0.903, 0.002, z, 0.05, 0.01, 0.64, j % 3 || powered ? lamp : black, true)
      box(s * 0.174, 0.003, z, 0.072, 0.009, 0.35, motif, j % 3 === 0, 0, 0, -s * 0.91)
      box(s * 0.72, 0.002, z + 0.34, 0.19, 0.01, 0.052, soot)
      for (let n = -2; n <= 2; n++) box(s * 2.23, 0.001, z + 0.152 * n, 0.53, 0.014, 0.081, soot)
      box(s * 1.14, 4.11, z, 0.93, 0.17, 0.987, steel)
      box(s * 1.16, 4.006, z, 0.48, 0.065, 0.87, soot)
      box(
        s * 1.16,
        3.967,
        z,
        0.244,
        0.02,
        0.67,
        j % 4 === 1 || powered ? lamp : steel,
        j % 4 === 1 || powered,
      )
      box(s * 2.92, 4.13, z, 1.72, 0.13, 0.98, frame)
    }
  }
  // Blast braces, inset windows with safety bars, cable trays.
  for (const s of sides) {
    for (let i = 0; i < 4; i++) {
      const x = s * (1.78 + 0.156 * i)
      pipe([x, 3.995, -5.98], [x, 3.995, 5.98], 0.066, i === 2 ? copper : steel)
    }
    box(s * 3.95, 0.47, 0, 0.18, 0.96, 12, frame)
    box(s * 3.95, 3.67, 0, 0.18, 1.15, 12, frame)
    box(s * 3.815, 3.11, 0, 0.24, 0.16, 12, soot)
    box(s * 3.815, 0.95, 0, 0.24, 0.16, 12, soot)
    pipe([s * 3.62, 1.1, -5.99], [s * 3.62, 1.1, 5.99], 0.046, enamel)
    for (let j = 0; j <= 6; j++) {
      const z = (j - 3) * 1.944
      box(0, 3.96, z, 5.52, 0.196, 0.19, black)
      box(s * 3.21, 3.49, z, 1.53, 0.258, 0.206, steel, false, -s * 0.789)
      box(s * 3.1, 3.38, z, 1.12, 0.08, 0.208, enamel, false, -s * 0.789)
      box(s * 3.7, 1.793, z, 0.386, 2.46, 0.24, steel)
      box(s * 3.45, 1.91, z, 0.15, 2.14, 0.188, frame)
      box(s * 3.13, 0.469, z, 1.51, 0.262, 0.264, steel, false, s * 0.667)
      box(s * 2.87, 0.37, z, 0.472, 0.725, 0.414, black)
      box(s * 2.617, 0.39, z, 0.062, 0.285, 0.18, motif, true)
      box(s * 1.84, 3.81, z, 1.058, 0.123, 0.195, enamel)
      for (let n = 0; n < 3; n++) box(s * (1.51 + 0.15 * n), 3.802, z + 0.107, 0.052, 0.071, 0.02, pearl)
    }
    for (const z of [-4.94, -0.95, 3.08]) {
      cable(
        [
          [s * 1.69, 3.98, z - 0.83],
          [s * 2.07, 3.54, z - 0.1],
          [s * 2.78, 3.04, z + 0.19],
          [s * 3.43, 3.35, z + 0.78],
        ],
        0.033,
        soot,
      )
      cable(
        [
          [s * 2, 3.98, z - 0.85],
          [s * 2.29, 3.46, z - 0.1],
          [s * 3.13, 3.1, z + 0.36],
          [s * 3.57, 3.3, z + 0.82],
        ],
        0.021,
        copper,
      )
    }
  }
  // A double-latched hatch marks the way back to open water.
  box(0, 2.1, 6, 8, 4.2, 0.17, frame)
  for (const s of sides) {
    box(s * 2.69, 1.89, 5.79, 2.13, 3.24, 0.31, steel)
    box(s * 2.66, 1.96, 5.58, 1.9, 2.77, 0.16, black)
    box(s * 2.85, 2.21, 5.47, 0.98, 1.92, 0.09, panel)
    for (let k = 0; k < 9; k++) box(s * 2.85, 2.92 - k * 0.095, 5.414, 0.761, 0.058, 0.051, frame)
    pipe([s * 1.96, 0.27, 5.21], [s * 1.96, 3.76, 5.21], 0.101, copper)
    box(s * 1.54, 1.84, 5.39, 0.075, 2.29, 0.075, cyan, true)
  }
  pipe([0, 1.65, 5.46], [0, 1.65, 5.89], 1.52, soot, false, 40)
  pipe([0, 1.65, 5.33], [0, 1.65, 5.48], 1.19, steel, false, 40)
  ring([0, 1.65, 5.39], 1.3, 0.052, status, true)
  ring([0, 1.65, 5.31], 0.944, 0.049, frame)
  ring([0, 1.65, 5.11], 0.424, 0.052, enamel)
  for (let k = 0; k < 8; k++) {
    const a = (turn * k) / 8
    box(cos(a) * 1.11, 1.65 + sin(a) * 1.11, 5.28, 0.27, 0.17, 0.15, panel, false, a)
    box(cos(a) * 0.21, 1.65 + sin(a) * 0.21, 5.111, 0.38, 0.051, 0.064, enamel, false, a)
  }
  pipe([0, 1.65, 5.05], [0, 1.65, 5.38], 0.154, black, false, 12)

  // Observation gallery. The broad gaps to either side of the machinery show live water.
  box(0, 0.325, -5.921, 8, 0.65, 0.2, frame)
  box(0, 3.984, -5.923, 8, 0.48, 0.2, frame)
  for (const s of sides) {
    box(s * 3.13, 0.86, -5.66, 1.6, 0.39, 0.6, steel)
    box(s * 2.854, 1.076, -5.419, 1.32, 0.05, 0.039, motif, true)
    box(s * 2.994, 3.639, -5.77, 1.73, 0.329, 0.354, steel)
    box(s * 2.144, 2.123, -5.856, 0.237, 3.56, 0.35, black)
    box(s * 2.036, 2.061, -5.602, 0.063, 2.62, 0.063, lamp, true)
    box(s * 3.421, 3.128, -5.77, 0.823, 0.177, 0.244, black, false, -s * 0.764)
    box(s * 2.422, 1.25, -5.77, 0.84, 0.193, 0.244, black, false, -s * 0.805)
    pipe([s * 2.228, 1.27, -5.57], [s * 3.86, 1.27, -5.57], 0.034, enamel)
  }
  // Paired equipment bays with distinct silhouettes.
  function frond(p: Pt, theta: number, size: number, tint: number) {
    const top = new T.Vector3(...p)
    top.x += sin(theta) * size * 0.46
    top.y += size * 0.49
    top.z += cos(theta) * size * 0.46
    part(
      new T.SphereGeometry(1, 6, 4)
        .scale(0.122 * size, 0.598 * size, 0.046 * size)
        .rotateX(0.81)
        .rotateY(theta),
      top.toArray(),
      tint,
    )
  }
  function plant(p: Pt, k: number, n = 8) {
    for (let j = 0; j < n; j++) {
      const a = j * 2.39 + k * 2
      frond(p, a, k * (0.55 + 0.32 * cos(a * 1.63)), j % 2 ? 0x53af69 : 0x88cd61)
    }
    bulb([p[0], p[1] + k * 0.51, p[2]], 0.072 * k, 0.139 * k, 0.073 * k, lemon, true)
  }
  for (const s of sides)
    for (let j = 0; j < 3; j++) {
      const x = s * 3.035,
        z = -2.92 + 2.92 * j
      box(x, 0.276, z, 1.42, 0.55, 2.26, black)
      box(s * 2.307, 0.29, z, 0.038, 0.12, 2.092, enamel)
      box(x, 0.54, z, 1.48, 0.13, 2.34, steel)
      if (engine) {
        for (const k of sides) {
          const pos = z + k * 0.46
          pipe([x, 0.57, pos], [x, 3.51, pos], 0.414, frame, false, 18)
          for (const y of [0.78, 1.08, 2.39, 2.65, 3.2]) {
            pipe([x, y - 0.071, pos], [x, y + 0.071, pos], 0.457, y === 2.65 ? enamel : steel, false, 18)
          }
          pipe([x, 2.48, pos], [x, 2.522, pos], 0.435, motif, true, 18)
          for (let t = -1; t <= 1; t++)
            pipe(
              [x - s * 0.448, 1.14, pos + 0.129 * t],
              [x - s * 0.448, 2.3, pos + 0.129 * t],
              0.051,
              t ? copper : panel,
            )
        }
        box(x, 3.41, z, 1.39, 0.252, 2.254, frame)
        box(s * 2.338, 3.413, z, 0.029, 0.084, 1.53, lamp, true)
      } else if (garden) {
        box(x, 0.768, z, 1.31, 0.371, 2.17, enamel)
        box(x, 0.945, z, 1.15, 0.061, 1.996, soot)
        for (let t = 0; t < 4; t++)
          plant([x + 0.19 * cos(t * 4), 0.955, z + (t - 1.5) * 0.46], 1.23 + 0.35 * sin(t * 2 + j + s))
        for (const k of sides) pipe([x, 0.637, z + k * 1.08], [x, 3.03, z + k * 1.08], 0.052, steel)
        box(x, 3.021, z, 1.24, 0.21, 2.27, frame)
        box(x, 2.883, z, 1.086, 0.065, 2.13, 0xffa9ce, true)
        for (let q = 0; q < 3; q++) {
          const dz = z + 0.71 * (q - 1),
            len = 1.049 + 0.46 * cos(4 * q + s + j)
          cable(
            [
              [x, 3.03, dz],
              [x - s * 0.41, 2.72, dz],
              [x - s * 0.486, 2.59 - len * 0.35, dz + 0.09],
              [x - s * 0.426, 2.76 - len, dz + 0.14],
            ],
            0.017,
            0x49622b,
          )
          for (let t = 0; t < 4; t++)
            frond([x - s * 0.44, 2.58 - t * 0.217 * len, dz + 0.065], t * 3.35, 0.34, 0x85b84f)
        }
      } else {
        box(x, 1.912, z, 1.06, 2.764, 2.111, frame)
        for (let k = 0; k < 13; k++) {
          const y = 0.73 + k * 0.192
          box(s * 2.432, y, z, 0.24, 0.158, 1.97, black)
          box(s * 2.298, y, z - 0.24, 0.039, 0.113, 1.13, (k + j) % 6 ? steel : enamel)
          box(s * 2.262, y, z - 0.55, 0.041, 0.048, 0.39, soot)
          for (let n = 0; n < 5; n++) {
            const on = sin(k * 4.54 + j * 6.13 + n * 1.24 + s) > (powered ? -0.56 : 0.57)
            box(
              s * 2.29,
              y,
              z + 0.441 + n * 0.096,
              0.048,
              0.052,
              0.056,
              on ? (n === 1 ? lemon : cyan) : frame,
              on,
            )
          }
        }
        box(x, 3.342, z, 1.438, 0.176, 2.203, enamel)
        for (const k of sides) box(s * 2.31, 1.94, z + k * 1.017, 0.097, 2.476, 0.04, lamp, true)
      }
    }
  if (engine) {
    // The turbine has two offset crowns of pitch-adjusted compressor blades.
    const y = 2.09
    pipe([0, y, -6.01], [0, y, -5.956], 1.81, soot, false, 48)
    ring([0, y, -5.774], 1.716, 0.157, steel)
    ring([0, y, -5.594], 1.658, 0.052, motif, true)
    ring([0, y, -5.791], 1.404, 0.056, powered ? ice : copper, powered)
    for (let j = 0; j < 24; j++) {
      const a = (j * turn) / 24
      box(cos(a) * 1.778, y + sin(a) * 1.778, -5.605, 0.203, 0.231, 0.23, j % 3 ? black : enamel, false, a)
      box(cos(a) * 1.78, y + sin(a) * 1.78, -5.479, 0.068, 0.145, 0.064, j % 3 ? panel : lamp, j % 3 === 0, a)
      const blade = new T.BoxGeometry(1.071, 0.182, 0.041).rotateX(0.57).rotateZ(a + 0.322)
      part(blade, [0.935 * cos(a), y + 0.935 * sin(a), -5.704], j % 2 ? panel : steel)
      const vane = new T.BoxGeometry(0.726, 0.121, 0.041).rotateX(-0.78).rotateZ(a - 0.36)
      part(vane, [0.808 * cos(a), y + 0.808 * sin(a), -5.543], j % 2 ? enamel : frame)
    }
    pipe([0, y, -5.83], [0, y, -5.394], 0.651, frame, false, 36, 0.443)
    ring([0, y, -5.461], 0.536, 0.049, status, true)
    pipe([0, y, -5.431], [0, y, -5.318], 0.326, black, false, 36, 0.26)
    ring([0, y, -5.304], 0.168, 0.027, motif, true)
    bulb([0, y, -5.304], 0.084, 0.084, 0.048, lamp, true)
  } else if (garden) {
    // The mother plant grew through the containment rings after the lights went out.
    pipe([0, 3.823, -5.54], [0, 4.09, -5.54], 1.206, frame, false, 32)
    pipe([0, 3.769, -5.54], [0, 3.821, -5.54], 1.131, 0xffa5ca, true, 32)
    ring([0, 2.142, -5.854], 1.505, 0.087, enamel)
    ring([0, 2.142, -5.707], 1.46, 0.026, motif, true)
    for (let i = 0; i < 13; i++) {
      const axis = (i / 12) * 2 - 1,
        x = axis * 1.46
      const y = 3.21 - 0.78 * axis * axis + 0.27 * cos(i * 2.68)
      const z = -5.567 + 0.196 * sin(i * 2.4)
      const stem: Pt[] = [
        [0, 0.83, -5.64],
        [x * 0.21, 1.69, -5.57],
        [x * 0.816, y - 0.753, z - 0.054],
        [x, y, z],
      ]
      cable(stem, 0.036 + 0.023 * (1 - Math.abs(axis)), 0x509c54)
      for (let j = 0; j < 6; j++)
        frond(
          [x * 0.87, y - 0.565, z],
          2.4 * j + i,
          0.491 + 0.246 * cos(i * 3 + j * 2),
          j % 2 ? 0x8ecf51 : 0x347f71,
        )
      const tint = i % 3 === 1 ? 0xffb35b : 0xff7292
      bulb([x, y, z], 0.124, 0.222, 0.125, tint, true, -axis * 0.48)
      bulb([x, y + 0.099, z + 0.081], 0.047, 0.074, 0.038, lemon, true)
    }
    for (let j = 0; j < 7; j++) plant([0.478 * (j - 3), 0.71, -5.436], 0.944 + 0.18 * sin(j * 2))
  } else {
    // The archive's lattice floats within gimbals above the reading desk.
    const p: Pt = [0, 2.38, -5.86]
    ring(p, 1.382, 0.062, steel)
    ring(p, 1.276, 0.028, motif, true)
    for (const side of sides) {
      ring(p, 1.12, 0.034, side === 1 ? cyan : 0xcf74fd, true, side * 0.51, 0.52)
      ring(p, 1.22, 0.019, panel, false, side * 0.76, -0.39)
    }
    const lattice = new T.EdgesGeometry(new T.IcosahedronGeometry(0.744, 0))
    const v = lattice.attributes.position
    for (let i = 0; i < v.count; i += 2) {
      const point = (n: number): Pt => [v.getX(n), p[1] + v.getY(n), p[2] + v.getZ(n)]
      pipe(point(i), point(i + 1), 0.018, motif, true, 5)
      bulb(point(i), 0.049, 0.049, 0.049, ice, true)
    }
    lattice.dispose()
    part(new T.OctahedronGeometry(0.38).rotateY(0.46), p, powered ? cyan : 0xd35bf4, true)
    for (let j = 0; j < 32; j++) {
      const a = (j * turn) / 32
      box(
        cos(a) * 1.391,
        p[1] + sin(a) * 1.391,
        p[2] + 0.079,
        0.13,
        0.04,
        0.055,
        j % 4 ? panel : ice,
        j % 4 === 0,
        a,
      )
    }
  }
  // Main interaction terminal. The colored beacon and inlaid path converge here.
  box(0, 0.149, -5.239, 2.245, 0.307, 0.917, black)
  box(0, 0.533, -5.25, 1.981, 0.587, 0.702, steel)
  box(0, 0.517, -4.884, 1.63, 0.41, 0.05, frame)
  box(0, 0.766, -4.879, 1.56, 0.045, 0.039, motif, true)
  box(0, 0.884, -5.19, 2.334, 0.179, 0.84, soot)
  for (const s of sides) {
    box(s * 1.107, 0.652, -5.216, 0.144, 0.993, 0.613, enamel)
    box(s * 0.971, 0.53, -4.863, 0.076, 0.366, 0.032, status, true)
    for (let j = 0; j < 4; j++)
      box(s * (0.211 + 0.143 * j), 0.528, -4.848, 0.054, 0.246, 0.037, steel, false, s * 0.405)
    box(0.913 * s, 1.157, -5.27, 0.289, 0.399, 0.18, steel)
    for (let k = 0; k < 4; k++)
      box(0.913 * s, 1.054 + k * 0.072, -5.166, 0.191, 0.037, 0.022, k ? lamp : status, true)
    for (let j = 0; j < 6; j++)
      box(s * (0.212 + j * 0.134), 0.986, -4.919, 0.096, 0.041, 0.076, j === 4 ? status : panel, j === 4)
  }
  box(0, 1.234, -5.247, 1.463, 0.567, 0.149, black)
  box(0, 1.233, -5.166, 1.365, 0.472, 0.019, powered ? 0x056078 : 0x421f35, true)
  ring([0, 1.231, -5.138], 0.152, 0.011, status, true)
  ring([0, 1.231, -5.139], 0.118, 0.005, ice, true)
  for (let j = 0; j < 16; j++) {
    const h = 0.045 + 0.206 * (0.5 + 0.5 * sin(j * 0.777) * sin(j * 0.378))
    box(-0.572 + 0.021 * j, 1.103 + h * 0.5, -5.136, 0.012, h, 0.01, j > 12 ? status : motif, true)
  }
  for (let j = 0; j < 5; j++) {
    box(0.428, 1.374 - 0.066 * j, -5.136, 0.328 - 0.039 * (j % 3), 0.019, 0.015, j ? lamp : motif, true)
  }
  box(0, 0.986, -4.935, 0.207, 0.046, 0.094, status, true)
  const room = new T.Group()
  room.name = 'Caldera ' + kind
  for (const batch of [metal, lights]) {
    const g = mergeGeometries(batch)
    g.computeBoundingSphere()
    const m = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
    if (batch === lights) m.name = 'glow'
    room.add(new T.Mesh(g, m))
    for (const geo of batch) geo.dispose()
  }
  return room
}
