import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

type Point = [number, number, number]
const { sin, cos, PI, ceil } = Math,
  tau = PI * 2
const carbon = 0x101d2b,
  rubber = 0x06111b,
  metal = 0x344d60,
  silver = 0x8ba9b7,
  frost = 0xe1e8e4,
  copper = 0xe78d43,
  amber = 0xffb041,
  coral = 0xff6345,
  green = 0x6dff94,
  blue = 0x4bc6ff
const sides = [-1, 1]

/** The Albatross has a clear centerline. Each work cell is drawn in local
 * coordinates facing +Z and then transformed into the long pressure hull. */
export function deck(theme = 0, display = 0): T.Group {
  const hull = [0xe7e6da, 0x3e6987, 0x77466b, 0x3c4752][theme],
    stripe = [0xff7623, 0x23d7ca, 0xff829b, 0xffbf34][theme],
    led = [0x50ffda, 0x55eaff, 0xff8fee, 0xffb247][theme],
    white = [0xc8ffff, 0x85feff, 0xffbdfc, 0xffedbc][theme],
    lcd = [0x075568, 0x113987, 0x602561, 0x81441c][theme]
  const pieces: T.BufferGeometry[][] = [[], []]
  let yaw = 0,
    offset = 0
  function add(g: T.BufferGeometry, x: number, y: number, z: number, c: number, lit = false) {
    g.deleteAttribute('uv')
    g.translate(x, y, z)
    if (yaw) g.rotateY(yaw)
    if (offset) g.translate(0, 0, offset)
    const pos = g.attributes.position,
      n = g.attributes.normal
    if (!g.index) g.setIndex(Array.from({ length: pos.count }, (_, i) => i))
    const tint = new T.Color(c),
      colors = new Float32Array(pos.count * 3)
    for (let i = 0; i < pos.count; i++) {
      const u = Math.abs(pos.getX(i)),
        v = Math.max(0, pos.getY(i))
      // Bake the contact shadow under the racks and cool spill at the windows.
      const shade = lit
        ? 1
        : (0.96 + 0.12 * n.getY(i)) * (1 - 0.39 * Math.exp(-v * 3) * Math.min(1, u * 0.6) ** 3)
      colors[i * 3] = tint.r * shade
      colors[i * 3 + 1] = tint.g * shade
      colors[i * 3 + 2] = tint.b * shade * (lit ? 1 : 1 + 0.06 * u)
    }
    g.setAttribute('color', new T.BufferAttribute(colors, 3))
    pieces[lit ? 1 : 0].push(g)
  }
  function panel(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
    lit = false,
    angle = 0,
  ) {
    const g = new T.BoxGeometry(w, h, d, ceil(w / 0.7), ceil(h / 0.7), ceil(d / 0.7))
    if (angle) g.rotateZ(angle)
    add(g, x, y, z, c, lit)
  }
  function pipe(a: Point, b: Point, r: number, c: number, lit = false, sides = 8, r2 = r) {
    const p = new T.Vector3(...a),
      v = new T.Vector3(...b).sub(p)
    const geom = new T.CylinderGeometry(r2, r, v.length(), sides, ceil(v.length() / 0.72)).applyQuaternion(
      new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), v.clone().normalize()),
    )
    p.addScaledVector(v, 0.5)
    add(geom, p.x, p.y, p.z, c, lit)
  }
  function line(
    x: number,
    y: number,
    x2: number,
    y2: number,
    z: number,
    w: number,
    d: number,
    c: number,
    lit = false,
  ) {
    panel(
      (x + x2) / 2,
      (y + y2) / 2,
      z,
      Math.hypot(x2 - x, y2 - y) + w * 0.33,
      w,
      d,
      c,
      lit,
      Math.atan2(y2 - y, x2 - x),
    )
  }
  function ring(
    x: number,
    y: number,
    z: number,
    r: number,
    w: number,
    c: number,
    lit = false,
    segments = 36,
  ) {
    add(new T.TorusGeometry(r, w, 5, segments), x, y, z, c, lit)
  }
  function meter(x: number, y: number, z: number, w: number, h: number, tint = led) {
    panel(x, y, z, w + 0.084, h + 0.08, 0.095, carbon)
    panel(x, y, z + 0.054, w, h, 0.018, lcd, true)
    for (let i = 0; i < 15; i++) {
      const a = h * (0.1 + 0.58 * (0.56 + 0.23 * cos(i * 0.93) + 0.21 * sin(i * 0.47)) ** 2)
      panel(
        x + (i - 7) * w * 0.062,
        y - 0.36 * h + a / 2,
        z + 0.072,
        w * 0.042,
        a,
        0.01,
        i > 11 ? amber : tint,
        true,
      )
    }
    for (let i = 0; i < 4; i++)
      panel(x + (i - 1.5) * w * 0.227, y + 0.38 * h, z + 0.072, w * 0.181, 0.014, 0.01, white, true)
  }
  // Cantilevered walkways, drainage, inset running lights and ceiling baffles.
  for (let j = 0; j < 22; j++) {
    const z = j - 10.5
    panel(0, -0.116, z, 6, 0.15, 1.001, rubber)
    panel(0, -0.028, z, 1.48, 0.056, 0.982, j % 2 ? 0x43596a : 0x475d6e)
    panel(0, 3.39, z, 6, 0.2, 1.001, carbon)
    panel(0, 3.256, z, 1.28, 0.12, 0.97, hull)
    panel(0, 3.19, z, 0.54, 0.08, 0.79, rubber)
    for (let k = 0; k < 4; k++) panel(0, 3.143, z - 0.27 + 0.18 * k, 0.468, 0.04, 0.111, metal)
    for (const s of sides) {
      panel(s * 1.167, -0.027, z, 0.809, 0.052, 0.98, metal)
      panel(s * 2.297, -0.039, z, 1.4, 0.076, 0.985, carbon)
      panel(s * 0.79, 0.002, z, 0.044, 0.008, 0.85, stripe)
      panel(s * 1.36, 0.003, z, 0.218, 0.009, 0.88, rubber)
      for (let i = 0; i < 5; i++) panel(s * 1.36, 0.011, z + (i - 2) * 0.17, 0.19, 0.012, 0.072, metal)
      panel(s * 1.17, 0.005, z, 0.037, 0.014, 0.73, led, true)
      panel(s * 0.617, 0.002, z + 0.38, 0.105, 0.014, 0.038, carbon)
      panel(s * 0.89, 3.222, z, 0.44, 0.225, 0.985, rubber)
      panel(s * 0.89, 3.096, z, 0.21, 0.031, 0.804, white, true)
      panel(s * 1.509, 3.212, z, 0.74, 0.16, 0.98, metal)
      panel(s * 2.388, 2.995, z, 1.322, 0.19, 0.989, hull, false, -s * 0.49)
      panel(s * 2.432, 2.848, z, 0.071, 0.052, 0.812, stripe, false, -s * 0.49)
      panel(s * 2.94, 0.346, z, 0.173, 0.774, 1.001, carbon)
      panel(s * 2.937, 2.83, z, 0.172, 0.621, 1.001, carbon)
      panel(s * 2.735, 0.542, z, 0.34, 0.32, 0.977, hull, false, -s * 0.56)
      panel(s * 2.728, 2.669, z, 0.388, 0.226, 0.977, hull, false, s * 0.56)
    }
  }
  // Clipped corners leave an unbroken side view in each observation gallery.
  for (const s of sides) {
    for (let k = 0; k < 2; k++)
      pipe(
        [s * (1.32 + k * 0.25), 3.038, -10.84],
        [s * (1.32 + k * 0.25), 3.038, 10.84],
        0.073,
        k ? stripe : silver,
      )
    for (const z of [-8.5, 0, 8.5]) {
      const width = z === 0 ? 3.04 : 4.27
      for (const top of sides) {
        const y = 1.61 + top * 0.926
        panel(s * 2.85, y, z, 0.219, 0.168, width, metal)
        panel(s * 2.77, y - top * 0.08, z, 0.113, 0.05, width, led, true)
        for (const e of sides)
          panel(
            s * 2.857,
            1.61 + top * 0.784,
            z + e * (width / 2 - 0.14),
            0.203,
            0.32,
            0.56,
            carbon,
            false,
            0,
          )
      }
      if (z !== 0) panel(s * 2.87, 1.61, z, 0.213, 1.91, 0.151, carbon)
      pipe([s * 2.51, 0.86, z - width / 2], [s * 2.51, 0.86, z + width / 2], 0.046, stripe)
      for (const e of sides)
        pipe([s * 2.51, 0.272, z + e * 0.95], [s * 2.51, 0.86, z + e * 0.95], 0.038, silver)
    }
  }
  // Paired bulkheads with dark gaskets and a colored pressure seal.
  for (const z of [-6.24, -1.76, 1.76, 6.24]) {
    panel(0, 2.94, z, 4.42, 0.57, 0.41, carbon)
    panel(0, 2.866, z, 3.16, 0.373, 0.454, hull)
    panel(0, 2.705, z, 2.24, 0.08, 0.474, rubber)
    panel(0, 2.699, z, 1.38, 0.037, 0.487, white, true)
    for (const s of sides) {
      panel(s * 2.41, 1.65, z, 1.17, 3.3, 0.396, carbon)
      panel(s * 1.931, 1.32, z, 0.27, 2.41, 0.438, metal)
      panel(s * 1.827, 1.28, z, 0.119, 1.683, 0.473, hull)
      panel(s * 1.746, 1.31, z, 0.058, 1.285, 0.346, rubber)
      panel(s * 1.71, 1.37, z, 0.028, 0.93, 0.202, led, true)
      line(s * 1.84, 2.06, s * 1.22, 2.69, z, 0.325, 0.45, metal)
      line(s * 1.82, 2.042, s * 1.199, 2.673, z, 0.143, 0.488, hull)
      line(s * 1.713, 2.005, s * 1.162, 2.565, z, 0.036, 0.456, stripe)
      line(s * 1.63, 0.07, s * 1.849, 0.58, z, 0.295, 0.445, metal)
      for (const e of sides) {
        panel(s * 2.357, 1.46, z + 0.22 * e, 0.382, 2.47, 0.062, hull)
        panel(s * 2.357, 1.45, z + 0.259 * e, 0.301, 0.61, 0.04, rubber)
        for (let i = 0; i < 5; i++)
          panel(
            s * 2.355,
            1.254 + i * 0.096,
            z + e * 0.288,
            0.225,
            0.036,
            0.01,
            i === 4 ? amber : metal,
            i === 4,
          )
        panel(s * 1.86, 1.892, z + 0.25 * e, 0.22, 0.245, 0.073, stripe)
        panel(s * 1.84, 0.701, z + 0.25 * e, 0.211, 0.095, 0.052, stripe)
      }
      line(0.92 * s, 0, 1.387 * s, 0, z, 0.017, 0.104, stripe)
    }
  }
  // White footprint chevrons lead to the bridge.
  for (const z of [-8, -7.66, -0.3, 0.04, 7, 7.34])
    for (const s of sides)
      add(new T.BoxGeometry(0.394, 0.012, 0.055).rotateY(-s * 0.36), s * 0.177, 0.008, z, led, true)
  // Laboratory stations use a common rack, instrument bus and lockable drawers.
  function rack(side: number, z: number, tint: number) {
    yaw = (-side * PI) / 2
    offset = z
    panel(0, 1.655, -2.921, 4.19, 3.31, 0.156, carbon)
    panel(0, 2.579, -2.32, 4.056, 0.532, 1.15, hull)
    panel(0, 2.585, -1.726, 3.966, 0.214, 0.045, metal)
    panel(0, 2.59, -1.692, 1.149, 0.085, 0.038, tint, true)
    panel(0, 2.305, -2.133, 3.312, 0.115, 0.619, carbon)
    panel(0, 2.229, -2.139, 3.095, 0.043, 0.259, white, true)
    for (const s of sides) {
      panel(s * 1.794, 1.283, -2.29, 0.364, 2.235, 1.03, hull)
      panel(s * 1.784, 1.392, -1.739, 0.246, 1.212, 0.079, carbon)
      panel(s * 1.784, 1.506, -1.69, 0.043, 0.743, 0.039, tint, true)
      for (let j = 0; j < 3; j++) panel(s * 1.789, 1.109 - j * 0.084, -1.687, 0.151, 0.035, 0.05, silver)
      for (let j = 0; j < 4; j++)
        panel(s * (1.151 + j * 0.114), 2.583, -1.696, 0.041, 0.144, 0.053, stripe, false, -0.415)
      pipe([s * 1.619, 0.633, -1.692], [s * 1.619, 1.986, -1.692], 0.039, stripe)
    }
    if (z === 4 && side === 1) return
    panel(0, 0.462, -2.257, 3.419, 0.733, 1.125, metal)
    panel(0, 0.815, -2.184, 3.462, 0.123, 1.22, hull)
    panel(0, 0.727, -1.598, 3.289, 0.063, 0.102, stripe)
    for (let k = 0; k < 4; k++) {
      const x = 0.788 * (k - 1.5)
      panel(x, 0.433, -1.684, 0.752, 0.496, 0.117, hull)
      panel(x, 0.526, -1.619, 0.255, 0.056, 0.031, carbon)
      panel(x, 0.334, -1.612, 0.104, 0.021, 0.032, tint, true)
    }
  }
  // Mineral furnace under a pair of induction coils and three pressure pistons.
  rack(-1, -4, amber)
  for (let j = -1; j <= 1; j++) {
    const x = j * 0.98
    panel(x, 1.54, -2.694, 0.849, 1.24, 0.31, metal)
    pipe([x, 0.887, -2.188], [x, 1.081, -2.188], 0.4, carbon, false, 16, 0.319)
    pipe([x, 1.085, -2.188], [x, 1.348, -2.188], 0.296, copper, false, 16)
    for (let i = 0; i < 5; i++) {
      const y = 1.092 + 0.055 * i
      pipe([x, y, -2.188], [x, y + 0.036, -2.188], 0.31, i === 4 ? coral : i === 2 ? white : amber, true, 16)
    }
    pipe([x, 1.364, -2.188], [x, 1.473, -2.188], 0.351, metal, false, 16)
    pipe([x, 1.743, -2.188], [x, 1.983, -2.188], 0.118, silver, false, 12, 0.238)
    pipe([x, 1.983, -2.188], [x, 2.223, -2.188], 0.301, stripe, false, 12)
    for (const s of sides) {
      pipe([x + s * 0.364, 0.889, -2.169], [x + s * 0.364, 2.217, -2.169], 0.051, silver)
      add(
        new T.OctahedronGeometry(0.114).scale(0.63, 1.15, 0.76).rotateZ(s * 0.238),
        x + s * 0.065,
        1.58,
        -2.133,
        s === 1 ? amber : coral,
        true,
      )
    }
  }
  meter(0, 0.999, -1.715, 0.854, 0.226, amber)
  // Bathymetric chart with depth contours, bearing scale and a plotted route.
  rack(1, -4, blue)
  panel(0, 1.585, -2.524, 2.97, 1.198, 0.224, metal)
  panel(0, 1.585, -2.398, 2.819, 1.093, 0.064, rubber)
  panel(0, 1.585, -2.358, 2.755, 1.027, 0.022, 0x083352, true)
  for (let i = -6; i <= 6; i++) panel(i * 0.21, 1.58, -2.338, 0.006, 0.93, 0.006, 0x185778, true)
  for (let i = -2; i <= 2; i++) panel(0, 1.58 + 0.18 * i, -2.338, 2.69, 0.006, 0.006, 0x185778, true)
  for (const s of sides)
    for (let i = 0; i < 5; i++) {
      let px = 0,
        py = 0
      for (let k = 0; k <= 24; k++) {
        const a = (k * tau) / 24 + s
        const r = 0.13 + i * 0.091 + 0.051 * sin(4 * a + s) + 0.027 * sin(7 * a)
        const x = s * 0.646 + r * cos(a),
          y = 1.574 + 0.699 * r * sin(a)
        if (k) line(px, py, x, y, -2.325, 0.012, 0.008, i === 0 ? white : i < 3 ? blue : 0x0b92b0, true)
        px = x
        py = y
      }
    }
  const pins = [
    [-1.08, 1.714],
    [-0.41, 1.314],
    [0.138, 1.897],
    [0.639, 1.56],
    [1.151, 1.697],
  ]
  pins.forEach(([x, y], i) => {
    if (i) line(pins[i - 1][0], pins[i - 1][1], x, y, -2.306, 0.017, 0.012, amber, true)
    ring(x, y, -2.299, 0.05, 0.013, white, true, 14)
  })
  meter(-0.842, 1.071, -1.803, 0.953, 0.288)
  for (let k = 0; k < 12; k++)
    panel(
      0.19 + 0.089 * k,
      0.917,
      -1.851,
      0.059,
      0.063,
      k % 3 ? 0.11 : 0.168,
      k % 3 ? metal : led,
      k % 3 === 0,
    )
  // Recurved blades with raised central veins, tapering tips and shaded roots.
  function plant(x: number, y: number, z: number, seed: number, size: number) {
    for (let j = 0; j < 11; j++) {
      const a = seed + j * 2.4,
        h = (0.24 + 0.22 * cos(a * 2) ** 2 + 0.03 * j) * size
      const w = (0.037 + 0.033 * sin(3 * a) ** 2) * size,
        r = (0.29 - 0.019 * j) * size
      const points: number[] = [],
        indices: number[] = []
      for (let k = 0; k < 7; k++) {
        const t = k / 6,
          b = t * r * (1.2 - 0.2 * t),
          v = w * (0.015 + sin(PI * t))
        const lift = h * (t + 0.24 * sin(PI * t))
        for (const e of [-1, 0, 1])
          points.push(
            b * cos(a) - e * v * sin(a),
            lift + (e === 0 ? 0.42 * v : 0),
            b * sin(a) + e * v * cos(a),
          )
        if (k) for (let i = k * 3; i < k * 3 + 2; i++) indices.push(i - 3, i - 2, i, i, i - 2, i + 1)
      }
      const g = new T.BufferGeometry()
      g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
      g.setIndex(indices)
      g.computeVertexNormals()
      add(g, x, y, z, [0x68d356, 0x20ab6d, 0xd6e955, 0x6ce5ac][j % 4])
      const cols = g.attributes.color
      for (let i = 0; i < cols.count; i++) {
        const k = (0.4 + (0.6 * Math.floor(i / 3)) / 6) * (i % 3 === 1 ? 1.24 : 0.88)
        cols.setXYZ(i, k * cols.getX(i), k * cols.getY(i), k * cols.getZ(i))
      }
    }
  }
  rack(-1, 4, green)
  for (let i = 0; i < 2; i++) {
    const y = 0.895 + i * 0.691
    panel(0, y, -2.198, 3.202, 0.122, 0.839, metal)
    panel(0, y + 0.018, -1.777, 3.128, 0.076, 0.105, silver)
    panel(0, y - 0.046, -1.89, 2.916, 0.038, 0.096, green, true)
    for (let j = 0; j < 7; j++) {
      const x = (j - 3) * 0.434
      plant(x, y + 0.042, -2.085, j + 2 * i, 0.72 + sin(j * 7) * 0.115)
      if (j % 2 === i)
        for (const s of sides)
          add(
            new T.IcosahedronGeometry(0.062, 1),
            x + s * 0.064,
            y + 0.178 + s * 0.042,
            -1.923,
            s > 0 ? coral : amber,
            true,
          )
    }
  }
  // Side airlock and dog wheel.
  rack(1, 4, led)
  panel(0, 1.107, -2.438, 3.244, 2.251, 0.779, metal)
  for (const [r, z, c] of [
    [1.063, -2.02, carbon],
    [0.976, -1.952, stripe],
    [0.894, -1.911, rubber],
    [0.833, -1.869, hull],
  ])
    pipe([0, 1.16, z - 0.094], [0, 1.16, z], r, c, false, 40)
  ring(0, 1.16, -1.863, 0.71, 0.027, metal)
  ring(0, 1.16, -1.815, 0.351, 0.042, stripe)
  ring(0, 1.16, -1.905, 0.921, 0.017, led, true)
  for (let j = 0; j < 12; j++) {
    const a = (j * tau) / 12,
      x = cos(a),
      y = sin(a)
    panel(x * 0.98, 1.16 + y * 0.98, -1.942, 0.086, 0.106, 0.083, metal, false, a)
    if (j % 2) panel(x * 0.775, 1.16 + y * 0.775, -1.824, 0.094, 0.19, 0.109, carbon, false, a)
    if (j % 3 === 0) pipe([0, 1.16, -1.81], [x * 0.341, 1.16 + y * 0.341, -1.81], 0.021, silver)
  }
  pipe([0, 1.16, -1.903], [0, 1.16, -1.743], 0.095, carbon, false, 14)
  pipe([0, 1.16, -1.744], [0, 1.16, -1.715], 0.061, led, true, 12)
  for (const s of sides) panel(s * 1.31, 1.17, -2.002, 0.089, 1.376, 0.118, led, true)
  // Engineering. Blue plasma column inside a ribbed magnetic containment cage.
  yaw = PI
  offset = 0
  panel(0, 1.65, -10.954, 6, 3.32, 0.115, carbon)
  for (const s of sides) {
    panel(s * 1.947, 1.65, -10.717, 1.861, 3.308, 0.41, metal)
    for (let k = 0; k < 5; k++) {
      const x = s * (1.25 + k * 0.307)
      pipe([x, 0.088, -10.274], [x, 3.256, -10.274], 0.121, k % 2 ? copper : silver, false, 12)
      for (const y of [0.56, 2.596]) pipe([x, y, -10.274], [x, y + 0.134, -10.274], 0.143, carbon, false, 12)
    }
    meter(s * 1.651, 1.462, -10.069, 0.79, 0.482, blue)
    for (const y of [1.85, 1.99]) panel(s * 1.639, y, -10.058, 0.787, 0.04, 0.077, amber, true)
  }
  pipe([0, 0.508, -10.227], [0, 2.807, -10.227], 0.282, 0x89faff, true, 24)
  for (let k = 0; k < 10; k++) {
    const y = 0.659 + 0.213 * k
    pipe([0, y, -10.227], [0, y + 0.111, -10.227], 0.473, metal, false, 22)
    pipe([0, y + 0.108, -10.227], [0, y + 0.139, -10.227], 0.421, blue, true, 22)
  }
  for (const top of sides) {
    const y = 1.65 + top * 1.34
    pipe([0, y - 0.31, -10.227], [0, y + 0.31, -10.227], 0.726, carbon, false, 28)
    pipe([0, y - 0.054, -10.227], [0, y + 0.054, -10.227], 0.742, stripe, false, 28)
    for (let k = -2; k <= 2; k++) panel(k * 0.21, y - top * 0.169, -9.508, 0.129, 0.042, 0.063, white, true)
  }
  for (const s of sides)
    for (let k = 0; k < 2; k++) {
      const x = s * (0.386 + k * 0.218)
      pipe([x, 0.568, -9.748], [x, 2.703, -9.748], 0.066, silver)
      pipe([x, 0.754, -9.687], [x, 2.529, -9.687], 0.023, led, true)
    }
  // Bridge. The bow and flanking windows look into the live ocean pass.
  yaw = 0
  panel(0, 0.398, -10.92, 6, 0.823, 0.203, metal)
  panel(0, 3.008, -10.923, 6, 0.624, 0.198, carbon)
  panel(0, 2.91, -10.799, 4.614, 0.279, 0.147, hull)
  panel(0, 2.842, -10.708, 2.233, 0.053, 0.073, white, true)
  panel(0, 0.413, -10.435, 4.802, 0.841, 0.844, carbon)
  panel(0, 0.891, -10.398, 4.97, 0.146, 0.979, hull)
  panel(0, 0.82, -9.916, 4.772, 0.061, 0.057, stripe)
  panel(0, 0.45, -9.994, 1.273, 0.516, 0.088, metal)
  for (let j = 0; j < 5; j++) panel(0, 0.31 + j * 0.07, -9.936, 0.991, 0.032, 0.035, rubber)
  for (const s of sides) {
    panel(s * 2.69, 1.626, -10.89, 0.686, 2.309, 0.239, carbon)
    panel(s * 2.427, 1.746, -10.739, 0.228, 2.244, 0.158, hull)
    panel(s * 2.283, 1.795, -10.701, 0.047, 1.422, 0.059, led, true)
    line(1.879 * s, 2.774, 2.41 * s, 2.247, -10.84, 0.359, 0.327, carbon)
    line(1.772 * s, 2.761, 2.379 * s, 2.154, -10.655, 0.142, 0.099, hull)
    line(1.816 * s, 2.637, 2.249 * s, 2.204, -10.714, 0.027, 0.133, led, true)
    panel(s * 1.235, 0.432, -10.01, 0.937, 0.603, 0.132, hull)
    panel(s * 1.235, 0.54, -9.93, 0.241, 0.06, 0.035, carbon)
    meter(s * 1.114, 1.143, -10.56, 0.918, 0.344)
    pipe([s * 0.62, 0.964, -10.343], [s * 0.62, 1.148, -10.16], 0.049, metal)
    pipe([s * 0.62, 1.099, -10.21], [s * 0.62, 1.237, -10.076], 0.064, carbon)
    pipe([s * 0.62, 1.237, -10.076], [s * 0.62, 1.26, -10.055], 0.047, coral, true)
    for (let j = 0; j < 9; j++)
      panel(
        s * (0.783 + j * 0.097),
        0.997,
        -10.133,
        0.06,
        0.071,
        j % 3 ? 0.059 : 0.127,
        j % 3 ? metal : led,
        j % 3 === 0,
      )
    const x = s * 1.944,
      z = -10.293
    if (display) {
      pipe([x, 0.961, z], [x, 1.068, z], 0.231, carbon, false, 18)
      pipe([x, 1.067, z], [x, 1.097, z], 0.225, led, true, 18)
      if (display === 1) plant(x, 1.093, z, s, 0.923)
      if (display === 2)
        for (let k = 0; k < 7; k++) {
          const a = k * 2.414,
            r = k * 0.031
          add(
            new T.OctahedronGeometry(0.071).scale(1, 3.47 - 0.27 * k, 1).rotateZ(0.33 * sin(a)),
            x + r * sin(a),
            1.228,
            z + r * cos(a),
            k % 2 ? led : 0xc397fb,
            true,
          )
        }
      if (display === 3) {
        for (let k = 0; k < 3; k++)
          add(
            new T.TorusGeometry(0.227, 0.009, 5, 32).rotateX(k * 0.914).rotateY(k * 0.68),
            x,
            1.37,
            z,
            led,
            true,
          )
        add(new T.IcosahedronGeometry(0.108, 1), x, 1.37, z, amber, true)
      }
    }
  }
  panel(0, 1.162, -10.424, 1.001, 0.511, 0.175, carbon)
  panel(0, 1.162, -10.321, 0.921, 0.433, 0.046, lcd, true)
  for (let i = 1; i <= 3; i++) ring(0, 1.162, -10.29, 0.06 * i, 0.006, led, true, 24)
  line(-0.419, 1.162, 0.419, 1.162, -10.288, 0.007, 0.01, white, true)
  line(0, 1.162, 0.099, 1.301, -10.279, 0.018, 0.012, amber, true)
  for (const s of sides)
    for (let k = 0; k < 4; k++)
      panel(s * 0.333, 1.049 + 0.073 * k, -10.274, 0.09 + 0.06 * sin(k), 0.019, 0.013, k ? led : amber, true)
  const group = new T.Group()
  group.name = 'Albatross deck'
  pieces.forEach((list, i) => {
    const geometry = mergeGeometries(list)
    geometry.computeBoundingSphere()
    const material = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
    if (i === 1) material.name = 'glow'
    group.add(new T.Mesh(geometry, material))
    for (const g of list) g.dispose()
  })
  return group
}
