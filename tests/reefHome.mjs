import assert from 'node:assert/strict'
import { PerspectiveCamera } from 'three'
import { ReefHome, homeKey, furniture, roomLayout } from '../src/reefHome.ts'
import { friends } from '../src/biology.ts'

let save = '{not-json'
globalThis.localStorage = {
  getItem(k) {
    assert.equal(k, homeKey)
    return save
  },
  setItem(k, v) {
    assert.equal(k, homeKey)
    save = v
  },
}
const fresh = {
  seen: new Set(),
  favorites: new Set(),
  hearts: new Set(),
  deep: false,
  charted: false,
  garden: false,
}
const complete = {
  seen: new Set(friends),
  favorites: new Set(['horse', 'clown']),
  hearts: new Set(['pearl', 'star']),
  deep: true,
  charted: true,
  garden: true,
}
const home = new ReefHome()
assert.equal(home.root.children.length, 0)
home.open(fresh)
assert.deepEqual(home.chosen, { lamp: 'lagoon', souvenir: 'blue', planter: 'kelp' })
assert(home.stars.every((s) => !s.visible))
home.swap('lamp')
home.swap('planter')
home.swap('souvenir')
home.next()
assert.deepEqual(home.chosen, { lamp: 'orchid', souvenir: 'rose', planter: 'pink' })
const reload = new ReefHome()
reload.open(complete)
assert.equal(reload.friend, 'dolphin')
assert.deepEqual(reload.chosen, home.chosen)
assert(reload.stars.every((s) => s.visible))
assert.equal(reload.visitors.length, friends.length)
const cycle = (k) => {
  const seen = new Set()
  for (let i = 0; i < 12; i++) {
    seen.add(reload.chosen[k])
    reload.swap(k)
  }
  return seen
}
assert.deepEqual(cycle('souvenir'), new Set(['pearl', 'star', 'deep', 'guardian', 'voyager', 'blue', 'rose']))
assert.deepEqual(cycle('planter'), new Set(['kelp', 'pink', 'gold', 'aqua']))
assert.equal(cycle('lamp').size, 4)
save = null
const r = new ReefHome()
r.open(complete)
assert.equal(r.friend, 'horse')
assert.equal(r.chosen.souvenir, 'guardian')
assert.equal(r.chosen.planter, 'aqua')
const visitors = new Set()
for (let i = 0; i < friends.length; i++) {
  visitors.add(r.friend)
  for (const [w, h] of [
    [320, 742],
    [375, 700],
    [390, 844],
    [768, 1024],
    [1024, 768],
    [844, 390],
    [720, 320],
    [1920, 1080],
  ]) {
    const cam = new PerspectiveCamera(w / h < 0.92 ? 78 : 65, w / h, 0.055, 130)
    const layout = r.frame(cam, 0.4, i % 2 === 0)
    cam.updateMatrixWorld()
    r.root.updateMatrixWorld()
    const { radius, y, gap, shelf, size } = roomLayout(w / h)
    assert.deepEqual(layout, { radius, y, gap, shelf, size })
    const width = Math.max(44, size * h)
    assert((gap * h) / 2 > width && gap * h + width < w)
    assert((1 + shelf) * h > width)
    assert((y - radius * 0.77 - shelf) * h > width + Math.max(52, 0.1 * Math.min(w, h)))
    for (const [j, obj] of r.objects.entries()) {
      const p = obj.position.clone().applyMatrix4(r.root.matrixWorld).project(cam)
      assert(Math.abs(p.x - ((j - 1) * gap * h) / w) < 1e-5 && Math.abs(p.y - shelf) < 1e-5)
    }
    assert(r.guest.children.length)
  }
  r.next()
}
assert.deepEqual(visitors, new Set(friends))
const count = r.store.size
for (let i = 0; i < 70; i++) r.next()
assert.equal(r.store.size, count)
save = JSON.stringify({ friend: 'bogus', lamp: 'broken', souvenir: 'guardian', planter: 'aqua' })
const invalid = new ReefHome()
invalid.open(fresh)
assert.deepEqual(invalid.chosen, { lamp: 'lagoon', souvenir: 'blue', planter: 'kelp' })
assert.equal(invalid.friend, 'turtle')
globalThis.localStorage = {
  getItem() {
    throw Error()
  },
  setItem() {
    throw Error()
  },
}
const offline = new ReefHome()
offline.open(fresh)
for (const k of furniture) offline.swap(k)
offline.next()
assert.deepEqual(offline.chosen, home.chosen)
const rewards = new ReefHome()
rewards.open(fresh)
assert(!rewards.hasGift(fresh))
const rescue = { ...fresh, garden: true }
assert(rewards.hasGift(rescue))
rewards.open(rescue)
assert.equal(rewards.chosen.souvenir, 'blue')
assert.equal(rewards.gift('souvenir'), 'guardian')
rewards.swap('souvenir')
assert.equal(rewards.chosen.souvenir, 'guardian')
assert.equal(rewards.gift('planter'), 'aqua')
rewards.swap('planter')
assert(!rewards.hasGift(rescue))
console.log(
  'Reef home • 10 visitors, 8 layouts, 15 decorations, unlocks, favorites, reload, invalid saves and restricted storage passed',
)
