import assert from 'node:assert/strict'
import { Islands, stampKey } from '../src/islands.ts'
import { targets, updateLife } from '../src/life.ts'
import { setup } from '../src/scene.ts'
import { V } from '../src/ocean.ts'
import { resolve } from '../src/world.ts'
import { places, landings } from '../src/routes.ts'
import { Companion } from '../src/companion.ts'
import * as T from 'three'
setup()
const b = new Companion(() => {}),
  cam = new T.PerspectiveCamera(78, 0.46, 0.055, 130)
let reached,
  num = 0
let saved = '[]'
Object.defineProperty(globalThis, 'localStorage', {
  value: {
    getItem: (k) => (k === stampKey ? saved : null),
    setItem: (k, v) => {
      assert.equal(k, stampKey)
      saved = v
    },
  },
})
b.enterReef(() => {})
b.onLand = (id) => {
  reached = id
  b.islands.play(id, b.time, true)
}
const shark = targets.find((a) => a.id === 'shark')
updateLife(0, 0, 0.016, new V(0, -6, -20), true)
assert(!shark.body.visible)
updateLife(0, 0, 0.016, new V(0, -6, -20))
assert(shark.body.visible)
const cave = landings.cave.view
for (let t = 0; t < 20; t += 0.5) {
  updateLife(t, t, 0.016, cave, true)
  for (const a of targets) {
    if (a.id !== 'jelly' || a.point.distanceTo(cave) > 6) continue
    assert(Math.abs(a.point.z + 2) > 0.55)
    assert(a.body.scale.x <= 0.59)
  }
}
updateLife(1, 1, 0.016, cave)
for (const a of targets) if (a.id === 'jelly' && a.body.visible) assert.equal(a.body.scale.x, 1)

for (let [x, y, z] of [
  [0, -5.85, 12],
  ...Object.values(landings).map((a) => a.view.toArray()),
  [-40, -14, -2],
  [-48, -10, 26],
  [40, -15, -38],
  [0, -2, -36],
  [39, -4, 26],
]) {
  for (const id of places) {
    for (const dt of [0.06, 0.22, 0.48]) {
      b.reset()
      b.position.set(x, y, z)
      b.yaw = Math.PI
      resolve(b.position, 0.52)
      reached = ''
      b.sail(id)
      for (let j = 0; j < 37 / dt && b.following; j++) {
        b.move(cam, dt)
        b.time += dt
      }
      num++
      let d = b.position.distanceTo(landings[id].view)

      assert(reached === id && d < 1, 'Missed ' + [id, x, y, z, dt, d])
      cam.updateMatrixWorld()
      const focus = landings[id].point.clone().project(cam)
      assert(Math.abs(focus.x) < 0.8 && Math.abs(focus.y) < 0.8 && focus.z < 1)
    }
  }
}
assert.equal(new Islands().visited.size, 5)
for (const id of places) {
  const { view } = landings[id]
  for (let i = 0; i < 30; i++) b.islands.update(view, i * 0.25, () => {})
}
b.islands.root.updateMatrixWorld(true)
b.islands.root.traverse((o) => {
  assert(o.matrixWorld.elements.every(Number.isFinite))
  if (o.geometry) assert(o.geometry.attributes.position.array.every(Number.isFinite))
})
b.reset()
b.sail('ship')
b.stick.set(1, 0)
b.move(cam, 0.1)
assert(!b.following)
b.reset()
assert.equal(b.position.z, 12)
for (const [k, dx, dz] of [
  ['KeyD', 1, 0],
  ['KeyA', -1, 0],
  ['KeyW', 0, -1],
  ['KeyS', 0, 1],
]) {
  b.reset()
  b.position.set(dx * 2 + 10, -1.25, dz * 2)
  b.keys.add(k)
  b.pitch = 0
  for (let i = 0; i < 70; i++) b.move(cam, 0.38)
  assert(b.position.x >= -110 && b.position.x <= 110 && b.position.z >= -920 && b.position.z <= 39)
  const along = dx * b.position.x + dz * b.position.z
  assert(along > (dx ? 50 : dz > 0 ? 32 : 45), 'Blocked by old reef edge ' + k + ' ' + b.position.toArray())
}
console.log(
  'Pip map •',
  num,
  'routes, safe wildlife, saved stars, framing, boundaries, manual override and reset passed',
)
