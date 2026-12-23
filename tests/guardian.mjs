import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from 'three'
import { Companion } from '../src/companion.ts'
import { setup } from '../src/scene.ts'
import { Guardian, gardenKey, cove, lookout } from '../src/guardian.ts'
import { landings } from '../src/routes.ts'
setup()
let save = '88',
  writes = 0
globalThis.localStorage = {
  getItem: (key) => (key === gardenKey ? save : null),
  setItem: (key, v) => {
    assert.equal(key, gardenKey)
    save = v
    writes++
  },
}
const b = new Companion(() => {})
b.enterReef(() => {})
b.quiet = true
const cam = new PerspectiveCamera(78, 0.46, 0.055, 130)
const g = b.guardian
assert.equal(g.stage, 0)
const step = (dt) => {
  b.move(cam, dt)
  cam.updateMatrixWorld()
  b.tick(cam, dt, 0)
}
const errors = []
let routes = 0
for (const start of [
  new Vector3(0, -5.85, 12),
  ...Object.values(landings).map((p) => p.view),
  new Vector3(-77, -698, -847),
  cove,
]) {
  for (const dt of [0.06, 0.22, 0.48]) {
    b.reset()
    b.position.copy(start)
    b.visitGarden()
    for (let j = 0; j < 45 / dt && b.following; j++) step(dt)
    if (!g.active || b.position.distanceTo(lookout) > 0.21)
      errors.push([start.toArray(), dt, b.position.toArray()])
    routes++
  }
}
assert.deepEqual(errors, [])
b.keys.add('KeyW')
step(0.05)
assert(!g.active)
b.reset()
b.visitGarden()
for (let i = 0; i < 150 && b.following; i++) step(0.09)
assert(g.active)
const screens = [
  [320, 742],
  [375, 700],
  [430, 932],
  [768, 1024],
  [1024, 768],
  [844, 390],
  [720, 320],
  [1920, 1080],
]
for (let stage = 0; stage < 3; stage++) {
  for (let i = 0; i < 48; i++) step(0.08)
  for (const [w, h] of screens) {
    cam.aspect = w / h
    cam.fov = cam.aspect < 0.92 ? 78 : 65
    cam.updateProjectionMatrix()
    const slots = g.slots(cam, b.time)
    assert.equal(slots.length, 3, JSON.stringify({ stage, w, slots }))
    for (const a of slots) {
      const r = Math.max(22, a.d * Math.min(w, h) * 0.5)
      const msg = JSON.stringify({ stage, w, h, a, r })
      assert(a.x * w > r && a.x * w < w - r && a.y * h > r + 63 && a.y * h < h - r - 81, msg)
      for (const other of slots)
        if (other !== a) assert(Math.hypot(w * (a.x - other.x), h * (a.y - other.y)) >= r * 2 - 1, msg)
    }
  }
  for (const i of [1, 0, 2]) {
    const k = stage * 3 + i
    assert(!g.help(12, b.time))
    assert(!g.help(k + 3, b.time))
    assert(g.help(k, b.time))
    assert(!g.help(k, b.time))
    if (k === 0) {
      const reloaded = new Guardian()
      reloaded.enter(0)
      assert(!reloaded.available(0, 2) && !reloaded.available(1, 2) && reloaded.available(2, 2))
    }
  }
  assert.equal(g.stage, stage + 1)
  assert.equal(g.slots(cam, b.time).length, 0)
}
assert.equal(writes, 9)
assert.equal(save, '511')
for (let j = 0; j < 55; j++) step(0.1)
assert(g.finished && g.friends.every((f) => f.visible))
assert(g.waste.every((p) => !p.visible) && g.nets.every((n) => !n.visible))
assert(g.turtle.position.y > 0.72)
assert(g.replay(b.time))
assert(g.help(0, b.time + 1))
assert.equal(save, '511')
g.leave()
assert(g.finished && new Guardian().finished)
b.reset()
assert(g.finished && !g.active)
g.update(new Vector3(0, -144, -224), 0, false)
assert.equal(g.root.visible, false)
console.log(
  'Ocean Guardian •',
  routes,
  'guided visits, eight screen sizes, all rescue stages, saves, replay and exit passed',
)
