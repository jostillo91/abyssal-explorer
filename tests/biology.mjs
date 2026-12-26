import { friends, lessons, LivingOcean, oceanKey } from '../src/biology.ts'
import { clips, lines } from '../src/reefVoice.ts'
import { PerspectiveCamera, Vector3 } from 'three'
import assert from 'node:assert/strict'
let stored = 'bad json'
let writes = 0
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: {
    getItem(key) {
      assert.equal(key, oceanKey)
      return stored
    },
    setItem(key, val) {
      assert.equal(key, oceanKey)
      writes++
      stored = val
    },
  },
})
assert.equal(new LivingOcean().saved.size, 0)
stored = '["invalid","turtle","turtle"]'
assert.equal(new LivingOcean().saved.size, 1)
stored = '[]'
const ocean = new LivingOcean()
const cam = new PerspectiveCamera(78, 0.46, 0.055, 130)
assert.equal(friends.length, 10)
for (const id of friends) {
  const [, line, duration] = lessons[id]
  const audio = Buffer.from(clips[line], 'base64')
  assert.ok(audio.length > 58000 && audio.length < duration * 10100)
  assert.ok(lines[line].length > 50)
  ocean.begin(id)
  ocean.frame(cam, 0.25, true, false)
  assert.equal(ocean.saved.has(id), false)
  const subject = ocean.root.children[0]
  ocean.begin(id)
  assert.equal(ocean.root.children.length, 1)
  assert.equal(ocean.root.children[0], subject)
  assert.ok(ocean.tap())
  assert.equal(ocean.tap(), false)
  let fresh = 0
  for (let i = 0; i < 60; i++) {
    if (ocean.frame(cam, 0.25, true, false)) fresh++
    cam.updateMatrixWorld()
    ocean.root.updateMatrixWorld()
    assert.ok(cam.position.y < 0)
    const center = ocean.root.position.clone().project(cam)
    assert.ok(Math.hypot(center.x, center.y) < 0.21)
    if (id === 'turtle' && i === 29) {
      const head = subject.children[0]
      const nose = new Vector3(0.768, 0.078, 0.032).applyMatrix4(head.matrixWorld)
      assert.ok(nose.y > 0)
      assert.ok(head.getWorldPosition(new Vector3()).y < 0)
    }
    if (i % 6 === 0)
      subject.traverse((o) => {
        if (o.isMesh) assert.ok(o.geometry.attributes.position.array.every(Number.isFinite))
      })
  }
  assert.equal(fresh, 1)
  assert.ok(ocean.saved.has(id))
  cam.aspect = 2.1
  cam.fov = 65
  cam.updateProjectionMatrix()
  ocean.begin(id)
  for (let i = 0; i < 12; i++) assert.equal(ocean.frame(cam, 1, true, true), false)
  cam.aspect = 0.46
  cam.fov = 78
  cam.updateProjectionMatrix()
}
assert.equal(writes, friends.length)
assert.deepEqual([...new LivingOcean().saved], friends)
delete globalThis.localStorage
const offline = new LivingOcean()
offline.begin('turtle')
assert.equal(offline.frame(cam, 9, true, false), false)
assert.equal(offline.saved.size, 0)
offline.tap()
assert.equal(offline.frame(cam, 0.1, true, false), true)
console.log(
  '10 living ocean encounters, narration, taps, surface crossing, replay, and local progress passed',
)

// The new encounters must respond to taps even before their automatic demonstration.
for (const id of ['octopus', 'otter', 'whale']) {
  ocean.begin(id)
  const subject = ocean.root.children[0]
  const read = () => {
    if (id === 'otter') return [subject.children[0].children[1].children[2].rotation.z]
    const mesh =
      id === 'octopus' ? subject.children[1].children[0].children[0] : subject.children[0].children[0]
    return mesh.geometry.attributes[id === 'octopus' ? 'color' : 'position'].array.slice()
  }
  ocean.frame(cam, 0.1, true, false)
  const before = read()
  assert(ocean.tap())
  for (let j = 0; j < 15; j++) ocean.frame(cam, 0.1, true, false)
  const after = read()
  assert(
    after.some((value, i) => Math.abs(value - before[i]) > 0.1),
    id,
  )
  if (id !== 'whale') {
    for (let j = 0; j < 35; j++) ocean.frame(cam, 0.1, true, false)
    assert.deepEqual(read(), before)
  }
}
