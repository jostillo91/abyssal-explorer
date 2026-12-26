import assert from 'node:assert/strict'
import { scene, setup, update, camera, soundings } from '../src/scene.ts'
import { resolve, floor } from '../src/world.ts'
import { showVaults } from '../src/vaults.ts'
import { Expedition } from '../src/expedition.ts'
import { Companion } from '../src/companion.ts'
import { fresh } from '../src/progression.ts'
import { installStation } from '../src/network.ts'
import { installYard } from '../src/yard.ts'
import { ports, Passport, voyageKey } from '../src/openWater.ts'
import { inReef } from '../src/routes.ts'
import { portArt } from '../src/pipArt.ts'
import { targets } from '../src/life.ts'
setup()
const run = fresh()
installStation(run)
installYard(run)
const pos = camera.position
const expedition = new Expedition(scene, run, pos)
const b = new Companion(() => {})
b.enterReef(() => {})
b.quiet = true
scene.add(b.sea)
camera.aspect = 0.46
camera.fov = 78
camera.updateProjectionMatrix()
const before = JSON.stringify(run)
let data = 'broken'
Object.defineProperty(globalThis, 'localStorage', {
  value: {
    getItem(k) {
      return k === voyageKey ? data : null
    },
    setItem(k, v) {
      assert.equal(k, voyageKey)
      data = v
    },
  },
  configurable: true,
})
const log = new Passport()
assert.equal(log.visited.size, 0)
assert.equal(ports.length, 16)
for (const site of ports) {
  assert.ok(!portArt(site.id).includes('undefined'))
  b.travelTo(site)
  b.move(camera, 0.03)
  update(3, 3, 0.03, 26, true)
  resolve(pos, 0.52)
  b.position.copy(pos)
  camera.updateMatrixWorld()
  soundings(pos, 3, 3, false)
  showVaults(scene, pos, 3, run)
  expedition.visitWithPip(3)
  b.tick(camera, 0.04, 0)
  assert.ok(pos.distanceTo(site.point) < 0.01, site.title)
  assert.ok(pos.y > floor(pos.x, pos.z) + 0.6)
  assert.ok(!inReef(pos))
  assert.equal(log.check(pos)?.id, site.id)
  assert.equal(log.check(pos), undefined)
  assert.equal(expedition.beast.visible, false)
  assert.ok(expedition.deep.hunters.every((a) => !a.mesh.visible))
  assert.ok(!expedition.reach.wild?.root.visible)
  assert.ok(targets.every((a) => a.id !== 'shark' || !a.body.visible))
  assert.equal(JSON.stringify(run), before)
  assert.ok(b.pip.root.position.distanceTo(pos) < 3.8)
  b.keys.add('KeyW')
  for (let i = 0; i < 15; i++) b.move(camera, 0.04)
  assert.ok(pos.distanceTo(site.point) > 0.25)
  const beforeHelp = b.position.clone()
  b.guideSwim()
  assert.ok(!b.following && b.position.equals(beforeHelp))
  b.reset()
  assert.deepEqual(b.position.toArray(), [0, -5.85, 12])
}
assert.equal(new Passport().visited.size, 16)
delete globalThis.localStorage
console.log('Open water • 16 landings, companion, peaceful wildlife, return and isolated progress passed')
