// The south side of each pressure vessel faces the landing channel. The
// listening coil sits in a fork above the main vessel's observation gallery.
import * as T from 'three'
type XYZ = [number, number, number]
const { PI, cos, sin } = Math,
  tau = 2 * PI
const seam = 0x091724,
  iron = 0x2e4257,
  alloy = 0x597185,
  zinc = 0x9eb2b5,
  enamel = 0xddd7b9,
  ochre = 0xc3672d,
  bronze = 0x89402c,
  glass = 0x11405b,
  ice = 0xb6fff2,
  aqua = 0x42ffdc,
  amber = 0xffac42,
  rose = 0xff5e73

// Pack the shell, emergency circuits and mains separately. Mains are switched
// by visibility so the WebGL and software renderers give the same feedback.
class Layer {
  pos: number[] = []
  normals: number[] = []
  colors: number[] = []
  indices: number[] = []
  bake(g: T.BufferGeometry, origin: XYZ, paint: number, lit: boolean) {
    const base = this.pos.length / 3
    const { position: p, normal: n } = g.attributes
    const c = new T.Color(paint)
    for (let i = 0; i < p.count; i++) {
      const x = origin[0] + p.getX(i),
        y = origin[1] + p.getY(i),
        z = origin[2] + p.getZ(i)
      const nx = n.getX(i),
        ny = n.getY(i),
        nz = n.getZ(i)
      const crust = lit
        ? 0
        : Math.max(
            0,
            0.5 * sin(x * 1.6 + z * 2.1) + 0.4 * cos(z * 3.1 + y * 0.6) + 0.33 * sin(y * 4.7 + x * 4) - 0.39,
          )
      const value = lit
        ? 1
        : (0.82 + 0.14 * ny + 0.07 * nz - 0.48 * crust) * (0.42 + 0.58 * T.MathUtils.smoothstep(y, 0, 4))
      this.pos.push(x, y, z)
      this.normals.push(nx, ny, nz)
      this.colors.push(c.r * value + 0.07 * crust, c.g * value + 0.014 * crust, c.b * value)
    }
    if (g.index) for (const i of g.index.array) this.indices.push(base + i)
    else for (let i = 0; i < p.count; i++) this.indices.push(base + i)
    g.dispose()
  }
  finish(lit: boolean) {
    const g = new T.BufferGeometry()
    g.setIndex(this.indices)
    for (const [k, values] of [
      ['position', this.pos],
      ['normal', this.normals],
      ['color', this.colors],
    ] as const)
      g.setAttribute(k, new T.Float32BufferAttribute(values, 3))
    g.computeBoundingSphere()
    const m = new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true })
    if (lit) m.name = 'glow'
    return new T.Mesh(g, m)
  }
}

export function caldera(): T.Group {
  const layers = [new Layer(), new Layer(), new Layer()]
  let seed = 9848
  const random = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296
  const mesh = (g: T.BufferGeometry, p: XYZ, c: number, l = 0) => layers[l].bake(g, p, c, l !== 0)
  const block = (p: XYZ, w: number, h: number, d: number, c: number, l = 0, yaw = 0, roll = 0) =>
    mesh(new T.BoxGeometry(w, h, d).rotateZ(roll).rotateY(yaw), p, c, l)
  const drum = (p: XYZ, r: number, h: number, c: number, l = 0, front = false, n = 28, top = r) => {
    const g = new T.CylinderGeometry(top, r, h, n, Math.ceil(h / 2))
    if (front) g.rotateX(PI / 2)
    mesh(g, p, c, l)
  }
  const arc = (p: XYZ, r: number, t: number, c: number, l = 0, start = 0, len = tau, segments = 40) =>
    mesh(new T.TorusGeometry(r, t, 5, segments, len).rotateZ(start), p, c, l)
  const rib = (a: XYZ, b: XYZ, r: number, c: number, l = 0, end = r) => {
    const point = new T.Vector3(...a),
      v = new T.Vector3(...b).sub(point)
    const g = new T.CylinderGeometry(end, r, v.length(), 7, 1, true)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), v.clone().normalize()))
    mesh(g, point.addScaledVector(v, 0.5).toArray(), c, l)
  }
  const conduit = (points: XYZ[], r: number, c: number, l = 0) => {
    const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)))
    mesh(new T.TubeGeometry(path, points.length * 3, r, 5, false), [0, 0, 0], c, l)
  }
  // Each lock has a permanent guide ring, recessed iris and raised key bars.
  function lock(x: number, z: number, lamp: number) {
    const p = (offset: number): XYZ => [x, 6, z + offset]
    drum(p(-0.5), 2.15, 1.21, iron, 0, true, 36, 1.93)
    drum(p(0.15), 1.8, 0.17, seam, 0, true, 36)
    drum(p(0.24), 1.36, 0.08, alloy, 0, true, 32)
    arc(p(0.18), 1.86, 0.105, zinc)
    arc(p(0.265), 1.56, 0.109, lamp, 1)
    arc(p(0.29), 1.22, 0.07, iron)
    arc(p(0.32), 0.75, 0.042, ice, 2)
    for (let j = 0; j < 12; j++) {
      const a = (tau * j) / 12
      const at = (r: number, d: number): XYZ => [x + r * cos(a), 6 + r * sin(a), z + d]
      block(at(1.94, 0.207), 0.42, 0.31, 0.24, j % 3 ? alloy : ochre, 0, 0, a)
      block(at(1.94, 0.334), 0.198, 0.085, 0.022, j % 3 ? seam : ice, j % 3 ? 0 : 1, 0, a)
      block(at(0.989, 0.29), 0.485, 0.043, 0.04, seam, 0, 0, a + 0.34)
    }
    drum(p(0.31), 0.56, 0.085, seam, 0, true, 24)
    const bars = x < 0 ? 1 : x > 0 ? 3 : 2
    for (let j = 0; j < bars; j++)
      block([x + 0.221 * (j - (bars - 1) / 2), 6, z + 0.363], 0.1, 0.53, 0.036, lamp, 1)
    for (const s of [-1, 1]) {
      // Recess the status bars in the hatch's hydraulic manifold.
      block([x + s * 2.68, 6, z - 1.19], 1.45, 1.06, 1.29, seam)
      block([x + s * 2.35, 6, z - 0.66], 0.48, 2.9, 1.19, iron)
      for (const t of [-1, 1]) {
        block([x + s * 2.35, 6 + t * 1.46, z - 0.68], 0.52, 0.15, 1.24, ochre)
        for (let j = 0; j < 3; j++)
          block([x + s * 2.35, 6 + t * (1.19 + 0.07 * j), z - 0.052], 0.29, 0.031, 0.05, zinc)
        rib([x + s * 2.49, 6 + t * 1.21, z - 0.44], [x + s * 3.26, 6 + t * 0.46, z - 0.78], 0.089, alloy)
      }
      block([x + s * 2.35, 6, z - 0.05], 0.14, 2.17, 0.063, lamp, 2)
      for (let j = 0; j < 3; j++)
        block([x + s * (2.67 + 0.26 * j), 6, z - 0.55], 0.084, 0.63 - 0.13 * j, 0.11, lamp, 1)
    }
    block([x, 3.96, z - 0.38], 3.4, 0.19, 1.6, alloy)
    block([x, 3.956, z + 0.43], 3.11, 0.085, 0.04, lamp, 1)
  }

  // The pressure skins are inset behind structural flying ribs.
  function vessel(x: number, r: number, lamp: number) {
    const main = x === 0,
      n = main ? 40 : 28
    const radial = (a: number, d: number, y: number): XYZ => [x + d * sin(a), y, d * cos(a)]
    const tier = (y: number, s: number, h: number, c: number, top = s, l = 0) =>
      drum([x, y, 0], s, h, c, l, false, n, top)
    tier(0.65, r + 0.1, 2.6, iron, r - 0.56)
    tier(2.27, r - 0.55, 0.64, bronze, r - 0.32)
    tier(2.84, r - 0.23, 0.53, zinc, r - 0.21)
    tier(6.03, r - 0.37, 5.94, alloy)
    tier(3.44, r - 0.26, 0.31, iron)
    tier(3.7, r - 0.3, 0.11, lamp, r - 0.3, 2)
    tier(8.71, r - 0.17, 0.31, iron)
    tier(8.991, r - 0.17, 0.28, ochre, r + 0.08)
    tier(9.23, r + 0.08, 0.2, zinc)
    const bays = main ? 20 : 14
    const span = tau / bays
    for (let j = 0; j < bays; j++) {
      const a = j * span
      const flank = Math.abs(cos(a)) < 0.26
      const front = cos(a) > 0.78
      const d = r - 0.13
      if (!front && !flank) {
        block(radial(a, d, 6.08), 1.69, 4.26, 0.42, j % 3 ? iron : ochre, 0, a)
        block(radial(a, d + 0.23, 6.45), 1.31, 2.31, 0.083, glass, 0, a)
        for (let k = 0; k < 4; k++) block(radial(a, d + 0.24, 4.63 + k * 0.13), 1.32, 0.073, 0.13, seam, 0, a)
        block(radial(a, d + 0.29, 6.45), 1.16, 1.96, 0.037, j % 3 ? 0x54babf : amber, 2, a)
      }
      if (!front) {
        const b = a - 0.5 * span
        rib(radial(b, r + 0.27, -0.31), radial(b, r - 0.13, 3.4), 0.284, alloy, 0, 0.162)
        if (!flank) {
          rib(radial(b, r - 0.15, 3.4), radial(b, r - 0.12, 8.79), 0.157, j % 4 ? zinc : bronze)
          block(radial(b, r + 0.04, 7.9), 0.22, 0.76, 0.16, lamp, j % 5 === 0 ? 1 : 2, b)
        }
      }
      if (j % 2 === 0) {
        block(radial(a, r - 0.19, 2.86), 1.28, 0.32, 0.73, iron, 0, a)
        block(radial(a, r + 0.18, 2.86), 1.08, 0.14, 0.075, lamp, 2, a)
      }
    }
    const y = main ? 10.77 : 9.91,
      h = main ? 2.9 : 1.16
    tier(y, r - 0.76, h, glass)
    for (let j = 0; j < n; j++) {
      const a = (j * tau) / n,
        step = tau / n
      block(radial(a, r - 0.73, y), 0.102, h, 0.22, alloy, 0, a)
      const split = j % 7 === 2 || j % 7 === 4
      // Several isolated panels are still humming on backup batteries.
      if (j % 9 !== 5)
        mesh(
          new T.CylinderGeometry(r - 0.72, r - 0.72, h - 0.3, 2, 1, true, a + 0.017, step - 0.034),
          [x, y, 0],
          split ? 0x176c76 : j % 6 === 0 ? 0xee9740 : 0x51c6cb,
          split ? 1 : 2,
        )
    }
    const roof = y + h / 2
    tier(roof + 0.13, r - 0.02, 0.27, iron)
    tier(roof + 0.32, r - 0.13, 0.108, lamp, r - 0.13, 2)
    tier(roof + 0.71, r - 0.13, 0.69, zinc, r - (main ? 1.63 : 1.21))
    tier(roof + 1.26, r - 1.2, 0.47, iron, r - 1.59)
    if (main) {
      tier(14.14, 6.7, 0.87, alloy, 5.97)
      tier(14.66, 5.96, 0.32, ochre)
      tier(15.35, 5.84, 1.11, iron, 4.34)
      for (let j = 0; j < 16; j++) {
        const a = (tau * j) / 16
        block(radial(a, 8.39, 10.79), 0.245, 3.46, 0.73, iron, 0, a)
        block(radial(a, 8.78, 10.79), 0.125, 2.69, 0.073, j % 4 === 1 ? aqua : zinc, j % 4 === 1 ? 1 : 0, a)
        rib(radial(a, 7.85, 13.04), radial(a, 3.87, 16.28), 0.2, j % 3 ? alloy : ochre, 0, 0.13)
      }
    }
    lock(x, r, lamp)
  }
  vessel(-19, 6, amber)
  vessel(19, 6, rose)
  vessel(0, 9, aqua)

  for (const side of [-1, 1]) {
    const x = 11 * side
    mesh(new T.CylinderGeometry(1.57, 1.57, 6.7, 22, 5).rotateZ(PI / 2), [x, 6, 0], glass)
    for (let j = -2; j <= 2; j++) {
      mesh(
        new T.CylinderGeometry(1.7, 1.7, 0.19, 22, 1, true).rotateZ(PI / 2),
        [x + j, 6, 0],
        j % 2 ? zinc : ochre,
      )
      mesh(
        new T.CylinderGeometry(1.606, 1.606, 0.77, 22, 1, true).rotateZ(PI / 2),
        [x + j + 0.5, 6, 0],
        ice,
        2,
      )
    }
    for (const s of [-1, 1]) {
      block([x, 6, s * 1.755], 5.85, 0.26, 0.24, iron)
      block([x, 6, s * 1.891], 4.88, 0.084, 0.05, aqua, 1)
      rib([x + 2, 7.53, s * 0.98], [x - 2, 7.53, s * 0.98], 0.097, zinc)
    }
    conduit(
      [
        [side * 6, 10.7, 6.2],
        [side * 9, 6.6, 4.5],
        [side * 12, 6, 4.18],
        [side * 15.3, 9.2, 4.21],
      ],
      0.09,
      seam,
    )
    conduit(
      [
        [side * 7, 6.1, 4.4],
        [side * 10, 2.5, 3],
        [side * 13.4, 4.1, 3],
        [side * 15, 8.8, 4.3],
      ],
      0.064,
      bronze,
    )
    conduit(
      [
        [side * 6, 12, 6.2],
        [side * 9, 9.2, 4.5],
        [side * 11, 8.5, 4],
        [side * 14.5, 11.6, 3.7],
      ],
      0.044,
      iron,
    )
    conduit(
      [
        [side * 17, 11, 1],
        [side * 11, 10.7, 0],
        [side * 6, 14, 0],
        [side * 3.6, 21, 0],
      ],
      0.056,
      iron,
    )
  }

  // Broken concentric acoustic mirrors around a suspended hydrophone.
  const axis: XYZ = [0, 19, 0]
  arc(axis, 6.04, 0.63, iron, 0, 0.12, tau - 0.37, 72)
  for (const s of [-1, 1]) {
    rib([s * 6.05, 13.11, 0], [s * 6, 18.84, 0], 0.59, alloy, 0, 0.41)
    rib([s * 4.31, 15, 1.4], [s * 5.8, 18.72, 0], 0.195, ochre)
  }
  for (let j = 0; j < 24; j++) {
    const a = (tau * j) / 24
    if (j === 0 || j === 9 || j === 18) continue
    arc([0, 19, 0.34], 6.08, 0.45, j % 4 ? zinc : ochre, 0, a + 0.028, 0.204, 5)
    arc([0, 19, 0.768], 6.08, 0.078, j % 4 ? ice : amber, j % 4 ? 2 : 1, a + 0.031, 0.199, 5)
    block([5.37 * cos(a), 19 + 5.37 * sin(a), 0.1], 0.165, 0.14, 0.64, alloy, 0, 0, a)
  }
  arc(axis, 4.77, 0.148, zinc, 0, 0.28, tau - 0.38, 64)
  arc([0, 19, 0.14], 4.77, 0.053, ice, 1, 0.28, tau - 0.38, 64)
  for (let j = 0; j < 3; j++) {
    const a = (tau * j) / 3 - PI / 2
    const at = (r: number, z: number): XYZ => [r * cos(a), 19 + r * sin(a), z]
    rib(at(1.35, 0.24), at(5.58, 0.05), 0.14, alloy, 0, 0.31)
    rib(at(1.5, 0.44), at(5.33, 0.39), 0.055, amber, 2)
    arc([0, 19, 0.49], 3.7, 0.103, aqua, 2, a + 0.198, 1.7, 22)
  }
  drum(axis, 1.95, 0.83, iron, 0, true, 36, 1.63)
  for (let j = 0; j < 4; j++) {
    arc([0, 19, 0.42 + 0.11 * j], 1.62 - 0.31 * j, 0.092, j % 2 ? amber : aqua, j === 0 ? 1 : 2)
  }
  mesh(new T.SphereGeometry(0.64, 16, 10), [0, 19, 0.63], ice, 2)

  // Uneven mast silhouettes left by the slide.
  for (const side of [-1, 1]) {
    const x = side * 19
    for (let j = -1; j <= 1; j++) {
      const h = 12.9 + random() * 2.5
      const p: XYZ = [x + j * 1.9, h, -0.65]
      rib([p[0], 11, -0.65], p, 0.71, alloy, 0, 0.53)
      drum(p, 0.65, 0.37, iron, 0, false, 14)
      drum([p[0], h - 0.37, p[2]], 0.608, 0.14, j === 0 ? rose : amber, j === 0 ? 1 : 2, false, 14)
      const mast: XYZ = [p[0] + (j === side ? side * 2 : 0.1), h + (j === side ? 1 : 2.67), p[2]]
      rib(p, mast, 0.093, zinc, 0, 0.048)
      if (j === side)
        conduit(
          [mast, [mast[0] + side * 0.44, mast[1] - 0.56, -0.65], [mast[0] + side * 0.23, 11.21, -0.33]],
          0.046,
          seam,
        )
      else drum(mast, 0.135, 0.28, rose, 1, false, 8)
    }
    // Long ribbons and luminous holdfasts hang from the damaged lip.
    for (let j = 0; j < 12; j++) {
      const a = side * (0.62 + j * 0.146),
        x0 = x + 6.07 * sin(a),
        z0 = 6.07 * cos(a)
      const h = 0.42 + 3.55 * random()
      const pts: XYZ[] = [
        [x0, 9.28, z0],
        [x0 + 0.16 * side, 9, z0 + 0.15],
        [x0 + 0.24 * side, 9 - h, z0 + 0.19],
      ]
      conduit(pts, 0.047 + 0.052 * random(), j % 2 ? 0x316b57 : 0x648850)
      if (j % 2) mesh(new T.SphereGeometry(0.112, 5, 4), pts[2], aqua, 1)
    }
  }
  const group = new T.Group()
  group.name = 'Caldera Station'
  for (let i = 0; i < 3; i++) {
    const o = layers[i].finish(i !== 0)
    o.name = ['Pressure hull', 'Emergency lights', 'Caldera mains'][i]
    group.add(o)
  }
  lightStation(group, 0)
  return group
}
export function lightStation(group: T.Group, stage: number): void {
  const mains = group.getObjectByName('Caldera mains')
  if (mains) mains.visible = stage >= 3
}
