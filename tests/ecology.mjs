import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from 'three'
import { setup } from '../src/scene.ts'
import { Companion } from '../src/companion.ts'
import { Sightings, behaviors, shellKey } from '../src/ecology.ts'
import { updateLife, targets } from '../src/life.ts'
import { landings } from '../src/routes.ts'
setup()
const stored = new Map([[shellKey, '["coral","dolphin","dolphin",0]']])
globalThis.localStorage = { getItem: (k) => stored.get(k), setItem: (k, v) => stored.set(k, v) }
assert.deepEqual([...new Sightings().saved], ['dolphin'])
stored.set(shellKey, 'oops')
const blank = new Sightings()
const cam = new PerspectiveCamera(78, 0.46, 0.055, 130)
cam.position.set(0, -6, 12)
cam.updateMatrixWorld()
const inView = new Vector3(0, -6, 9)
for (let j = 0; j < 20; j++) {
  assert(!blank.watch('manta', new Vector3(0, -6, 14), cam, 1))
  assert(!blank.watch('manta', inView, cam, 1))
  assert(!blank.watch('manta', undefined, cam, 1))
}
assert.equal(blank.saved.size, 0)
const b = new Companion(() => {})
b.enterReef(() => {})
b.quiet = true
const home = b.reef.nursery.root.position
const away = new Vector3(15, -7, 0)
b.reef.nursery.update(away, home, 0.5, 0.4)
assert(b.reef.nursery.shelter > 0.7)
b.reef.nursery.update(away, away, 6, 2)
assert(b.reef.nursery.shelter < 0.1)
b.reef.nursery.update(home, away, 7, 0.6)
assert(b.reef.nursery.shelter > 0.7)
const misses = []
for (const [aspect, dt, offset] of [
  [0.46, 0.09, 0],
  [2.1, 0.15, 8],
  [0.48, 0.22, 21],
  [0.535, 0.48, 32],
]) {
  cam.aspect = aspect
  cam.fov = aspect < 1 ? 78 : 65
  cam.updateProjectionMatrix()
  stored.delete(shellKey)
  const book = new Sightings()
  for (const id of behaviors) {
    b.reset()
    b.time = offset
    if (offset === 8) b.position.set(-77, -698, -847)
    if (offset === 21) b.position.copy(landings.ship.view)
    if (offset === 32) b.position.set(-1, -7.05, 8.2)
    let onTrip = false
    b.onLand = (place, watch) => {
      if (watch) {
        onTrip = true
        b.islands.celebrate(place, b.time)
      }
    }
    updateLife(b.time, b.time, dt, b.position, true)
    b.fieldTrip(id)
    let views = 0,
      awards = 0,
      after = 0
    for (let t = 0; t < 45 && after < 10; t += dt) {
      b.move(cam, dt)
      cam.updateMatrixWorld()
      updateLife(b.time, b.time, dt, b.position, true)
      b.tick(cam, dt, 0)
      if (b.following) continue
      after += dt
      const p = {
        horse: b.islands.feeding,
        dolphin: b.islands.pursuit,
        manta: b.reef.filtering,
        clown: b.reef.hiding,
        ...b.coast.active,
      }[id]
      if (p) views++
      if (book.watch(id, p, cam, dt)) awards++
    }
    if (id === 'horse' || id === 'dolphin') assert(onTrip)
    if (awards !== 1) misses.push({ aspect, id, views, awards, after, pos: b.position.toArray() })
  }
  if (!misses.length) assert.deepEqual([...new Sightings().saved], behaviors)
}
assert.deepEqual(misses, [])
assert(!targets.some((a) => a.id === 'anemone'))
b.reset()
b.reef.feeding.update(new Vector3(-77, -698, -847), 0)
assert.equal(b.reef.feeding.root.visible, false)
console.log(
  'Living ecosystems • 28 field trips, shelter response, camera checks, repeat visits and shell persistence passed',
)
