import { clips, lines } from '../src/voices.ts'
import assert from 'node:assert/strict'

for (const name of Object.keys(lines)) {
  const data = Buffer.from(clips[name], 'base64')
  assert.equal(data.subarray(0, 3).toString(), 'ID3')
  assert(data.length > 3000, name)
}
console.log('Pip •', Object.keys(lines).length, 'recorded takes passed')
import { nextBreath } from '../src/audio.ts'
const sentence = new Float32Array(24000).fill(0.2)
assert.equal(nextBreath(sentence, 24000, 0), undefined)
sentence.fill(0, 1000, 2700)
assert.equal(nextBreath(sentence, 24000, 0), undefined)
sentence.fill(0, 9000, 15500)
const cut = nextBreath(sentence, 24000, 0)
assert(cut > 9000 && cut < 15500)
assert.equal(nextBreath(sentence, 24000, 16000), undefined)

// The WebGL fallback now runs the same 3D dive, including turtle visits.
import { Companion } from '../src/companion.ts'
import { Software } from '../src/software.ts'
import { PerspectiveCamera, Scene } from 'three'
import { targets } from '../src/life.ts'
import { animal } from '../src/animals.ts'
import { dress } from '../src/ocean.ts'
const scene = new Scene()
const camera = new PerspectiveCamera(78, 0.54, 0.055, 130)
const ctx = {
  createImageData(w, h) {
    return { data: new Uint8ClampedArray(w * h * 4) }
  },
  putImageData() {},
  fillRect() {},
}
const renderer = new Software({ getContext: () => ctx })
renderer.resize(180, 330, 0)
const cues = []
const buddy = new Companion((cue) => cues.push(cue))
scene.add(buddy.sea)
const turtle = animal('turtle')
dress(turtle, true)
turtle.position.set(0, -6, 9)
scene.add(turtle)
targets.push({ id: 'turtle', point: turtle.position, body: turtle, r: 1 })
buddy.enterReef(() => {})
buddy.reset()
buddy.guideSwim()
function step() {
  buddy.move(camera, 0.06)
  camera.updateMatrixWorld()
  buddy.tick(camera, 0.06, 0)
}
for (let i = 0; i < 50; i++) step()
assert(buddy.found && !buddy.following)
assert(buddy.reef.hearts.saved.has('turtle'))
assert(cues.includes('foundTurtle'))
assert.equal(buddy.pip.root.parent, buddy.sea)
renderer.render(scene, camera)
assert(renderer.depth.some((v) => v > 0))
buddy.keys.add('KeyD')
for (let i = 0; i < 12; i++) step()
assert(buddy.position.x > 0.5)
console.log('Pip • software 3D, turtle heart, greeting and continued free swim passed')
