import assert from 'node:assert/strict'
import { FrameBudget, paddlePower, pixelRatio, preferences, turn } from '../src/comfort.ts'
import { recording } from '../src/audio.ts'
import { Companion } from '../src/companion.ts'
import { shadows } from '../src/ocean.ts'
import { scene, camera, setup, update } from '../src/scene.ts'
import { resolve } from '../src/world.ts'
import { clips } from '../src/reefVoice.ts'

const budget = new FrameBudget()
budget.sample(1.8)
for (let i = 0; i < 60; i++) budget.sample(1 / 30)
assert.equal(budget.scale, 1)
for (let i = 0; i < 70; i++) budget.sample(0.07)
assert.equal(budget.scale, 0.42)
for (let i = 0; i < 1600; i++) budget.sample(1 / 60)
assert.equal(budget.scale, 1)
for (const [w, h] of [
  [320, 540],
  [390, 844],
  [915, 412],
  [768, 1024],
  [1280, 720],
  [3840, 2160],
]) {
  for (const q of [0, 1, 2]) {
    const ratio = pixelRatio(w, h, 3, q, 1)
    assert(ratio > 0 && ratio * ratio * w * h <= [660000, 1900000, 3400000][q] + 1)
    assert(ratio >= pixelRatio(w, h, 3, q, 0.42))
    assert.equal(ratio, pixelRatio(h, w, 3, q, 1))
  }
}
assert.equal(paddlePower(0.1), 0)
assert.equal(paddlePower(2), 1)
assert(turn(-55, 64) < 0 && turn(66, 64) === 1)
assert.equal(turn(7, 85), 0)
globalThis.localStorage = {
  getItem() {
    throw Error()
  },
}
assert.equal(preferences(true).gentle, true)
globalThis.localStorage = {
  getItem: () => JSON.stringify({ gentle: false, caption: true, simple: true, muted: 'false' }),
}
assert.deepEqual(preferences(true), { gentle: false, caption: true, simple: true, muted: false })

const native = globalThis.fetch
let calls = 0
globalThis.fetch = async () => {
  calls++
  if (calls === 1) return new Response('', { status: 404 })
  return new Response(Buffer.from(clips.story1, 'base64'))
}
const url = 'https://example.invalid/story.mp3'
await assert.rejects(recording(url))
const [a, b] = await Promise.all([recording(url), recording(url)])
assert.equal(a, b)
assert.deepEqual(a, await recording(clips.story1))
assert.equal(calls, 2)
globalThis.fetch = native
setup()
update(1, 1, 0.016, 28, true)
assert(shadows[0].w > 0 && shadows[1].z > 0)
update(1, 1, 0.016, 28, true, true)
assert(shadows.every((v) => !v.w))
assert(!scene.children.some((o) => o.userData.species && o.visible))
update(1, 1, 0.016, 28, true)
assert(shadows[0].w > 0)
const bdy = new Companion(() => {})
const swim = (hz, calm) => {
  bdy.reset()
  bdy.reduced = calm
  bdy.cruising = true
  for (let i = 0; i < hz; i++) bdy.move(camera, 1 / hz)
  const forward = 12 - bdy.position.z
  bdy.cruising = false
  for (let i = 0; i < hz; i++) bdy.move(camera, 1 / hz)
  assert(bdy.velocity.length() < 0.01)
  assert(12 - bdy.position.z - forward < 0.45)
  return forward
}
const normal = swim(60, false)
assert(normal > 2 && swim(60, true) < normal * 0.7)
assert(Math.abs(normal - swim(15, false)) < 0.05)
bdy.steer.set(1, -1)
bdy.cruising = true
for (let i = 0; i < 240; i++) {
  bdy.move(camera, 1 / 30)
  assert(bdy.position.y <= -1)
  assert(bdy.position.clone().distanceTo(resolvePoint(bdy.position)) < 0.08)
}
function resolvePoint(p) {
  const q = p.clone()
  resolve(q, 0.52)
  return q
}
bdy.stop()
assert(!bdy.steer.lengthSq() && !bdy.cruising)
console.log(
  'Polish • frame budget, thumb steering, braking, collision, preferences, audio retry, offline voices and shadows passed',
)

// Exercise the actual gesture handlers without a renderer or a real-time sleep.
const { Little } = await import('../src/little.ts')
let fire
globalThis.innerWidth = 375
globalThis.innerHeight = 700
globalThis.window = {
  addEventListener() {},
  setTimeout(fn, delay) {
    assert.equal(delay, 460)
    fire = fn
  },
}
const events = {
  classList: { add() {}, remove() {} },
  querySelector: () => ({ style: {} }),
  setPointerCapture() {},
}
const game = Object.assign(Object.create(Little.prototype), {
  root: events,
  buddy: bdy,
  mode: 'play',
  active: true,
  ocean: true,
  pointer: -1,
  camera,
  burst() {},
})
let taps = 0
bdy.point = () => {
  taps++
}
game.input()
const point = (x = 150, y = 350, pointerId = 5) => ({
  clientX: x,
  clientY: y,
  pointerId,
  target: { closest: () => null },
})
events.onpointerdown(point())
for (let i = 0; i < 45; i++) events.onpointermove(point(i % 2 ? 147 : 154))
fire()
assert(bdy.cruising)
events.onpointermove(point(250, 240))
assert(bdy.steer.x === 1 && bdy.steer.y === -1)
events.onpointercancel(point(120, 10, 7))
assert(bdy.cruising)
events.onpointerup(point())
assert(!bdy.cruising && bdy.steer.length() === 0 && !taps)
events.onpointerdown(point())
events.onpointerup(point())
assert.equal(taps, 1)
events.onpointerdown(point())
events.onpointermove(point(215, 305))
fire()
assert(!bdy.cruising)
events.onpointerup(point())
assert.equal(taps, 1)
events.onpointerdown(point())
fire()
events.onlostpointercapture(point())
assert(!bdy.cruising)
bdy.guardian = { active: true }
events.onpointerdown(point())
fire()
assert(!bdy.cruising)
events.onpointercancel(point())
console.log(
  'Touch • held steering, drift, release, second finger, tap, drag, lost capture and rescue protection passed',
)
