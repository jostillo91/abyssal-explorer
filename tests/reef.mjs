import { setup } from '../src/scene.ts'
import { resolve } from '../src/world.ts'
import { Companion } from '../src/companion.ts'
import { stops, Hearts, recordKey } from '../src/reef.ts'
import { targets } from '../src/life.ts'
import { bloom } from '../src/ocean.ts'
import assert from 'node:assert/strict'
import * as T from 'three'
setup()
let b = new Companion(() => {})
const cam = new T.PerspectiveCamera(78, 0.46, 0.055, 130)
let reached = false,
  num = 0
let local = '["egg","unknown","egg"]'
Object.defineProperty(globalThis, 'localStorage', {
  value: {
    getItem: (key) => (key === recordKey ? local : null),
    setItem: (key, value) => {
      assert.equal(key, recordKey)
      local = value
    },
  },
})
assert.equal(new Hearts().saved.size, 1)
local = 'bad data'
assert.equal(new Hearts().saved.size, 0)
const existing = targets.length
b.enterReef(() => {
  reached = true
})
for (const id of stops) {
  if (id === 'turtle') continue // Its moving path is exercised by tests/companion.mjs.
  for (let [x, y, z] of [
    [0, -5.85, 12],
    [-17, -9, -10],
    [19, -10, 21],
    [-17, -8, 21],
    [19, -6, -10],
    [-4, -1, 1],
    [0, -8, -4],
    [-8, -9, 3],
    [9, -8, 10],
    [1, -1, 6.5],
    [1, -7, 6],
  ]) {
    for (const dt of [0.04, 0.12, 0.32, 0.48]) {
      b.reset()
      b.position.set(x, y, z)
      b.yaw = x === 0 ? 0 : Math.PI
      resolve(b.position, 0.52)
      let destination = b.reef.target(id)
      let step = () => {
        b.move(cam, dt)
        cam.updateMatrixWorld()
        b.tick(cam, dt, 0)
      }
      step()
      reached = false
      b.guideSwim(destination)
      for (let j = 0; j < 26 / dt && b.following; j++) step()
      num++

      assert(reached, 'Guide failed ' + [id, x, y, z, dt])
      for (let j = 0; j < 0.5 / dt; j++) step()
      const p = destination.point.clone().project(cam)
      assert(Math.abs(p.x) < 0.97 && Math.abs(p.y) < 0.92 && p.z <= 1, 'Out of view ' + [id, x, y, z, dt])
    }
  }
}
const reef = b.reef
assert.equal(targets.length, existing)
assert.equal(reef.hearts.saved.size, 5)
assert(!reef.hearts.add('egg'))
b.reset()
b.move(cam, 0.02)
cam.updateMatrixWorld()
const turtle = reef.target('turtle')
turtle.point.set(0, -5.85, 9)
reef.touch(turtle, 0, true)
const before = turtle.point.distanceTo(cam.position)
for (let i = 0; i < 20; i++) reef.update(cam, i * 0.05, 0.05, false)
assert(turtle.point.distanceTo(cam.position) < before)
assert.equal(new Hearts().saved.size, 6)
assert.equal(reef.effects.get('parade'), 0)
for (const id of ['egg', 'star', 'pearl']) {
  reef.touch(reef.target(id), 1, true)
}
reef.update(cam, 3, 0.05, false)
assert(reef.shell.lid.rotation.x < -0.9)
assert(reef.nest.baby.visible)
assert(reef.nest.baby.position.y > 0.5)
assert(reef.star.position.y > reef.starBase.y + 0.5)
reef.update(cam, 15, 0.1, true)
assert(!reef.nest.baby.visible)
assert(reef.shell.lid.rotation.x > -0.15)
assert.equal(reef.star.position.y, reef.starBase.y)
let lit = false
for (let x = -0.95; x < 0.95 && !lit; x += 0.045) {
  const ray = new T.Vector3(x, -0.35, 0.5).unproject(cam).sub(cam.position).normalize()
  lit = reef.coral(cam.position, ray, 16, true)
}
assert(lit && bloom.value.w > 0)
b.reset()
assert.equal(bloom.value.w, 0)
assert.equal(reef.hearts.saved.size, 6)
localStorage.setItem = () => {
  throw Error('unavailable')
}
local = '[]'
const session = new Hearts()
assert(session.add('egg') && session.saved.has('egg'))
console.log(
  'Living reef •',
  num,
  'guided swims, visiting turtle, coral, shell, star, hatchling and saved hearts passed',
)
