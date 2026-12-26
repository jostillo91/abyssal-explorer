import { blocked } from './vaults.ts'
import * as T from 'three'
import { animal, animateAnimal } from './animals.ts'
import { wreck, ruins } from './relics.ts'
import { Batch, boxes, eyeRadius, floor, resolve, rocks } from './world.ts'
import { smooth, pulse, V, rand, range, cos, sin, pi, tau, dress, surface, shadows, shared } from './ocean.ts'
export type Target = { id: string; point: T.Vector3; r: number; body?: T.Group }
export const targets: Target[] = []
function fish(kind: number) {
  const b = new Batch(true),
    dark = new T.Color('#111a32'),
    gold = new T.Color('#ffa416'),
    white = new T.Color('#fff5cb'),
    aqua = new T.Color('#269ddf')
  const body = kind === 0 ? gold : kind === 1 ? white : aqua,
    fin = kind === 2 ? gold : kind === 1 ? new T.Color('#ffe246') : new T.Color('#fc6520')
  const height = [0.151, 0.259, 0.18][kind]
  b.grid(12, 20, (u, v, i, j) => {
    const h = Math.pow(sin(pi * v), 0.76) * (0.56 + 0.8 * v),
      t = u * tau
    let c = body
    if (kind === 1 && [3, 4, 9, 10, 15, 16].includes(j)) c = dark
    if (kind === 2 && cos(t) > 0.19 + 0.23 * sin(8 * v)) c = dark
    if (kind === 2 && v < 0.13) c = gold
    if (kind === 0 && j > 4 && j < 16 && Math.abs(cos(t)) < 0.12) c = white
    if (c !== dark && cos(t) < -0.48) c = body.clone().lerp(white, 0.55)
    if (j === 13 && cos(t) < 0.45 && cos(t) > -0.6) c = dark.clone().lerp(c, 0.56)
    b.point(v * 0.86 - 0.36, cos(t) * h * height, sin(t) * 0.092 * h, c, 0.92 + 0.14 * cos(t))
  })
  for (let s of [-1, 1]) {
    b.grid(7, 5, (u, v) =>
      b.point(
        0.335 + 0.037 * sin(pi * v) * cos(tau * u),
        0.039 + 0.037 * cos(pi * v),
        s * (0.069 + 0.018 * sin(pi * v) * sin(tau * u)),
        dark,
      ),
    )
    // A forked, ribbed caudal fin with a pale trailing edge.
    b.grid(
      6,
      3,
      (u, v, i, j) =>
        b.point(
          -0.285 - v * (0.135 + 0.168 * u * u),
          s * u * (0.055 + v * height * 0.77),
          0.008 * sin(u * 9) * v,
          j === 3 ? white : fin,
          i % 2 ? 0.74 : 1,
        ),
      false,
    )
    b.grid(6, 4, (u, v) =>
      b.point(
        0.348 + 0.012 * sin(pi * v) * cos(tau * u),
        0.053 + 0.012 * cos(pi * v),
        s * (0.085 + 0.008 * sin(pi * v) * sin(tau * u)),
        white,
      ),
    )
    b.grid(5, 1, (u, v) =>
      b.point(-0.26 + u * 0.49 - v * 0.099, s * height * (0.35 + 0.46 * u + 0.61 * v * sin(u * pi)), 0, fin),
    )
    b.grid(3, 1, (u, v) =>
      b.point(0.16 - 0.19 * v - 0.082 * u, -0.13 * u - 0.048 * v, s * (0.06 + 0.066 * v), fin),
    )
  }
  return b.mesh('FISH')
}
const fishShapes = new Map<number, ReturnType<typeof fish>>()
const dummy = new T.Object3D(),
  tmp = new V(),
  force = new V(),
  delta = new V()
class Shoal {
  mesh: T.InstancedMesh
  members: { p: T.Vector3; v: T.Vector3; size: number; bank: number }[] = []
  center: T.Vector3
  constructor(
    scene: T.Scene,
    kind: number,
    x: number,
    y: number,
    z: number,
    count: number,
    r: number,
    public speed: number,
  ) {
    if (!fishShapes.has(kind)) fishShapes.set(kind, fish(kind))
    const m = fishShapes.get(kind)!
    this.mesh = new T.InstancedMesh(m.geometry, m.material, count)
    this.mesh.userData = m.userData
    scene.add(this.mesh)
    this.center = new V(x, y, z)
    this.mesh.frustumCulled = true
    for (let i = 0; i < count; i++) {
      const p = this.center.clone().add(new V(range(-r, r), range(-0.26, 0.26) * r, range(-0.54, 0.54) * r))
      const size = range(0.27, 0.58) * (kind === 1 ? 1.1 : 0.92)
      this.members.push({ p, bank: 0, v: new V(speed, range(-0.1, 0.1), 0.08), size })
      targets.push({ id: ['sun', 'banner', 'tang'][kind], point: p, r: size * 0.55 })
    }
  }
  update(t: number, dt: number, cam: T.Vector3, peaceful: boolean, economical: boolean) {
    this.mesh.visible = cam.distanceToSquared(this.center) < (economical ? 23 : 32) ** 2
    if (!this.mesh.visible) return
    this.mesh.geometry =
      cam.distanceToSquared(this.center) > (economical ? 5 : 10) ** 2
        ? this.mesh.userData.far
        : this.mesh.userData.near
    const anchor = tmp.copy(this.center)
    anchor.x += 4 * sin(t * 0.21 * this.speed)
    anchor.y += sin(t * 0.45) * 0.41
    anchor.z += 3 * sin(t * 0.29)
    this.members.forEach(({ p, v, size }, i) => {
      force.subVectors(anchor, p).multiplyScalar(0.31)
      // Nearest-neighbour steering, separation and velocity matching.
      for (const a of this.members) {
        const d = a.p.distanceToSquared(p)
        if (d === 0 || d > 3) continue
        force.addScaledVector(delta.subVectors(a.v, v), 0.16)
        if (d < 0.55) force.addScaledVector(delta.subVectors(p, a.p), 0.14 / (d + 0.016))
      }
      if (p.distanceToSquared(cam) < 5) force.addScaledVector(delta.subVectors(p, cam), 2)
      const range = p.distanceTo(cam)
      if (pulse.value < 15 && range < 13 && Math.abs(range - pulse.value) < 2.6)
        force.addScaledVector(delta.subVectors(p, cam).normalize(), 17)
      if (!peaceful)
        for (const hunter of hunters)
          if (p.distanceToSquared(hunter) < 18) force.addScaledVector(delta.subVectors(p, hunter), 2.8)
      force.y += 0.23 * cos(i + t * 2) + 0.42 * (anchor.y - p.y)
      force.x += 0.41 * cos(t * 0.51 + i * 0.03)
      const member = this.members[i]
      const turn = (v.x * force.z - v.z * force.x) / (0.22 + v.lengthSq())
      member.bank += (Math.max(-0.48, Math.min(0.48, turn * 0.32)) - member.bank) * (1 - Math.exp(-4.8 * dt))
      v.addScaledVector(force, dt).clampLength(Math.abs(this.speed) * 0.63, Math.abs(this.speed) * 1.6)
      p.addScaledVector(v, dt)
      resolve(p, 0.12)
      dummy.position.copy(p)
      dummy.rotation.set(member.bank, -Math.atan2(v.z, v.x), Math.atan2(v.y, Math.hypot(v.z, v.x)), 'YXZ')
      dummy.scale.setScalar(size)
      dummy.updateMatrix()
      this.mesh.setMatrixAt(i, dummy.matrix)
    })
    this.mesh.computeBoundingSphere()
    this.mesh.instanceMatrix.needsUpdate = true
  }
}
let jellyGlow: T.SpriteMaterial | undefined
const hunters: T.Vector3[] = []
const shapes: { g: T.Group; route: (t: number) => T.Vector3; initial: number }[] = [],
  shoals: Shoal[] = []
// Separate each animated pose, but share topology, color and the immutable
// starting skin. In particular, the deep jellyfish used to rebuild it 30 times.
function nextSwimmer(template: T.Group) {
  const group = new T.Group()
  group.userData.species = template.userData.species
  for (const child of template.children) {
    if (!(child instanceof T.Mesh)) continue
    const source = child.geometry as T.BufferGeometry
    const geo = new T.BufferGeometry()
    geo.setIndex(source.index)
    geo.setAttribute('color', source.attributes.color)
    for (const k of ['position', 'normal']) geo.setAttribute(k, source.attributes[k].clone())
    geo.boundingSphere = source.boundingSphere?.clone() ?? null
    const part = new T.Mesh(geo, child.material)
    part.userData = { rest: child.userData.rest, bindNormals: child.userData.bindNormals }
    group.add(part)
  }
  return group
}
export function life(scene: T.Scene) {
  const originals = new Map<string, T.Group>()
  const swim = (id: string, r: number, route: (t: number) => T.Vector3, initial = 0) => {
    const source = originals.get(id)
    const g = source ? nextSwimmer(source) : animal(id)
    if (!source) {
      dress(g, true, id === 'jelly')
      originals.set(id, g)
    }
    scene.add(g)
    if (id === 'jelly' && typeof document !== 'undefined') {
      jellyGlow ??= new T.SpriteMaterial({
        map: glow(),
        color: '#29a5ef',
        opacity: 0.32,
        blending: T.AdditiveBlending,
        transparent: true,
        depthWrite: false,
      })
      const halo = new T.Sprite(jellyGlow)
      halo.scale.setScalar(2.3)
      g.add(halo)
    }
    if (id === 'shark') hunters.push(g.position)
    targets.push({ id, point: g.position, r, body: g })
    shapes.push({ g, route, initial })
  }
  swim(
    'manta',
    1.72,
    (t) =>
      new V(
        4.3 * cos(0.18 * t + 0.62) - 1.47,
        -4.63 - 0.68 * sin(t * 0.34),
        5.35 * sin(0.18 * t + 0.62) + 1.18,
      ),
  )
  swim(
    'turtle',
    0.75,
    (t) => new V(-4.45 + 3 * sin(t * 0.206), -5.65 + 0.52 * sin(t * 0.34), 1.45 + 3 * cos(0.206 * t)),
  )
  swim(
    'turtle',
    0.7,
    (t) => new V(16 + 5 * cos(0.15 * t), -4.8 + 0.67 * sin(t * 0.27), 10 + 3.7 * sin(0.15 * t)),
    3,
  )
  swim(
    'shark',
    1.48,
    (t) => new V(-3 + 9 * cos(t * 0.17), -4.64 + 0.86 * cos(t * 0.37), -22 + 4 * sin(t * 0.17)),
  )
  swim(
    'shark',
    1.6,
    (t) => new V(19 + 11 * sin(0.144 * t), -8.45 + 1.5 * cos(t * 0.2), -34 + 2.45 * cos(0.144 * t)),
    4,
  )
  swim(
    'manta',
    1.72,
    (t) => new V(-9 + 8 * sin(0.125 * t), -13.8 + 1.67 * cos(t * 0.26), -49 + 7 * cos(0.125 * t)),
    3,
  )
  swim(
    'manta',
    1.75,
    (t) => new V(98 + 4 * sin(t * 0.21), -5.31 + 0.37 * cos(t * 0.52), 22 + 3 * cos(t * 0.21)),
  )
  for (let j = 0; j < 9; j++) {
    const a = 2.4 * j
    swim(
      'jelly',
      0.68,
      (t) =>
        new V(
          26 + 4.3 * cos(a + t * 0.13),
          -31 - j * 5 + 1.18 * sin(a + t * 0.73),
          -58 + 4.3 * sin(a + t * 0.13),
        ),
      j,
    )
  }
  swim(
    'shark',
    1.55,
    (t) => new V(26 + 4.2 * cos(0.43 * t), -48 + 5.6 * sin(t * 0.23), -58 + 4.2 * sin(0.43 * t)),
  )
  for (let j = 0; j < 10; j++)
    swim(
      'jelly',
      0.74,
      (t) =>
        new V(
          157 + 19 * cos(j * 1.45 + t * 0.09),
          -42 + 4 * sin(t * 0.41 + j * 1.5),
          -150 + 7 * sin(t * 0.13 + j),
        ),
      j,
    )
  swim('manta', 2, (t) => new V(169 + 14 * sin(t * 0.17), -39 + 2 * cos(t * 0.2), -155 + 5 * cos(t * 0.17)))
  for (let i = 0; i < 19; i++) {
    const x = i < 7 ? range(-39, -22) : range(-13, 10),
      z = i < 7 ? range(-3, -1) : range(-60, -39),
      y = floor(x, z) + (i < 7 ? 2.42 : range(2.8, 10))
    swim(
      'jelly',
      0.54,
      (t) => new V(x + 0.62 * sin(0.47 * t), y + 0.77 * sin(t * 0.74), z + 0.46 * cos(t * 0.65)),
      i,
    )
  }
  for (let i = 0; i < 10; i++) {
    const x = 12 * Math.sin(i * 2.3),
      z = -267 - i * 5.4
    swim(
      'jelly',
      0.72,
      (t) => new V(x + 1.5 * cos(t * 0.29), floor(x, z) + 8 + sin(t * 0.63), z + sin(t * 0.39)),
      i,
    )
  }
  for (let a of [
    [2, 0, -37, -130, 24, 6, 0.81],
    [0, -26, -79, -207, 22, 5, 0.95],
    [2, 4, -142, -298, 27, 7, 0.83],
    [0, -3, -5.6, 4.45, 24, 2.8, 0.88],
    [1, 3.2, -6.49, 4.25, 11, 1.8, -0.75],
    [2, -1, -3.29, -4, 44, 5.6, 1.12],
    [0, 7, -4.2, -6, 32, 3, -0.95],
    [1, -7, -7, -10, 21, 3, 0.94],
    [2, 14, -9, -24, 40, 4, 0.8],
    [0, -12, -6, 15, 32, 4, -0.72],
    [1, 19, -5, 14, 20, 4, 0.75],
    [2, -13, -9, -33, 36, 4, 0.85],
    [0, -4, -13, -44, 34, 4, 0.7],
    [0, 75, -6.3, -1, 34, 3.2, 0.73],
    [1, 151, -43, -144, 28, 5, 0.91],
    [2, 179, -45, -162, 36, 5, 0.8],
    [1, 87, -6.7, -2, 18, 3.6, -0.93],
    [2, 98, -5.9, -1, 20, 3, 0.88],
    [0, 97, -6.4, 20, 38, 3.7, 1.1],
  ]) {
    shoals.push(new Shoal(scene, ...(a as [number, number, number, number, number, number, number])))
  }
  shoals.push(new Shoal(scene, 2, 26, -39, -58, 17, 2.9, 1.1))
  for (let [g, x, z, id, local] of [
    [wreck(), 19, -28, 'helm', new V(-6.8, 5.35, 0.4)],
    [ruins(), -5, -58, 'dial', new V(0, 2.2, 3.9)],
  ] as const) {
    g.position.set(x, floor(x, z), z)
    dress(g)
    scene.add(g)
    g.userData.site = true
    for (let [a, b, c, w, h, d] of g.userData.boxes)
      boxes.push(
        new T.Box3()
          .setFromCenterAndSize(new V(a, b, c).add(g.position), new V(w, h, d))
          .expandByScalar(eyeRadius * 0.87),
      )
    beacon(scene, local.add(g.position), id)
  }
  beacon(scene, new V(-35, floor(-35, -2) + 1, -2), 'lens')
}
const beacons: T.Mesh[] = []
function beacon(scene: T.Scene, p: T.Vector3, id: string) {
  const m = new T.Mesh(
    new T.TorusKnotGeometry(0.185, 0.033, 72, 7, 2, 3),
    surface('GLOW', false, new T.Color('#6cfff6')),
  )
  m.position.copy(p)
  beacons.push(m)
  scene.add(m)
  targets.push({ id, point: p, r: 0.87 })
  if (typeof document === 'undefined') return
  const halo = new T.Sprite(
    new T.SpriteMaterial({
      map: glow(),
      color: '#14ecca',
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  halo.scale.setScalar(2.6)
  m.add(halo)
}
function glow() {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const ctx = c.getContext('2d')!,
    g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  g.addColorStop(0, '#fff')
  g.addColorStop(0.26, '#ffffff58')
  g.addColorStop(1, '#ffffff00')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
  return new T.CanvasTexture(c)
}
// Fill a fixed-size uniform array, no second render pass or shadow map.
function castShadows(cam: T.Vector3, enabled = true) {
  for (const v of shadows) v.set(0, 0, 0, 0)
  if (!enabled || cam.y < -28) return
  let i = 0
  for (const { g } of shapes) {
    if (
      !g.visible ||
      g.userData.species === 'jelly' ||
      g.scale.x < 0.1 ||
      cam.distanceToSquared(g.position) > 22 * 22
    )
      continue
    const { x, y, z } = g.position,
      yaw = g.rotation.y
    const [length, width] =
      g.userData.species === 'manta'
        ? [1.34, 2.5]
        : g.userData.species === 'turtle'
          ? [0.94, 0.76]
          : [2.3, 0.76]
    shadows[i++].set(x, y, z, 0.83 * smooth(22, 16, cam.distanceTo(g.position)))
    shadows[i++].set(cos(yaw), -sin(yaw), 1 / (length * g.scale.x), 1 / (width * g.scale.z))
    if (i === shadows.length) break
  }
}
export function updateLife(
  t: number,
  travel: number,
  dt: number,
  cam: T.Vector3,
  peaceful = false,
  showcase = false,
  economical = false,
) {
  for (let { g, route, initial } of shapes) {
    let s = travel + initial
    const id = g.userData.species
    if (showcase || (peaceful && id === 'shark')) {
      g.visible = false
      continue
    }
    const p = route(s)
    if (cam.distanceToSquared(p) > (economical && peaceful ? 30 : 44) ** 2) {
      g.visible = false
      g.position.copy(p)
      continue
    }
    const direction = id === 'jelly' ? undefined : route(s + 0.03).sub(p)
    // Keep a clear central lane through the narrow crystal passage. The
    // expedition always uses the original path and full animal size.
    if (peaceful && id === 'jelly' && p.x < -18 && p.z > -7) {
      p.z = -2 + (Math.round(initial) % 2 === 0 ? 1 : -1) * (1.03 + 0.23 * sin(s * 0.7))
      p.y = floor(p.x, p.z) + 2.5 + 0.33 * cos(0.6 * s)
    }
    resolve(p, id === 'jelly' ? 0.3 : id === 'manta' ? 1.04 : 0.6)
    if (id === 'jelly' || id === 'manta') {
      const d = cam.distanceTo(p)
      const scale = id === 'jelly' ? 0.59 * smooth(0.75, 2.6, d) : smooth(0.85, 3.4, d)
      g.scale.setScalar(peaceful ? Math.max(0.001, scale) : 1)
    }
    g.position.copy(p)
    g.visible = cam.distanceTo(p) < 39
    if (!g.visible) continue
    if (direction) {
      const v = direction
      g.rotation.set(
        id === 'manta' ? -0.31 + 0.24 * sin(0.37 * s) : 0.07 * sin(t),
        -Math.atan2(v.z, v.x),
        Math.atan2(v.y, Math.hypot(v.x, v.z)),
        'YZX',
      )
    }
    // Far silhouettes need fewer CPU skinning updates. Absolute phase keeps
    // the same stroke when a swimmer comes back into the foreground.
    if (cam.distanceToSquared(p) < 12 ** 2 || !(t - g.userData.lastPose < 0.085)) {
      animateAnimal(g, t + initial)
      g.userData.lastPose = t
    }
  }
  for (let a of shoals) {
    if (showcase) a.mesh.visible = false
    else a.update(travel, dt, cam, peaceful, economical)
  }
  castShadows(cam, !showcase)
  for (let m of beacons) {
    m.visible = !peaceful
    m.rotation.set(t * 0.43, t * 0.72, 0)
  }
}
export function visible(p: T.Vector3, q: T.Vector3) {
  if (blocked(p, q)) return false
  if (p.y < -27 && p.z > -84 && p.x > 8 && p.x < 45) {
    for (let i = 1; i < 14; i++) {
      tmp.lerpVectors(p, q, i / 14)
      if (tmp.y < floor(tmp.x, tmp.z)) return false
    }
  }
  const ray = new T.Ray(p, q.clone().sub(p).normalize()),
    d = p.distanceTo(q)
  for (const b of boxes) if (ray.intersectBox(b, tmp) && tmp.distanceTo(p) < d - 0.68) return false
  for (const a of rocks) {
    if (Math.abs(a.x - p.x) > d + a.w || Math.abs(a.z - p.z) > d + a.d || Math.abs(a.y - p.y) > d + a.h)
      continue
    let s = new V(a.w, a.h, a.d),
      o = new V(a.x, a.y, a.z)
    let origin = p.clone().sub(o).divide(s),
      v = q.clone().sub(p).divide(s)
    if (origin.addScaledVector(v, Math.max(0, Math.min(1, -origin.dot(v) / v.lengthSq()))).lengthSq() < 0.91)
      return false
  }
  return true
}
export function particles() {
  const g = new T.BufferGeometry(),
    p = []
  for (let i = 0; i < 2200; i++) p.push(rand() * 26, rand() * 26, rand() * 26)
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  let m = new T.Points(
    g,
    new T.ShaderMaterial({
      uniforms: shared,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      vertexShader: `uniform float tm;
 varying float bubble,fade;
 void main(){
 bubble=step(24.5,position.z);
 vec3 v=position+vec3(tm*.12+.62*sin(tm*.35+position.z),tm*(.036+bubble*.81),.3*sin(position.y+tm*.41));
 v=mod(v-cameraPosition+13.,26.)-13.;
 vec4 mv=viewMatrix*vec4(v+cameraPosition,1.);
 gl_Position=projectionMatrix*mv;
 gl_PointSize=min(38.,(11.+18.*bubble+6.*sin(position.x*84.))/max(.2,-mv.z));
 fade=(1.-smoothstep(4.,13.,length(v)))*smoothstep(.15,.85,-mv.z)*(.32+.22*sin(position.z*4.));
 }`,
      fragmentShader: `varying float fade,bubble;
 void main(){vec2 p=gl_PointCoord*2.-1.;float r=length(p);float a=mix(1.-smoothstep(.0,1.,r),.65*smoothstep(.48,.86,r)*(1.-smoothstep(.85,1.,r))+max(0.,1.-length(p+vec2(.4)) *3.),bubble);gl_FragColor=vec4(.68,.94,1.,fade*a);}`,
    }),
  )
  m.frustumCulled = false
  return m
}

// A tap on the school sends a ripple through neighbouring fish. The usual
// flocking forces collect them again without teleporting any member.
export function scatter(point: T.Vector3) {
  for (const school of shoals) {
    for (const { p, v } of school.members) {
      if (p.distanceToSquared(point) > 6.25) continue
      delta.subVectors(p, point)
      if (delta.lengthSq() < 0.001) delta.set(-v.z, 0.35, v.x)
      v.addScaledVector(delta.normalize(), 2.6)
    }
  }
}
