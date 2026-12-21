import assert from 'node:assert/strict'
import * as T from 'three'
import { School, schoolKey, bubblesAt } from '../src/shoal.ts'
import { landings, places } from '../src/routes.ts'

let data = '["invalid",{},3]'
Object.defineProperty(globalThis, 'localStorage', {
  value: {
    getItem(k) {
      assert.equal(k, schoolKey)
      return data
    },
    setItem(k, v) {
      assert.equal(k, schoolKey)
      data = v
    },
  },
})
const s = new School()
assert.equal(s.saved.size, 0)
const cam = new T.PerspectiveCamera(78, 375 / 700, 0.055, 130)
let time = 0
for (const id of places) {
  cam.position.copy(landings[id].view)
  cam.lookAt(landings[id].point)
  cam.updateMatrixWorld()
  s.begin(id, time)
  assert.equal(s.pop(1, time), undefined)
  time += 1.6
  const slots = s.update(cam, time, 0.06, false, false)
  assert.equal(s.prompt(time), 'popReplay')
  assert(!s.prompt(time + 0.1))
  for (const [i, q] of slots.entries()) {
    const p = s.pods[i].position.clone().project(cam)
    assert(Math.abs((1 + p.x) / 2 - q.x) < 1e-5 && Math.abs((1 - p.y) / 2 - q.y) < 1e-5)
    assert(p.z > 0 && p.z < 1)
  }
  time += 9
  assert.equal(s.prompt(time), 'popHint')
  assert.equal(s.pop(2, time).left, 2)
  assert.equal(s.pop(2, time), undefined)
  s.begin(id, time)
  assert.equal(s.remaining, 2)
  assert.equal(s.pop(0, time).left, 1)
  assert(!s.saved.has(id))
  assert.deepEqual(s.pop(1, time), { id, left: 0, fresh: true })
  assert.equal(s.remaining, 0)
  for (let j = 0; j < 70; j++) s.update(cam, (time += 0.08), 0.08, false, false)
  assert(!s.site)
  assert.equal(s.root.children.length, 5)
  const p = s.members.get(id).position.clone().project(cam)
  assert.equal(s.pick(cam, p.x, p.y), id)
  s.begin(id, time)
  time += 2
  s.update(cam, time, 0.4, true, false)
  for (const i of [1, 2, 0]) assert(!s.pop(i, time).fresh)
  s.reset()
}
assert.equal(new School().saved.size, 5)
s.begin('cave', time)
s.update(cam, time, 0.1, false, true)
assert.equal(s.remaining, 0)
s.begin('cave', time)
cam.position.z += 14
s.update(cam, time, 0.1, false, false)
assert.equal(s.remaining, 0)
data = 'bad'
localStorage.setItem = () => {
  throw Error('blocked')
}
const session = new School()
session.begin('forest', 0)
for (let i = 0; i < 3; i++) session.pop(i, 3)
assert(session.saved.has('forest'))
for (const [w, h] of [
  [320, 568],
  [375, 700],
  [390, 844],
  [768, 1024],
  [812, 375],
  [1024, 768],
  [844, 390],
  [1280, 720],
]) {
  for (const id of places)
    for (let t = 0; t < 30; t += 0.11) {
      const slots = bubblesAt(w / h, t, id, false)
      for (const [i, { x, y, d }] of slots.entries()) {
        const r = d * Math.min(w, h) * 0.5
        assert(r >= 30 && x * w - r >= 0 && x * w + r <= w && y * h - r > 64)
        for (const q of slots.slice(i + 1)) assert(Math.hypot((x - q.x) * w, (y - q.y) * h) > r * 2)
      }
    }
}
console.log(
  'Pip school • five rescues, 3D alignment, hints, rapid taps, replays, exits, saved fish and eight screen sizes passed',
)
