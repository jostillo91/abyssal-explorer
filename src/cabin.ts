// Pressurised interiors, in metres. Bake the cabinetry, ribs and avionics into
// separate opaque and emissive batches so a room costs only two draw calls.
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

type Point = [number, number, number]
const { sin, cos, PI } = Math,
  TAU = PI * 2
const navy = 0x182637,
  seam = 0x091726,
  steel = 0x506574,
  edge = 0x92a6ad,
  white = 0xf6eede,
  cool = 0xc0d2d6,
  orange = 0xff7723,
  amber = 0xffb744,
  ice = 0xc8ffff,
  mint = 0x51ffda,
  led = 0xff5727,
  screen = 0x075769

export function cabin(
  kind: 'pod' | 'relay' | 'lab' | 'refuge' | 'sub' | 'dock',
  theme = 0,
  display = 0,
): T.Group {
  const orange = [0xff7723, 0x32ced1, 0xed6e9c, 0xffbf34][theme]
  const mint = [0x51ffda, 0x76eaff, 0xf889ee, 0xffb247][theme]
  const screen = [0x075769, 0x103c8a, 0x552575, 0x854319][theme]
  const ice = [0xc8ffff, 0x74fffe, 0xffbcfb, 0xffedb8][theme]
  const sub = kind === 'sub',
    lab = kind === 'lab',
    med = kind === 'refuge'
  const shell = theme
    ? [0, 0x34526d, 0x6f436f, 0x363e47][theme]
    : kind === 'dock'
      ? 0xcca45a
      : sub
        ? 0x5a7583
        : lab
          ? 0xd4e6e2
          : med
            ? 0xdfdfd3
            : 0xe3d9c6
  const stripe = theme ? orange : lab ? 0x15a087 : med ? 0xd44232 : orange
  const solid: T.BufferGeometry[] = [],
    lit: T.BufferGeometry[] = []
  let yaw = 0
  function add(g: T.BufferGeometry, p: Point, color: number, glow = false) {
    // Three.js polyhedra ship as triangle soup. The room batches are indexed.
    if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i))
    g.deleteAttribute('uv')
    g.translate(...p)
    if (yaw) g.rotateY(yaw)
    const pos = g.attributes.position,
      n = g.attributes.normal,
      cols = new Float32Array(pos.count * 3),
      c = new T.Color(color)
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i),
        y = pos.getY(i),
        z = pos.getZ(i)
      const k = glow
        ? 1
        : (0.9 + 0.1 * n.getY(i) + 0.04 * n.getZ(i)) *
          (1 - 0.3 * Math.exp(-y * 4)) *
          (1 - 0.28 * Math.pow(Math.min(1, Math.abs(x) / 2.5), 4) * Math.pow(Math.min(1, Math.abs(z) / 3), 5))
      cols[i * 3] = c.r * k
      cols[i * 3 + 1] = c.g * k
      cols[i * 3 + 2] = c.b * k
    }
    g.setAttribute('color', new T.BufferAttribute(cols, 3))
    ;(glow ? lit : solid).push(g)
  }
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
    glow = false,
    rx = 0,
    rz = 0,
  ) {
    const g = new T.BoxGeometry(w, h, d, Math.ceil(w / 0.65), Math.ceil(h / 0.65), Math.ceil(d / 0.65))
    if (rx) g.rotateX(rx)
    if (rz) g.rotateZ(rz)
    add(g, [x, y, z], c, glow)
  }
  function rod(a: Point, b: Point, r: number, c: number, n = 8, glow = false, r2 = r) {
    const v = new T.Vector3(...a),
      u = new T.Vector3(...b).sub(v)
    add(
      new T.CylinderGeometry(r2, r, u.length(), n, Math.ceil(u.length() / 0.75)).applyQuaternion(
        new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), u.clone().normalize()),
      ),
      v.addScaledVector(u, 0.5).toArray(),
      c,
      glow,
    )
  }
  function hoop(x: number, y: number, z: number, r: number, t: number, c: number, glow = false) {
    add(new T.TorusGeometry(r, t, 5, 32), [x, y, z], c, glow)
  }
  function rail(points: Point[], color = orange, r = 0.037) {
    for (let i = 1; i < points.length; i++) rod(points[i - 1], points[i], r, color)
    for (const p of points.slice(1, -1)) add(new T.SphereGeometry(r, 8, 5), p, color)
  }
  function grip(x: number, y: number, z: number, h: number) {
    rail([
      [x, y - h, z],
      [x, y - h + 0.05, z + 0.1],
      [x, y + h - 0.05, z + 0.1],
      [x, y + h, z],
    ])
  }
  function light(x: number, y: number, z: number, w: number, h: number, c = ice) {
    box(x, y, z, w + 0.045, h + 0.04, 0.04, navy)
    box(x, y, z + 0.024, w, h, 0.016, c, true)
  }
  function monitor(x: number, y: number, z: number, w: number, h: number, radar = false) {
    box(x, y, z, w + 0.09, h + 0.09, 0.1, navy)
    box(x, y, z + 0.052, w + 0.027, h + 0.027, 0.02, seam)
    box(x, y, z + 0.065, w, h, 0.01, screen, true)
    // Phosphor readouts, sweep and barograph
    const f = z + 0.073
    for (let i = 0; i < 6; i++) {
      box(x + w * (i / 6 - 0.42), y + h * 0.418, f, 0.045 * w, 0.012, 0.004, i === 0 ? amber : mint, true)
      box(x + w * (i / 6 - 0.42), y - h * 0.425, f, 0.12 * w, 0.006, 0.004, ice, true)
    }
    if (radar) {
      for (let i = 1; i < 4; i++) hoop(x, y, f, 0.11 * h * i, 0.004, i === 3 ? ice : mint, true)
      box(x, y, f, 0.79 * w, 0.004, 0.004, mint, true)
      box(x, y, f, 0.004, 0.72 * h, 0.004, mint, true)
      box(x + 0.082 * h, y + 0.13 * h, f, 0.01, 0.31 * h, 0.006, mint, true, 0, -0.56)
      for (let i = 0; i < 5; i++)
        box(x + 0.225 * h * sin(i * 8), y + 0.225 * h * cos(i * 4), f + 0.01, 0.022, 0.02, 0.01, amber, true)
    } else {
      for (let i = 0; i < 22; i++) {
        const a = 0.08 + 0.53 * Math.pow(0.51 + 0.26 * sin(i * 0.6) + 0.19 * cos(i * 0.91), 2)
        box(
          x + w * (i / 23 - 0.454),
          y + h * (a * 0.5 - 0.32),
          f,
          w * 0.029,
          h * a,
          0.004,
          i > 17 ? amber : mint,
          true,
        )
      }
    }
  }
  // Structural hull and raised service deck.
  box(0, -0.095, 0, 5.1, 0.13, 6.1, seam)
  box(0, 3.06, 0, 5.1, 0.12, 6.1, navy)
  for (let j = 0; j < 8; j++) {
    const z = -2.625 + j * 0.75
    const tint = j % 2 ? 0x576876 : 0x516370
    box(0, -0.037, z, 1.44, 0.07, 0.735, tint)
    for (const s of [-1, 1]) {
      box(s * 1.12, -0.04, z, 0.755, 0.078, 0.731, steel)
      box(s * 1.96, -0.046, z, 0.85, 0.092, 0.735, navy)
      box(s * 0.765, 0.001, z, 0.036, 0.006, 0.699, j % 3 ? amber : white)
      box(s * 1.36, 0.002, z, 0.08, 0.01, 0.45, seam)
      box(s * 1.36, 0.01, z, 0.025, 0.012, 0.34, edge)
      box(s * 0.619, 0.001, z + 0.31, 0.085, 0.008, 0.028, navy)
      box(s * 0.617, 0.002, z - 0.31, 0.089, 0.007, 0.028, navy)
    }
    for (let i = 0; i < 5; i++) box(0, 0.002, z + (i - 2) * 0.115, 1.06, 0.004, 0.023, 0x364550)
  }
  for (let j = 0; j < 6; j++) {
    const z = -2.5 + j
    box(0, 2.999, z, 1.05, 0.127, 0.96, shell)
    box(0, 2.93, z, 0.29, 0.02, 0.8, navy)
    for (let i = 0; i < 6; i++) box(0, 2.913, z + 0.29 - i * 0.117, 0.25, 0.025, 0.043, steel)
    for (const s of [-1, 1]) {
      box(s * 2.56, 1.5, z, 0.12, 3, 1.002, navy)
      box(s * 2.488, 1.47, z, 0.084, 2.54, 0.975, shell)
      box(s * 2.425, 0.485, z, 0.05, 0.22, 0.983, stripe)
      box(s * 1.41, 3.02, z, 0.92, 0.22, 0.969, shell)
      box(s * 2.158, 2.694, z, 0.891, 0.18, 0.98, sub ? navy : steel, false, 0, (-s * PI) / 4)
      box(s * 2.226, 0.214, z, 0.79, 0.21, 0.99, steel, false, 0, (s * PI) / 4)
      box(s * 0.756, 2.927, z, 0.425, 0.15, 0.956, seam)
      box(s * 0.756, 2.842, z, 0.278, 0.038, 0.78, ice, true)
      box(s * 2.132, 2.587, z, 0.046, 0.035, 0.868, amber, true, 0, (-s * PI) / 4)
      box(s * 1.865, 0.12, z, 0.04, 0.043, 0.746, mint, true)
    }
  }
  // Sectional hoops and overhead service conduits
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++)
      rod(
        [s * (1.22 + 0.134 * i), 2.843, -2.93],
        [s * (1.22 + 0.134 * i), 2.843, 2.93],
        0.056,
        i === 0 ? stripe : steel,
      )
    for (let j = -1; j <= 1; j++) {
      const z = j * 1.78
      box(s * 2.005, 2.523, z, 0.846, 0.206, 0.15, navy, false, 0, (-s * PI) / 4)
      box(s * 1.23, 2.788, z, 1.138, 0.135, 0.15, navy)
      box(s * 2.332, 2.126, z, 0.13, 0.39, 0.15, navy)
      box(s * 2.07, 2.342, z, 0.2, 0.073, 0.157, orange, false, 0, (-s * PI) / 4)
    }
  }
  // Fore panoramic viewport, layered bevel and compression seal.
  box(0, 0.402, -3, 5, 0.838, 0.2, navy)
  box(0, 2.834, -3, 5, 0.418, 0.2, navy)
  box(0, 2.667, -2.858, 4.3, 0.14, 0.184, shell)
  light(0, 2.656, -2.765, 1.46, 0.036)
  for (const s of [-1, 1]) {
    box(s * 2.234, 1.717, -3, 0.58, 1.845, 0.2, navy)
    box(s * 2.108, 1.714, -2.872, 0.3, 1.9, 0.159, shell)
    box(s * 1.962, 1.71, -2.785, 0.102, 1.66, 0.132, seam)
    box(s * 1.882, 1.71, -2.867, 0.051, 1.48, 0.079, edge)
    box(s * 1.849, 1.71, -2.92, 0.019, 1.47, 0.03, mint, true)
    for (const top of [-1, 1]) {
      const y = 1.72 + top * 0.804
      box(s * 1.843, y, -2.91, 0.63, 0.32, 0.31, navy, false, 0, (-s * top * PI) / 4)
      box(s * 1.79, y - top * 0.08, -2.737, 0.582, 0.145, 0.103, shell, false, 0, (-s * top * PI) / 4)
      box(s * 1.744, y - top * 0.135, -2.753, 0.516, 0.037, 0.111, stripe, false, 0, (-s * top * PI) / 4)
    }
    grip(2.123 * s, 1.69, -2.778, 0.44)
    for (let i = 0; i < 5; i++)
      box(s * 1.362 + i * 0.114 - 0.214, 2.66, -2.759, 0.065, 0.105, 0.023, stripe, false, 0, -0.43)
  }
  // Bridge console under the window. Dual inclined side readouts.
  box(0, 0.406, -2.657, 3.64, 0.808, 0.53, steel)
  box(0, 0.485, -2.433, 3.739, 0.66, 0.28, navy)
  box(0, 0.86, -2.54, 3.87, 0.17, 0.75, shell)
  box(0, 0.795, -2.15, 3.73, 0.046, 0.062, stripe)
  for (const s of [-1, 1]) {
    box(s * 1.246, 0.53, -2.29, 0.995, 0.458, 0.1, shell)
    box(s * 1.246, 0.518, -2.223, 0.354, 0.085, 0.046, seam)
    monitor(s * 1.233, 1.117, -2.66, 0.871, 0.332, false)
    for (let i = 0; i < 9; i++)
      box(
        s * (0.78 + 0.108 * i),
        0.969,
        -2.329,
        0.069,
        0.046,
        i % 4 === 0 ? 0.104 : 0.06,
        i % 4 === 0 ? led : i % 2 ? navy : ice,
        i % 4 === 0,
      )
    grip(s * 0.66, 0.497, -2.271, 0.182)
  }
  monitor(0, sub ? 1.188 : 1.08, -2.537, sub ? 0.932 : 0.688, sub ? 0.548 : 0.344, true)
  box(0, 0.49, -2.273, 1.05, 0.35, 0.041, seam)
  for (let i = 0; i < 6; i++) box(0, 0.346 + i * 0.051, -2.24, 0.987, 0.012, 0.038, steel)
  light(0, 0.725, -2.243, 0.735, 0.019, mint)
  if (sub) {
    for (const s of [-1, 1]) {
      const x = s * 0.584
      rod([x, 0.96, -2.349], [x, 1.209, -2.206], 0.038, steel)
      rod([x, 1.08, -2.283], [x, 1.255, -2.164], 0.065, navy)
      rod([x, 1.255, -2.164], [x, 1.278, -2.15], 0.04, led, 8, true)
    }
  }
  // Optional desk collections sit on the two outboard shelves.
  if (display)
    for (const side of [-1, 1]) {
      const x = side * 1.62,
        z = -2.23
      rod([x, 0.94, z], [x, 1.075, z], 0.194, navy, 18, false, 0.244)
      rod([x, 1.075, z], [x, 1.105, z], 0.245, mint, 18, true)
      if (display === 1) {
        for (let i = 0; i < 12; i++) {
          const a = i * 2.4,
            h = 0.25 + 0.17 * cos(i * 7)
          add(
            new T.SphereGeometry(1, 9, 6)
              .scale(0.058, h, 0.033)
              .rotateZ(0.73 * sin(a))
              .rotateY(0.31 * i),
            [x + 0.11 * sin(a), 1.11 + h * 0.63, z + 0.081 * cos(a)],
            i % 3 ? 0x50c292 : 0xacdf55,
          )
        }
      } else if (display === 2) {
        for (let i = 0; i < 7; i++) {
          const a = i * 2.4,
            h = 0.32 + 0.2 * cos(a)
          const tip = new T.Vector3(x + 0.19 * sin(a), 1.09 + h, z + 0.15 * cos(a))
          rod(
            [x + 0.09 * sin(a), 1.09, z + 0.08 * cos(a)],
            tip.toArray(),
            0.064,
            i % 2 ? mint : 0x997ce3,
            6,
            true,
            0.045,
          )
          add(new T.OctahedronGeometry(0.068), tip.toArray(), ice, true)
        }
      } else {
        for (let i = 0; i < 4; i++) {
          const a = (i * PI) / 2
          add(
            new T.TorusGeometry(0.235, 0.008, 6, 36).rotateY(a * 0.6).rotateX(a * 0.59),
            [x, 1.39, z],
            mint,
            true,
          )
        }
        add(new T.IcosahedronGeometry(0.113, 1), [x, 1.39, z], orange, true)
      }
    }
  // Pressure door aft, wheel, six mechanical dogs and airlock beacons.
  yaw = PI
  box(0, 1.5, -3, 5, 3, 0.176, shell)
  box(0, 1.35, -2.881, 2.663, 2.614, 0.094, steel)
  box(0, 1.35, -2.785, 2.547, 2.498, 0.103, navy)
  for (const [r, z, c] of [
    [1.163, -2.71, edge],
    [1.09, -2.65, stripe],
    [0.977, -2.59, seam],
    [0.938, -2.556, shell],
    [0.764, -2.52, steel],
    [0.727, -2.49, cool],
  ]) {
    rod([0, 1.35, z - 0.097], [0, 1.35, z], r, c, 40)
  }
  hoop(0, 1.35, -2.487, 0.664, 0.019, navy)
  for (let i = 0; i < 12; i++) {
    const a = (i * TAU) / 12,
      x = sin(a),
      y = cos(a)
    box(x * 1.079, 1.35 + y * 1.079, -2.62, 0.108, 0.126, 0.08, navy, false, 0, -a)
    box(x * 1.079, 1.35 + y * 1.079, -2.575, 0.069, 0.068, 0.028, edge, false, 0, -a)
    if (i % 2) box(x * 0.835, 1.35 + y * 0.835, -2.506, 0.258, 0.094, 0.131, navy, false, 0, -a)
    if (i % 3 === 0) rod([0, 1.35, -2.311], [x * 0.337, 1.35 + y * 0.337, -2.311], 0.028, steel)
  }
  hoop(0, 1.35, -2.311, 0.337, 0.041, orange)
  rod([0, 1.35, -2.52], [0, 1.35, -2.237], 0.09, navy, 16)
  rod([0, 1.35, -2.237], [0, 1.35, -2.2], 0.07, amber, 16, true)
  for (const s of [-1, 1]) {
    box(s * 1.638, 1.34, -2.837, 0.446, 2.129, 0.192, navy)
    light(s * 1.631, 1.652, -2.732, 0.071, 1.109, mint)
    grip(s * 1.63, 0.74, -2.716, 0.26)
  }
  light(0, 2.695, -2.835, 0.95, 0.055, amber)
  // Side equipment bays. Every local front points inward.
  for (const s of [-1, 1]) {
    yaw = (-s * PI) / 2
    box(0, 1.35, -2.361, 5.425, 2.159, 0.215, navy)
    for (const x of [-2.51, -1.184, 1.184, 2.51]) {
      box(x, 1.345, -2.212, 0.183, 1.958, 0.22, steel)
      box(x, 1.364, -2.09, 0.155, 1.924, 0.053, shell)
      grip(x, 1.417, -2.054, 0.421)
    }
    for (const x of [-1.86, 1.86]) {
      box(x, 2.158, -2.218, 1.04, 0.355, 0.248, shell)
      box(x, 2.148, -2.08, 0.507, 0.107, 0.042, seam)
      for (let i = 0; i < 7; i++) box(x + (i - 3) * 0.067, 2.151, -2.05, 0.015, 0.08, 0.025, steel)
      if ((s === -1 && x < 0) || (sub && x > 0)) {
        // Pressure bottles, retaining harness, hose and regulator.
        for (const dx of [-0.22, 0.22]) {
          const u = x + dx
          rod([u, 0.418, -2.084], [u, 1.515, -2.084], 0.159, dx === 0.22 ? stripe : cool, 14)
          rod([u, 1.515, -2.084], [u, 1.63, -2.084], 0.159, edge, 14, false, 0.084)
          rod([u, 1.63, -2.084], [u, 1.734, -2.084], 0.06, navy)
          rod([u - 0.109, 1.71, -2.084], [u + 0.109, 1.71, -2.084], 0.042, amber)
          for (const y of [0.554, 1.34]) rod([u, y, -2.084], [u, y + 0.1, -2.084], 0.174, navy, 14)
        }
        rail(
          [
            [x - 0.22, 1.737, -2.084],
            [x - 0.112, 1.84, -2.084],
            [x + 0.112, 1.84, -2.084],
            [x + 0.22, 1.737, -2.084],
          ],
          steel,
          0.031,
        )
        for (const y of [0.643, 1.447]) box(x, y, -1.891, 0.897, 0.051, 0.06, steel)
      } else {
        for (let i = 0; i < 2; i++) {
          const u = x + (i - 0.5) * 0.539
          box(u, 1.107, -2.16, 0.514, 1.581, 0.286, shell)
          box(u, 1.737, -2.008, 0.503, 0.108, 0.043, stripe)
          box(u, 1.247, -2.006, 0.119, 0.281, 0.037, navy)
          box(u, 1.239, -1.967, 0.038, 0.182, 0.069, steel)
          for (let j = 0; j < 4; j++) box(u, 0.517 + 0.053 * j, -2.014, 0.32, 0.025, 0.029, steel)
        }
      }
    }
    box(0, 1.346, -2.256, 2.068, 1.977, 0.221, steel)
    box(0, 2.181, -2.065, 2.096, 0.297, 0.495, shell)
    light(0, 2.119, -1.812, 1.664, 0.033)
    box(0, 0.903, -2.058, 2.155, 0.134, 0.671, shell)
    box(0, 0.823, -1.779, 2.15, 0.047, 0.115, stripe)
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * 0.676
      box(x, 0.535, -2.077, 0.651, 0.494, 0.375, sub ? steel : cool)
      box(x, 0.64, -1.879, 0.298, 0.078, 0.038, navy)
      light(x, 0.469, -1.871, 0.078, 0.025, mint)
    }
    if (s === -1) {
      for (let i = -1; i <= 1; i++) {
        const x = i * 0.674
        box(x, 1.49, -2.066, 0.635, 0.917, 0.349, shell)
        box(x, 1.297, -1.888, 0.591, 0.091, 0.038, stripe)
        box(x, 1.758, -1.887, 0.404, 0.164, 0.054, navy)
        light(x, 1.782, -1.855, 0.211, 0.028, amber)
        if (i === 0) {
          box(x, 1.51, -1.877, 0.213, 0.063, 0.038, med ? stripe : navy)
          box(x, 1.51, -1.877, 0.063, 0.214, 0.039, med ? stripe : navy)
        } else for (let j = 0; j < 3; j++) box(x, 1.452 + j * 0.059, -1.89, 0.305, 0.022, 0.026, steel)
        box(x, 1.125, -1.892, 0.303, 0.079, 0.084, navy)
      }
    } else if (kind === 'relay') {
      for (let j = 1; j <= 5; j++) hoop(0, 1.56, -2.012, j * 0.097, 0.009, j === 5 ? amber : mint, true)
      for (let i = 0; i < 38; i++) {
        const a = i * 2.4,
          x = 0.98 * (i / 37 - 0.5) * 1.87,
          y = 1.56 + 0.09 * cos(a)
        rod([x, y, -1.97], [x, y + 0.28 * sin(i * 0.56) + 0.041, -1.97], 0.012, i % 4 ? mint : amber, 6, true)
      }
      for (const side of [-1, 1]) monitor(0.735 * side, 1.7, -2.055, 0.43, 0.64)
      add(new T.SphereGeometry(0.085, 16, 8), [0, 1.56, -1.9], ice, true)
    } else if (lab) {
      box(0, 1.104, -1.983, 1.828, 0.247, 0.36, navy)
      light(0, 1.103, -1.785, 1.36, 0.038, mint)
      for (let j = 0; j < 7; j++) {
        const x = (j - 3) * 0.25
        rod([x, 1.216, -1.972], [x, 1.69, -1.972], 0.014, 0x2f9567)
        for (let i = 0; i < 6; i++) {
          const dir = i % 2 ? 1 : -1
          add(
            new T.SphereGeometry(1, 6, 4)
              .scale(0.059, 0.149, 0.036)
              .rotateZ(-dir * (0.77 + 0.31 * sin(i * 8 + j))),
            [x + dir * 0.071, 1.288 + i * 0.081 + 0.059 * sin(j * 6 + i), -1.954],
            i % 3 ? 0x67be45 : 0x9ade5c,
          )
        }
      }
      box(0, 1.989, -2.022, 1.9, 0.047, 0.244, 0xffc7f1, true)
    } else {
      monitor(-0.342, 1.515, -2.073, 1.055, 0.741, true)
      monitor(0.589, 1.69, -2.073, 0.553, 0.434)
      for (let j = 0; j < 4; j++) light(0.371 + j * 0.139, 1.257, -2.064, 0.044, 0.109, j ? mint : led)
      for (let i = 0; i < 14; i++)
        box(-0.835 + i * 0.128, 0.99, -1.89, 0.079, 0.047, 0.136, i % 4 ? navy : amber)
    }
  }
  const result = new T.Group()
  for (const list of [solid, lit]) {
    const geometry = mergeGeometries(list)
    geometry.computeBoundingSphere()
    const material = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
    if (list === lit) material.name = 'glow'
    result.add(new T.Mesh(geometry, material))
    for (const g of list) g.dispose()
  }
  return result
}
