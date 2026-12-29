import assert from 'node:assert/strict'
import { setup, scene } from '../src/scene.ts'
import { landings } from '../src/routes.ts'
import { trails, Trail } from '../src/trails.ts'
import { visible } from '../src/life.ts'
import { Companion } from '../src/companion.ts'
import { gardens, overlook, PearlCurrent } from '../src/current.ts'
import { Journey } from '../src/journey.ts'
import { havens, Havens } from '../src/havens.ts'
import { Line3, PerspectiveCamera, Vector3 } from 'three'
const storage = new Map()
globalThis.localStorage = { getItem: (k) => storage.get(k), setItem: (k, v) => storage.set(k, v) }
setup()
// Rock collision tests do not see the swaying vegetation. Check the drawn geometry
// against the entire sightline, including the shader's maximum displacement.
const vertex = new Vector3(),
  closest = new Vector3()
for (const { view, point, line } of Object.values(trails).flat()) {
  const path = new Line3(view, point)
  let clearance = Infinity
  for (const plant of scene.children) {
    if (
      !plant.userData.chunk ||
      plant.material.name !== 'SWAY' ||
      plant.geometry.boundingSphere.distanceToPoint(view) > 7
    )
      continue
    const { position, uv } = plant.geometry.attributes
    for (let j = 0; j < position.count; j++) {
      vertex.fromBufferAttribute(position, j)
      path.closestPointToPoint(vertex, true, closest)
      clearance = Math.min(clearance, vertex.distanceTo(closest) - uv.getX(j) * 0.21)
    }
  }
  assert(clearance > 0.9 && Number.isFinite(clearance), line + ' vegetation clearance ' + clearance)
}
const b = new Companion(() => {})
b.enterReef(() => {})
b.quiet = true
const cam = new PerspectiveCamera(78, 390 / 844, 0.055, 130)
function swim(stop, start, dt) {
  b.reset()
  b.seeking = true
  if (start) b.position.copy(start)
  b.swimToLookout(stop)
  for (let k = 0; k * dt < 42 && b.following; k++) {
    b.move(cam, dt)
    b.time += dt
  }
  cam.updateMatrixWorld()
  assert(
    !b.following && b.position.distanceTo(stop.view) < 0.9,
    'stuck on approach to ' +
      stop.point.toArray() +
      ' from ' +
      start?.toArray() +
      ' at ' +
      b.position.toArray(),
  )
  assert(visible(cam.position, stop.point))
}
const h = new Trail()
for (const [id, stops] of Object.entries(trails))
  for (const [i, stop] of stops.entries()) {
    for (const dt of [0.08, 0.42]) {
      swim(stop, i ? stops[i - 1].view : gardens.find((g) => g.id === id).point, dt)
      for (const seed of [0, 0.49, 0.99]) {
        h.begin(id, i, seed)
        h.frame(cam, 0.25, false, false, b.following)
        assert(h.ready)
        const slots = h.slots(cam)
        assert(
          slots.some((s) => s.i === h.answer),
          stop.action + ' offscreen',
        )
        if (slots.length > 1 && stop.action !== 'feed') {
          assert.equal(h.choose(slots.find((s) => s.i !== h.answer).i, true), 'retry')
          assert(h.hint)
        }
        for (let k = 0; k < 3 && !h.won; k++) assert(h.choose(h.answer, true))
        assert(h.won)
        assert.equal(h.frame(cam, 2, true, false, false), 'advance')
      }
    }
    new Journey().remember(id, i + 1)
    assert.equal(new Journey().checkpoints[id], i + 1)
  }
const hidden = new Havens()
for (const [tool, site] of Object.entries(havens)) {
  b.cruisingSub = tool === 'sub'
  swim(site, undefined, 0.08)
  hidden.update(cam.position, 2, [])
  assert(!hidden.visitors.find((a) => a.id === site.id).body.visible)
  hidden.update(cam.position, 3, [], tool)
  const visitor = hidden.visitors.find((a) => a.id === site.id)
  assert(visitor.body.visible)
  if (tool === 'sub') assert(visitor.point.y - landings.ship.point.y > 1.5, 'Turtle must clear the lid')
  assert(Math.abs(visitor.point.clone().project(cam).x) < 0.75)
  hidden.update(cam.position, 4, [tool])
  assert(visitor.body.visible)
  if (tool === 'sub') assert(visitor.point.y - landings.ship.point.y > 1.5, 'Turtle must clear the lid')
}
b.cruisingSub = false
const tide = new PearlCurrent(),
  p = new Journey()
for (const g of gardens) p.earn(g.id)
assert(new Journey().finale)
for (const g of gardens) {
  swim(overlook, g.point, 0.1)
  tide.celebrate(b.time)
  const duration = [0, 0, 0]
  for (let at = 0; at < 19; at += 0.25) {
    tide.frame(cam, p, 0.25, b.time + at, false, true)
    tide.visitors.forEach(({ point }, i) => {
      const q = point.clone().project(cam)
      if (q.z > 0 && q.z < 1 && Math.abs(q.x) < 0.85 && Math.abs(q.y) < 0.85) duration[i] += 0.25
    })
  }
  assert(Math.min(...duration) > 1, 'flyby missed after ' + g.id + ' ' + duration)
}
console.log('11 encounters, partial saves, 3 secret habitats and flyby from all 6 gardens passed')

// Exercise the same UI paths as the map, pause button and Follow Pip.
// The choice can be off screen even while the reef's center is visible.
const { Little } = await import('../src/little.ts')
globalThis.window = {}
storage.clear()
const ui = Object.assign(Object.create(Little.prototype), {
  active: true,
  ocean: true,
  mode: 'play',
  muted: true,
  progress: new Journey(),
  trail: h,
  buddy: b,
  gear: {},
  book: {},
  render() {},
  say() {},
  respond() {},
  stop() {},
  trailButtons: [],
})
let recovered = 0,
  attempts = 0
for (const [id, stops] of Object.entries(trails))
  for (const [i, stop] of stops.entries()) {
    swim(stop, stops[i - 1]?.view, 0.08)
    h.begin(id, i, 0.96)
    assert.equal(h.frame(cam, 0.05, false, false, false), 'speak')
    for (const [open, close] of [
      ['pause', 'play'],
      ['map', 'back'],
      ['deck', 'back'],
    ]) {
      ui.press(open)
      ui.press(close)
      assert.equal(h.id, id)
      assert.equal(h.index, i)
      assert.equal(h.frame(cam, 0.05, false, false, false), 'speak')
      assert.equal(h.frame(cam, 0.05, false, false, false), undefined)
    }
    for (const sign of [-1, 1])
      for (const seed of [0.09, 0.46, 0.96]) {
        swim(stop, stops[i - 1]?.view, 0.08)
        h.begin(id, i, seed)
        h.frame(cam, 0.1, true, false, false)
        b.cancelRoute()
        b.yaw += 0.005 * 35 * sign
        b.move(cam, 0.033)
        cam.updateMatrixWorld()
        h.frame(cam, 0.1, true, false, false)
        attempts++
        ui.press(sign === 1 ? 'pip' : 'follow')
        if (b.following) {
          recovered++
          for (let k = 0; k < 150 && b.following; k++) {
            b.move(cam, 0.08)
            b.time += 0.08
          }
          cam.updateMatrixWorld()
          assert.equal(h.frame(cam, 0.1, true, false, b.following), 'speak')
        }
        assert(
          h.slots(cam).some((s) => s.i === h.answer),
          id + ' ' + i + ' ' + seed,
        )
        assert(h.hint)
      }
  }
assert(recovered > 0)
ui.finishRoute()
ui.progress.remember('octopus', 1)
ui.progress.remember('whale', 2)
ui.progress = new Journey()
ui.press('journey')
assert.equal(h.id, 'whale')
assert.equal(h.index, 2)
ui.press('map')
ui.press('back')
assert(b.following && h.active)
ui.press('map')
ui.press('rainbow')
assert(!h.active)
console.log(
  'Trail help',
  recovered,
  'recenters in',
  attempts,
  'swipes, all targets reachable. Pause, map, deck and reload passed',
)
