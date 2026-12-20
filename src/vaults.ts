// Connected flooded limestone galleries. The same field cuts the render mesh,
// checks diver clearance and anchors the luminous colonies on the tunnel walls.
import * as T from 'three'
import { V, sin, cos, noise, clamp, tau, pi, surface } from './ocean.ts'
import { Batch } from './world.ts'
import type { Run } from './progression.ts'
export const nodes = [
  [-39, -18, -57],
  [-62, -18, -57],
  [-73, -17, -47],
  [-88, -18, -59],
  [-82, -18, -79],
  [-63, -18, -85],
  [-71, -19, -100],
  [-84, -23, -114],
  [-82, -29, -133],
  [-60, -26, -125],
  [-39, -26, -125],
  [-105, -18, -79],
].map(([x, y, z]) => new V(x, y, z))
export const links = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  [4, 5],
  [5, 1],
  [4, 6],
  [5, 6],
  [6, 7],
  [7, 8],
  [8, 9],
  [6, 9],
  [9, 10],
  [4, 11],
]
export const mouths = [0, 10, 11]
export const chimes = [2, 4, 8]
export const chamber = ['Pearl rotunda', 'Violet choir', 'Amber well']
export const traces = [
  'The pearls flicker in pairs. My hydrophone picked up the same rhythm in the west passage.',
  'Every crystal in the choir turns toward the lowest note. There is a deeper chamber to the north.',
  'The stone hums through my gloves. Those tiny air pockets in the amber are still exchanging gas.',
]
const radii = nodes.map((_, i) => (chimes.includes(i) ? 7.6 : 4.7))
const tunnels = links.map(([a, b]) => {
  const start = nodes[a],
    d = nodes[b].clone().sub(start)
  return { start, d, l: 1 / d.lengthSq() }
})
export function vaultArea(x: number, z: number, margin = 0) {
  return x < -43 + margin && x > -104 - margin && z < -30 + margin && z > -152 - margin
}
function tunnel(x: number, y: number, z: number) {
  let best = 1e4
  for (const c of tunnels) {
    const u = x - c.start.x,
      v = y - c.start.y,
      w = z - c.start.z,
      a = c.d
    const t = clamp((u * a.x + v * a.y + w * a.z) * c.l)
    const d = (u - a.x * t) ** 2 + (v - a.y * t) ** 2 + (w - a.z * t) ** 2
    if (d < best) best = d
  }
  let clearance = 4.4 - Math.sqrt(best)
  for (let i = 1; i < 10; i++) {
    const q = nodes[i],
      r = (x - q.x) ** 2 + (y - q.y) ** 2 + (z - q.z) ** 2
    if (r < 130) clearance = Math.max(clearance, radii[i] - Math.sqrt(r))
  }
  return clearance
}
function ridge(x: number, y: number, z: number) {
  const qx = Math.abs(x + 73 + 1.35 * sin(0.14 * z)) - 15
  const qz = Math.abs(z + 91) - 44
  const qy = y + 6 + Math.max(0, (-z - 94) * 0.25) + 1.6 * sin(x * 0.37 + z * 0.16) + 1.8 * cos(z * 0.36)
  const border = Math.sqrt(Math.max(0, qx) ** 2 + Math.max(0, qy) ** 2 + Math.max(0, qz) ** 2) - 10
  return Math.max(border, qy + 1) + 0.83 * sin(z * 0.55 + x * 0.13) + 0.56 * cos(y * 1.8 + z * 0.32 + x * 0.6)
}
export function field(x: number, y: number, z: number) {
  if (!vaultArea(x, z)) return 20
  const shell = ridge(x, y, z)
  if (shell > 5) return shell
  const r = tunnel(x, y, z)
  return (
    Math.max(shell, r) +
    0.78 * (noise(0.75 * x + 0.23 * z, 0.65 * y + 0.44 * z) - 0.5) +
    0.28 * sin(y * 1.7 + 0.3 * x + z * 0.58)
  )
}
// Older saves can contain a habitat where the new rock wall now stands.
// Keep those modules in the save and allow recovery from the build menu.
export function buried(a: { x: number; y: number; z: number }) {
  return field(a.x, a.y + 1, a.z) < 0
}
export function inVault(p: T.Vector3) {
  return vaultArea(p.x, p.z) && ridge(p.x, p.y, p.z) < 1.2 && tunnel(p.x, p.y, p.z) > -0.9
}
const normal = new V()
export function keepClear(p: T.Vector3, r: number) {
  if (!vaultArea(p.x, p.z)) return
  for (let i = 0; i < 5; i++) {
    const { x, y, z } = p,
      s = field(x, y, z)
    if (s > r + 0.14) return
    const e = 0.13
    normal.set(
      field(x + e, y, z) - field(x - e, y, z),
      field(x, y + e, z) - field(x, y - e, z),
      field(x, y, z + e) - field(x, y, z - e),
    )
    if (normal.lengthSq() < 0.0001) normal.set(0, 1, 0)
    p.addScaledVector(normal.normalize(), Math.min(1.45, r + 0.22 - s))
  }
}
export function blocked(a: T.Vector3, b: T.Vector3) {
  const steps = Math.ceil(a.distanceTo(b) * 1.6)
  if (!vaultArea(a.x, a.z, steps)) return false
  for (let i = 1; i < steps; i++) {
    const f = i / steps
    if (field(a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f, a.z + (b.z - a.z) * f) < -0.05) return true
  }
  return false
}
export function sampleNearby(r: Run, p: T.Vector3) {
  return chimes.findIndex((n, i) => !(r.echoes & (1 << i)) && p.distanceTo(nodes[n]) < 5.5)
}
export function sample(r: Run, i: number) {
  if (i < 0 || i >= 3 || r.echoes & (1 << i)) return false
  r.echoes |= 1 << i
  r.track = r.echoes === 7 ? 'exit' : 'vault'
  return true
}
const routes = nodes.map((_, i) => nodes.map((_, j) => (i === j ? 0 : Infinity)))
links.forEach(([i, j]) => (routes[i][j] = routes[j][i] = nodes[i].distanceTo(nodes[j])))
for (let k = 0; k < nodes.length; k++)
  for (let i = 0; i < nodes.length; i++)
    for (let j = 0; j < nodes.length; j++) routes[i][j] = Math.min(routes[i][j], routes[i][k] + routes[k][j])
const adj = nodes.map((_, i) => links.filter((pair) => pair.includes(i)).map(([a, b]) => (a === i ? b : a)))
export function vaultPin(r: Run, p: T.Vector3): [string, T.Vector3] {
  const escape = r.track === 'exit' || r.echoes === 7
  const candidates = escape ? mouths : chimes.filter((_, i) => !(r.echoes & (1 << i)))
  const closest = (ids: number[], distance: (i: number) => number) =>
    ids.reduce((a, b) => (distance(a) <= distance(b) ? a : b))
  const near = (i: number) => p.distanceTo(nodes[i])
  const door = closest(mouths, near)
  if (!inVault(p) && near(door) > 10) return ['Chime Vaults', nodes[door]]
  // Project onto the closest passage. Following the nearest junction alone
  // would send the diver backwards in the middle of long corridors.
  let best = Infinity,
    index = 0,
    along = 0
  const delta = new V()
  tunnels.forEach(({ start, d, l }, i) => {
    delta.subVectors(p, start)
    const t = clamp(delta.dot(d) * l)
    const dist = delta.addScaledVector(d, -t).lengthSq()
    if (dist < best) {
      best = dist
      index = i
      along = t
    }
  })
  const [a, b] = links[index],
    length = routes[a][b]
  const costs = (i: number) => [length * along + routes[a][i], length * (1 - along) + routes[b][i]]
  const target = closest(candidates, (i) => Math.min(...costs(i)))
  const [u, v] = costs(target)
  let next = u < v ? a : b
  if (next !== target && near(next) < 4) {
    const turn = closest(adj[next], (i) => routes[next][i] + routes[i][target])
    if (!blocked(p, nodes[turn])) next = turn
  }
  return [escape ? 'Open water' : chamber[chimes.indexOf(target)], nodes[next]]
}
// Surface nets. Each grid cell intersecting the boundary supplies a single
// vertex shared by the faces around its sign-changing edges.
function limestone() {
  const nx = 65,
    ny = 55,
    nz = 125,
    stride = nx * ny,
    N = stride * nz
  const values = new Float32Array(N),
    ids = new Int32Array(N).fill(-1),
    b = new Batch()
  const offsets = [0, 1, nx, 1 + nx, stride, stride + 1, stride + nx, stride + nx + 1]
  const edges: number[][] = []
  for (let i = 0; i < 8; i++) for (let j = 1; j <= 4; j *= 2) if (!(i & j)) edges.push([i, i + j])
  const c = new T.Color()
  for (let k = 0; k < nz; k++)
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const index = i + j * nx + k * stride
        values[index] = field(i - 105, j - 51, k - 153)
      }
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        const index = i + j * nx + k * stride
        let mask = 0
        for (let t = 0; t < 8; t++) if (values[index + offsets[t]] < 0) mask |= 1 << t
        if (!mask || mask === 255) continue
        let x = 0,
          y = 0,
          z = 0,
          n = 0
        for (const [a, d] of edges) {
          const s = values[index + offsets[a]],
            u = values[index + offsets[d]]
          if (s < 0 === u < 0) continue
          const f = s / (s - u)
          x += (a & 1) + ((a ^ d) === 1 ? f : 0)
          y += ((a >> 1) & 1) + ((a ^ d) === 2 ? f : 0)
          z += (a >> 2) + ((a ^ d) === 4 ? f : 0)
          n++
        }
        x = i - 105 + x / n
        y = j - 51 + y / n
        z = k - 153 + z / n
        const inside = tunnel(x, y, z) > -1
        c.set(inside ? (z < -111 ? '#88505d' : z < -68 ? '#735b9e' : '#418496') : '#607f83')
        const band = sin(y * 3 + x * 0.26 + z * 0.51 + noise(x * 0.32, z * 0.32) * 2)
        const id = (ids[index] = b.point(
          x,
          y,
          z,
          c,
          (0.66 + 0.38 * noise(x * 0.5 + y, z * 0.35) + 0.23 * band) * (inside ? 1.28 : 1),
        ))
        if (!i || !j || !k) continue
        for (let axis = 0; axis < 3; axis++) {
          const bit = 1 << (1 << axis)
          if (!(mask & bit) === !(mask & 1)) continue
          const u = axis === 0 ? nx : axis === 1 ? stride : 1,
            v = axis === 0 ? stride : axis === 1 ? 1 : nx
          if (mask & 1) b.quad(id, ids[index - u], ids[index - u - v], ids[index - v])
          else b.quad(id, ids[index - v], ids[index - u - v], ids[index - u])
        }
      }
  return b.mesh('STONE')
}
const palette = [0x5dfcf4, 0xce7aff, 0xff9c42]
function gardens() {
  const out = new Batch(),
    glow = new Batch()
  let seed = 950
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  // Fan-shaped selenite sprays, hanging filaments and jewel tips.
  for (const [ia, ib] of links) {
    const a = nodes[ia],
      b = nodes[ib],
      tangent = b.clone().sub(a).normalize()
    const side = new V(-tangent.z, 0, tangent.x).normalize()
    for (let i = 0; i < 38; i++) {
      const p = a.clone().lerp(b, rand()),
        angle = rand() * tau
      const norm = side.clone().multiplyScalar(cos(angle))
      norm.y = sin(angle)
      let d = 2
      while (d < 9 && field(p.x + d * norm.x, p.y + d * norm.y, p.z + d * norm.z) > 0) d += 0.18
      if (d >= 9) continue
      const base = p.clone().addScaledVector(norm, d + 0.15)
      const tint = new T.Color(palette[p.z < -111 ? 2 : p.z < -68 ? 1 : 0])
      const span = 0.3 + rand() ** 3 * 1.65
      const tilt = side.clone().multiplyScalar(-sin(angle))
      tilt.y = cos(angle)
      for (let l = -1; l <= 1; l++) {
        const h = span * (1 - 0.28 * Math.abs(l)),
          width = h * 0.13
        const profile = (u: number, v: number, batch: Batch) => {
          const p = base
            .clone()
            .addScaledVector(norm, -h * v)
            .addScaledVector(tilt, h * l * 0.34 * v)
          const s = width * (v === 1 ? 0.018 : 1)
          p.addScaledVector(tangent, s * cos(tau * u))
          p.addScaledVector(tilt, s * sin(tau * u))
          batch.point(p.x, p.y, p.z, tint, 0.1 + v * 0.78)
        }
        out.grid(5, 1, (u, v) => profile(u, v * 0.72, out))
        glow.grid(5, 1, (u, v) => profile(u, 0.72 + 0.28 * v, glow))
      }
    }
    for (let i = 0; i < a.distanceTo(b); i += 3) {
      const q = a.clone().lerp(b, i / a.distanceTo(b))
      const c = new T.Color('#b7fff0')
      glow.grid(7, 4, (u, v) =>
        glow.point(
          q.x + 0.072 * cos(tau * u) * sin(pi * v),
          q.y - 1.2 + 0.07 * cos(v * pi),
          q.z + 0.072 * sin(tau * u) * sin(pi * v),
          c,
        ),
      )
    }
  }
  return [out.mesh('REEF'), glow.mesh('GLOW')]
}
// Grow each colony from a wall found by ray marching. The centre lanes stay
// open for the Petrel. None of the little fronds needs its own draw call.
function colony(index: number) {
  const center = nodes[chimes[index]],
    b = new Batch(),
    tips = new Batch()
  const colors = [
    ['#f4a584', '#31ffe9', '#75a0c2'],
    ['#5cd8ff', '#ff6cde', '#a970ff'],
    ['#ff7352', '#ffe078', '#ec4182'],
  ][index].map((hex) => new T.Color(hex))
  let seed = 53 + index
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (let i = 0; i < 154; i++) {
    const u = rand() * tau,
      dy = 2 * rand() - 1,
      l = Math.sqrt(1 - dy * dy)
    const n = new V(cos(u) * l, dy, sin(u) * l)
    const p = center.clone().addScaledVector(n, 6.45)
    let d = 0
    while (d < 20 && field(p.x, p.y, p.z) > 0) {
      p.addScaledVector(n, 0.14)
      d++
    }
    if (d === 20) continue
    const side = new V(-sin(u), 0, cos(u)),
      v = new V().crossVectors(side, n)
    const tint = colors[i % 3],
      h = 1.15 + rand() * 2.05
    if (i % 3 === index) {
      // Clusters of translucent-looking fluted chimneys with bright lips.
      for (let k = 0; k < 4; k++) {
        const q = p.clone().addScaledVector(side, k * 0.27 - 0.4)
        const length = h * (0.39 + 0.55 * rand()),
          w = 0.09 + rand() * 0.18
        const tube = (u: number, t: number, out: Batch) => {
          const a = tau * u,
            r = w * (1 + 0.12 * cos(7 * a) + 0.15 * sin(9 * t) + t * 0.41)
          const s = q
            .clone()
            .addScaledVector(n, -length * t)
            .addScaledVector(side, r * cos(a) + 0.17 * t * (k - 1))
            .addScaledVector(v, r * sin(a))
          out.point(s.x, s.y, s.z, tint, 0.12 + 0.84 * t * t)
        }
        b.grid(9, 5, (u, t) => tube(u, t * 0.94, b))
        tips.grid(9, 1, (u, t) => tube(u, 0.94 + t * 0.06, tips))
      }
    } else if (i % 3 === (index + 1) % 3) {
      for (let k = 0; k < 8; k++) {
        const a = (tau * k) / 8,
          lean = side.clone().multiplyScalar(cos(a)).addScaledVector(v, sin(a))
        const w = 0.28 + rand() * 0.5,
          length = h * (0.51 + 0.49 * rand())
        // Trailing ribbons with a luminous vein along one edge.
        b.grid(
          2,
          7,
          (u, t) => {
            const q = p
              .clone()
              .addScaledVector(n, -length * t)
              .addScaledVector(lean, w * t * t + 0.12 * sin(t * 9))
              .addScaledVector(side, (u - 0.5) * 0.42 * sin(t * pi))
            b.point(q.x, q.y, q.z, tint, 0.1 + t * t * 0.8, t)
          },
          false,
        )
        const q = p
          .clone()
          .addScaledVector(n, -length)
          .addScaledVector(lean, w + 0.12 * sin(9))
        tips.grid(5, 3, (a, t) => {
          const r = 0.073 * sin(pi * t)
          tips.point(
            q.x + r * cos(a * tau),
            q.y + 0.1 * cos(t * pi),
            q.z + r * sin(a * tau),
            colors[(i + 1) % 3],
          )
        })
      }
    } else {
      // Scalloped shelf fungi with concentric gills.
      for (let k = 0; k < 3; k++) {
        const w = (0.46 + rand() * 0.71) * (1 - 0.16 * k)
        const q = p
          .clone()
          .addScaledVector(n, -h * (0.14 + k * 0.2))
          .addScaledVector(v, 0.31 * sin(k * 4))
        const cap = (a: number, t: number, out: Batch) => {
          a *= tau
          const r = w * t * (1 + 0.14 * sin(5 * a) + 0.06 * cos(a * 11))
          const s = q
            .clone()
            .addScaledVector(n, -w * (0.78 - 0.57 * t + 0.08 * cos(a * 4) * t))
            .addScaledVector(side, r * cos(a))
            .addScaledVector(v, r * sin(a))
          out.point(s.x, s.y, s.z, tint, 0.48 + 0.25 * t + 0.18 * cos(t * 15))
        }
        b.grid(16, 5, (u, t) => cap(u, t * 0.95, b))
        tips.grid(16, 1, (u, t) => cap(u, 0.95 + 0.05 * t, tips))
      }
    }
  }
  return [b.mesh('SWAY'), tips.mesh('GLOW')]
}
// Split the limestone into cullable tiles after computing smooth normals.
// Adjacent boundaries retain identical normals and positions.
function splitRock(m: T.Mesh) {
  const geom = m.geometry,
    source = geom.index!.array,
    p = geom.attributes.position
  const tiles = new Map<number, number[]>()
  for (let i = 0; i < source.length; i += 3) {
    const id = source[i],
      key = Math.floor(p.getX(id) / 17) * 256 + Math.floor(p.getZ(id) / 17) * 16 + Math.floor(p.getY(id) / 17)
    if (!tiles.has(key)) tiles.set(key, [])
    tiles.get(key)!.push(id, source[i + 1], source[i + 2])
  }
  const result = new T.Group()
  for (const tri of tiles.values()) {
    const remap = new Map<number, number>(),
      g = new T.BufferGeometry()
    g.setIndex(
      tri.map((id) => {
        if (!remap.has(id)) remap.set(id, remap.size)
        return remap.get(id)!
      }),
    )
    for (const attr of ['position', 'normal', 'color']) {
      const src = geom.attributes[attr],
        array = new Float32Array(remap.size * 3)
      for (const [id, index] of remap) {
        array[index * 3] = src.getX(id)
        array[index * 3 + 1] = src.getY(id)
        array[index * 3 + 2] = src.getZ(id)
      }
      g.setAttribute(attr, new T.BufferAttribute(array, 3))
    }
    g.computeBoundingSphere()
    result.add(new T.Mesh(g, m.material))
  }
  geom.dispose()
  return result
}

export function buildVaults(scene: T.Scene) {
  const group = new T.Group()
  const landscape = splitRock(limestone())
  landscape.add(...gardens())
  for (let i = 0; i < 3; i++) landscape.add(...colony(i))
  group.add(landscape)
  for (const n of [...chimes, ...mouths]) {
    const i = chimes.indexOf(n)
    const marker = new T.Group()
    marker.position.copy(nodes[n])
    if (i < 0) {
      marker.position.x += n === 11 ? 3 : -5
      marker.position.y -= 1.45
    }
    const mat = surface('GLOW', false, new T.Color(i < 0 ? '#62ffce' : palette[i]))
    for (let j = 0; j < 3; j++) {
      const arch = new T.Mesh(
        new T.TorusGeometry((i < 0 ? 0.5 : 1.02) - j * 0.15, 0.029, 6, 44, pi * 1.7),
        mat,
      )
      arch.rotation.set(j * 0.87, pi / 2 + j * 0.43, j * 1.66)
      marker.add(arch)
    }
    const core = new T.Mesh(new T.OctahedronGeometry(i < 0 ? 0.13 : 0.31, 2), mat)
    marker.add(core)
    group.add(marker)
  }
  scene.add(group)
  return group
}
let vault: T.Group | undefined
export function showVaults(scene: T.Scene, p: T.Vector3, t: number, r: Run) {
  const close = vaultArea(p.x, p.z, 40) && p.y > -88
  if (!vault && close && p.x < -9) vault = buildVaults(scene)
  if (!vault) return
  vault.visible = close
  if (!close) return
  vault.children[0].children.forEach((o) => {
    const sphere = (o as T.Mesh).geometry.boundingSphere!
    o.visible = sphere.distanceToPoint(p) < 36
  })
  vault.children.slice(1).forEach((m, i) => {
    m.visible = p.distanceTo(m.position) < 35
    m.rotation.y = t * 0.38
    m.rotation.z = t * 0.21
    if (i < 3) m.scale.setScalar(r.echoes & (1 << i) ? 0.34 : 1)
  })
}
