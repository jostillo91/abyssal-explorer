import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { smooth, clamp, sin, cos } from './ocean.ts'

// A fixed-FOV foreground pass keeps the hand clear of walls and the visor.
const rubber = 0x112334,
  pad = 0x2e4351,
  porcelain = 0xb7ced5,
  alloy = 0x627f8c,
  orange = 0xfa7927
const suit = new T.MeshPhongMaterial({ vertexColors: true, shininess: 27, specular: 0x355570 })
class Parts {
  shapes: T.BufferGeometry[] = []
  part(g: T.BufferGeometry, color: number, x: number, y: number, z: number, angle = 0, tilt = 0) {
    if (g.index) g = g.toNonIndexed()
    g.rotateX(tilt).rotateZ(angle).translate(x, y, z)
    const c = new T.Color(color),
      n = g.attributes.position.count,
      colors = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) c.toArray(colors, i * 3)
    g.setAttribute('color', new T.BufferAttribute(colors, 3))
    this.shapes.push(g)
  }
  box(x: number, y: number, z: number, w: number, h: number, d: number, c: number, r = 0.025, a = 0) {
    this.part(new RoundedBoxGeometry(w, h, d, 2, r), c, x, y, z, a)
  }
  mesh() {
    const m = new T.Mesh(mergeGeometries(this.shapes), suit)
    this.shapes.forEach((g) => g.dispose())
    return m
  }
}
function glove(closed: boolean) {
  const p = new Parts()
  p.part(new T.CylinderGeometry(0.15, 0.22, 1.45, 16), rubber, 0.05, -0.966, 0.08, 0.1, -0.12)
  for (const [y, c, w, h] of [
    [-0.48, pad, 0.19, 0.12],
    [-0.4, orange, 0.188, 0.049],
    [-0.33, alloy, 0.186, 0.07],
    [-0.27, rubber, 0.18, 0.05],
  ])
    p.part(new T.CylinderGeometry(w, w, h, 24), c, 0, y, 0)
  p.box(0, -0.095, 0, 0.377, 0.414, 0.222, rubber, 0.089)
  p.box(0.018, -0.11, 0.098, 0.292, 0.203, 0.054, pad, 0.043)
  for (let j = 0; j < 4; j++) {
    const x = (j - 1.5) * 0.094,
      h = [0.33, 0.37, 0.345, 0.26][j]
    p.box(x, 0.047, 0.063, 0.083, 0.115, 0.12, pad, 0.04)
    if (closed) {
      p.box(x, 0.124, -0.023, 0.092, 0.145, 0.22, rubber, 0.043)
      p.box(x, 0.045, -0.143, 0.089, 0.182, 0.096, pad, 0.041)
    } else {
      const a = (1.5 - j) * 0.11
      p.box(x * 1.18, 0.04 + h * 0.5, -0.009, 0.088, h, 0.113, rubber, 0.044, a)
      p.box(x * 1.29, 0.026 + h * 0.67, 0.04, 0.072, 0.112, 0.023, pad, 0.016, a)
      p.box(x * 1.37, 0.01 + h, 0.003, 0.075, 0.078, 0.09, alloy, 0.03, a)
    }
  }
  p.box(-0.197, 0.003, -0.019, 0.131, 0.264, 0.145, pad, 0.06, closed ? -0.51 : 0.73)
  p.box(
    -0.254,
    closed ? 0.097 : 0.109,
    closed ? 0.016 : -0.054,
    0.113,
    0.17,
    0.136,
    rubber,
    0.055,
    closed ? -1.05 : 0.37,
  )
  return p.mesh()
}
export class Diver {
  scene = new T.Scene()
  camera = new T.PerspectiveCamera(47, 1, 0.03, 10)
  scanner = new T.Group()
  arm = glove(false)
  left = new T.Mesh(this.arm.geometry, suit)
  screen = document.createElement('canvas')
  texture = new T.CanvasTexture(this.screen)
  scanAt = -10
  grabAt = -10
  stroke = 0
  power = 0
  label = ''
  lastFrame = -1
  constructor() {
    this.camera.position.z = 4
    this.screen.width = 512
    this.screen.height = 320
    this.texture.colorSpace = T.SRGBColorSpace
    const rim = new T.DirectionalLight(0x74f7ff, 3.2)
    rim.position.set(-3, 5, -3)
    const key = new T.DirectionalLight(0xffebdb, 2.3)
    key.position.set(-2, 3, 4)
    this.scene.add(
      rim,
      key,
      new T.HemisphereLight(0xbdedff, 0x315167, 1.56),
      this.scanner,
      this.arm,
      this.left,
    )
    this.left.scale.x = -1
    const p = new Parts()
    p.box(0, -0.535, -0.053, 0.247, 0.74, 0.31, pad, 0.09)
    p.box(0, -0.337, -0.043, 0.49, 0.248, 0.39, alloy, 0.06)
    p.box(0, -0.002, -0.227, 0.81, 0.564, 0.59, pad, 0.136)
    p.box(0, 0, -0.041, 0.906, 0.647, 0.353, porcelain, 0.091)
    p.box(0, 0.017, 0.1, 0.811, 0.54, 0.128, rubber, 0.058)
    p.box(0, 0.017, 0.14, 0.739, 0.469, 0.062, alloy, 0.036)
    for (const s of [-1, 1]) {
      p.box(0.426 * s, -0.015, -0.057, 0.111, 0.436, 0.436, orange, 0.049)
      p.box(0.48 * s, -0.054, -0.061, 0.056, 0.251, 0.266, rubber, 0.024)
      for (let j = 0; j < 4; j++) p.box(0.48 * s, 0.006 - j * 0.043, 0.078, 0.04, 0.016, 0.023, alloy, 0.006)
      p.box(0.27 * s, 0.31, -0.15, 0.204, 0.09, 0.316, pad, 0.036)
      p.box(0.27 * s, 0.34, -0.15, 0.088, 0.075, 0.256, orange, 0.015)
      for (const d of [-1, 1])
        p.part(
          new T.CylinderGeometry(0.019, 0.019, 0.021, 8),
          alloy,
          s * 0.38,
          0.014 + d * 0.245,
          0.163,
          0,
          Math.PI / 2,
        )
    }
    p.box(0, -0.293, 0.092, 0.241, 0.048, 0.111, rubber, 0.019)
    const display = new T.Mesh(
      new T.PlaneGeometry(0.693, 0.427),
      new T.MeshBasicMaterial({ map: this.texture }),
    )
    display.position.set(0, 0.017, 0.173)
    const hand = glove(true)
    hand.position.set(0.053, -0.576, 0.086)
    hand.rotation.z = 0.27
    this.scanner.add(p.mesh(), display, hand)
  }
  echoes: { x: number; y: number; size: number }[] = []
  scan(
    t: number,
    origin: T.Vector3,
    yaw: number,
    contacts: { point: T.Vector3; r: number }[],
    label: string,
  ) {
    this.echoes = []
    for (const { point, r } of contacts) {
      if (point.distanceToSquared(origin) > 32 ** 2) continue
      const dx = point.x - origin.x,
        dz = point.z - origin.z
      this.echoes.push({
        x: 256 + 3 * (dx * cos(yaw) - dz * sin(yaw)),
        y: 134 + 3 * (dx * sin(yaw) + dz * cos(yaw)),
        size: clamp(r * 4, 2.7, 9),
      })
    }
    this.scanAt = t
    this.label = label
    this.lastFrame = -1
  }
  draw(dt: number) {
    if (this.lastFrame === Math.floor(dt * 15)) return
    this.lastFrame = Math.floor(dt * 15)
    const c = this.screen.getContext('2d')!
    c.fillStyle = '#021828'
    c.fillRect(0, 0, 512, 320)
    c.strokeStyle = '#1f5560'
    c.lineWidth = 2
    for (let x = 0; x < 512; x += 32) {
      c.beginPath()
      c.moveTo(x, 0)
      c.lineTo(x, 320)
      c.stroke()
    }
    for (let y = 0; y < 320; y += 32) {
      c.beginPath()
      c.moveTo(0, y)
      c.lineTo(512, y)
      c.stroke()
    }
    for (let j = 1; j < 5; j++) {
      c.beginPath()
      c.arc(256, 134, j * 25, 0, Math.PI * 2)
      c.stroke()
    }
    for (let j = 0; j < 28; j++) {
      const a = dt * 4 - j * 0.028
      c.strokeStyle = 'rgba(92,255,217,' + (1 - j / 28) * 0.85 + ')'
      c.beginPath()
      c.moveTo(256, 134)
      c.lineTo(256 + cos(a) * 101, 134 + sin(a) * 101)
      c.stroke()
    }
    c.fillStyle = '#87ffdf'
    c.font = 'bold 28px monospace'
    c.textAlign = 'left'
    c.fillText('ECHO', 18, 38)
    for (let i = 0; i < 4; i++) c.fillRect(411 + i * 19, 46 - i * 7, 13, 9 + i * 7)
    c.fillStyle = '#ffb055'
    for (const { x, y, size } of this.echoes) {
      c.beginPath()
      c.arc(x, y, size, 0, 7)
      c.fill()
    }
    c.fillStyle = '#bcffff'
    c.beginPath()
    c.moveTo(256, 120)
    c.lineTo(264, 142)
    c.lineTo(248, 142)
    c.fill()
    c.fillStyle = '#053643'
    c.fillRect(0, 248, 512, 72)
    c.fillStyle = '#afffea'
    c.font = 'bold 38px monospace'
    c.textAlign = 'center'
    c.fillText(this.label.toUpperCase(), 256, 297, 469)
    this.texture.needsUpdate = true
  }
  render(renderer: T.WebGLRenderer, t: number, dt: number, aspect: number, speed: number) {
    const elapsed = t - this.scanAt
    const lift = smooth(0, 0.21, elapsed) * (1 - smooth(2.5, 2.94, elapsed))
    const grab = clamp((t - this.grabAt) / 0.76)
    this.power += (clamp(speed / 3.25) - this.power) * (1 - Math.exp(-6 * dt))
    this.stroke += dt * (3.25 + speed * 0.21)
    const size = Math.min(1, aspect * 1.15)
    if (lift <= 0 && this.power < 0.028 && grab >= 1) return
    this.camera.aspect = aspect
    this.camera.updateProjectionMatrix()
    const rig = this.scanner
    rig.visible = lift > 0
    if (rig.visible) {
      this.draw(elapsed)
      rig.scale.setScalar(size * 1.12)
      rig.position.set(
        1.72 * aspect * (aspect < 0.78 ? 0.32 : 0.58) + 0.027 * sin(2 * t),
        (aspect < 0.78 ? -0.53 : -0.88) + 0.025 * sin(t * 3) - 1.69 * (1 - lift),
        0,
      )
      rig.rotation.set(-0.22 - 0.5 * (1 - lift), -0.31, -0.15 - 0.024 * cos(t * 2))
    }
    for (const [side, a] of [
      [1, this.arm],
      [-1, this.left],
    ] as const) {
      const phase = this.stroke + (side > 0 ? 0 : Math.PI)
      const reach = side > 0 ? sin(Math.PI * grab) : 0
      const k = this.power * (0.5 + 0.5 * cos(phase)) * (1 - reach)
      a.visible = (side < 0 || !rig.visible) && (k > 0.015 || reach > 0.01)
      a.scale.set(side * size, size, size)
      a.position.set(
        side * (1.72 * aspect * 0.74 - size * (0.28 * sin(phase) + 0.56 * reach)),
        -2.43 + 1.01 * k + 1.47 * reach,
        -0.14 - 0.19 * k - 0.54 * reach,
      )
      a.rotation.set(-0.48 - 0.41 * k, -0.4 * side, side * (0.46 + 0.32 * sin(phase)))
    }
    renderer.autoClear = false
    renderer.clearDepth()
    renderer.render(this.scene, this.camera)
    renderer.autoClear = true
  }
}
