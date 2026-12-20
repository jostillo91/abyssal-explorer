// Albatross mooring cradle. Centreline is Y=8, bow points down -Z.
// Shape construction is shared between sites; each berth has its own moving parts.
import * as T from 'three'
import { Batch } from './world.ts'
import { tau, clamp } from './ocean.ts'

const { sin, cos, ceil, abs } = Math
const color = (c: number) => new T.Color(c)
const pearl = color(0xfff1d8),
  frost = color(0xbfd4d8),
  alloy = color(0x7391a2),
  steel = color(0x40566b),
  rubber = color(0x0c1827),
  joint = color(0x1e303e),
  orange = color(0xff761e),
  cyan = color(0x42ffe7),
  white = color(0xb6ffff),
  amber = color(0xffa72b)
const sides = [-1, 1]

function fabricate() {
  const shell = new Batch(),
    lamps = new Batch(),
    markers = new Batch(),
    clamps = new Batch(),
    lifts = new Batch(),
    run = new Batch()

  // Local frame for deck plates, trim, girders and narrow decals.
  function plate(
    b: Batch,
    c: T.Color,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    roll = 0,
    yaw = 0,
  ) {
    const cr = cos(roll),
      sr = sin(roll),
      cy = cos(yaw),
      sy = sin(yaw)
    function corner(i: number, j: number, k: number, g: number) {
      const u = (i * w * cr - j * h * sr) * 0.5,
        v = (i * w * sr + j * h * cr) * 0.5,
        t = k * d * 0.5
      return b.point(x + cy * u + sy * t, y + v, z + cy * t - sy * u, c, g)
    }
    const light = b === shell || b === clamps || b === lifts
    // Duplicate hard seams and bake contact shading at panel edges.
    for (const s of sides) {
      const a = light ? 0.78 + s * 0.08 : 1
      b.quad(corner(s, -1, -s, a * 0.72), corner(s, 1, -s, a), corner(s, 1, s, a), corner(s, -1, s, a * 0.72))
      const t = light ? 0.79 + s * 0.2 : 1
      b.quad(corner(-1, s, s, t), corner(1, s, s, t), corner(1, s, -s, t), corner(-1, s, -s, t))
      const f = light ? 0.86 : 1
      b.quad(corner(-s, -1, s, f * 0.67), corner(s, -1, s, f * 0.67), corner(s, 1, s, f), corner(-s, 1, s, f))
    }
  }
  // A turned profile rotates around a service shaft. The tower profiles have
  // clipped corners, keeping the ceramic panels flat between the steel edges.
  type Row = [number, number, T.Color]
  function shaft(b: Batch, x: number, y: number, z: number, axis: 'x' | 'y' | 'z', rows: Row[], n = 12) {
    b.grid(n, rows.length - 1, (u, v, i, j) => {
      const [a, r, c] = rows[j],
        t = tau * (u + 0.5 / n)
      const p = cos(t) * r,
        q = sin(t) * r
      const g = b === shell || b === clamps || b === lifts ? 0.78 + 0.18 * cos(t - 0.8) : 1
      if (axis === 'x') b.point(x + a, y + p, z + q, c, g)
      else if (axis === 'z') b.point(x + p, y + q, z + a, c, g)
      else b.point(x + q, y + a, z + p, c, g)
    })
  }
  function drum(
    b: Batch,
    c: T.Color,
    x: number,
    y: number,
    z: number,
    axis: 'x' | 'y' | 'z',
    r: number,
    h: number,
    n = 10,
  ) {
    shaft(
      b,
      x,
      y,
      z,
      axis,
      [
        [-h / 2, 0, c],
        [-h / 2, r, c],
        [h / 2, r, c],
        [h / 2, 0, c],
      ],
      n,
    )
  }
  // Stress members and power cables sag between the three pairs of moorings.
  function cable(x: number, z: number, y1: number, y2: number, sag: number, r: number, c: T.Color) {
    shell.grid(6, 14, (u, v) => {
      const a = tau * u,
        drop = 4 * v * (1 - v) * sag
      shell.point(x + r * cos(a), y1 + (y2 - y1) * v - drop + r * sin(a), z * v, c, 0.75 + 0.2 * sin(a))
    })
  }
  // Ladder-frame keel with two vented outboard service tracks.
  for (let k = -4; k <= 4; k++) {
    const z = k * 3.5
    plate(shell, joint, 0, 0.53, z, 17.1, 0.94, 1.57)
    plate(shell, steel, 0, 1.14, z, 12.9, 0.42, 3.45)
    plate(shell, k % 2 ? alloy : frost, 0, 1.4, z, 4, 0.13, 3.32)
    for (const s of sides) {
      plate(shell, k % 2 ? steel : joint, s * 4.18, 1.43, z, 4.27, 0.21, 3.38)
      plate(shell, alloy, s * 3.16, 1.59, z, 1.48, 0.18, 3.31)
      plate(shell, pearl, s * 4.9, 1.55, z, 1.52, 0.14, 3.31)
      plate(shell, orange, s * 5.51, 1.64, z, 0.19, 0.04, 3.3)
      for (let j = -2; j <= 2; j++)
        plate(shell, rubber, s * 4.79, 1.64, z + j * 0.49, 0.66, 0.035, 0.18, 0, s * 0.34)
      // Open approach chevrons point toward the bow.
      plate(shell, joint, s * 0.66, 1.486, z, 1.67, 0.04, 0.31, 0, -s * 0.57)
      plate(lamps, cyan, s * 0.66, 1.513, z, 1.55, 0.033, 0.158, 0, -s * 0.57)
      for (const j of sides) plate(markers, amber, s * 3.18, 1.7, z + j * 0.76, 0.68, 0.04, 0.095)
    }
  }
  for (const s of sides) {
    plate(shell, rubber, s * 7.41, 0.92, 0, 2.81, 1.75, 31.24)
    for (let i = -5; i <= 5; i++) {
      const z = i * 2.85
      plate(shell, alloy, s * 7.5, 1.79, z, 2.52, 0.48, 2.74)
      plate(shell, orange, s * 8.66, 1.78, z, 0.245, 0.68, 2.69)
      plate(shell, rubber, s * 6.11, 1.55, z, 0.51, 0.45, 2.83)
      plate(shell, frost, s * 6.11, 1.804, z, 0.37, 0.08, 2.78)
      plate(lamps, cyan, s * 6.11, 1.87, z, 0.17, 0.063, 2.42)
      plate(shell, rubber, s * 2.09, 1.61, z, 0.31, 0.33, 2.84)
      plate(markers, amber, s * 2.09, 1.795, z, 0.16, 0.05, 1.75)
      plate(shell, steel, s * 8.8, 0.93, z, 0.095, 0.87, 1.95)
      for (const j of sides) plate(shell, orange, s * 8.86, 0.93, z + j * 0.28, 0.061, 0.59, 0.157, j * 0.1)
    }
    for (const sign of sides) {
      const z = sign * 15.79
      plate(shell, joint, s * 4.17, 0.95, z, 8.34, 1.26, 0.18)
      plate(shell, orange, s * 4.04, 1.31, z + sign * 0.101, 7.83, 0.19, 0.043)
      plate(lamps, white, s * 4.04, 0.84, z + sign * 0.107, 2.89, 0.167, 0.05)
      for (let k = 0; k < 5; k++)
        plate(markers, amber, s * (0.5 + k * 0.355), 0.76, z + sign * 0.11, 0.19, 0.69, 0.052, -s * 0.49)

      const high = sign > 0 ? 11 : 10
      cable(s * 7.56, 13 * sign, 11.8, high - 1.2, 2.05, 0.105, rubber)
      cable(s * 7.79, 13 * sign, 11.8, high - 1.2, 2.45, 0.076, orange)
      cable(s * 7.61, 13 * sign, 11.8, high - 1.2, 3.92, 0.07, joint)
      for (let k = 2; k <= 8; k += 2) {
        const v = k / 10,
          mid = 11.8 + (high - 13) * v
        const l = 4 * v * (1 - v)
        plate(shell, steel, s * 7.58, mid - l * 2.985, 13 * sign * v, 0.118, l * 1.87, 0.124)
        plate(lamps, amber, s * 7.6, mid - l * 3.92, 13 * sign * v, 0.23, 0.18, 0.25)
      }
    }
    for (const z of [-13, 0, 13]) {
      const x = 7.5 * s,
        h = z === 0 ? 13 : z > 0 ? 11 : 10
      // Sand anchors, tapered shock isolator, stacked mantle and Fresnel lantern.
      shaft(
        shell,
        x,
        0,
        z,
        'y',
        [
          [-1.9, 1.01, joint],
          [0.1, 1.05, steel],
          [0.21, 1.57, steel],
          [0.77, 1.57, alloy],
          [1.02, 1.25, rubber],
          [1.92, 1.22, joint],
          [2.11, 1.4, alloy],
          [2.34, 1.4, pearl],
          [2.35, 1.39, orange],
          [2.85, 1.39, orange],
          [2.96, 1.22, pearl],
          [3.4, 1.03, frost],
          [3.46, 0.94, steel],
          [3.63, 0.94, joint],
          [3.69, 1.08, pearl],
          [h - 2.3, 0.88, frost],
          [h - 2.13, 1, pearl],
          [h - 1.93, 1, orange],
          [h - 1.54, 0.91, orange],
          [h - 1.41, 0.82, steel],
          [h - 1.4, 0.68, rubber],
          [h - 0.51, 0.68, rubber],
          [h - 0.48, 0.79, alloy],
          [h - 0.23, 0.79, pearl],
          [h, 0.54, steel],
          [h, 0, steel],
        ],
        8,
      )
      drum(lamps, z === -13 ? amber : cyan, x, h - 0.925, z, 'y', 0.707, 0.62, 12)
      for (const d of sides) {
        const centerY = (h + 1.24) / 2,
          span = h - 6.36
        plate(shell, joint, x, centerY, z + d * 0.9, 0.81, span, 0.31)
        plate(shell, steel, x, centerY, z + d * 1.06, 0.54, span - 0.14, 0.12)
        plate(lamps, z < 0 ? amber : cyan, x, centerY, z + d * 1.133, 0.169, span - 0.4, 0.04)
        // Approach markings converge on the channel from either side.
        for (let k = 0; k < 3; k++) {
          plate(markers, amber, x, 4.16 + k * 0.39, z + d * 1.16, 0.71, 0.159, 0.049, s * 0.45)
        }
        plate(shell, joint, x + d * 0.89, centerY, z, 0.294, span, 0.49)
        plate(shell, orange, x + d * 1.056, centerY, z, 0.091, span - 0.18, 0.221)
      }
      drum(shell, joint, x, 7, z, 'z', 0.744, 2.52, 16)
      for (const d of sides) {
        drum(shell, frost, x, 7, z + d * 1.269, 'z', 0.62, 0.097, 16)
        drum(shell, rubber, x, 7, z + d * 1.35, 'z', 0.496, 0.094, 16)
        drum(lamps, z === 0 ? amber : cyan, x, 7, z + d * 1.41, 'z', 0.41, 0.056, 16)
        drum(shell, steel, x, 7, z + d * 1.434, 'z', 0.274, 0.032, 12)
      }
    }
    // The two sliding piston assemblies share one geometry. Each shoe closes
    // on the Albatross' reinforced lower waist, clear of the gallery glass.
    plate(shell, rubber, s * 6.51, 7, 0, 0.66, 1.42, 1.73)
    for (const z of [-0.44, 0.44]) drum(shell, orange, s * 6.51, 7, z, 'x', 0.36, 0.93)
  }
  for (const z of [-0.44, 0.44]) {
    drum(clamps, frost, 7.36, 7, z, 'x', 0.215, 3)
    drum(clamps, joint, 6.22, 7, z, 'x', 0.323, 0.35)
  }
  plate(clamps, orange, 5.998, 7, 0, 0.393, 1.22, 1.73, -0.225)
  plate(clamps, rubber, 5.757, 7, 0, 0.194, 1.13, 1.94, -0.225)
  for (const d of sides) {
    plate(clamps, alloy, 6.094, 7, 0.923 * d, 0.324, 0.73, 0.143, -0.225)
    for (let k = -1; k <= 1; k++)
      plate(clamps, orange, 6.1, 7 + k * 0.184, 0.999 * d, 0.224, 0.092, 0.031, 0.38)
  }
  // The shoes on the lifting frame line up with the boat's outrigger skids.
  for (const s of sides)
    for (const z of [-7.11, 0.48, 6.42]) {
      const x = s * 1.62
      drum(shell, joint, x, 1.73, z, 'y', 0.6, 0.537)
      drum(shell, orange, x, 1.95, z, 'y', 0.51, 0.292)
      drum(lifts, alloy, x, 0.657, z, 'y', 0.34, 2.76)
      plate(lifts, orange, x, 2.146, z, 0.94, 0.297, 1.37)
      plate(lifts, rubber, x, 2.353, z, 0.897, 0.152, 1.331)
    }
  for (const s of sides)
    for (let j = 0; j < 4; j++) plate(run, white, s * 5.913, 1.905, 0.46 * j, 0.18, 0.08, 0.32)

  return [
    shell.mesh('ANIMAL'),
    lamps.mesh('GLOW'),
    markers.mesh('GLOW'),
    clamps.mesh('ANIMAL'),
    lifts.mesh('ANIMAL'),
    run.mesh('GLOW'),
  ]
}
let shapes: ReturnType<typeof fabricate> | undefined

export function gantry() {
  const root = new T.Group()
  root.name = 'Albatross service gantry'
  const [bed, lights, markers, right, saddles, runner] = (shapes ??= fabricate()).map((mesh) => mesh.clone())
  const left = right.clone()
  left.scale.x = -1
  root.add(bed, lights, markers, right, left, saddles, runner)
  let last: number | undefined
  let stroke = 0
  function animate(time: number, occupied: boolean, powered: boolean) {
    const target = occupied ? 1 : 0
    if (last === undefined) stroke = target
    else {
      const travel = clamp((time - last) * 0.67, 0, 1)
      stroke += clamp(target - stroke, -travel, travel)
    }
    last = time
    const ease = stroke * stroke * (3 - 2 * stroke)
    right.position.x = -2.31 * ease
    left.position.x = 2.31 * ease
    saddles.position.y = 2.51 * ease
    lights.visible = powered
    markers.visible = powered || sin(time * 3.25) > 0.2
    runner.visible = powered && !occupied
    runner.position.z = 14 - ((time * 7) % 29)
  }
  return { root, animate }
}
