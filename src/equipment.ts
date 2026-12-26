import { Vector3, type PerspectiveCamera } from 'three'
import { friends, isFriend, type AnimalID } from './biology.ts'
import { targets, visible, type Target } from './life.ts'
import type { Companion } from './companion.ts'
import { art, glyph, portArt } from './pipArt.ts'
import { cottage } from './reefHome.ts'
import { coastPicture } from './coastPicture.ts'

export const collectionKey = 'abyssal.pip.wildlife.v1'
const jpeg = (s: unknown): s is string =>
  typeof s === 'string' && s.length < 900000 && /^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(s)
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
  collection: Partial<Record<AnimalID, string>> = {}
  focus?: AnimalID
  goal?: AnimalID
  private last = -10
  private projected = new Vector3()
  constructor() {
    try {
      const photos = JSON.parse(localStorage.getItem(collectionKey) ?? '{}')
      for (const id of friends) if (jpeg(photos?.[id])) this.collection[id] = photos[id]
    } catch {}
    try {
      const saved = JSON.parse(localStorage.getItem(photoKey) || '[]')
      if (Array.isArray(saved)) this.photos = saved.filter(jpeg).slice(0, 6)
    } catch {}
  }
  // Read in the render callback while the WebGL drawing buffer is still valid.
  capture(source: HTMLCanvasElement) {
    this.pending = false
    try {
      return this.encode(source)
    } catch {
      return
    }
  }
  private encode(source: HTMLCanvasElement) {
    const card = document.createElement('canvas'),
      scale = Math.min(1, 640 / Math.max(source.width, source.height))
    card.width = Math.round(source.width * scale)
    card.height = Math.round(source.height * scale)
    card.getContext('2d')!.drawImage(source, 0, 0, card.width, card.height)
    const img = card.toDataURL('image/jpeg', 0.8)
    if (!jpeg(img)) return
    if (this.focus) {
      this.collection[this.focus] = img
      if (this.goal === this.focus) this.goal = undefined
      try {
        localStorage.setItem(collectionKey, JSON.stringify(this.collection))
      } catch {}
    }
    this.photos = [img, ...this.photos].slice(0, 6)
    try {
      localStorage.setItem(photoKey, JSON.stringify(this.photos))
    } catch {}
    return img
  }

  private candidates(b: Companion) {
    return [
      ...(b.coast?.spots ?? []),
      ...(b.reef?.spots ?? []),
      ...(b.islands?.wildlife ?? []),
      ...(b.visitors ?? []),
      ...targets,
    ]
  }
  private frame(a: Target, cam: PerspectiveCamera, limit: number) {
    if (a.body && (!a.body.visible || a.body.parent?.visible === false || a.body.scale.x < 0.08)) return
    if (cam.position.distanceToSquared(a.point) > limit * limit) return
    const p = this.projected.copy(a.point).project(cam)
    if (
      p.z <= 0 ||
      p.z >= 1 ||
      Math.abs(p.x) > 0.91 ||
      Math.abs(p.y) > 0.85 ||
      !visible(cam.position, a.point)
    )
      return
    return p
  }
  // Use the subject on the shutter frame. An earlier preview can be stale
  // if a fish turns or a thumb moves the camera between frames.
  aim(cam: PerspectiveCamera, b: Companion, mark: HTMLElement) {
    if (!this.pending && b.time >= this.last && b.time - this.last < 0.09) return
    this.last = b.time
    let best = Infinity
    this.focus = undefined
    for (const a of this.candidates(b)) {
      if (!isFriend(a.id)) continue
      const p = this.frame(a, cam, a.id === 'whale' ? 16 : a.id === 'manta' ? 13 : 10)
      if (!p) continue
      const score =
        p.x * p.x +
        p.y * p.y +
        0.001 * cam.position.distanceToSquared(a.point) -
        (a.id === this.goal ? 3 : this.collection[a.id] ? 0 : 0.16)
      if (score >= best) continue
      best = score
      this.focus = a.id
      mark.style.left = 50 + 50 * p.x + '%'
      mark.style.top = 50 - 50 * p.y + '%'
    }
    mark.hidden = !this.focus
    mark.classList.toggle('newSubject', !!this.focus && !this.collection[this.focus])
  }
  scan(cam: PerspectiveCamera, b: Companion, root: HTMLElement) {
    if (b.time - this.ping > 5 || b.time < this.ping) {
      if (root.childElementCount) root.replaceChildren()
      return
    }
    if (b.time >= this.last && b.time - this.last < 0.11) return
    this.last = b.time
    let count = 0
    for (const a of this.candidates(b)) {
      if (!isFriend(a.id) && !['egg', 'star', 'pearl'].includes(a.id)) continue
      const p = this.frame(a, cam, 22)
      if (!p) continue
      let ring = root.children[count] as HTMLElement
      if (!ring) {
        ring = document.createElement('i')
        root.append(ring)
      }
      ring.style.left = 50 + 50 * p.x + '%'
      ring.style.top = 50 - 50 * p.y + '%'
      if (++count >= 9) break
    }
    while (root.childElementCount > count) root.lastElementChild!.remove()
  }
}
