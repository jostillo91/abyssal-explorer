import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const { sin, cos, PI } = Math,
  turn = PI * 2
const bone = 0xf4ebd7,
  alt = 0xc7d8da,
  ember = 0xff6d23,
  metal = 0x527080,
  gasket = 0x142033,
  rubber = 0x202e3d,
  copper = 0xb55d37,
  cyan = 0x45fff2,
  honey = 0xff9838,
  glass = 0x065772
type Pt = [number, number, number]
const axis = new T.Vector3(0, 1, 0)
const circle = (angle: number, r: number, y: number): Pt => [sin(angle) * r, y, cos(angle) * r]
const face = (angle: number, r: number, z: number, y = 0): Pt => [sin(angle) * r, y + cos(angle) * r, z]

// Shipyard parts are authored in metres. Bake all transforms into two draw calls per structure.
function shop() {
  const solid: T.BufferGeometry[] = [],
    lit: T.BufferGeometry[] = []
  function put(g: T.BufferGeometry, p: Pt, c: number, glow = false) {
    g.deleteAttribute('uv')
    const pos = g.attributes.position,
      n = g.attributes.normal
    const colors = new Float32Array(pos.count * 3),
      col = new T.Color(c)
    for (let i = 0; i < pos.count; i++) {
      const k = glow ? 1 : 0.84 + 0.17 * n.getY(i) + 0.08 * n.getX(i)
      const tint = col.clone().multiplyScalar(k)
      if (c === glass) {
        const a = n.getY(i),
          b = n.getX(i),
          d = n.getZ(i)
        const stripe = Math.exp(-64 * (a - 0.27 * b - 0.1 * d - 0.43) ** 2)
        tint.lerp(new T.Color(0x071b36), Math.min(1, Math.max(0, 0.63 - a * 0.8)))
        tint.lerp(new T.Color(0x97f7ff), stripe * 0.52)
      }
      tint.toArray(colors, i * 3)
    }
    g.setAttribute('color', new T.BufferAttribute(colors, 3))
    g.translate(...p)
    ;(glow ? lit : solid).push(g)
  }
  const box = (p: Pt, w: number, h: number, d: number, c: number, ry = 0, rz = 0, glow = false, rx = 0) =>
    put(new T.BoxGeometry(w, h, d).rotateX(rx).rotateZ(rz).rotateY(ry), p, c, glow)
  function rod(a: Pt, b: Pt, r: number, c: number, r2 = r, n = 8, glow = false) {
    const A = new T.Vector3(...a),
      B = new T.Vector3(...b),
      D = B.clone().sub(A)
    const g = new T.CylinderGeometry(r2, r, D.length(), n)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(axis, D.normalize()))
    put(g, A.lerp(B, 0.5).toArray(), c, glow)
  }
  const band = (y: number, top: number, r: number, r2: number, c: number, glow = false, n = 28) =>
    rod([0, y, 0], [0, top, 0], r, c, r2, n, glow)
  const ball = (p: Pt, x: number, y: number, z: number, c: number, glow = false, n = 18) =>
    put(new T.SphereGeometry(1, n, Math.ceil(n * 0.5)).scale(x, y, z), p, c, glow)
  function hoop(
    p: Pt,
    r: number,
    thick: number,
    c: number,
    dir: 'x' | 'y' | 'z' = 'y',
    glow = false,
    arc = turn,
    start = 0,
  ) {
    put(
      new T.TorusGeometry(r, thick, 6, Math.max(6, Math.ceil((28 * arc) / turn)), arc)
        .rotateZ(start)
        .rotateX(dir === 'y' ? PI * 0.5 : 0)
        .rotateY(dir === 'x' ? PI * 0.5 : 0),
      p,
      c,
      glow,
    )
  }
  // A turned shell leaves both ends open at the mating surfaces.
  function shell(
    profile: [number, number][],
    c: number,
    p: Pt = [0, 0, 0],
    rotate = 0,
    segments = 32,
    from = 0,
    length = turn,
  ) {
    put(
      new T.LatheGeometry(
        profile.map(([r, h]) => new T.Vector2(r, h)),
        segments,
        from,
        length,
      ).rotateZ(rotate),
      p,
      c,
    )
  }
  function finish() {
    const result = new T.Group()
    for (const list of [solid, lit]) {
      if (!list.length) continue
      const g = mergeGeometries(list)
      g.computeBoundingSphere()
      const mat = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
      if (list === lit) mat.name = 'glow'
      result.add(new T.Mesh(g, mat))
      for (const geo of list) geo.dispose()
    }
    return result
  }
  return { put, box, rod, band, ball, hoop, shell, finish }
}

export function pod(): T.Group {
  const { band, box, rod, hoop, shell, finish } = shop()
  // Rescue collar, ventral observation ports and split landing armour.
  shell(
    [
      [1, -2.23],
      [1.63, -1.95],
      [2.06, -1.57],
      [2.32, -1],
      [2.42, -0.47],
      [2.26, 0.06],
      [1.94, 0.55],
      [1.24, 0.91],
      [0.01, 1],
    ],
    rubber,
  )
  shell(
    [
      [1.97, -1.65],
      [2.27, -1.19],
      [2.42, -0.65],
      [2.43, -0.49],
    ],
    glass,
  )
  hoop([0, -0.35, 0], 2.36, 0.24, ember)
  hoop([0, -0.56, 0], 2.48, 0.034, alt)
  hoop([0, -1.64, 0], 1.99, 0.063, ember)
  for (let i = 0; i < 10; i++) {
    const a = ((i + 0.5) * turn) / 10
    shell(
      [
        [1.03, -2.29],
        [1.66, -2.02],
        [2.04, -1.67],
      ],
      i % 5 === 2 ? ember : bone,
      [0, 0, 0],
      0,
      5,
      a + 0.014,
      turn / 10 - 0.028,
    )
    shell(
      [
        [1.16, -2.25],
        [1.26, -2.206],
      ],
      ember,
      [0, 0, 0],
      0,
      5,
      a + 0.03,
      turn / 10 - 0.06,
    )
    rod(circle(a, 2, -1.66), circle(a, 2.51, -0.55), 0.082, rubber, 0.108)
    box(circle(a, 2.52, -0.29), 0.31, 0.44, 0.17, metal, a)
    box(circle(a, 2.615, -0.28), 0.18, 0.075, 0.03, cyan, a, 0, true)
    rod(circle(a, 1.56, -2.036), circle(a, 1.56, -2.1), 0.065, gasket, 0.045)
    if (i % 2 === 1) {
      const m = a + turn / 20
      rod(circle(m - 0.081, 1.77, -2), circle(m + 0.081, 1.77, -2), 0.032, cyan, 0.032, 6, true)
    }
  }
  band(-2.44, -2.19, 0.98, 1.24, metal)
  band(-2.53, -2.43, 0.96, 1.04, gasket)
  band(-2.57, -2.52, 0.76, 0.76, alt)
  hoop([0, -2.54, 0], 0.864, 0.038, cyan, 'y', true)
  hoop([0, -2.58, 0], 0.69, 0.033, rubber)
  band(-2.617, -2.573, 0.26, 0.33, rubber)
  for (let i = 0; i < 6; i++) box(circle((i * PI) / 3, 0.49, -2.588), 0.11, 0.05, 0.32, ember, (i * PI) / 3)
  band(-2.633, -2.61, 0.153, 0.153, cyan, true, 12)
  return finish()
}

export function habitat(kind: 'relay' | 'refuge' | 'lab' | 'generator' | 'locker'): T.Group {
  const { band, box, rod, hoop, shell, ball, put, finish } = shop()
  if (kind === 'locker') {
    box([0, 0.68, 0], 2, 1.13, 1.3, rubber)
    box([0, 1.31, 0], 2.06, 0.18, 1.38, ember)
    box([0, 1.45, 0], 1.6, 0.12, 1.1, alt)
    for (const s of [-1, 1]) {
      box([s * 0.73, 0.7, 0], 0.19, 1.53, 1.52, metal)
      box([s * 0.73, 1.16, 0.789], 0.23, 0.33, 0.1, gasket)
      box([s * 0.73, 1.16, 0.845], 0.14, 0.055, 0.02, cyan, 0, 0, true)
      box([s * 1.022, 0.7, 0], 0.085, 0.85, 1.15, bone)
      box([s * 1.068, 0.96, 0], 0.08, 0.16, 0.65, rubber)
    }
    for (let i = -2; i <= 2; i++) box([i * 0.195, 0.62, 0.67], 0.117, 0.48, 0.07, alt, 0, -0.27)
    return finish()
  }
  for (let j = 0; j < 4; j++) {
    const a = PI * 0.25 + j * PI * 0.5
    rod(circle(a, 1.93, -0.52), circle(a, 1.47, 0.84), 0.18, metal, 0.134)
    rod(circle(a, 1.86, -0.11), circle(a, 1.86, 0.13), 0.355, gasket, 0.3)
    box(circle(a, 1.72, 0.49), 0.42, 0.4, 0.37, ember, a)
  }
  band(0.4, 0.73, 1.44, 1.99, rubber)
  band(0.73, 0.93, 2.06, 2.06, alt)
  band(0.93, 1.04, 2.05, 1.91, ember)
  if (kind === 'generator') {
    // A shrouded helical tidal rotor and paired stabilizers.
    for (const s of [-1, 1]) {
      box([s * 1.44, 1.81, 0], 0.28, 1.77, 0.74, alt)
      box([s * 1.59, 1.64, 0], 0.06, 0.87, 0.35, ember)
    }
    const h = 2.49
    hoop([0, h, 0], 1.29, 0.177, bone, 'z')
    hoop([0, h, 0.115], 1.287, 0.084, rubber, 'z')
    hoop([0, h, 0.2], 1.276, 0.022, cyan, 'z', true)
    for (let i = 0; i < 9; i++) {
      const a = (i * turn) / 9
      const blade = new T.BoxGeometry(0.26, 0.935, 0.118)
      const p = blade.attributes.position
      for (let k = 0; k < p.count; k++) {
        const v = p.getY(k) + 0.47
        p.setX(k, p.getX(k) * (1.25 - 0.63 * v) + 0.29 * v * v)
        p.setZ(k, p.getZ(k) + p.getX(k) * 0.6 - 0.19 * v)
      }
      blade.computeVertexNormals()
      put(blade.translate(0, 0.66, 0).rotateZ(a), [0, h, 0], i % 3 ? metal : ember)
    }
    rod([0, h, -0.62], [0, h, 0.25], 0.25, rubber, 0.37, 16)
    ball([0, h, 0.24], 0.31, 0.31, 0.24, ember)
    hoop([0, h, 0.367], 0.275, 0.024, cyan, 'z', true)
    return finish()
  }
  const lab = kind === 'lab'
  shell(
    [
      [1.91, 1.02],
      [1.99, 1.27],
      [1.99, 2.62],
      [1.88, 2.93],
      [1.73, 3.23],
      [1.32, 3.59],
      [0.89, 3.79],
      [0.01, 3.86],
    ],
    lab ? glass : bone,
  )
  for (let j = 0; j < 12; j++) {
    const a = (j * turn) / 12
    if (!lab && j !== 0) {
      shell(
        [
          [2.006, 1.61],
          [2.006, 2.54],
        ],
        gasket,
        [0, 0, 0],
        0,
        6,
        a - 0.239,
        0.478,
      )
      shell(
        [
          [2.02, 1.69],
          [2.02, 2.46],
        ],
        glass,
        [0, 0, 0],
        0,
        6,
        a - 0.215,
        0.43,
      )
    }
    if (lab || j % 2) {
      const m = a + (lab ? 0 : PI / 12)
      rod(circle(m, 1.995, 0.85), circle(m, 1.995, 2.65), 0.074, metal)
      rod(circle(m, 1.995, 2.65), circle(m, 1.755, 3.25), 0.074, metal)
      rod(circle(m, 1.755, 3.25), circle(m, 0.74, 3.89), 0.074, alt)
    }
    box(circle(a, 2.06, 0.82), 0.35, 0.076, 0.036, cyan, a, 0, true)
  }
  hoop([0, 2.62, 0], 1.975, 0.085, lab ? bone : ember)
  hoop([0, 3.212, 0], 1.744, 0.041, metal)
  band(3.765, 3.94, 0.94, 0.75, metal)
  band(3.94, 4, 0.74, 0.71, cyan, true)
  if (kind === 'relay') {
    band(4, 4.7, 0.34, 0.16, gasket)
    for (let i = 0; i < 4; i++)
      hoop([0, 4.25 + i * 0.17, 0], 0.61 + 0.28 * i, 0.045, i === 3 ? cyan : metal, 'y', i === 3)
    for (let i = 0; i < 12; i++)
      rod(circle((i * turn) / 12, 0.42, 4.14), circle((i * turn) / 12, 1.47, 4.78), 0.033, bone)
    ball([0, 4.91, 0], 0.19, 0.17, 0.19, honey, true)
    hoop([0, 2.83, 0], 1.96, 0.057, cyan, 'y', true)
  }
  if (!lab) {
    const h = 1.84
    rod([0, h, 1.81], [0, h, 2.115], 0.907, rubber, 0.813, 24)
    rod([0, h, 2.115], [0, h, 2.15], 0.686, alt, 0.686, 24)
    hoop([0, h, 2.117], 0.756, 0.034, cyan, 'z', true)
    hoop([0, h, 2.16], 0.54, 0.048, ember, 'z')
    box([0, h, 2.16], 0.043, 1.31, 0.034, gasket)
    for (let i = 0; i < 8; i++)
      box(face((i * PI) / 4, 0.615, 2.177, h), 0.086, 0.096, 0.047, metal, 0, (-i * PI) / 4)
    box([0.81, h, 2.102], 0.3, 0.55, 0.2, gasket)
    box([0.81, h + 0.04, 2.208], 0.22, 0.31, 0.024, cyan, 0, 0, true)
    box([0, 0.907, 2.06], 1.23, 0.124, 0.49, metal)
  }
  return finish()
}

export function sub(): T.Group {
  const { shell, ball, box, hoop, rod, finish } = shop()
  // A pressure hull under an offset canopy and two independent ducted impellers.
  const fore = -PI * 0.5
  shell(
    [
      [0.04, -2.23],
      [0.58, -1.87],
      [0.83, -1.1],
      [0.92, -0.3],
      [0.88, 0.59],
      [0.67, 1.38],
      [0.32, 1.98],
      [0.01, 2.12],
    ],
    bone,
    [0, 0, 0],
    fore,
  )
  shell(
    [
      [0.617, -1.8],
      [0.862, -1.11],
    ],
    rubber,
    [0, 0, 0],
    fore,
  )
  shell(
    [
      [0.866, -1.11],
      [0.897, -0.81],
    ],
    ember,
    [0, 0, 0],
    fore,
  )
  shell(
    [
      [0.905, -0.76],
      [0.91, -0.7],
    ],
    metal,
    [0, 0, 0],
    fore,
  )
  ball([1.04, 0.25, 0], 1.43, 0.896, 0.943, gasket, false, 24)
  ball([1.096, 0.275, 0], 1.41, 0.918, 0.918, glass, false, 28)
  for (const s of [-1, 1]) {
    const z = s * 1.029
    box([-0.78, -0.065, z * 0.79], 2.16, 0.194, 0.72, metal)
    shell(
      [
        [0.334, -2.39],
        [0.456, -2.13],
        [0.465, -1.44],
        [0.413, -0.53],
        [0.279, 0.05],
        [0.01, 0.34],
      ],
      ember,
      [0, 0, z],
      fore,
      20,
    )
    shell(
      [
        [0.366, -2.39],
        [0.482, -2.15],
        [0.487, -1.85],
      ],
      rubber,
      [0, 0, z],
      fore,
      20,
    )
    rod([-2.386, 0, z], [-2.357, 0, z], 0.323, gasket, 0.326, 18)
    hoop([-2.39, 0, z], 0.283, 0.028, cyan, 'x', true)
    for (let i = 0; i < 6; i++)
      box(
        [-2.397, 0.127 * cos((i * PI) / 3), z + 0.127 * sin((i * PI) / 3)],
        0.05,
        0.19,
        0.061,
        metal,
        0,
        0.35,
        false,
        (i * PI) / 3,
      )
    rod([-0.07, 0.22, z], [0.27, 0.22, z], 0.168, rubber, 0.115, 12)
    rod([0.267, 0.22, z], [0.292, 0.22, z], 0.098, cyan, 0.098, 12, true)
    for (let j = 0; j < 5; j++) box([-1.69 + j * 0.123, 0.03, 1.489 * s], 0.065, 0.29, 0.042, gasket, 0, 0.32)
    rod([1.31, -0.39, 0.64 * s], [2.033, -0.29, 0.63 * s], 0.17, alt, 0.131, 12)
    rod([2.01, -0.29, 0.63 * s], [2.086, -0.27, 0.63 * s], 0.127, cyan, 0.111, 12, true)
    rod([-0.284, 0.622, s * 0.584], [0.336, 0.932, s * 0.572], 0.058, ember)
    rod([0.336, 0.932, s * 0.572], [1.444, 0.919, s * 0.619], 0.044, metal)
    rod([1.444, 0.919, s * 0.619], [2.076, 0.619, s * 0.554], 0.044, metal)
    rod([2.076, 0.619, s * 0.554], [2.23, 0.012, s * 0.549], 0.05, metal)
    box([0.98, -0.963, 0.568 * s], 2.07, 0.128, 0.134, metal)
    for (const x of [0.267, 1.47]) rod([x, -0.384, 0.4 * s], [x, -0.93, 0.566 * s], 0.066, metal)
  }
  box([-1.556, 0.893, 0], 0.606, 0.996, 0.119, ember, 0, 0.51)
  box([-1.757, 1.265, 0], 0.535, 0.084, 0.167, rubber)
  ball([-1.98, 1.319, 0], 0.103, 0.066, 0.064, honey, true, 8)
  hoop([-0.391, 0.894, 0], 0.36, 0.044, gasket)
  rod([-0.391, 0.858, 0], [-0.391, 0.924, 0], 0.329, alt, 0.34, 16)
  return finish()
}

export function station(): T.Group {
  const { band, box, ball, hoop, rod, put, finish } = shop()
  // A pressure-sealed relay with collapsed braces and an asymmetric receive dish.
  const steel = 0x8d9c9e
  band(-1.8, 0.46, 4.86, 4.76, rubber, false, 16)
  band(0.46, 0.7, 4.76, 4.41, steel, false, 16)
  band(0.7, 3.16, 3.74, 3.74, metal, false, 16)
  band(3.16, 3.51, 3.9, 3.9, copper, false, 16)
  band(3.51, 3.88, 3.81, 3.19, metal, false, 16)
  for (let j = 0; j < 16; j++) {
    const a = ((j + 0.5) * turn) / 16
    box(circle(a, 3.695, 2.27), 1.219, 1.292, 0.21, rubber, a)
    box(circle(a, 3.818, 2.29), 1.082, 1.068, 0.063, glass, a)
    box(circle(a, 3.819, 3.276), 0.9, 0.082, 0.089, j % 5 === 3 ? honey : cyan, a, 0, j % 4 !== 1)
    if (j % 2 === 1 || j === 0) {
      rod(circle(a, 4.66, 0.48), circle(a, 3.877, 3.48), 0.255, rubber, 0.171)
      rod(circle(a, 4.5, 0.85), circle(a, 4.435, 1.34), 0.286, copper, 0.246)
    }
    if (j % 3 === 1) {
      rod(circle(a, 4.84, -0.41), circle(a, 4.38, 1.39), 0.132, metal, 0.057)
      ball(circle(a, 4.23, 0.77), 0.43, 0.34, 0.431, 0x407970, false, 8)
    }
  }
  // Structural truss and telescoping induction column.
  for (let j = 0; j < 4; j++) {
    const a = (j + 0.5) * PI * 0.5
    rod(circle(a, 2.45, 3.6), circle(a, 0.843, 9.93), 0.172, steel, 0.116)
    for (let i = 0; i < 3; i++) {
      const r = 2.42 - i * 0.521,
        y = 3.76 + 2.053 * i
      rod(circle(a, r, y), circle(a + PI * 0.5, r - 0.521, y + 2.053), 0.08, metal, 0.063)
      rod(circle(a, r, y), circle(a + PI * 0.5, r, y), 0.078, metal)
    }
  }
  band(3.82, 5.04, 1.77, 1.36, steel, false, 16)
  band(5.04, 9.7, 0.983, 0.72, rubber, false, 16)
  for (let i = 0; i < 9; i++) {
    const y = 5.252 + i * 0.457
    hoop([0, y, 0], 1.23 - i * 0.054, 0.089, i % 3 ? steel : copper)
    if (i % 3 === 1) hoop([0, y + 0.142, 0], 1.178 - i * 0.054, 0.037, cyan, 'y', true)
  }
  band(9.51, 9.93, 1.42, 1.42, copper, false, 16)
  band(9.93, 10.4, 1.17, 0.53, steel, false, 16)
  // Dish axis points slightly toward the approaching player.
  const tilt = 0.68
  const world = (p: Pt): Pt =>
    new T.Vector3(...p)
      .applyAxisAngle(new T.Vector3(1, 0, 0), tilt)
      .add(new T.Vector3(0, 10.16, 0))
      .toArray()
  for (let j = 0; j < 16; j++) {
    const a = (j * turn) / 16
    if (j !== 12 && j !== 13) {
      const g = new T.LatheGeometry(
        [
          [0.125, 0],
          [1.31, 0.162],
          [2.48, 0.634],
          [3.42, 1.17],
        ].map(([x, y]) => new T.Vector2(x, y)),
        4,
        a + 0.009,
        turn / 16 - 0.018,
      )
      put(g.rotateX(tilt), [0, 10.16, 0], j % 2 ? steel : alt)
    }
    const edge = world(circle(a, 3.42, 1.17))
    rod(world(circle(a, 0.63, -0.185)), edge, 0.065, rubber, 0.043)
    if (j !== 12 && j !== 13)
      rod(
        edge,
        world(circle(a + turn / 16, 3.42, 1.17)),
        0.078,
        j % 3 === 0 ? cyan : copper,
        0.078,
        6,
        j % 3 === 0,
      )
    if (j % 4 === 0) rod(edge, world([0, 3, 0]), 0.051, metal, 0.035)
  }
  rod(world([0, 2.74, 0]), world([0, 3.44, 0]), 0.34, rubber, 0.172, 12)
  ball(world([0, 3.51, 0]), 0.166, 0.166, 0.166, honey, true, 12)
  // Side lightning mast and sagging signal cable.
  rod([-2.38, 3.68, -0.98], [-2.38, 13.8, -0.98], 0.182, steel, 0.042)
  for (let i = 0; i < 4; i++) box([-2.38, 10.68 + i * 0.59, -0.98], 1.46 - i * 0.217, 0.068, 0.08, copper)
  ball([-2.38, 13.87, -0.98], 0.127, 0.127, 0.127, honey, true, 10)
  const path = (t: number): Pt => [-2.38 - 2.02 * t, 10.9 - 12.3 * t + 2.55 * t * t, -0.98 + 1.8 * t]
  for (let i = 0; i < 7; i++) rod(path(i / 7), path((i + 1) / 7), 0.04, rubber)
  // Active transmission terminal faces +Z.
  box([0, 1.617, 3.99], 1.53, 2.087, 0.668, gasket)
  box([0, 1.733, 4.308], 1.42, 1.751, 0.151, copper)
  box([0, 1.842, 4.39], 1.203, 1.197, 0.085, rubber)
  box([0, 1.842, 4.443], 1.045, 0.966, 0.035, 0x0d607d, 0, 0, true)
  for (let j = 0; j < 3; j++)
    hoop([0, 1.561, 4.478], 0.16 + 0.137 * j, 0.024, cyan, 'z', true, PI * 0.56, PI * 0.22)
  ball([0, 1.561, 4.483], 0.061, 0.061, 0.04, cyan, true, 8)
  for (let j = 0; j < 6; j++)
    box([-0.464 + 0.183 * j, 1.146, 4.445], 0.119, 0.087, 0.151, j < 2 ? honey : metal, 0, 0, j < 2)
  return finish()
}
