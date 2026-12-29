import assert from 'node:assert/strict'
import { Visitors } from '../src/visitors.ts'
import { setup } from '../src/scene.ts'
import { Companion } from '../src/companion.ts'
import { Gear } from '../src/equipment.ts'
import { Trail } from '../src/trails.ts'
import { Journey, FieldScene, steps } from '../src/journey.ts'
import { Little } from '../src/little.ts'
import { gardens, PearlCurrent } from '../src/current.ts'
import { Havens } from '../src/havens.ts'
import { friends } from '../src/biology.ts'
import { PerspectiveCamera } from 'three'
const storage = new Map()
Object.assign(globalThis, {
  localStorage: { getItem: (k) => storage.get(k), setItem: (k, v) => storage.set(k, v) },
  window: { setTimeout, addEventListener() {} },
  innerWidth: 390,
  innerHeight: 844,
})
setup()
const cam = new PerspectiveCamera(78, 390 / 844, 0.055, 130)
const heard = [],
  b = new Companion((l) => heard.push(l)),
  h = new Trail(),
  p = new Journey(),
  g = new Gear()
b.enterReef(() => {})
b.quiet = true
const blank = () => ({
  dataset: {},
  style: {},
  classList: { toggle() {}, add() {}, remove() {} },
  setAttribute() {},
  getAttribute() {},
  getBoundingClientRect() {
    return { left: 0, right: 0, top: 0, x: 0, y: 0, width: 20, height: 20 }
  },
})
const buttons = {},
  ui = Object.assign(Object.create(Little.prototype), {
    active: true,
    ocean: true,
    mode: 'play',
    muted: true,
    progress: p,
    trail: h,
    buddy: b,
    gear: g,
    book: {},
    current: new PearlCurrent(),
    sanctuaries: new Havens(),
    sanctuary: { update() {} },
    passport: { check() {} },
    field: new FieldScene(),
    sunTime: 0,
    mouth: 0,
    peekUntil: 0,
    offscreen: 0,
    idleTime: 0,
    weatherShift: 0,
    root: { ...blank(), classList: blank().classList, querySelector: blank, setPointerCapture() {} },
    get(k) {
      return (buttons[k] ??= blank())
    },
    spotLife() {},
    gardenControls() {},
    rescue() {},
    suggest() {},
    render() {
      b.stop()
    },
    say(l) {
      heard.push(l)
    },
    respond(l) {
      heard.push(l)
    },
    stop() {},
    burst() {},
    trailButtons: Array.from({ length: 4 }, blank),
    pointer: -1,
  })
ui.input()
const press = (...ids) => ids.forEach((id) => ui.press(id))
const tick = (dt = 0.1) => {
  b.move(cam, dt)
  cam.updateMatrixWorld()
  ui.follow(cam, dt)
}
const wait = () => {
  for (let i = 0; i < 550 && b.following; i++) tick()
}
const tap = (x, y) => {
  const e = {
    clientX: (1 + x) * 195,
    clientY: (1 - y) * 422,
    pointerId: 1,
    target: {
      closest() {
        return null
      },
    },
  }
  ui.root.onpointerdown(e)
  ui.root.onpointerup(e)
}
b.reset()

globalThis.document = { createElement: blank }
ui.root.append = () => {}

// A tap on an actual striped neighbour should count even outside the trail hit button.
ui.startChapter('clown')
wait()
assert(h.ready)
const fish = b.reef.spots.filter((a) => a.id === 'clown')
for (const a of fish) {
  a.point.set(0, -6.3, 7)
  const v = a.point.clone().project(cam)
  assert(ui.stripedFishAt(v.x, v.y))
}
assert(!ui.stripedFishAt(0.93, 0.9))
const real = fish[0].point.clone().project(cam)
tap(real.x, real.y)
assert(h.won)
ui.finishRoute()
b.reset()
p.checkpoints = {}
p.earn('manta')
for (const animal of friends) {
  b.reset()
  ui.finishRoute()
  g.goal = undefined
  g.tool = undefined
  tick()
  press('deck', 'gearTab', 'gallery', 'photo-' + animal)
  const started = b.following
  b.keys.add('KeyA')
  tick()
  b.keys.clear()
  press('follow')
  wait()
  const point = gardens[0].point.clone().project(cam),
    expected = ui.current.pick(cam, point.x, point.y)?.id
  tap(point.x, point.y)
  const actual = h.id,
    stuck = g.goal
  press('deck', 'gearTab', 'camera')
  tick()
  assert(started)
  assert.equal(stuck, undefined)
  assert.equal(expected, 'clown')
  assert.equal(actual, expected, animal)
}
ui.finishRoute()
p.checkpoints = {}
p.earn('manta')
for (const animal of friends) {
  b.reset()
  ui.finishRoute()
  g.goal = undefined
  g.tool = undefined
  tick()
  press('deck', 'gearTab', 'gallery', 'photo-' + animal)
  wait()
  assert(!b.following)
  assert.equal(g.goal, animal)
  b.keys.add('KeyD')
  tick()
  b.keys.clear()
  assert.equal(g.goal, undefined)
}
ui.finishRoute()
b.reset()
g.tool = undefined
p.checkpoints = {}

for (const [width, height, dx, dy] of [
  [390, 844, 0, -69],
  [320, 568, 0, -72],
  [430, 932, 0, -72],
  [844, 390, 0, -72],
]) {
  globalThis.innerWidth = width
  globalThis.innerHeight = height
  cam.aspect = width / height
  cam.fov = cam.aspect < 0.92 ? 78 : 65
  cam.updateProjectionMatrix()
  ui.finishRoute()
  b.reset()
  p.checkpoints = {}
  ui.startChapter('manta')
  wait()
  press('trail' + h.answer)
  for (let i = 0; i < 26; i++) tick()
  wait()
  const e = {
    clientX: width / 2,
    clientY: height * 0.32,
    pointerId: 1,
    target: {
      closest() {
        return null
      },
    },
  }
  ui.root.onpointerdown(e)
  e.clientY += dy
  e.clientX += dx
  ui.root.onpointermove(e)
  ui.root.onpointerup(e)
  tick()
  press('pip')
  wait()
  tick()
  const s = h.slots(cam).find((s) => s.i === h.answer)
  assert(s)
  const x = (s.x * width) / 100,
    y = (s.y * height) / 100,
    radius = Math.max(27, Math.min(64, (Math.min(27, s.size) * Math.min(width, height)) / 200))
  assert(Math.hypot(x - 42, y - (height - 157)) > radius + 12)
}
ui.finishRoute()
b.reset()
innerWidth = 390
innerHeight = 844
cam.aspect = 390 / 844
cam.fov = 78
cam.updateProjectionMatrix()
ui.startChapter('clown')
wait()
b.yaw += 1
for (let i = 0; i < 55; i++) tick()
assert(h.ready, 'Pip should recover a lost target without another tap')
for (let j = 0; j < 100; j++) tick()
assert(ui.demonstrated && !h.won)
ui.finishRoute()
for (const id of steps.filter((id) => id !== 'garden')) {
  ui.encounter(id)
  const correct = ui.field.correct
  if (id === 'dolphin') press('answer0')
  press('deck', 'gearTab', 'gallery', 'back', 'back')
  assert(ui.onMission)
  assert.equal(ui.field.chapter, id)
  assert.equal(ui.field.correct, correct)
  if (id === 'dolphin') assert(!ui.field.calling)
  if (id === 'octopus') {
    assert(ui.field.done)
    ui.missionFrame(cam, 2)
    assert(ui.field.blush > 0.9)
    tap(0, 0)
    ui.missionFrame(cam, 2)
    assert(ui.field.blush < 0.1)
  }
  press('back')
}
b.reset()
p.checkpoints = {}
ui.goSwim()
const cnt = () => b.guardian.slots(cam, b.time).length
ui.care = Array.from({ length: 9 }, blank)
for (const id of steps.slice(0, 4)) p.earn(id)
tick()
press('journey')
wait()
for (let i = 0; i < 9; i++) tick()
assert.equal(cnt(), 3)
press('care0', 'care1', 'care2')
for (let i = 0; i < 14; i++) tick()
assert.equal(b.guardian.stage, 1)
heard.length = 0
press('pause', 'play')
for (let i = 0; i < 100; i++) tick()
assert(heard.includes('questNet'))
heard.length = 0
press('map', 'back')
for (let i = 0; i < 20; i++) tick()
assert(heard.includes('questNet'))
const e = {
  clientX: 193,
  clientY: 273,
  pointerId: 1,
  target: {
    closest() {
      return null
    },
  },
}
ui.root.onpointerdown(e)
e.clientX += 35
ui.root.onpointermove(e)
ui.root.onpointerup(e)
tick()
assert.equal(cnt(), 3)
press('pip')
assert(b.guardian.active && !b.following)
press('follow')
assert(b.guardian.active && !b.following)
b.keys.add('KeyW')
tick()
assert(!b.guardian.active)

const visitor = new Visitors()
const random = Math.random
try {
  for (const [roll, kind] of [
    [0.01, 'dolphin'],
    [0.33, 'jelly'],
    [0.97, 'turtle'],
  ]) {
    Math.random = () => roll
    for (let k = 0; k < 65; k++) visitor.frame(b.sea, cam, 0.1, true, false, false)
    const target = visitor.targets[0]
    assert.equal(target.id, kind)
    const q = target.point.clone().project(cam)
    assert(Math.abs(q.x) < 1 && Math.abs(q.y) < 1)
    assert.equal(visitor.greet(cam, q.x, q.y), kind)
    assert.equal(visitor.greet(cam, q.x, q.y), undefined)
    visitor.frame(b.sea, cam, 0.1, false, false, false)
    assert(!target.body.visible && !visitor.targets.length)
  }
} finally {
  Math.random = random
}
console.log(
  'Pip • striped neighbours, 10 interrupted and 10 completed photo trips, 4 feeding layouts, clues, 5 menu returns, camouflage, cove rescue and passing animals passed',
)
