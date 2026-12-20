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
  b.point(c, 0.48, 0)
  step(38)
  targets.push(...all)
  assert(p.position.clone().project(c).x > 0.18)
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
  assert(c.position.z >= -10.1)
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
}
console.log(
  'Pip • greeting, animal tap, pursuit, sharp turns, reef limits and portrait/landscape framing passed',
)
