import assert from 'node:assert/strict'
import { PerspectiveCamera } from 'three'
import { LivingOcean, favoritesKey, friends, oceanKey } from '../src/biology.ts'
import { Gear } from '../src/equipment.ts'
import { Companion } from '../src/companion.ts'
import { setup } from '../src/scene.ts'
import { updateLife } from '../src/life.ts'
import { landings } from '../src/routes.ts'
const storage = new Map([
  [favoritesKey, '["jelly","jelly","shark"]'],
  [oceanKey, '["manta","horse"]'],
])
globalThis.localStorage = { getItem: (k) => storage.get(k), setItem: (k, v) => storage.set(k, v) }
const book = new LivingOcean()
assert.deepEqual(book.list(true), ['jelly'])
book.begin('turtle')
assert.equal(book.favorite(), true)
assert.deepEqual(new LivingOcean().list(true), ['turtle', 'jelly'])
assert.deepEqual([...new LivingOcean().saved], ['manta', 'horse'])
assert.equal(book.favorite(), false)
book.begin('jelly')
book.favorite()
assert.deepEqual(book.list(true), friends)
const cam = new PerspectiveCamera(78, 0.46, 0.055, 130)
for (const aspect of [0.45, 1, 2.25]) {
  cam.aspect = aspect
  cam.updateProjectionMatrix()
  for (const id of friends) {
    book.begin(id)
    book.frame(cam, 0, true, false)
    const heading = book.root.rotation.y
    book.spin(false)
    for (let j = 0; j < 52; j++) book.frame(cam, 0.1, true, false)
    assert(!book.spinning)
    assert(Math.abs(Math.sin((heading - book.root.rotation.y) * 0.5)) < 0.001)
    book.spin(true)
    book.frame(cam, 0.01, true, true)
    assert(Math.abs(Math.cos(heading - book.root.rotation.y)) < 0.01)
    if (id === 'horse') {
      const [pony, , kelp] = book.root.children[0].children
      book.turn(Math.PI / 2, 0)
      book.frame(cam, 0, true, true)
      assert(pony.scale.x > 0.99 && pony.position.z < -0.5)
      assert(Math.abs(Math.cos(kelp.rotation.y) + 1) < 0.001)
    }
    book.spin(false)
    for (let j = 0; j < 36; j++) {
      book.turn(0.34, j % 2 ? -2 : 2)
      assert(!book.spinning)
      book.frame(cam, 0.15, true, true)
      assert(cam.position.y < 0 && cam.position.distanceTo(book.root.position) > 2.5)
      cam.updateMatrixWorld()
      const center = book.root.position.clone().project(cam)
      assert(Math.hypot(center.x, center.y) < 0.001)
    }
    if (id === 'horse') {
      const shrimp = book.root.children[0].children.at(-1)
      assert(!shrimp.visible)
      book.tap()
      book.frame(cam, 0.7, true, false)
      assert(shrimp.visible && shrimp.scale.x > 0.9)
      book.frame(cam, 1, true, false)
      assert(!shrimp.visible)
    }
  }
}
setup()
const b = new Companion(() => {})
b.enterReef(() => {})
const gear = new Gear()
const marker = { style: {}, classList: { toggle() {} } }
const habitat = { horse: 'forest', dolphin: 'lagoon', jelly: 'cave', coral: 'rainbow' }
const misses = []
cam.aspect = 0.46
cam.updateProjectionMatrix()
for (const start of [
  [0, -5.85, 12],
  [-77, -698, -847],
  landings.ship.view.toArray(),
  landings.forest.view.toArray(),
]) {
  for (const id of friends) {
    b.reset()
    b.position.set(...start)
    let here, studied
    b.onStudy = (animal) => (studied = animal)
    b.onLand = (k) => (here = k)
    const dt = 0.1
    let t = 0
    updateLife(t, t, dt, b.position, true)
    b.fieldTrip(id)
    assert(b.following)
    while (b.following && t < 40) {
      t += dt
      updateLife(t, t, dt, b.position, true)
      b.move(cam, dt)
      cam.updateMatrixWorld()
      b.tick(cam, dt, 0)
    }
    gear.goal = id
    gear.pending = true
    let framed = false
    for (let j = 0; j < 50; j++) {
      gear.aim(cam, b, marker)
      if (gear.focus === id) {
        framed = true
        assert(!marker.hidden)
        break
      }
      t += dt
      updateLife(t, t, dt, b.position, true)
      b.move(cam, dt)
      cam.updateMatrixWorld()
      b.tick(cam, dt, 0)
    }
    assert(framed, 'Missing camera subject ' + id + ' from ' + start)
    const visitor = b.coast.spots.find((a) => a.id === id)
    if (visitor) {
      assert.equal(studied, id)
      const p = visitor.point.clone().project(cam)
      assert(Math.abs(p.x) < 0.2 && Math.abs(p.y) < 0.2)
      studied = undefined
      b.point(cam, p.x, p.y)
      assert.equal(studied, id)
    }
    if (b.following || here !== habitat[id]) misses.push([start, id, b.position.toArray(), here])
  }
}
assert.deepEqual(misses, [])
console.log('Field guide • favorites, 3D turns, feeding, waterline and 40 guided photo trips passed')
