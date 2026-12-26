import { bellfall } from './bell.ts'
import { stream } from './trench.ts'
import * as T from 'three'
import { sky, clock, eyeDir } from './ocean.ts'
import { world } from './world.ts'
import { life, particles, updateLife } from './life.ts'
export let soundings: ReturnType<typeof bellfall>
export const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(65, 1, 0.055, 130)
export function setup() {
  world(scene)
  life(scene)
  soundings = bellfall(scene)
  scene.add(sky())
  if (typeof document !== 'undefined') scene.add(particles())
  camera.position.set(0, -5.85, 12)
  camera.rotation.order = 'YXZ'
  camera.rotation.x = -0.11
}
export function update(t: number, s: number, dt: number, range: number, peaceful = false, showcase = false) {
  clock.value = t
  stream(scene, camera.position)
  camera.updateMatrixWorld()
  camera.getWorldDirection(eyeDir.value)
  for (const a of scene.children) {
    if (a.userData.chunk) {
      const m = a as T.Mesh,
        b = m.geometry.boundingSphere!
      if (a.userData.far) {
        const distance = b.center.distanceTo(camera.position) - Math.min(b.radius * 0.42, 4)
        const boundary =
          (range < 16 ? 2.4 : range < 20 ? 4.8 : range < 36 ? 9 : 14) +
          (m.geometry === a.userData.near ? 1 : 0)
        m.geometry = distance > boundary ? a.userData.far : a.userData.near
      }
      a.visible =
        b.distanceToPoint(camera.position) <
        ((a as any).material?.name === 'SAND' ? (range < 20 ? 32 : 56) : range)
    } else if (a.userData.site)
      a.visible = camera.position.distanceToSquared(a.position) < (peaceful && range < 20 ? 34 : 48) ** 2
  }
  updateLife(t, s, dt, camera.position, peaceful, showcase, range < 20)
}
