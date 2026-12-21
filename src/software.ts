import { daylight } from './ocean.ts'
// Compatibility path for browsers with GPU acceleration disabled.
// A small z-buffered rasterizer shares the same indexed geometry, poses and cameras.
import * as T from 'three'
import { atlas, clock, torch, pulse, clamp, sin, smooth } from './ocean.ts'
const tex = atlas.image.data as Uint8Array
const mvp = new T.Matrix4(),
  view = new T.Matrix4(),
  model = new T.Matrix4(),
  inst = new T.Matrix4(),
  frustum = new T.Frustum()
const sphere = new T.Sphere()
let screen = new Float32Array(0)
// Software rendering cannot run Pip's GLSL. Sample her markings in object
// space at the same animated vertices used by the WebGL skin.
function pipColor(part: number, x: number, y: number, z: number, talk: number) {
  if (part === 2) return 0x24e4d7
  if (part === 1) {
    const r = Math.hypot(x, y)
    if (Math.hypot(x + 0.26, y - 0.33) < 0.21 || Math.hypot(x - 0.29, y + 0.31) < 0.099) return 0xffffff
    return r > 0.94 || r < 0.59 ? 0x0a183e : r > 0.83 ? 0xffffff : 0x1b9ecf
  }
  if (
    z > 0.45 &&
    Math.abs(x) < 0.164 &&
    Math.abs(y + 0.17 + 0.042 * talk - 2.5 * x * x) < 0.034 + 0.043 * talk
  )
    return 0x581633
  if (z > 0.3 && Math.hypot(Math.abs(x) - 0.66, y + 0.13) < 0.14) return 0xff7656
  if (y < -0.36 + 0.17 * Math.max(0, z)) return 0xfff7bd
  if (Math.abs(z + 0.62) < 0.1 || Math.abs(z + 0.94) < 0.054) return 0x21ced2
  return y < -0.08 ? 0xff9527 : 0xffcd28
}
export class Software {
  canvas: HTMLCanvasElement
  ctx: CanvasRenderingContext2D
  cache = new T.Matrix4()
  staticTime = -20
  savedZ!: Float32Array
  savedPixels!: Uint8ClampedArray
  w = 0
  h = 0
  data!: ImageData
  depth!: Float32Array
  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas
    this.ctx = canvas.getContext('2d', { alpha: false })!
  }
  resize(w: number, h: number, q: number) {
    const ratio = Math.min(1, Math.sqrt([78000, 196000, 420000][q] / (w * h)))
    this.canvas.width = this.w = Math.floor(w * ratio)
    this.canvas.height = this.h = Math.floor(h * ratio)
    this.data = this.ctx.createImageData(this.w, this.h)
    this.depth = new Float32Array(this.w * this.h)
    this.savedZ = this.depth.slice()
    this.savedPixels = this.data.data.slice()
    this.staticTime = -20
  }
  invalidate() {
    this.staticTime = -20
  }
  render(scene: T.Scene, camera: T.PerspectiveCamera, room?: import('./interior.ts').Interior) {
    let dry = false
    scene.updateMatrixWorld()
    const W = this.w,
      H = this.h
    let scale = H * 0.5 * camera.projectionMatrix.elements[5]
    let eye = camera.position
    const buf = this.data.data,
      Z = this.depth,
      t = clock.value
    Z.fill(0)
    frustum.setFromProjectionMatrix(mvp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    const dark = smooth(6, 31, -eye.y)
    const redraw = !this.cache.equals(camera.matrixWorld) || t - this.staticTime > 1.2
    const sprites: T.Sprite[] = []
    const draw = (o: T.Object3D) => {
      if (o instanceof T.Sprite && o.material.map instanceof T.CanvasTexture) sprites.push(o)
      if (!(o instanceof T.Mesh) || o.name === 'sky') return
      const g = o.geometry
      if (!g.boundingSphere) g.computeBoundingSphere()
      if (!(o instanceof T.InstancedMesh)) {
        sphere.copy(g.boundingSphere).applyMatrix4(o.matrixWorld)
        const range =
          o.material.name === 'REEF'
            ? 12
            : o.material.name === 'SWAY'
              ? 15
              : o.material.name === 'STONE'
                ? 22
                : 29
        if (!frustum.intersectsSphere(sphere) || sphere.distanceToPoint(eye) > range) return
      }
      const name = o.material.name,
        sway = name === 'SWAY',
        fish = name === 'FISH',
        stone = name === 'STONE',
        glow = name === 'GLOW'
      const extra = name === 'REEF' || fish ? 0.44 : name === 'ANIMAL' ? 0.22 : sway ? 0.39 : 0
      const p = g.attributes.position.array,
        n = g.attributes.normal.array,
        c = o.material.vertexColors ? g.attributes.color?.array : undefined,
        uv = g.attributes.uv?.array,
        idx = g.index?.array
      const tint = o.material.uniforms.tint?.value
      const pipPart = o.material.uniforms.part?.value
      const count = p.length / 3
      if (screen.length < count * 6) screen = new Float32Array(count * 6)
      const s = screen
      for (let j = 0; j < (o instanceof T.InstancedMesh ? o.count : 1); j++) {
        model.copy(o.matrixWorld)
        if (o instanceof T.InstancedMesh) {
          o.getMatrixAt(j, inst)
          model.multiply(inst)
        }
        const e = view.multiplyMatrices(camera.matrixWorldInverse, model).elements
        if (
          o instanceof T.InstancedMesh &&
          (e[14] > 0.8 || e[14] < -28 || Math.abs(e[12]) * scale > W * (1 - e[14] * 0.5))
        )
          continue
        const l = model.elements,
          inv = 1 / Math.hypot(l[0], l[1], l[2])
        const lx = (l[0] * 0.32 + l[1] * 0.77 - l[2] * 0.56) * inv,
          ly = (l[4] * 0.32 + l[5] * 0.77 - l[6] * 0.56) * inv,
          lz = (l[8] * 0.32 + l[9] * 0.77 - l[10] * 0.56) * inv
        for (let i = 0, k = 0; i < p.length; i += 3, k += 6) {
          let x = p[i],
            y = p[i + 1],
            z = p[i + 2]
          if (sway) x += uv[(i / 3) * 2] * 0.14 * sin(t + x * 0.43 + y * 1.8)
          if (fish) z += sin(t * 7 + x * 7 + l[12]) * 0.12 * Math.max(0, 0.22 - x)
          const d = -(e[2] * x + e[6] * y + e[10] * z + e[14])
          if (d <= 0.045) {
            s[k + 2] = -1
            continue
          }
          const iz = 1 / d,
            px = W * 0.5 + scale * iz * (e[0] * x + e[4] * y + e[8] * z + e[12]),
            py = H * 0.5 - scale * iz * (e[1] * x + e[5] * y + e[9] * z + e[13])
          s[k] = px
          s[k + 1] = py
          s[k + 2] = iz
          const dot = lx * n[i] + ly * n[i + 1] + lz * n[i + 2]
          const sign =
            name === 'SAND'
              ? n[i + 1] < 0
                ? -1
                : 1
              : e[2] * n[i] + e[6] * n[i + 1] + e[10] * n[i + 2] < 0
                ? -1
                : 1
          const lit = Math.max(0, sign * dot),
            ao = 0.69 + 0.31 * n[i + 1] * sign
          let grain = 1
          if (stone)
            grain = 0.52 + tex[(((x * 52 + y * 23) & 511) + ((z * 52 + y * 36) & 511) * 512) * 4] * 0.003
          const brightness = dry
            ? glow
              ? 1.12
              : 0.6 + 0.36 * lit + 0.19 * ao
            : grain * (lit * 0.78 + extra + ao * 0.54) * (1 - dark * 0.53) + (glow ? 0.85 : 0)
          if (pipPart !== undefined) {
            const color = pipColor(pipPart, x, y, z, o.material.uniforms.talk.value)
            const light = 0.78 + 0.35 * lit
            s[k + 3] = (color >> 16) * light
            s[k + 4] = ((color >> 8) & 255) * light
            s[k + 5] = (color & 255) * light
            continue
          }
          s[k + 3] = Math.sqrt(c ? c[i] : tint.r) * 255 * (brightness - (dry ? 0.016 : 0.12))
          s[k + 4] = Math.sqrt(c ? c[i + 1] : tint.g) * 255 * (brightness + 0.03)
          s[k + 5] = Math.sqrt(c ? c[i + 2] : tint.b) * 255 * (brightness + (dry ? 0.054 : 0.13))
        }
        for (let i = 0, len = idx ? idx.length : count; i < len; i += 3) {
          const a = (idx ? idx[i] : i) * 6,
            b = (idx ? idx[i + 1] : i + 1) * 6,
            f = (idx ? idx[i + 2] : i + 2) * 6
          const za = s[a + 2],
            zb = s[b + 2],
            zc = s[f + 2]
          if (za < 0 || zb < 0 || zc < 0) continue
          const ax = s[a],
            ay = s[a + 1],
            bx = s[b],
            by = s[b + 1],
            cx = s[f],
            cy = s[f + 1]
          const x1 = Math.max(0, Math.ceil(Math.min(ax, bx, cx))),
            x2 = Math.min(W - 1, Math.floor(Math.max(ax, bx, cx)))
          if (x1 > x2) continue
          const y1 = Math.max(0, Math.ceil(Math.min(ay, by, cy))),
            y2 = Math.min(H - 1, Math.floor(Math.max(ay, by, cy)))
          if (y1 > y2) continue
          const dx = bx - ax,
            dy = by - ay,
            ex = cx - ax,
            ey = cy - ay,
            den = dx * ey - dy * ex
          if (Math.abs(den) < 0.04) continue
          const invD = 1 / den
          for (let y = y1; y <= y2; y++) {
            let u = ((x1 - ax) * ey - (y - ay) * ex) * invD,
              v = ((y - ay) * dx - (x1 - ax) * dy) * invD
            for (let x = x1, h = y * W + x1; x <= x2; x++, h++, u += ey * invD, v -= dy * invD) {
              const w = 1 - u - v
              if (w < -0.0001 || u < -0.0001 || v < -0.0001) continue
              const depth = za * w + zb * u + zc * v
              if (depth <= Z[h]) continue
              Z[h] = depth
              const off = h * 4
              buf[off] = s[a + 3] * w + s[b + 3] * u + s[f + 3] * v
              buf[off + 1] = s[a + 4] * w + s[b + 4] * u + s[f + 4] * v
              buf[off + 2] = s[a + 5] * w + s[b + 5] * u + s[f + 5] * v
            }
          }
        }
      }
    }
    if (redraw) {
      this.cache.copy(camera.matrixWorld)
      this.staticTime = t
      for (const o of scene.children)
        if (o.visible && (o.userData.chunk || o.userData.site)) o.traverseVisible(draw)
      this.savedPixels.set(buf)
      this.savedZ.set(Z)
    } else {
      buf.set(this.savedPixels)
      Z.set(this.savedZ)
    }
    for (const o of scene.children)
      if (o.visible && !o.userData.chunk && !o.userData.site) o.traverseVisible(draw)
    const zone =
      eye.z < -550
        ? [49, 4, 79]
        : eye.z < -475
          ? [121, 19, 0]
          : eye.z < -355
            ? [1, 38, 76]
            : eye.z < -247
              ? [24, 7, 55]
              : eye.z < -168
                ? [86, 15, 4]
                : [0, 44, 36]
    const deep = smooth(26, 43, -eye.y)
    const e = camera.matrixWorld.elements
    for (let y = 0, k = 0; y < H; y++) {
      const v = (H * 0.5 - y) / scale
      for (let x = 0; x < W; x++, k++) {
        const u = (x - W * 0.5) / scale,
          l = Math.sqrt(1 + u * u + v * v),
          dx = (e[0] * u + e[4] * v - e[8]) / l,
          dy = (e[1] * u + e[5] * v - e[9]) / l,
          dz = (e[2] * u + e[6] * v - e[10]) / l
        const d = Z[k] ? l / Z[k] : 100,
          i = k * 4
        let fog = Math.min(1, 1 - 1 / (1 + 0.049 * d + 0.0033 * d * d))
        const sun = Math.max(0, 0.324 * dx + 0.46 * dy - 0.828 * dz)
        const sky = clamp(0.38 + dy * 0.94)
        const a = Math.atan2(dz + dy * 1.29, dx - dy * 0.54) * 308 + t * 3
        const shaft = Math.max(0, tex[((a & 511) + (((t * 6 + dy * 7) & 511) << 9)) * 4] * 0.007 - 0.81)
        const sun3 = sun * sun * sun,
          sun6 = sun3 * sun3,
          sun12 = sun6 * sun6
        let light = sun6 * sun * 74 + sun12 * sun12 * 207 + shaft * (0.29 + sun) * 124
        if (dy > 0.06 && d > -eye.y / dy) {
          const tx = eye.x - (eye.y * dx) / dy,
            tz = eye.z - (eye.y * dz) / dy
          const ix = (((tx * 56 + t * 6) & 511) + (((tz * 54 + t * 3) & 511) << 9)) * 4
          light += (tex[ix + 2] * 0.52 + tex[ix + 1] * 0.63 - 74) * smooth(0.06, 0.51, dy)
        }
        const blue = 49 + sky * 157 + light * 0.82,
          green = 20 + sky * 154 + light,
          red = 2 + light * 0.63
        let brightness = 1
        if (Z[k]) {
          const px = eye.x + (dx - 0.45 * dy) * d,
            pz = eye.z + (dz + 0.84 * dy) * d
          const ix = (((px * 64 + t * 9) & 511) + (((pz * 64 + t * 3) & 511) << 9)) * 4
          brightness = 0.88 + 0.003 * tex[ix + 1] + 0.00067 * tex[ix]
          brightness += (torch.value * Math.max(0, 1 - (u * u + v * v) * 5) * 1.7) / (1 + 0.021 * d * d)
        }
        const k1 = 1 - dark * 0.84,
          k2 = brightness * (1 - fog),
          scanner = Math.max(0, 1 - Math.abs(pulse.value - d) * 2)
        buf[i] = (buf[i] * k2) / (1 + d * 0.024) + red * k1 * fog
        buf[i + 1] = buf[i + 1] * k2 + green * k1 * fog + scanner * 124
        buf[i + 2] = buf[i + 2] * k2 + blue * (1 - dark * 0.65) * fog + scanner * 156
        if (deep) {
          const f = deep * fog * (0.5 + sky)
          buf[i] += zone[0] * f
          buf[i + 1] += zone[1] * f
          buf[i + 2] += zone[2] * f
        }
        buf[i + 3] = 255
      }
    }
    const light = 1 - daylight.value
    if (light > 0.01) {
      for (let i = 0; i < buf.length; i += 4) {
        const local = light * (1 - dark * 0.86) * (torch.value ? 0.54 : 1)
        buf[i] *= 1 - local * 0.85
        buf[i + 1] *= 1 - local * 0.76
        buf[i + 2] *= 1 - local * 0.5
      }
    }
    if (room) {
      dry = true
      room.scene.updateMatrixWorld()
      camera = room.camera
      scale = H * 0.5 * camera.projectionMatrix.elements[5]
      eye = camera.position
      Z.fill(0)
      frustum.setFromProjectionMatrix(
        mvp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
      )
      room.scene.traverseVisible(draw)
    }
    this.ctx.putImageData(this.data, 0, 0)
    if (room) return
    if (sprites.length) {
      const point = new T.Vector3()
      this.ctx.save()
      for (const sprite of sprites) {
        point.setFromMatrixPosition(sprite.matrixWorld).applyMatrix4(camera.matrixWorldInverse)
        const d = -point.z
        if (d <= 0.055) continue
        const x = W / 2 + (scale * point.x) / d,
          y = H / 2 - (scale * point.y) / d
        if (x < 0 || y < 0 || x >= W || y >= H || Z[Math.floor(y) * W + Math.floor(x)] > 1 / d) continue
        const size = (scale * sprite.scale.x) / d
        this.ctx.globalAlpha = sprite.material.opacity
        this.ctx.drawImage(
          sprite.material.map!.image as HTMLCanvasElement,
          x - size / 2,
          y - size / 2,
          size,
          size,
        )
      }
      this.ctx.restore()
    }
    this.ctx.fillStyle = '#c0fffc77'
    for (let i = 0; i < 160; i++)
      this.ctx.fillRect(
        (((i * 738.13 + i * i * 31.3 + t * 4 - eye.x * 20) % W) + W) % W,
        (((i * 155.72 + i * i * 83.2 - t * (i % 10 ? 2 : 19) + eye.y * 20) % H) + H) % H,
        1.2,
        1.2,
      )
  }
}
