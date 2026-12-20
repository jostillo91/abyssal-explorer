// RV Albatross. All offsets in metres from the centre of the pressure hull.
// The fixed starboard wet lock faces +X. Bow is -Z, thrust toward +Z.
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

type Point = [number, number, number]
const { sin, cos, PI, abs, ceil } = Math
const tau = 2 * PI
const shell = 0xfff4d9,
  cool = 0xc6d6da,
  metal = 0x8198a2,
  slate = 0x455968,
  rubber = 0x0a1421,
  charcoal = 0x1b2b39,
  orange = 0xff6b17,
  gold = 0xffa733,
  cyan = 0x35ffe7,
  lamp = 0xcdffff,
  glass = 0x0e4267
const sides = [-1, 1] as const
const square = (n: number) => Math.sign(n) * abs(n) ** 0.82

export function albatross(): T.Group {
  const solid: T.BufferGeometry[] = [],
    lit: T.BufferGeometry[] = []
  const tint = new T.Color(),
    shade = new T.Color(),
    sky = new T.Color(0x65e8ff)
  function add(g: T.BufferGeometry, paint: number, glow = false) {
    g.deleteAttribute('uv')
    const n = g.attributes.normal,
      p = g.attributes.position
    const c = new Float32Array(n.count * 3)
    tint.set(paint)
    for (let i = 0; i < n.count; i++) {
      const y = p.getY(i),
        x = p.getX(i),
        z = p.getZ(i)
      shade.copy(tint)
      if (paint === glass) {
        // Reflected surface bands in the curved observation ports.
        const band = y - 0.81 + 0.046 * x * x + 0.06 * cos(z * 1.4)
        shade.multiplyScalar(0.38 + 0.42 * Math.min(1, Math.max(0, y + 1)))
        shade.lerp(sky, 0.27 * Math.exp(-13 * band * band) + 0.09 * Math.exp(-12 * (band - 0.43) ** 2))
      } else if (!glow) {
        shade.multiplyScalar(0.8 + 0.16 * n.getY(i) + 0.035 * y + 0.04 * cos(z * 0.7))
      }
      shade.toArray(c, i * 3)
    }
    g.setAttribute('color', new T.BufferAttribute(c, 3))
    ;(glow ? lit : solid).push(g)
  }
  function skin(
    uCount: number,
    vCount: number,
    paint: number,
    f: (u: number, v: number) => Point,
    glow = false,
  ) {
    const p: number[] = [],
      indices: number[] = []
    for (let j = 0; j <= vCount; j++)
      for (let i = 0; i <= uCount; i++) {
        const k = p.length / 3
        p.push(...f(i / uCount, j / vCount))
        if (i && j) indices.push(k - uCount - 2, k - uCount - 1, k, k - uCount - 2, k, k - 1)
      }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
    g.setIndex(indices)
    g.computeVertexNormals()
    add(g, paint, glow)
  }
  function panel(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
    glow = false,
    rz = 0,
    ry = 0,
    rx = 0,
  ) {
    add(
      new T.BoxGeometry(w, h, d, ceil(w / 1.1), ceil(h / 1.1), ceil(d / 1.1))
        .rotateZ(rz)
        .rotateY(ry)
        .rotateX(rx)
        .translate(x, y, z),
      c,
      glow,
    )
  }
  function rod(a: Point, b: Point, r: number, c: number, r2 = r, n = 10, glow = false) {
    const start = new T.Vector3(...a),
      v = new T.Vector3(...b).sub(start)
    const mid = start.addScaledVector(v, 0.5)
    add(
      new T.CylinderGeometry(r2, r, v.length(), n, ceil(v.length() / 1.1))
        .applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize()))
        .translate(mid.x, mid.y, mid.z),
      c,
      glow,
    )
  }
  function hoop(
    x: number,
    y: number,
    z: number,
    r: number,
    t: number,
    c: number,
    glow = false,
    side = 0,
    n = 28,
  ) {
    add(new T.TorusGeometry(r, t, 5, n).rotateY(side * PI * 0.5).translate(x, y, z), c, glow)
  }
  // Broad elliptical canopy. Carved visor divided into four subtly curved panes.
  function visor(a: number, b: number, expand = 0): Point {
    return [
      (3.17 + expand) * cos(b) * sin(a),
      0.04 + (2.57 + expand) * sin(b),
      -10 - (4.5 + expand) * cos(b) * cos(a) + 0.29 * sin(b) * cos(a),
    ]
  }
  function bowBand(lo: number, hi: number, c: number, depth = 0, glow = false) {
    skin(
      52,
      Math.max(1, ceil((hi - lo) * 9)),
      c,
      (u, v) => visor((u - 0.5) * PI, lo + (hi - lo) * v, depth),
      glow,
    )
  }
  bowBand(-PI * 0.5, -0.79, charcoal)
  bowBand(-0.79, -0.63, orange)
  bowBand(-0.63, -0.28, shell)
  bowBand(-0.28, -0.22, metal)
  bowBand(-0.22, 0.59, rubber)
  bowBand(0.59, 0.67, orange)
  bowBand(0.67, PI * 0.5, shell)
  for (const s of sides) {
    for (const [start, end] of [
      [0.019, 0.85],
      [0.884, 1.536],
    ]) {
      skin(16, 12, glass, (u, v) => {
        const q = 0.058 * Math.max(0, (abs(v - 0.5) - 0.33) / 0.17) ** 2
        return visor(s * (start + u * (end - start) + q * (1 - 2 * u)), -0.163 + v * 0.698, 0.037)
      })
    }
    for (const a of [0.86, 1.557]) {
      skin(2, 10, slate, (u, v) => visor(s * (a + 0.017 * (u - 0.5)), v * 0.792 - 0.208, 0.042))
    }
    skin(16, 1, cyan, (u, v) => visor(s * (0.17 + u * 1.18), -0.346 + v * 0.032, 0.025), true)
    // Bow floods and a guarded lower acoustic array.
    const bx = s * 2.04
    rod([bx, -1.15, -12.32], [bx, -1.15, -13.09], 0.5, slate, 0.369, 18)
    rod([bx, -1.15, -13.08], [bx, -1.15, -13.135], 0.345, rubber, 0.332, 18)
    hoop(bx, -1.15, -13.15, 0.293, 0.039, orange, false, 0, 18)
    rod([bx, -1.15, -13.138], [bx, -1.15, -13.173], 0.224, lamp, 0.205, 16, true)
    for (let j = 0; j < 4; j++) {
      const a = 0.052 + j * 0.083
      skin(3, 2, charcoal, (u, v) => visor(s * (a + 0.043 * u), -0.585 + 0.116 * v, 0.03))
    }
  }

  // Longitudinal pressure shell. Smooth stepped shoulders at the head and
  // tail end expose the dark double seals between the hull plates.
  const hullProfile: Point[] = [
    [-10, 3.17, 2.57],
    [-9.15, 3.295, 2.655],
    [-7.8, 3.39, 2.733],
    [-5.9, 3.45, 2.76],
    [4.9, 3.45, 2.76],
    [6.8, 3.34, 2.69],
    [8.7, 2.93, 2.4],
    [10.9, 2.24, 1.9],
    [12.1, 1.51, 1.48],
    [12.82, 0.83, 0.98],
    [13.07, 0.18, 0.31],
    [13.13, 0.005, 0.005],
  ]
  function hull(a: number, z: number, bump: number): Point {
    let j = 1
    while (j < hullProfile.length - 1 && z > hullProfile[j][0]) j++
    const [z1, w1, h1] = hullProfile[j - 1],
      [z2, w2, h2] = hullProfile[j]
    const f = (z - z1) / (z2 - z1)
    const w = w1 + (w2 - w1) * f + bump,
      h = h1 + (h2 - h1) * f + bump
    const blend = Math.min(1, Math.max(0, (z + 10) / 2.65))
    const x = cos(a),
      y = sin(a)
    return [w * (x + blend * (square(x) - x)), 0.04 + h * (y + blend * (square(y) - y)), z]
  }
  function belt(a: number, b: number, z: number, end: number, c: number, d = 0.03, glow = false) {
    skin(
      ceil((b - a) * 9),
      ceil((end - z) / 0.66),
      c,
      (u, v) => hull(a + (b - a) * u, z + (end - z) * v, d),
      glow,
    )
  }
  for (let j = 1; j < hullProfile.length; j++) {
    const a = hullProfile[j - 1][0],
      b = hullProfile[j][0]
    belt(-0.64, PI + 0.64, a, b, j >= 9 ? charcoal : shell, 0)
    belt(PI + 0.64, tau - 0.64, a, b, slate, 0)
  }
  for (const [z, end, c, d] of [
    [-9.99, -9.73, rubber, 0.054],
    [-9.74, -9.65, metal, 0.083],
    [-9.625, -9.14, orange, 0.049],
    [-7.86, -7.79, slate, 0.021],
    [-6.17, -6.05, charcoal, 0.06],
    [-5.98, -5.82, orange, 0.038],
    [-1.02, -0.956, slate, 0.015],
    [2.34, 2.395, slate, 0.015],
    [5.59, 5.88, orange, 0.055],
    [5.88, 6.21, charcoal, 0.078],
    [6.2, 6.38, metal, 0.052],
    [7.22, 7.32, slate, 0.039],
    [8.92, 9.56, orange, 0.061],
    [10.08, 10.22, slate, 0.05],
    [11.97, 12.18, charcoal, 0.034],
    [12.2, 12.39, orange, 0.027],
  ]) {
    belt(0, tau, z, end, c, d)
  }
  for (const s of sides) {
    function stripe(a: number, b: number, z: number, end: number, c: number, d = 0.03, glow = false) {
      belt(s > 0 ? a : PI - b, s > 0 ? b : PI - a, z, end, c, d, glow)
    }
    stripe(-0.69, -0.46, -9.65, 8.98, charcoal, 0.079)
    stripe(-0.438, -0.385, -9.65, 8.98, orange, 0.061)
    stripe(-0.61, -0.558, -9.52, 8.89, metal, 0.097)
    // Glazed observation gallery flanked by armoured service spines.
    stripe(-0.12, 0.341, -9.65, 2.24, charcoal, 0.063)
    for (let k = 0; k < 6; k++) {
      const start = -9.54 + k * 1.964
      skin(7, 7, glass, (u, v) => {
        const a = -0.077 + 0.37 * u
        const taper = 0.142 * Math.max(0, (abs(u - 0.5) - 0.27) / 0.23) ** 2
        return hull(s > 0 ? a : PI - a, start + 0.024 + v * 1.735 + taper * (1 - 2 * v), 0.105)
      })
      stripe(-0.087, 0.3, start + 1.79, start + 1.855, metal, 0.088)
      stripe(-0.535, -0.501, start + 0.15, start + 1.67, cyan, 0.114, true)
      stripe(0.397, 0.46, start + 0.2, start + 1.37, slate, 0.025)
      stripe(0.407, 0.445, start + 0.208, start + 0.8, lamp, 0.048, true)
    }
    for (const z of [-8.63, -5.42, -1.42, 2.7, 6.68]) {
      stripe(0.73, 0.96, z, z + 0.37, slate, 0.04)
      stripe(0.775, 0.919, z + 0.07, z + 0.31, orange, 0.062)
      stripe(-0.755, -0.47, z, z + 0.223, orange, 0.124)
    }
    for (let j = 0; j < 8; j++) {
      const z = 6.48 + 0.227 * j
      stripe(0.18, 0.575, z, z + 0.127, charcoal, 0.08)
      stripe(0.18, 0.46, z + 0.014, z + 0.044, metal, 0.11)
    }
    // Lower outrigger skids and twin ballast rails.
    rod([s * 1.62, -2.62, -8.05], [s * 1.62, -2.62, 7.91], 0.236, charcoal, 0.24, 12)
    rod([s * 1.62, -2.83, -7.42], [s * 1.62, -2.83, 7.07], 0.163, slate)
    for (const z of [-7.11, -4.88, 0.48, 4.01, 6.42]) {
      panel(s * 1.62, -2.527, z, 0.61, 0.578, 0.46, cool)
      panel(s * 1.62, -2.883, z, 0.545, 0.165, 0.468, orange)
      panel(s * 1.62, -3.006, z, 0.49, 0.105, 0.514, rubber)
    }
    // Swept front stabilisers with faceted end caps and trim lights.
    const wing = (span: number, t: number, h: number): Point => {
      const x = 2.52 + span * 3.33
      return [
        x * s,
        -0.77 - span * 0.51 + h * (1 - 0.56 * span),
        -8.65 + span * 2.83 + t * (4.9 - 3.13 * span),
      ]
    }
    for (const sign of sides) {
      skin(9, 12, shell, (u, v) => wing(u, v, sign * 0.36 * Math.sqrt(sin(PI * v))))
      skin(9, 3, orange, (u, v) => wing(u, v * 0.16, sign * (0.012 + 0.36 * Math.sqrt(sin(PI * v * 0.16)))))
      skin(9, 3, charcoal, (u, v) =>
        wing(u, 0.8 + 0.2 * v, sign * (0.012 + 0.36 * Math.sqrt(sin(PI * (0.8 + 0.2 * v))))),
      )
    }
    const sx = s * 5.73
    rod([sx, -1.28, -6.19], [sx, -1.28, -5.82], 0.124, metal, 0.232)
    rod([sx, -1.28, -5.83], [sx, -1.28, -4.34], 0.236, orange, 0.224)
    rod([sx, -1.28, -4.34], [sx, -1.28, -3.79], 0.224, charcoal, 0.039)
    rod([sx, -1.28, -6.23], [sx, -1.28, -6.18], 0.117, cyan, 0.137, 12, true)

    // Side access lock. Concentric seals, four dog clamps, inspection port.
    function disk(x: number, length: number, r: number, c: number, r2 = r, n = 36, glow = false) {
      rod([x * s, 0, 4], [(x + length) * s, 0, 4], r, c, r2, n, glow)
    }
    disk(2.69, 0.754, 1.55, slate, 1.365)
    disk(3.43, 0.143, 1.327, orange, 1.24)
    disk(3.565, 0.058, 1.166, rubber)
    hoop(s * 3.62, 0, 4, 1.052, 0.068, cyan, true, s, 40)
    disk(3.61, 0.061, 0.936, cool)
    disk(3.672, 0.04, 0.86, shell)
    disk(3.711, 0.03, 0.432, charcoal)
    disk(3.737, 0.016, 0.319, glass)
    hoop(s * 3.75, 0, 4, 0.328, 0.028, metal, false, s, 24)
    panel(s * 3.723, -0.637, 4, 0.036, 0.096, 0.701, orange)
    panel(s * 3.727, 0.601, 4, 0.052, 0.154, 0.591, charcoal)
    panel(s * 3.758, 0.601, 4, 0.021, 0.068, 0.415, cyan, true)
    for (let i = 0; i < 12; i++) {
      const a = (tau * (i + 0.5)) / 12
      const y = cos(a),
        z = sin(a)
      panel(s * 3.594, 1.217 * y, 4 + 1.217 * z, 0.106, 0.159, 0.1, metal, false, 0, 0, a)
    }
    for (const j of [-1, 1]) {
      panel(s * 3.706, 0, 4 + 0.777 * j, 0.081, 0.507, 0.129, charcoal)
      panel(s * 3.763, 0, 4 + 0.777 * j, 0.061, 0.345, 0.082, orange)
      rod([s * 3.22, 0.86, 4 + j * 1.42], [s * 3.22, -0.86, 4 + j * 1.42], 0.085, metal)
      rod([s * 3.6, 0.65, 4 + j * 1.406], [s * 3.6, -0.65, 4 + j * 1.406], 0.048, orange)
      for (const k of sides)
        rod([s * 3.6, 0.66 * k, 4 + j * 1.406], [s * 3.32, 0.85 * k, 4 + j * 1.406], 0.052, slate)
    }

    // Wing-mounted shrouded impellers. A through-bore, stator vanes and
    // stepped cast cowl leave an open channel between each blade.
    const tx = s * 4.54,
      ty = 0.08
    panel(s * 3.15, 0.08, 9.92, 3.19, 0.55, 3.85, slate, false, 0, -s * 0.27)
    panel(s * 3.15, 0.382, 9.93, 3.17, 0.105, 3.4, cool, false, 0, -s * 0.27)
    panel(s * 3.25, 0.447, 10.3, 2.95, 0.067, 0.41, orange, false, 0, -s * 0.27)
    function cowl(z: number, r: number, z2: number, r2: number, c: number) {
      skin(32, ceil(abs(z2 - z) / 0.61), c, (u, v) => {
        const radius = r + v * (r2 - r)
        return [tx + radius * cos(tau * u), ty + radius * sin(tau * u), z + (z2 - z) * v]
      })
    }
    cowl(7.84, 1.02, 8.01, 1.256, charcoal)
    cowl(8.01, 1.256, 8.4, 1.355, orange)
    cowl(8.4, 1.355, 8.45, 1.36, metal)
    cowl(8.45, 1.36, 9.42, 1.385, shell)
    cowl(9.42, 1.385, 9.5, 1.385, charcoal)
    cowl(9.5, 1.385, 11.98, 1.303, shell)
    cowl(11.98, 1.303, 12.34, 1.29, orange)
    cowl(12.34, 1.29, 13.68, 1.173, slate)
    cowl(13.68, 1.173, 14.29, 1.31, charcoal)
    cowl(14.29, 1.31, 14.48, 1.134, orange)
    cowl(14.48, 1.134, 14.42, 0.906, metal)
    cowl(14.42, 0.906, 12.58, 0.815, rubber)
    cowl(12.58, 0.815, 8.03, 0.92, slate)
    cowl(8.03, 0.92, 7.84, 1.02, metal)
    hoop(tx, ty, 7.925, 0.985, 0.044, cyan, true)
    hoop(tx, ty, 14.447, 0.99, 0.067, cyan, true)
    for (let j = 0; j < 5; j++) {
      panel(tx + s * 1.36, 0.05, 9.906 + j * 0.277, 0.085, 0.741, 0.144, charcoal, false, 0, 0, 0.305)
    }
    for (const sign of sides) {
      const z = sign < 0 ? 8.4 : 14.01
      rod([tx, ty, z - 0.261], [tx, ty, z + 0.261], 0.266, metal, 0.281, 16)
      rod([tx, ty, z + 0.254 * sign], [tx, ty, z + 0.333 * sign], 0.217, orange, 0.145, 16)
      for (let j = 0; j < 9; j++) {
        const a = (j * tau) / 9
        skin(3, 5, metal, (u, v) => {
          const angle = a + v * v * 0.41 + u * (0.55 - 0.36 * v),
            r = 0.235 + v * 0.696
          return [tx + r * cos(angle), ty + r * sin(angle), z + s * (u - 0.5) * 0.215 + 0.048 * v]
        })
      }
    }
    // Splayed aft rudders, with the orange flashes continuing onto their tips.
    for (const face of sides) {
      const foil = (u: number, v: number): Point => [
        s * (1.05 + v * 1.82) + face * (0.169 - 0.124 * v) * sin(u * PI),
        0.848 + v * 2.53,
        8.07 + 2.69 * v + u * (4.76 - v * 2.43),
      ]
      skin(8, 8, cool, foil)
      skin(8, 2, orange, (u, v) => {
        const p = foil(u, 0.72 + v * 0.176)
        p[0] += 0.013 * face
        return p
      })
      skin(8, 2, slate, (u, v) => {
        const p = foil(u, 0.907 + v * 0.093)
        p[0] += 0.013 * face
        return p
      })
    }
    rod([s * 2.874, 3.38, 10.703], [s * 2.874, 3.38, 13.117], 0.061, charcoal)
    rod([s * 2.874, 3.38, 10.672], [s * 2.874, 3.38, 11.144], 0.064, gold, 0.062, 10, true)
  }
  // Low dorsal observation blister, recessed in a raised protective saddle.
  for (const [y, w, h, d, c] of [
    [2.44, 1.67, 0.736, 4.85, charcoal],
    [2.58, 1.53, 0.75, 4.62, shell],
    [2.89, 1.092, 0.546, 2.58, glass],
    [3.19, 1.21, 0.304, 2.73, orange],
  ]) {
    add(new T.SphereGeometry(1, 26, 10).scale(w, h, d).translate(0, y, -2.07), c)
  }
  for (const s of sides) {
    panel(s * 0.83, 2.95, 4.245, 0.338, 0.691, 3.95, metal)
    rod([s * 0.83, 3.301, 2.14], [s * 0.83, 3.301, 6.35], 0.053, orange)
    for (let i = 0; i < 6; i++) panel(s * 0.368, 2.781, 2.34 + i * 0.63, 0.62, 0.269, 0.234, charcoal)
  }
  const group = new T.Group()
  group.name = 'RV Albatross'
  for (const chunks of [solid, lit]) {
    const geometry = mergeGeometries(chunks)
    geometry.computeBoundingSphere()
    const mat = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
    if (chunks === lit) mat.name = 'glow'
    group.add(new T.Mesh(geometry, mat))
    for (const g of chunks) g.dispose()
  }
  return group
}
