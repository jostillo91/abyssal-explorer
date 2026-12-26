import { Vector3, type PerspectiveCamera } from 'three'
import { targets, visible } from './life.ts'
import type { Companion } from './companion.ts'
import { art, glyph, portArt } from './pipArt.ts'
import { cottage } from './reefHome.ts'
import { coastPicture } from './coastPicture.ts'

const photoKey = 'abyssal.pip.camera.v1'
export const gearIcons = {
  suit: glyph('M8 3L3 6V13L7 11V21H17V11L21 13V6L16 3Q12 11 8 3Z'),
  camera: glyph('M3 7H7L9 4H15L17 7H21V20H3ZM16 13A4 4 0 1 1 8 13A4 4 0 1 1 16 13'),
  sonar: glyph('M5 5A10 10 0 1 0 19 5M8 8A6 6 0 1 0 16 8M12 12L16 2M13 12A1 1 0 1 1 11 12A1 1 0 1 1 13 12'),
  sub: portArt(13),
  garden: cottage,
  whale: coastPicture('whale'),
  gallery: glyph('M6 3H21V17H6ZM3 7V21H17M7 15L12 9L15 12L17 10L21 14'),
  daytime: glyph(
    'M12 1V4M12 20V23M1 12H4M20 12H23M4 4L6 6M18 18L20 20M4 20L6 18M18 6L20 4M17 12A5 5 0 1 1 7 12A5 5 0 1 1 17 12',
  ),
  night: glyph('M18 17A9 9 0 0 1 8 3A10 10 0 1 0 21 16ZM17 4V10M14 7H20'),
  trail: art('shell0'),
}
export type Tool = 'camera' | 'sub' | 'sonar'
export class Gear {
  tool?: Tool
  pending = false
  photos: string[] = []
  ping = -20
  private last = -10
  private projected = new Vector3()
  constructor() {
    try {
      const saved = JSON.parse(localStorage.getItem(photoKey) || '[]')
      if (Array.isArray(saved))
        this.photos = saved
          .filter((s) => typeof s === 'string' && /^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(s))
          .slice(0, 6)
    } catch {}
  }
  // Read in the render callback while the WebGL drawing buffer is still valid.
  capture(source: HTMLCanvasElement) {
    this.pending = false
    const card = document.createElement('canvas'),
      scale = Math.min(1, 640 / Math.max(source.width, source.height))
    card.width = Math.round(source.width * scale)
    card.height = Math.round(source.height * scale)
    card.getContext('2d')!.drawImage(source, 0, 0, card.width, card.height)
    const img = card.toDataURL('image/jpeg', 0.8)
    if (!img.startsWith('data:image/jpeg;base64,')) return
    this.photos = [img, ...this.photos].slice(0, 6)
    try {
      localStorage.setItem(photoKey, JSON.stringify(this.photos))
    } catch {}
    return img
  }
  scan(cam: PerspectiveCamera, b: Companion, root: HTMLElement) {
    if (b.time - this.ping > 5 || b.time < this.ping) {
      root.replaceChildren()
      return
    }
    if (b.time >= this.last && b.time - this.last < 0.11) return
    this.last = b.time
    const points = []
    for (const a of [...(b.coast?.spots ?? []), ...(b.reef?.spots ?? []), ...targets]) {
      if (a.body && !a.body.visible) continue
      const p = this.projected.copy(a.point).project(cam)
      if (
        ![
          'whale',
          'otter',
          'octopus',
          'turtle',
          'clown',
          'dolphin',
          'jelly',
          'manta',
          'egg',
          'star',
          'pearl',
        ].includes(a.id) ||
        p.z <= 0 ||
        p.z >= 1 ||
        Math.abs(p.x) > 0.93 ||
        Math.abs(p.y) > 0.88 ||
        cam.position.distanceToSquared(a.point) > 22 ** 2 ||
        !visible(cam.position, a.point)
      )
        continue
      points.push('<i style="left:' + 50 * (1 + p.x) + '%;top:' + 50 * (1 - p.y) + '%"></i>')
      if (points.length >= 9) break
    }
    root.innerHTML = points.join('')
  }
}
