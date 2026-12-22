import assert from 'node:assert/strict'
import * as T from 'three'
import { Companion } from '../src/companion.ts'
import { segments, clips, lines } from '../src/reefVoice.ts'
import { targets } from '../src/life.ts'
import { resolve } from '../src/world.ts'
import { setup, scene } from '../src/scene.ts'

setup()
const voice = []
const b = new Companion((line) => voice.push(line))
scene.add(b.sea)
for (const [name, [start, end]] of Object.entries(segments)) {
  assert(lines[name] && clips[name] && end > start)
}
for (const aspect of [1.55, 0.46, 2.2]) {
  b.reset()
  const c = new T.PerspectiveCamera(aspect < 0.92 ? 78 : 65, aspect, 0.055, 130)
  const p = b.pip.root
  function step(n, dt = 1 / 60) {
    for (let i = 0; i < n; i++) {
      b.move(c, dt)
      c.updateMatrixWorld()
      b.tick(c, dt, 0)
      b.sea.updateMatrixWorld()
      assert(p.position.toArray().every(Number.isFinite))
      assert(Math.abs(p.quaternion.length() - 1) < 0.001)
      assert(c.position.y <= -1)
      assert(p.position.distanceTo(c.position) > 0.25)
    }
  }
  const inFrame = () => {
    const ndc = p.position.clone().project(c)
    assert(Math.abs(ndc.x) < 0.94 && Math.abs(ndc.y) < 0.94 && ndc.z < 1, JSON.stringify(ndc))
  }
  step(100)
  inFrame()
  b.call()
  step(44)
  inFrame()
  assert(voice.includes('hi'))
  b.yaw += Math.PI
  step(90)
  inFrame()
  b.yaw = 0
  b.keys.add('KeyW')
  step(45, 0.04)
  b.stop()
  step(100)
  inFrame()
  assert(c.position.z < 8)
  const all = targets.splice(0)
  const start = c.position.clone()
  b.point(c, 0.48, 0)
  step(38)
  targets.push(...all)
  assert(c.position.x > start.x + 0.08 && c.position.z < start.z - 0.6)
  inFrame()
  b.portrait.add(p)
  p.position.set(0, 330, 0)
  step(1)
  inFrame()
  step(140)
  inFrame()
  b.stick.y = -1
  step(100, 0.08)
  b.stop()
  step(60)
  inFrame()
  assert(c.position.z >= -920 && c.position.z <= 39)
  const test = c.position.clone()
  resolve(test, 0.52)
  assert(test.distanceTo(c.position) < 0.08)
  b.reset()
  step(1)
  const turtle = {
    id: 'turtle',
    r: 0.5,
    point: new T.Vector3(0, 0, -2).applyQuaternion(c.quaternion).add(c.position),
  }
  targets.push(turtle)
  b.point(c, 0, 0)
  targets.pop()
  assert.equal(voice.at(-1), 'turtleFact')
  assert(b.found)
  b.reset()
  step(180, 0.06)
  assert(b.offering && voice.at(-1) === 'letsSwim')
  b.guideSwim()
  assert(b.following && !b.offering)
  b.stick.y = -1
  step(1)
  assert(!b.following)
  b.reset()
  assert(!b.found && !b.following && b.velocity.length() === 0)
  assert.deepEqual(b.position.toArray(), [0, -5.85, 12])
}
console.log(
  'Pip • greeting, animal tap, pursuit, sharp turns, open water and portrait/landscape framing passed',
)

// Mirror the sheltered turtle’s swimming loop at different starting times.
const turtle = targets.find((a) => a.id === 'turtle')
const cam = new T.PerspectiveCamera(78, 0.46, 0.055, 130)
let total = 0
for (const [x, y, z] of [
  [0, -5.85, 12],
  [-17, -9, -10],
  [19, -10, 21],
  [-17, -8, 21],
  [19, -6, -10],
  [-4, -1, 1],
  [0, -8, -4],
  [-8, -9, 3],
  [9, -8, 10],
]) {
  for (let phase = 0; phase < 31; phase += 3) {
    b.reset()
    b.yaw = Math.PI
    b.position.set(x, y, z)
    resolve(b.position, 0.52)
    const dt = 0.06
    const swim = () => {
      const a = b.time + phase
      turtle.point.set(
        -4.45 + 3 * Math.sin(a * 0.206),
        -5.65 + 0.52 * Math.sin(a * 0.34),
        1.45 + 3 * Math.cos(a * 0.206),
      )
      resolve(turtle.point, 0.6)
      b.move(cam, dt)
      cam.updateMatrixWorld()
      b.tick(cam, dt, 0)
    }
    swim()
    b.guideSwim()
    assert.equal(voice.at(-1), 'findTurtle')
    for (let i = 0; i < 400 && b.following; i++) swim()
    total++
    assert(b.found && !b.following, 'Guide stalled at ' + [x, y, z, phase])
    assert.equal(voice.at(-1), 'foundTurtle')
    for (let j = 0; j < 8; j++) swim()
    const n = turtle.point.clone().project(cam)
    assert(n.z < 1 && Math.abs(n.x) < 0.7 && Math.abs(n.y) < 0.7)
  }
}
console.log('Pip •', total, 'guided swims including reef edges and moving turtle framing passed')
