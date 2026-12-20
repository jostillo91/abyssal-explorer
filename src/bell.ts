import * as T from 'three'
import { V, tau, cos, sin, surface } from './ocean.ts'
import { rocks, Batch, floor } from './world.ts'
import { drops } from './descent.ts'
import { note } from './audio.ts'

// Bake stationary hardware, including rivets, into two meshes per station.
function hardware(scene: T.Scene, at: T.Vector3, range = 37) {
  const body = new Batch(),
    light = new Batch(),
    y = new V(0, 1, 0)
  function part(g: T.BufferGeometry, c: string, p: T.Vector3, q = new T.Quaternion(), lit = false) {
    const b = lit ? light : body,
      pos = g.getAttribute('position'),
      i = b.positions.length / 3,
      col = new T.Color(c)
    g.applyQuaternion(q).translate(p.x, p.y, p.z)
    for (let j = 0; j < pos.count; j++) b.point(pos.getX(j), pos.getY(j), pos.getZ(j), col)
    const index = g.index
    for (let j = 0; j < (index ? index.count : pos.count); j++)
      b.indices.push(i + (index ? index.getX(j) : j))
    g.dispose()
  }
  function rod(p: T.Vector3, q: T.Vector3, w: number, c: string, lit = false, w2 = w) {
    const v = q.clone().sub(p)
    part(
      new T.CylinderGeometry(w2, w, v.length(), w > 0.25 ? 36 : 10),
      c,
      p.clone().lerp(q, 0.5),
      new T.Quaternion().setFromUnitVectors(y, v.normalize()),
      lit,
    )
  }
  function ring(p: T.Vector3, r: number, w: number, c: string, lit = false, horizontal = false) {
    part(
      new T.TorusGeometry(r, w, 8, 40),
      c,
      p,
      horizontal ? new T.Quaternion().setFromAxisAngle(new V(1, 0, 0), Math.PI / 2) : undefined,
      lit,
    )
  }
  function ball(p: T.Vector3, r: number, c: string, lit = false) {
    part(new T.SphereGeometry(r, r < 0.12 ? 8 : 20, r < 0.12 ? 6 : 12), c, p, undefined, lit)
  }
  const group = new T.Group()
  group.position.copy(at)
  scene.add(group)
  function bake() {
    for (const [b, k] of [
      [body, 'MARINE_METAL'],
      [light, 'GLOW'],
    ] as const)
      if (b.indices.length) group.add(b.mesh(k))
    return (p: T.Vector3) => {
      group.visible = at.distanceToSquared(p) < range * range
    }
  }
  return { rod, ring, ball, bake, group }
}
const amber = '#ff8b21',
  brass = '#d28838',
  dark = '#233548',
  ceramic = '#ffe7b3',
  blue = '#4defff'
export function bellfall(scene: T.Scene) {
  const active: ((p: T.Vector3) => void)[] = []
  const [buoy, rim, deep] = drops
  const lamps: T.Mesh<T.SphereGeometry, T.ShaderMaterial>[] = []
  for (const [i, pt] of drops.entries()) {
    const m = new T.Mesh(new T.SphereGeometry(0.122, 14, 8), surface('GLOW', false, new T.Color(amber)))
    m.position.copy(pt).y += [0.83, 0.73, 0.95][i]
    scene.add(m)
    lamps.push(m)
  }
  for (const [i, pt] of [
    buoy,
    new V(4, -6.8, -16),
    new V(7, -9, -27),
    new V(13, -11.3, -35),
    new V(20, -16.4, -40),
  ].entries()) {
    const h = hardware(scene, pt, 28)
    const anchor = floor(pt.x, pt.z) - pt.y - 0.4
    h.rod(new V(0, anchor, 0), new V(), 0.034, dark)
    h.rod(new V(0, -0.53, 0), new V(0, 0.24, 0), 0.29, amber, false, 0.36)
    for (const y of [-0.5, 0.22]) h.ring(new V(0, y, 0), 0.33, 0.06, dark, false, true)
    h.rod(new V(0, -0.28, 0), new V(0, -0.14, 0), 0.34, ceramic, true)
    h.rod(new V(0, 0.19, 0), new V(0, 0.49, 0), 0.32, dark, false, 0.14)
    h.ball(new V(0, 0.48, 0), 0.145, amber, true)
    if (!i) {
      h.rod(new V(0, 0.4, 0), new V(0, 0.83, 0), 0.05, ceramic)
      h.ring(new V(0, 0, 0.33), 0.146, 0.029, blue, true)
      for (const s of [-1, 1]) h.rod(new V(s * 0.26, -0.51, 0), new V(s * 0.64, 0.31, 0), 0.055, amber)
    }
    active.push(h.bake())
  }
  const w = hardware(scene, rim)
  for (const s of [-1, 1]) {
    const x = s * 0.84
    for (const z of [-1, 1]) {
      w.rod(new V(x * 1.47, -6, z * 1.5), new V(x, 0.3, 0), 0.145, brass)
      w.rod(new V(x * 1.24, -2.5, z * 0.78), new V(x * 1.18, -1.9, z * 0.6), 0.16, ceramic)
    }
    w.rod(new V(x - 0.13, 0, 0), new V(x + 0.13, 0, 0), 0.84, dark)
    w.rod(new V(x - 0.16, 0, 0), new V(x + 0.16, 0, 0), 0.4, amber)
    w.rod(new V(x, -1.07, 0.55), new V(x, 1.28, 0.55), 0.063, dark)
    w.ball(new V(x, 1.26, 0.55), 0.125, blue, true)
  }
  w.rod(new V(-0.85, 0, 0), new V(0.85, 0, 0), 0.51, dark)
  for (let i = -6; i <= 6; i++) w.rod(new V(i * 0.11, 0, 0), new V(i * 0.11 + 0.072, 0, 0), 0.54, brass)
  w.rod(new V(0, -0.6, 0), new V(0, 0.54, 0), 0.038, amber)
  rocks.push({ x: rim.x, y: rim.y - 0.6, z: rim.z, w: 1.3, h: 1.5, d: 0.93 })
  active.push(w.bake())
  const cable = hardware(scene, rim, 73)
  const path = new T.CatmullRomCurve3([
    new V(0, 0.51, 0),
    new V(0, -1.4, -5),
    new V(0.65, -5, -10),
    new V(0.82, -12, -13),
    new V(0.2, -25, -14.2),
    new V(-0.52, -39, -13),
    new V(0, -53.34, -14),
  ])
  for (let i = 0; i < 86; i++) {
    const a = path.getPointAt(i / 86),
      b = path.getPointAt((i + 1) / 86)
    cable.rod(a, b, 0.037, '#c14a0b', true)
    if (i % 6 === 3) {
      cable.rod(a, b, 0.13, dark)
      cable.rod(a, a.clone().lerp(b, 0.38), 0.146, blue, true)
      cable.ring(a, 0.27, 0.023, amber, true, true)
    }
  }
  const cableRange = cable.bake()
  const bed = hardware(scene, deep, 23)
  for (let i = 0; i < 64; i++) {
    const a = i * 2.4,
      r = 3.4 + 1.4 * sin(5.78 * i)
    if (sin(a) > 0.35 && Math.abs(cos(a)) < 0.68) continue
    const x = r * cos(a),
      z = r * sin(a),
      y = floor(26 + x, -58 + z) - deep.y - 0.12
    for (let j = 0; j < 3; j++) {
      const tip = new V(
        x + 0.26 * sin(j * 2),
        y + 0.7 + 0.62 * sin(i * 5 + j) + 0.12 * j,
        z + 0.21 * cos(j * 2),
      )
      bed.rod(new V(x, y, z), tip, 0.048, '#27607b', false, 0.024)
      bed.ball(tip, 0.06 + j * 0.019, j === 1 ? '#f88564' : '#43d5ee', true)
    }
  }
  active.push(bed.bake())
  const b = hardware(scene, deep)
  const o = new V(0, -1, 0)
  b.ball(o, 1.55, brass)
  b.rod(new V(0, -2.78, 0), o, 1.73, amber, false, 1.55)
  for (const [y, r] of [
    [-2.64, 1.77],
    [-2.28, 1.7],
    [-1, 1.56],
    [0.23, 0.99],
    [0.48, 0.64],
  ])
    b.ring(new V(0, y, 0), r, 0.092, dark, false, true)
  b.ring(new V(0, -2.49, 0), 1.73, 0.033, blue, true, true)
  b.rod(new V(0, 0.34, 0), new V(0, 0.69, 0), 0.53, dark)
  b.ring(new V(0, 0.79, 0), 0.28, 0.068, brass)
  b.ball(new V(0, -1, 1.24), 0.8, '#082541')
  for (const [r, z, c] of [
    [0.81, 1.36, dark],
    [0.71, 1.59, brass],
    [0.59, 1.78, blue],
  ] as const)
    b.ring(new V(0, -1, z), r, 0.078, c, c === blue)
  for (let i = 0; i < 16; i++) {
    const a = (tau * i) / 16,
      x = cos(a),
      z = sin(a)
    b.ball(new V(0.72 * x, -1 + 0.72 * z, 1.675), 0.041, ceramic)
    if (i % 2 || i === 4) continue
    b.rod(new V(x * 1.9, -3.75, z * 1.9), new V(x * 1.72, -0.87, z * 1.72), 0.087, dark)
    b.rod(new V(x * 1.72, -0.87, z * 1.72), new V(x * 0.55, 0.55, z * 0.55), 0.084, ceramic)
  }
  for (const x of [-1, 1]) {
    b.rod(new V(x * 1.6, -2.4, 0.4), new V(x * 1.6, -0.6, 0.4), 0.25, ceramic)
    b.ball(new V(x * 1.6, -0.55, 0.4), 0.21, amber, true)
  }
  b.group.rotation.z = -0.16
  rocks.push({ x: 26, y: deep.y - 1.42, z: -58, w: 1.85, h: 2, d: 1.91 })
  active.push(b.bake())
  let next = 0
  return (p: T.Vector3, t: number, step: number, play: boolean) => {
    for (const f of active) f(p)
    cableRange(p)
    cable.group.visible &&= step >= 2
    lamps.forEach((m, i) => {
      m.visible = p.distanceToSquared(m.position) < 34 ** 2
      if (m.visible) {
        m.material.uniforms.tint.value.set(step > i ? blue : amber)
        m.scale.setScalar(i === step ? 1.5 + 0.67 * sin(t * 5) : 0.88)
      }
    })
    if (
      play &&
      t > next &&
      step < 3 &&
      (p.distanceToSquared(drops[step]) < 18 ** 2 || (step === 2 && p.distanceToSquared(rim) < 30 ** 2))
    ) {
      const low = step === 2
      for (let i = 0; i < (low ? 3 : 2); i++)
        note(low ? 128 : 795, low ? 38 : 645, low ? 1.32 : 0.65, 0.058, i * 0.39)
      if (low) note(68, 93, 4, 0.12, 1.6)
      next = t + (low ? 7.5 : 5.2)
    }
  }
}
