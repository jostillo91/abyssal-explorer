// Petrel service equipment. Component axes follow local right, up and aft.
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

type XYZ = [number, number, number]
const { sin, cos, PI, ceil } = Math,
  TAU = PI * 2
const porcelain = 0xf7ecdb,
  fog = 0xc3d4db,
  silver = 0x89a6b7,
  steel = 0x506574,
  graphite = 0x263647,
  seam = 0x0d1927,
  orange = 0xff7223,
  amber = 0xffab3d,
  aqua = 0x45ffdc,
  ice = 0xbfffff,
  glass = 0x156481
const mirror = [-1, 1] as const

// Subdivide long surfaces so that a triangle crossing the near plane only
// affects one tile in the software renderer. Each assembly uses two meshes.
function parts(tile: number) {
  const groups: T.BufferGeometry[][] = [[], []]
  function add(g: T.BufferGeometry, p: XYZ, paint: number, lit = false) {
    g.deleteAttribute('uv')
    g.translate(...p)
    const n = g.attributes.normal
    const c = new T.Color(paint),
      colors = new Float32Array(n.count * 3)
    for (let i = 0; i < n.count; i++) {
      const col = c.clone()
      if (!lit) {
        const light = 0.88 + 0.09 * n.getY(i) + 0.055 * n.getZ(i) + 0.03 * n.getX(i)
        col.multiplyScalar(light)
        if (paint === glass) {
          const h = n.getY(i)
          col.lerp(new T.Color(0x061929), 0.45 - 0.44 * h)
          col.lerp(new T.Color(0x97dfe5), 0.44 * Math.exp(-65 * (h - 0.3) ** 2))
        }
      }
      col.toArray(colors, 3 * i)
    }
    g.setAttribute('color', new T.BufferAttribute(colors, 3))
    groups[lit ? 1 : 0].push(g)
  }
  const count = (d: number) => Math.max(1, ceil(d / tile))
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
    yaw = 0,
  ) {
    add(
      new T.BoxGeometry(w, h, d, count(w), count(h), count(d)).rotateZ(angle).rotateY(yaw),
      [x, y, z],
      c,
      lit,
    )
  }
  function beam(
    z: number,
    x: number,
    y: number,
    x2: number,
    y2: number,
    w: number,
    d: number,
    c: number,
    lit = false,
  ) {
    panel(
      (x + x2) / 2,
      (y + y2) / 2,
      z,
      Math.hypot(x2 - x, y2 - y) + 0.002,
      w,
      d,
      c,
      lit,
      Math.atan2(y2 - y, x2 - x),
    )
  }
  function hoop(z: number, y: number, r: number, t: number, c: number, lit = false, segments = 32) {
    add(new T.TorusGeometry(r, t, 5, segments), [0, y, z], c, lit)
  }
  function axial(x: number, y: number, z: number, r: number, d: number, c: number, lit = false, n = 12) {
    add(new T.CylinderGeometry(r, r, d, n, count(d)).rotateX(PI / 2), [x, y, z], c, lit)
  }
  function skin(z: number, r: number, d: number, c: number, angle = 0, arc = TAU, n = 28, lit = false) {
    add(new T.CylinderGeometry(r, r, d, n, count(d), true, angle, arc).rotateX(PI / 2), [0, 0, z], c, lit)
  }
  function done() {
    const group = new T.Group()
    for (let i = 0; i < 2; i++) {
      const geo = mergeGeometries(groups[i])
      geo.computeBoundingSphere()
      const mat = new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true })
      if (i === 1) mat.name = 'glow'
      group.add(new T.Mesh(geo, mat))
      for (const g of groups[i]) g.dispose()
    }
    return group
  }
  return { panel, beam, hoop, axial, skin, done }
}

export function dock(): T.Group {
  const { panel, beam, axial, done } = parts(1.15)
  // Low launch bed with two rail shoes just under the Petrel's skids.
  panel(0, 0.16, 0, 6.9, 0.32, 7.95, graphite)
  for (let j = -3; j <= 3; j++) {
    const z = j * 1.114
    panel(0, 0.345, z, 3.51, 0.074, 1.072, j % 2 ? steel : silver)
    for (const s of mirror) {
      panel(s * 2.59, 0.38, z, 1.58, 0.135, 1.06, porcelain)
      panel(s * 2.03, 0.457, z, 0.16, 0.025, 1.038, orange)
      for (let k = -1; k <= 1; k++) panel(s * 2.6, 0.456, z + k * 0.22, 0.65, 0.026, 0.122, graphite)
    }
  }
  for (const s of mirror) {
    for (const z of [-3.19, -0.1, 3.16]) {
      panel(s * 2.74, -0.13, z, 1.08, 0.92, 1.35, steel)
      panel(s * 2.74, -0.53, z, 1.18, 0.24, 1.47, seam)
    }
    panel(s * 0.57, 0.514, 0, 0.39, 0.27, 5.78, seam)
    panel(s * 0.57, 0.662, 0, 0.27, 0.065, 5.61, silver)
    for (const z of [-1.22, 1.15]) {
      panel(s * 0.57, 0.8, z, 0.62, 0.325, 1.29, steel)
      panel(s * 0.57, 1.13, z, 0.35, 0.47, 1.11, orange)
      panel(s * 0.57, 1.377, z, 0.58, 0.168, 1.29, graphite)
      panel(s * 0.57, 1.301, z + 0.565, 0.219, 0.066, 0.024, amber, true)
    }
    panel(s * 1.52, 0.405, 0, 0.064, 0.03, 7.64, aqua, true)
    for (let j = 0; j < 4; j++)
      panel(s * 0.189, 0.399, 2.14 + j * 0.399, 0.481, 0.026, 0.105, orange, false, 0, -s * 0.55)
    // Front bollards and guidance strobes.
    panel(s * 3.03, 0.9, 3.69, 0.48, 1.33, 0.52, orange)
    panel(s * 3.03, 1.566, 3.69, 0.54, 0.18, 0.57, seam)
    panel(s * 3.03, 1.706, 3.69, 0.395, 0.12, 0.424, aqua, true)
    panel(s * 3.03, 1.829, 3.69, 0.482, 0.127, 0.501, porcelain)
    panel(s * 3.23, 0.692, 0, 0.27, 0.5, 6.94, steel)
    axial(s * 3.21, 0.989, 0, 0.1, 6.755, orange)
    // Canted pylons support the high bridge. Keep the approach entirely open.
    for (const z of [-2.54, 2.01]) {
      panel(s * 2.92, 0.9, z, 0.87, 1.24, 1.23, graphite)
      panel(s * 2.92, 1.09, z, 0.906, 0.28, 1.253, orange)
      beam(z, s * 2.92, 1.27, s * 3.145, 3.81, 0.593, 0.802, porcelain)
      beam(z + 0.416, s * 2.92, 1.32, s * 3.145, 3.81, 0.25, 0.054, steel)
      beam(z + 0.458, s * 2.939, 1.616, s * 3.118, 3.49, 0.056, 0.03, aqua, true)
      beam(z, s * 3.15, 3.65, s * 1.72, 5.122, 0.56, 0.8, porcelain)
      beam(z + 0.422, s * 3.15, 3.65, s * 1.72, 5.122, 0.208, 0.069, orange)
      for (const x of [s * 3.109, s * 1.76]) {
        const y = Math.abs(x) > 2 ? 3.695 : 5.066
        axial(x, y, z, 0.365, 1.005, graphite)
        axial(x, y, z + 0.52, 0.264, 0.124, silver)
        axial(x, y, z + 0.59, 0.122, 0.072, amber, true)
      }
      // Retraction sockets.
      panel(s * 2.53, 2.335, z, 0.68, 0.476, 0.626, graphite)
      panel(s * 2.243, 2.335, z, 0.22, 0.616, 0.702, orange)
      panel(s * 2.068, 2.335, z, 0.15, 0.55, 0.59, seam)
    }
    axial(s * 2.973, 3.72, -0.27, 0.128, 4.54, steel)
    axial(s * 1.754, 5.084, -0.27, 0.125, 4.54, steel)
    // Service pack, fins and level gauge on the aft stop.
    panel(s * 1.256, 1.67, -3.432, 1.054, 2.65, 0.803, fog)
    panel(s * 1.256, 2.977, -3.432, 1.131, 0.275, 0.895, orange)
    for (let i = 0; i < 6; i++) panel(s * 1.256, 1.019 + i * 0.223, -3.015, 0.742, 0.121, 0.056, graphite)
    panel(s * 1.256, 2.533, -3.007, 0.68, 0.109, 0.053, aqua, true)
  }
  for (const z of [-2.54, 2.01]) {
    panel(0, 5.092, z, 3.567, 0.531, 0.781, porcelain)
    panel(0, 5.134, z + 0.419, 2.921, 0.246, 0.126, graphite)
    for (let j = -3; j <= 3; j++)
      panel(j * 0.387, 5.14, z + 0.496, 0.284, 0.082, 0.037, j === 0 ? amber : aqua, true)
    panel(0, 4.78, z, 2.47, 0.122, 0.322, ice, true)
  }
  return done()
}

// Port and starboard glazing sweeps between the upper and lower hull splines.
export function tube(length: number): T.Group {
  if (!Number.isFinite(length) || length <= 0) throw RangeError('Passage length must be positive')
  const { skin, axial, done } = parts(1.25)
  const segments = Math.max(1, ceil(length / 2.4))
  const spacing = length / segments,
    thickness = Math.min(0.21, spacing * 0.26)
  skin(0, 1.229, length, seam)
  for (let j = 0; j <= segments; j++) {
    const z = ((j - segments * 0.5) * (length - thickness)) / segments
    skin(z, 1.348, thickness, graphite)
    skin(z, 1.35, thickness * 0.7, j === 0 || j === segments ? orange : porcelain)
    for (const s of mirror) skin(z + s * thickness * 0.457, 1.349, thickness * 0.074, aqua, 0, TAU, 28, true)
  }
  for (let j = 0; j < segments; j++) {
    const z = ((j + 0.5 - segments * 0.5) * (length - thickness)) / segments
    for (const a of [0, PI]) {
      // The two segments meet at the dark window rubber.
      skin(z, 1.257, spacing - thickness * 0.54, glass, a + PI * 0.289, PI * 0.422, 12)
      skin(z, 1.265, spacing - thickness * 0.53, a ? porcelain : fog, a - PI * 0.273, PI * 0.546, 14)
    }
  }
  for (const s of mirror) {
    for (const top of mirror) {
      axial(1.004 * s, 0.808 * top, 0, 0.056, length, steel)
      axial(0.964 * s, 0.892 * top, 0, 0.024, length, top === 1 ? aqua : amber, true, 6)
    }
    axial(s * 0.54, -1.18, 0, 0.042, length, orange)
  }
  // Recessed mating collars terminate each run.
  for (const s of mirror)
    axial(0, 0, s * (length * 0.5 - thickness * 0.0625), 1.349, thickness * 0.125, steel, false, 28)
  return done()
}

// No opaque geometry across the side windows. The underwater scene is the
// first render pass, with this pressure shell drawn over it in local space.
export function passage(): T.Group {
  const { panel, beam, hoop, axial, done } = parts(0.475)
  for (let j = 0; j < 10; j++) {
    const z = j - 4.5
    panel(0, -0.087, z, 3.1, 0.098, 1, seam)
    panel(0, -0.024, z, 1.479, 0.048, 0.977, j % 2 ? steel : 0x5e7484)
    panel(0, 3.071, z, 3.1, 0.121, 1, graphite)
    panel(0, 2.976, z, 0.708, 0.086, 0.978, fog)
    for (const s of mirror) {
      // Shoulder plates taper into a drainage track and an inset light.
      panel(s * 0.863, -0.02, z, 0.206, 0.041, 0.977, graphite)
      panel(s * 0.727, 0.001, z, 0.021, 0.009, 0.925, silver)
      panel(s * 0.975, -0.008, z, 0.039, 0.025, 0.938, aqua, true)
      panel(s * 1.094, -0.014, z, 0.173, 0.045, 0.972, silver)
      for (const offset of [-0.33, -0.11, 0.11, 0.33])
        panel(s * 0.866, 0.001, z + offset, 0.136, 0.008, 0.042, seam)
      for (const offset of [-0.397, 0.397]) panel(s * 0.626, 0.002, z + offset, 0.059, 0.007, 0.046, graphite)
      panel(s * 0.518, 2.981, z, 0.277, 0.071, 0.965, steel)
      panel(s * 0.516, 2.931, z, 0.129, 0.028, 0.83, ice, true)
      panel(s * 0.814, 2.964, z, 0.269, 0.092, 0.977, j % 2 ? porcelain : fog)
      if (j % 2 === 0)
        for (let k = -2; k <= 2; k++) panel(s * 0.814, 2.91, z + k * 0.129, 0.157, 0.017, 0.064, graphite)
    }
  }
  for (const s of mirror) {
    beamAlong(s * 1.353, 0.126, 0.465, 0.113, porcelain, s * 0.812)
    beamAlong(s * 1.471, 0.368, 0.156, 0.206, graphite)
    beamAlong(s * 1.382, 0.371, 0.03, 0.08, orange)
    beamAlong(s * 1.247, 2.818, 0.724, 0.127, porcelain, -s * 0.518)
    beamAlong(s * 1.48, 2.595, 0.136, 0.177, steel)
    beamAlong(s * 1.399, 2.584, 0.038, 0.046, amber, 0, true)
    axial(s * 1.323, 0.855, 0, 0.036, 9.655, orange, false, 8)
    // Tie-down clamps, shoulder-level grab handles and overhead latch collars.
    for (let j = 0; j <= 5; j++) {
      const z = (j - 2.5) * 1.925
      panel(s * 1.481, 1.49, z, 0.135, 2.282, 0.146, fog)
      panel(s * 1.402, 1.49, z, 0.046, 2.186, 0.082, graphite)
      panel(s * 1.369, 1.796, z, 0.026, 0.342, 0.066, aqua, true)
      panel(s * 1.395, 0.854, z, 0.227, 0.136, 0.177, steel)
      panel(s * 1.477, 0.515, z, 0.145, 0.149, 0.267, orange)
      beam(z, s * 1.454, 2.344, s * 0.927, 2.892, 0.158, 0.191, steel)
      beam(z, s * 1.39, 2.303, s * 0.869, 2.841, 0.077, 0.126, orange)
      beam(z, s * 1.468, 0.594, s * 1.113, 0.041, 0.146, 0.149, graphite)
      panel(s * 1.29, 1.095, z, 0.206, 0.078, 0.081, graphite)
      panel(s * 1.29, 1.427, z, 0.206, 0.078, 0.081, graphite)
      panel(s * 1.194, 1.261, z, 0.06, 0.37, 0.061, silver)
      panel(s * 0.496, 2.887, z, 0.983, 0.103, 0.163, graphite)
      panel(s * 0.496, 2.82, z, 0.621, 0.031, 0.068, aqua, true)
    }
  }
  function beamAlong(x: number, y: number, w: number, h: number, c: number, rz = 0, lit = false) {
    panel(x, y, 0, w, h, 10, c, lit, rz)
  }
  for (const s of mirror) {
    // Local z distances are measured inwards from the bulkhead.
    const z = (inset: number) => s * (5 - inset),
      y = 1.462
    const tint = s > 0 ? amber : aqua
    panel(0, 1.5, z(0.052), 3.1, 3, 0.104, fog)
    axial(0, y, z(0.119), 1.284, 0.05, graphite, false, 36)
    axial(0, y, z(0.161), 1.187, 0.048, seam, false, 36)
    axial(0, y, z(0.19), 1.053, 0.054, porcelain, false, 36)
    hoop(z(0.192), y, 1.162, 0.042, steel)
    hoop(z(0.205), y, 1.102, 0.022, tint, true)
    hoop(z(0.212), y, 1.017, 0.035, silver)
    panel(0, y, z(0.222), 0.034, 2.018, 0.015, steel)
    // A recessed inspection port surrounded by radial locking lugs.
    axial(0, 1.782, z(0.243), 0.411, 0.06, graphite, false, 32)
    axial(0, 1.782, z(0.276), 0.35, 0.011, glass, false, 32)
    hoop(z(0.266), 1.782, 0.377, 0.024, orange)
    for (let i = 0; i < 12; i++) {
      const a = ((i + 0.5) * TAU) / 12,
        x = sin(a),
        v = cos(a)
      panel(x * 0.944, y + v * 0.944, z(0.242), 0.129, 0.084, 0.049, i % 3 === 0 ? orange : steel, false, -a)
      panel(x * 1.238, y + v * 1.238, z(0.174), 0.101, 0.066, 0.058, silver, false, -a)
    }
    for (const f of mirror) {
      panel(f * 1.396, 1.474, z(0.173), 0.137, 2.357, 0.139, graphite)
      panel(f * 1.396, 1.995, z(0.25), 0.055, 1.135, 0.03, ice, true)
      panel(f * 0.561, y, z(0.269), 0.091, 0.499, 0.127, graphite)
      panel(f * 0.561, y, z(0.353), 0.052, 0.389, 0.056, orange)
      for (let j = 0; j < 3; j++) {
        panel(f * (0.7 + 0.25 * j), 2.791, z(0.137), 0.097, 0.235, 0.079, orange, false, f * 0.514)
        panel(f * 0.184, 0.009, s * (3.401 + 0.361 * j), 0.451, 0.013, 0.071, tint, true, 0, s * f * 0.532)
      }
      for (let j = 0; j < 4; j++) panel(f * 0.268, 1.18 - 0.068 * j, z(0.228), 0.238, 0.028, 0.02, steel)
    }
    panel(0, 2.832, z(0.155), 1.127, 0.144, 0.104, graphite)
    panel(0, 2.832, z(0.216), 0.914, 0.064, 0.031, tint, true)
    panel(0, 0.124, z(0.196), 2.169, 0.252, 0.197, steel)
    panel(0, 0.068, z(0.313), 1.733, 0.13, 0.113, orange)
    panel(0, 1.083, z(0.264), 0.205, 0.366, 0.067, graphite)
    panel(0, 1.107, z(0.308), 0.141, 0.159, 0.029, tint, true)
  }
  return done()
}
