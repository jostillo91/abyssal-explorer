import { Trail } from '../src/trails.ts'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from 'three'
import { FieldScene, Journey, Sanctuary, steps, journeyKey } from '../src/journey.ts'
import { Little } from '../src/little.ts'
import { Companion } from '../src/companion.ts'
import { LivingOcean } from '../src/biology.ts'
import { ReefHome } from '../src/reefHome.ts'
import { Gear, collectionKey } from '../src/equipment.ts'
import { journeyClips, journeyLines } from '../src/journeyVoice.ts'
const store = new Map()
globalThis.localStorage = { getItem: (k) => store.get(k), setItem: (k, v) => store.set(k, v) }
for (const [key, encoded] of Object.entries(journeyClips)) {
  assert(journeyLines[key])
  const bytes = Buffer.from(encoded, 'base64')
  assert(bytes.length > 18000 && bytes.subarray(0, 3).toString() === 'ID3')
}
let seq = 0
globalThis.document = {
  createElement(type) {
    assert.equal(type, 'canvas')
    return {
      getContext() {
        return {
          drawImage(src, x, y, w, h) {
            assert.equal(w, 640)
            assert.equal(h, 360)
          },
        }
      },
      toDataURL() {
        return 'data:image/jpeg;base64,' + Buffer.from('snap' + seq++).toString('base64')
      },
    }
  },
}
const gear = new Gear()
for (let j = 0; j < 8; j++) gear.capture({ width: 1920, height: 1080 })
assert.equal(gear.photos.length, 6)
assert.deepEqual(new Gear().photos, gear.photos)
assert(gear.photos[0].endsWith(Buffer.from('snap7').toString('base64')))
gear.goal = gear.focus = 'turtle'
gear.capture({ width: 1920, height: 1080 })
const turtle = gear.photos[0]
assert.equal(gear.goal, undefined)
gear.focus = undefined
for (let i = 0; i < 7; i++) gear.capture({ width: 1920, height: 1080 })
assert.equal(new Gear().collection.turtle, turtle)
assert(!gear.photos.includes(turtle))
store.set(collectionKey, JSON.stringify({ whale: 'not an image', coral: turtle, other: turtle }))
assert.deepEqual(new Gear().collection, { coral: turtle })
delete globalThis.document
const field = new FieldScene()
const cam = new PerspectiveCamera(78, 0.46, 0.055, 130)
const p = new Journey()
assert.equal(p.next, 'clown')
for (const step of steps) {
  assert.equal(p.next, step)
  if (step !== 'garden')
    for (const [w, h] of [
      [320, 568],
      [390, 844],
      [844, 390],
      [768, 1024],
      [1363, 936],
    ]) {
      cam.aspect = w / h
      cam.fov = cam.aspect < 0.92 ? 78 : 65
      cam.updateProjectionMatrix()
      for (const seed of [0.05, 0.48, 0.96]) {
        field.begin(step, seed)
        field.frame(cam, 0.3, true, true)
        if (step === 'dolphin') assert.equal(field.choose(0, true), 'echo')
        const spots = field.frame(cam, 1.1, true, false)
        cam.updateMatrixWorld()
        field.root.updateMatrixWorld()
        for (const i of field.targets) {
          const spot = spots[i]
          const subject = step === 'manta' ? field.passage.ray : field.cast[i].root
          const pos = subject.getWorldPosition(new Vector3()).project(cam)
          assert(Math.abs(spot.x - 0.5 - pos.x * 0.5) < 0.001 && Math.abs(spot.y - 0.5 + pos.y * 0.5) < 0.001)
          assert(spot.x * w > 40 && spot.x * w < w - 40 && spot.y * h > 44 && spot.y * h < h - 44)
          assert(spot.size * Math.min(w, h) >= 48)
        }
        if (step === 'manta') {
          assert.deepEqual(field.targets, [0])
          assert.deepEqual(field.frame(cam, 0.65, true, false), spots, 'Manta tap target moved before launch')
          assert.equal(field.choose(1, true), undefined)
        } else
          assert.equal(
            field.choose(
              field.targets.find((i) => i !== field.correct),
              true,
            ),
            'try',
          )
        assert(!field.done)
        assert.equal(field.choose(field.correct, true), 'win')
        assert.equal(field.choose(field.correct, true), undefined)
        field.frame(cam, 2, true, false)
        if (step === 'manta') {
          field.glide(0.9, 0.5)
          field.frame(cam, 0.75, true, false)
          assert(field.passage.ray.position.x > 0.2)
          field.frame(cam, 7, true, false)
          assert(field.passage.jellies.every((g) => g.visible))
        }
        field.root.traverse((o) => {
          if (o.isMesh) assert(o.geometry.attributes.position.array.every(Number.isFinite))
        })
      }
    }
  assert(p.earn(step))
  assert(!p.earn(step))
  assert.equal(new Journey().completed, p.completed)
}
assert(p.finished)
const house = new ReefHome()
house.open({
  guardians: p.completed,
  seen: new Set(),
  favorites: new Set(),
  hearts: new Set(),
  deep: false,
  charted: false,
  garden: true,
})
assert.equal(house.chosen.souvenir, 'nursery')
house.frame(cam, 1, false)
p.paint()
assert.equal(new Journey().color, 1)
const restored = new Sanctuary()
restored.update(p, new Vector3(0, -5, 12), 10, 0.51)
assert.equal(restored.colonies.length, 6)
assert(restored.ray.visible)
restored.update(p, new Vector3(0, -5, 12), 11, 1)
assert(!restored.ray.visible)
store.set(journeyKey, 'not JSON')
assert.equal(new Journey().completed, 0)
const buddy = new Companion(() => {})
buddy.enterReef(() => {})
buddy.quiet = true
const life = new LivingOcean()
const ui = Object.assign(Object.create(Little.prototype), {
  muted: true,
  mode: 'play',
  active: true,
  ocean: true,
  progress: new Journey(),
  field,
  trail: new Trail(),
  buddy,
  oceanLife: life,
  gear: new Gear(),
  book: {},
  resumeOffset: 0,
  render() {},
  say() {},
  stop() {},
  respond() {},
  burst() {},
  get() {
    return { classList: { add() {} } }
  },
})
ui.sunTime = 60
assert(ui.rain > 0.9)
buddy.reduced = true
assert.equal(ui.rain, 0)
buddy.reduced = false
ui.sunTime = 145
assert(ui.day < 0.52)
ui.press('journey')
assert(ui.trail.active && buddy.following)
ui.finishRoute()
ui.encounter('clown')
assert(ui.onMission)
ui.press('answer' + field.correct)
assert.equal(ui.progress.completed, 1)
ui.press('continue')
assert.equal(ui.trail.id, 'manta')
ui.finishRoute()
ui.encounter('manta')
assert.equal(field.chapter, 'manta')
ui.press('pause')
ui.press('play')
assert(ui.onMission && !field.done)
ui.press('back')
ui.press('deck')
ui.press('sub')
assert(!ui.gear.tool)
ui.press('back')
ui.study('octopus')
life.frame(cam, 7.5, true, false)
life.turn(0.6, 0)
ui.press('pause')
ui.press('play')
assert.equal(life.age, 7.5)
assert.equal(life.heading, 0.6)
ui.press('back')
buddy.guardian.enter(0)
buddy.guardian.help(0, 1)
ui.press('map')
ui.press('back')
assert(buddy.guardian.active && !buddy.guardian.available(0, 2))
buddy.cancelRoute()
const whale = buddy.coast.spots.find((s) => s.id === 'whale')
const mesh = whale.body.children[0].children[0]
let hits = 0
buddy.onStudy = (id) => {
  if (id === 'whale') hits++
}
for (const aspect of [0.46, 2.16]) {
  cam.aspect = aspect
  cam.updateProjectionMatrix()
  for (let i = 0; i < 6; i++) {
    cam.position.copy(whale.view)
    buddy.coast.update(cam.position, i, true)
    cam.lookAt(whale.point)
    cam.updateMatrixWorld()
    mesh.updateWorldMatrix(true, false)
    const a = mesh.geometry.attributes.position
    for (let j = 0; j < a.count; j += 9) {
      if (a.getX(j) > -1.14) continue
      const v = new Vector3().fromBufferAttribute(a, j).applyMatrix4(mesh.matrixWorld).project(cam)
      if (Math.abs(v.x) > 1) continue
      const before = hits
      buddy.point(cam, v.x, v.y)
      assert.equal(hits, before + 1)
    }
  }
}
assert(hits > 300)
console.log(
  'Guardians • six missions, five layouts, cues, replay, tools, saves, pause, garden, day cycle and',
  hits,
  'fluke taps passed',
)
