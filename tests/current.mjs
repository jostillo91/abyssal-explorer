import assert from 'node:assert/strict'
import { PerspectiveCamera } from 'three'
import { setup } from '../src/scene.ts'
import { gardens, PearlCurrent } from '../src/current.ts'
import { Journey, journeyKey, steps } from '../src/journey.ts'
import { Companion } from '../src/companion.ts'
import { Little } from '../src/little.ts'
import { visible } from '../src/life.ts'
const store = new Map()
globalThis.localStorage = { getItem: (k) => store.get(k), setItem: (k, v) => store.set(k, v) }
for (let i = 0; i <= 6; i++) {
  store.set(journeyKey, JSON.stringify({ completed: i, color: 2, planted: 555 }))
  const p = new Journey()
  assert.equal(p.completed, i)
  assert.deepEqual(
    steps.filter((id) => p.has(id)),
    steps.slice(0, i),
  )
  p.save()
  assert.equal(new Journey().planted, 555)
  assert.equal(new Journey().color, 2)
}
store.clear()
function permutations(list) {
  if (!list.length) return [[]]
  return list.flatMap((id) => permutations(list.filter((k) => k !== id)).map((t) => [id, ...t]))
}
for (const seq of permutations(steps)) {
  store.clear()
  let p = new Journey()
  for (const id of seq) {
    assert(p.earn(id))
    assert(!p.earn(id))
    p = new Journey()
    const keys = Little.prototype.deckKeys.call({ progress: p })
    for (const [animal, key] of Object.entries({
      clown: 'suit',
      manta: 'gallery',
      octopus: 'sonar',
      dolphin: 'sub',
    }))
      assert.equal(keys.includes(key), p.has(animal))
    assert(p.finished || !p.has(p.next))
  }
  assert(p.finished)
}
store.clear()
setup()
const cam = new PerspectiveCamera(78, 390 / 844, 0.055, 130)
const b = new Companion(() => {})
const tide = new PearlCurrent(),
  p = new Journey()
b.enterReef(() => {})
b.quiet = true
cam.position.copy(b.position)
cam.rotation.set(b.pitch, b.yaw, 0, 'YXZ')
cam.updateMatrixWorld()
for (const bed of gardens.slice(0, 2)) {
  const v = bed.point.clone().project(cam)
  console.log(bed.id, Math.round(195 * (1 + v.x)), Math.round(422 * (1 - v.y)))
  assert.equal(tide.pick(cam, v.x, v.y)?.id, bed.id)
}
let n = 0
for (const site of gardens) {
  for (const i of site.links) assert(visible(site.point, gardens[i].point))
  for (const dt of [0.05, 0.21, 0.44]) {
    for (const from of [null, ...gardens.filter((s) => s !== site)]) {
      b.reset()
      if (from) b.position.copy(from.point).addScalar(0.55)
      b.swimToPearl(site.point)
      for (let j = 0; j < 35 / dt && b.following; j++) {
        b.move(cam, dt)
        b.time += dt
      }
      const d = b.position.distanceTo(site.point)
      assert(
        !b.following && d < 4.95 && d > 1.75 && visible(b.position, site.point),
        [from?.id, site.id, dt, d, b.position.toArray()].join(' '),
      )
      cam.updateMatrixWorld()
      tide.frame(cam, p, 0.05, 0, false, false)
      assert(!tide.close)
      tide.frame(cam, p, 0.05, 1, false, true)
      assert.equal(tide.close, site.id)
      if (!p.has(site.id)) {
        assert(!p.awake(site.id))
        p.earn(site.id)
      }
      assert(p.awake(site.id))
      n++
    }
  }
}
assert(new Journey().blooming)
b.reset()
b.swimToPearl(gardens[0].point)
b.keys.add('KeyA')
b.move(cam, 0.05)
assert(!b.following)
tide.frame(cam, p, 0.1, 3, true, true)
assert.equal(tide.rays?.length, 3)
tide.root.traverse((o) => {
  if (o.isMesh) assert(o.geometry.attributes.position.array.every(Number.isFinite))
})
console.log(
  '720 adventure orders, v10 saves, all six pearls, steering override, manta migration and',
  n,
  'swims passed',
)
// After one tap on a distant pearl, the Follow Pip control should be enough
// to find all gardens without any backtracking, whichever side we choose.
for (const side of [0, 1]) {
  store.clear()
  const save = new Journey()
  b.reset()
  let destination = gardens[side]
  for (let i = 0; i < 6; i++) {
    assert(destination && !save.awake(destination.id))
    b.swimToPearl(destination.point)
    for (let j = 0; j < 370 && b.following; j++) {
      b.move(cam, 0.1)
      b.time += 0.1
    }
    cam.updateMatrixWorld()
    assert.equal(tide.frame(cam, save, 0.1, b.time, false, true), destination.id)
    assert.equal(tide.frame(cam, save, 0.1, b.time + 0.2, false, true), undefined)
    assert(!save.awake(destination.id))
    assert(save.earn(destination.id))
    tide.frame(cam, save, 0.1, b.time + 0.3, false, true)
    destination = tide.onward(save, b.yaw)
  }
  assert.equal(destination, undefined)
  assert(new Journey().blooming)
  assert.equal(tide.visitors.length, 3)
}
console.log('Both branches reach the full migration using Follow Pip')

// Each restored garden has its own resident. A tap invites it along,
// then steering cancels the trip without changing the completed garden.
for (const site of gardens) {
  store.clear()
  const save = new Journey()
  save.earn(site.id)
  const world = new PearlCurrent()
  b.reset()
  b.swimToPearl(site.point)
  for (let j = 0; j < 450 && b.following; j++) {
    b.move(cam, 0.1)
    b.time += 0.1
  }
  cam.updateMatrixWorld()
  const reloaded = new Journey()
  for (let j = 0; j < 36; j++) world.frame(cam, reloaded, 0.1, b.time + j * 0.1, false, true)
  const friend = world.guests.find((g) => g.id === (site.id === 'garden' ? 'turtle' : site.id))
  assert(friend && friend.body.visible, site.id)
  const projected = friend.point.clone().project(cam)
  assert(Math.abs(projected.x) < 0.85 && Math.abs(projected.y) < 0.85)
  const next = world.followFriend(cam, projected.x, projected.y)
  assert(next && !reloaded.has(next.id))
  b.swimToPearl(next.point)
  world.frame(cam, reloaded, 0.1, b.time + 4, false, false, b.pearlDestination)
  assert(world.escort)
  b.keys.add('KeyA')
  b.move(cam, 0.1)
  world.frame(cam, reloaded, 0.1, b.time + 5, false, false, b.pearlDestination)
  assert(!world.escort && !b.following)
  assert(new Journey().has(site.id))
  b.keys.clear()
  for (const chapter of steps) reloaded.earn(chapter)
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 36; j++) world.frame(cam, reloaded, 0.1, 10 + i * 4 + j * 0.1, false, true)
    const marker = friend.point.clone().project(cam)
    const trip = world.followFriend(cam, marker.x, marker.y)
    assert(trip?.tool && !reloaded.revealed.includes(trip.tool))
    reloaded.revealed.push(trip.tool)
  }
  world.frame(cam, reloaded, 0.1, 25, false, true)
  assert(!world.invitation)
}
console.log('Six returning garden friends, invitations, manual takeover and reload passed')
