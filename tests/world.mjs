import { destination } from '../src/console.ts'
import assert from 'node:assert/strict'
import { Vector3 as V } from 'three'
import { scene, setup, update, camera } from '../src/scene.ts'
import { boxes, rocks, resolve, floor } from '../src/world.ts'
import { targets, visible } from '../src/life.ts'
import { sites, species } from '../src/ui.ts'
setup()
import { Expedition, podPoint } from '../src/expedition.ts'
import { fresh, make, has, lifeSupport, speed, tank } from '../src/progression.ts'
const run = fresh(),
  expedition = new Expedition(scene, run, camera.position)
update(0, 0, 0, 35)
const all = new Set(targets.map((a) => a.id))
assert.deepEqual(all, new Set(Object.keys(species)))
console.log(targets.length, 'scan targets,', rocks.length, 'rocks,', boxes.length, 'structure colliders')
let total = 0
scene.traverse((o) => {
  if (!o.isMesh) return
  const g = o.geometry
  for (const a of Object.values(g.attributes)) assert.ok(a.array.every(Number.isFinite))
  if (g.index) assert.ok(g.index.array.every((i) => i < g.attributes.position.count))
  total += (g.index?.count || g.attributes.position.count) / 3
})
console.log(total, 'base triangles')
for (const site of sites) {
  const a = new V(site.x, site.y, site.z),
    b = a.clone()
  resolve(b)
  console.log(site.title, 'spawn adjustment', a.distanceTo(b))
  assert.ok(a.distanceTo(b) < 0.02)
}
for (const t of targets.filter((t) => ['helm', 'lens', 'dial'].includes(t.id))) {
  let ok = 0
  for (let a = 0; a < Math.PI * 2; a += 0.25) {
    const q = t.point.clone().add(new V(Math.cos(a) * 3, 1.1, Math.sin(a) * 3)),
      p = q.clone()
    resolve(q)
    if (q.distanceTo(p) < 0.15 && visible(p, t.point)) ok++
  }
  console.log(t.id, 'unobstructed scan directions', ok)
  assert.ok(ok > 2)
}
const diver = new V(0, -5, 12)
for (let i = 0; i < 250; i++) {
  diver.y -= 0.08
  resolve(diver)
}
assert.ok(diver.y >= floor(diver.x, diver.z) + 0.39)
for (let i = 0; i < 250; i++) {
  diver.y += 0.08
  resolve(diver)
}
assert.equal(diver.y, -0.28)
diver.set(0, -7.8, 6)
for (let i = 0; i < 120; i++) {
  diver.x += 0.075
  resolve(diver)
}
console.log('Side wall response', diver.toArray())
assert.ok(diver.x < 4 || diver.y > -7)
diver.set(-18, -10, -2)
for (let i = 0; i < 325; i++) {
  diver.x -= 0.08
  diver.y = floor(diver.x, -2) + 1.65
  resolve(diver)
}
console.log('Grotto exit', diver.toArray())
assert.ok(diver.x < -41)
diver.set(-5, -21.73, -54)
for (let i = 0; i < 100; i++) {
  diver.z -= 0.08
  resolve(diver)
}
assert.ok(diver.z < -61)
const found = new Set()
for (let i = 0; i < 120; i++) {
  const site = sites[Math.floor(i / 30)]
  camera.position.set(site.x, site.y, site.z)
  update(i * 0.2, i * 0.2, 0.09, 30)
  for (const a of targets) {
    assert.ok(a.point.toArray().every(Number.isFinite))
    if (!found.has(a.id) && camera.position.distanceTo(a.point) < 16 && visible(camera.position, a.point))
      found.add(a.id)
  }
}
console.log('Targets in direct range of entry points', found)
assert.ok(found.size >= 7)
const pos = camera.position
for (const s of sites) {
  pos.set(s.x, s.y, s.z)
  update(0, 0, 0, 35)
  const q = pos.clone()
  resolve(q)
  assert.ok(q.distanceTo(pos) < 0.1, s.title + ' clipped on entry ' + q.toArray())
}
pos.set(0, -5.85, 12)
update(0, 0, 0, 35)
assert.match(expedition.use(), /Alloy/)
assert.match(expedition.use(), /Kelp/)
assert.ok(make(run, 'fins'))
assert.ok(!make(run, 'fins'))
assert.ok(speed(run, false) > 4)
assert.ok(!make(run, 'sub'))
for (let i = 0; i < 4; i++) {
  pos.copy(expedition.signals[i])
  pos.z += 3
  update(i, 0, 0.016, 35)
  resolve(pos)
  expedition.update(i, 0.016, 0, false)
  if (i === 2) {
    assert.match(expedition.use(), /amplifier/)
    const glass = expedition.nearest('ember')
    assert.equal(destination(expedition)[1], glass.p)
    pos.copy(glass.p)
    pos.y += 1
    resolve(pos)
    run.track = 'ember'
    assert.match(expedition.use(), /Vent glass/)
    assert.ok(make(run, 'beacon'))
    pos.copy(expedition.signals[i])
    pos.z += 3
  }
  console.log(expedition.use())
  assert.equal(run.stage, i + 1)
}
assert.ok(make(run, 'sub'))
assert.ok(!run.aboard)
expedition.vehicle()
assert.ok(run.aboard)
assert.equal(speed(run, true), 21)
let vitals = lifeSupport(run, 1, 110, 50, true, false)
assert.equal(vitals.air, 78)
assert.equal(run.health, 100)
expedition.vehicle()
assert.ok(run.parked)
vitals = lifeSupport(run, 1, 110, 0, false, false)
assert.equal(run.health, 85)
assert.ok(make(run, 'tank'))
assert.equal(tank(run), 240)
pos.set(0, -6, 12)
expedition.startBuild('locker')
for (let i = 0; i < 100; i++) {
  expedition.preview(i * 0.1)
  if (!expedition.issue) break
}
assert.ok(!expedition.issue, 'no room to build')
assert.match(expedition.use(), /deployed/)
assert.equal(run.structures.length, 1)
assert.deepEqual(JSON.parse(JSON.stringify(run)), run)
console.log('Expedition, resource, pressure, vehicle and building checks passed')
const initialLock = run.structures[0]
pos.set(initialLock.x, initialLock.y + 2, initialLock.z + 2)
run.track = 'base0'
run.locker.fruit = 3
const before = run.bag.alloy,
  fruit = run.bag.fruit,
  boxCount = boxes.length
assert.ok(expedition.packUp(0))
assert.equal(run.bag.alloy, before + 1)
assert.equal(run.bag.fruit, fruit + 3)
assert.equal(run.track, 'story')
assert.equal(boxes.length, boxCount - 1)
assert.equal(expedition.packUp(0), false)
const lab = { kind: 'lab', x: 0, y: -9, z: 25 }
run.structures.push(lab)
expedition.addModule(lab)
pos.set(0, -8, 28)
assert.match(expedition.use(), /generator/)
const generator = { kind: 'generator', x: 10, y: -9, z: 26 }
run.structures.push(generator)
expedition.addModule(generator)
run.food = run.water = 20
assert.match(expedition.use(), /replenished/)
assert.equal(run.food, 100)
assert.equal(run.water, 100)
assert.equal(expedition.packUp(1), false)
const restored = JSON.parse(JSON.stringify(run))
const cloned = new Expedition(new scene.constructor(), restored, pos)
assert.equal(cloned.modules.length, 2)
assert.ok(cloned.powered(restored.structures[0]))
assert.deepEqual(restored, run)
run.age = 360
pos.copy(podPoint)
expedition.update(0, 0, 0, false)
assert.match(expedition.action(), /morning/)
expedition.use()
assert.equal(run.age, 720)
pos.set(10, -139, -301)
const beforeDive = rocks.length
update(30, 30, 0.016, 35)
assert.ok(rocks.length > beforeDive)
const approach = () => {
  expedition.beast.position.copy(pos)
  expedition.beast.position.x -= 8.4
  expedition.heading.set(1, 0, 0)
}
approach()
const hp = run.health
expedition.update(1, 0.05, 0, false)
assert.equal(run.health, hp)
approach()
expedition.update(2, 0.05, 0, true)
assert.equal(run.health, hp - 38)
assert.match(expedition.risk, /siren/)
for (let i = 0; i < 55; i++) expedition.update(2 + i * 0.1, 0.1, 0, false)
approach()
expedition.update(9, 0, 0, true)
expedition.repel()
expedition.update(9.1, 0.1, 0, true)
assert.equal(run.health, hp - 38)
assert.equal(expedition.risk, '')
pos.set(0, -5.85, 12)
update(40, 40, 0.016, 35)
assert.equal(rocks.length, beforeDive)
console.log('Module recovery, reloading, power, dawn, siren behavior and terrain unloading passed')
import {
  buildVaults,
  nodes,
  links,
  chimes,
  mouths,
  sampleNearby,
  sample,
  field,
  blocked,
  vaultPin,
} from '../src/vaults.ts'
import { Interior, doorAt } from '../src/interior.ts'
const cave = buildVaults(scene)
const room = new Interior()
function validMeshes(group) {
  group.traverse((o) => {
    if (!o.isMesh) return
    const g = o.geometry
    for (const a of Object.values(g.attributes)) assert.ok(a.array.every(Number.isFinite))
    if (g.index) assert.ok(g.index.array.every((i) => i < g.attributes.position.count))
  })
}
validMeshes(cave)
let meters = 0
for (const [a, b] of links) {
  const n = nodes[a],
    m = nodes[b]
  meters += n.distanceTo(m)
  assert.ok(!blocked(n, m))
  for (let i = 0; i <= 100; i++) {
    pos.copy(n).lerp(m, i / 100)
    if (i % 20 === 0) update(0, 0, 0.02, 30)
    const q = pos.clone()
    resolve(q, 1.36)
    assert.ok(q.distanceTo(pos) < 0.03, 'Petrel clearance ' + [a, b, i])
  }
}
assert.ok(blocked(nodes[2], nodes[7]))
const swimmer = nodes[1].clone()
for (let i = 0; i < 120; i++) {
  swimmer.y += 0.08
  resolve(swimmer)
}
assert.ok(swimmer.y < -11 && field(...swimmer.toArray()) > 0.25)
console.log(Math.round(meters), 'm of linked cave passages clear, roof holds')
for (const start of mouths) {
  const survey = fresh()
  survey.track = 'vault'
  const q = nodes[start].clone()
  let ticks = 0
  for (; ticks < 1450; ticks++) {
    const i = sampleNearby(survey, q)
    if (i !== -1) {
      assert.ok(sample(survey, i))
      assert.ok(!sample(survey, i))
    }
    if (survey.echoes === 7 && mouths.some((m) => q.distanceTo(nodes[m]) < 3)) break
    const target = vaultPin(survey, q)[1]
    q.addScaledVector(target.clone().sub(q).normalize(), 0.26)
    resolve(q, 1.36)
  }
  assert.ok(ticks < 1450, 'route stalled ' + start + ' ' + q.toArray() + ' ' + survey.echoes)
  assert.equal(tank(survey), 210)
  survey.gear.push('tank')
  assert.equal(tank(survey), 330)
}
console.log('All three vault entrances lead to all chimes and back out')
const shelter = { kind: 'refuge', x: 16, y: -13, z: -40 }
run.structures.push(shelter)
expedition.addModule(shelter)
for (const [kind, at] of [
  ['pod', podPoint],
  ['refuge', new V(16, -11, -37)],
  ['lab', new V(0, -8, 28)],
  ['sub', new V(0, -6, 8)],
]) {
  pos.copy(at)
  if (kind === 'sub') expedition.vehicle()
  const door = doorAt(expedition)
  assert.equal(door.kind, kind)
  room.enter(door, 0.7, -0.1)
  validMeshes(room.scene)
  const outside = pos.clone()
  room.move(0, 0, 0, 1, 3)
  assert.equal(room.station(0), kind === 'sub' ? 'Take helm' : 'Navigation chart')
  assert.ok(room.walk.z >= -1.65)
  const shell = room.view(expedition, camera.clone())
  if (shell) {
    assert.equal(shell.visible, false)
    shell.visible = true
  }
  assert.ok(pos.equals(outside))
  room.move(-Math.PI / 2, 0, 0, 1, 3)
  assert.equal(
    room.station(-Math.PI / 2),
    { lab: 'Harvest garden', pod: 'Rest and resupply', refuge: 'Medical station', sub: 'Acoustic survey' }[
      kind
    ],
  )
  room.move(Math.PI / 2, 0, 0, 1, 3)
  assert.equal(room.station(Math.PI / 2), 'Supplies')
  room.move(Math.PI, 0, 0, 1, 3)
  assert.equal(room.station(Math.PI), 'Exit hatch')
  room.leave()
  assert.ok(!room.active)
}
console.log('All four cabin meshes, stations, bounds, exterior views and transitions passed')
room.helm(16 / 9, 21, 6)
assert.ok(room.camera.projectionMatrix.elements.every(Number.isFinite))
assert.equal(room.scene.children[0], room.rooms.get('sub'))
assert.equal(room.rooms.size, 4)
room.enter({ kind: 'sub', index: -1 }, 0.4, -0.1)
assert.equal(room.walk.z, 1.27)
assert.equal(room.outsideYaw, 0.4)
room.leave()
const covered = { kind: 'locker', x: -76, y: -27, z: -84 }
run.structures.push(covered)
expedition.addModule(covered)
const ore = run.bag.alloy
assert.ok(expedition.packUp(run.structures.length - 1))
assert.equal(run.bag.alloy, ore + 1)

import { airlock, installStation, launch, moor, dockNear, hub, clearLink } from '../src/network.ts'
import { styleFor } from '../src/interior.ts'
const rr = fresh()
installStation(rr)
installStation(rr)
assert.equal(rr.structures.length, 4)
const exp4 = new Expedition(scene, rr, pos)
assert.deepEqual(exp4.grid.neighbors(0).sort(), [1, 2])
assert.ok(rr.structures.every((m) => exp4.powered(m)))
assert.ok(!exp4.packUp(0))
for (let i = 0; i < 3; i++) {
  pos.copy(airlock(rr.structures[i]))
  assert.equal(doorAt(exp4).index, i)
}
for (const [kind, index] of [
  ['refuge', 0],
  ['lab', 1],
  ['dock', 2],
  ['pod', -1],
  ['sub', -1],
]) {
  const door = { kind, index }
  for (let theme = 0; theme < 4; theme++)
    for (let display = 0; display < 4; display++) {
      const decor = styleFor(rr, door)
      Object.assign(decor, { theme, display })
      room.enter(door, 0, 0, styleFor(JSON.parse(JSON.stringify(rr)), door))
      validMeshes(room.scene)
      assert.equal(room.scene.children[0].userData.tag, theme * 10 + display)
      room.leave()
    }
}
console.log('All 80 room, finish and display combinations restored')
for (const [index, to] of [
  [0, 1],
  [1, 0],
  [0, 2],
  [2, 0],
]) {
  room.enter({ kind: 'passage', index, to }, 0, 0)
  validMeshes(room.scene)
  assert.equal(room.station(Math.PI), 'Go back')
  const outside = camera.clone()
  const shell = room.view(exp4, outside)
  assert.equal(shell.visible, false)
  shell.visible = true
  const start = outside.position.clone()
  room.move(0, 0, 0, 1, 4)
  assert.equal(room.station(0), 'Enter next room')
  room.view(exp4, outside).visible = true
  assert.ok(start.distanceTo(outside.position) > 2)
  room.leave()
}
for (const l of exp4.grid.links) {
  const center = l.line.getCenter(new V())
  const q = center.clone()
  resolve(q)
  assert.ok(q.distanceTo(center) > 1.5)
}
assert.equal(launch(rr, 2, pos, false), false)
assert.equal(launch(rr, 1, pos, true), false)
assert.ok(launch(rr, 2, pos, true))
assert.equal(dockNear(rr, pos), 2)
assert.ok(!moor(rr, 0))
assert.ok(moor(rr, 2))
assert.deepEqual(rr.parked, hub(rr.structures[2]).toArray())
assert.equal(rr.docked, 2)
assert.ok(launch(rr, 2, pos, false))
assert.equal(rr.docked, -1)
assert.equal(rr.parked, null)
assert.ok(moor(rr, 2))
assert.equal(rr.gear.filter((k) => k === 'sub').length, 1)
console.log('Station, connected corridors, collision, launch and docking passed')
for (const [kind, x] of [
  ['generator', 69],
  ['lab', 76],
  ['refuge', 88],
  ['dock', 100],
]) {
  const z = -54
  const a = { kind, x, y: floor(x, z), z }
  exp4.addModule(a)
  rr.structures.push(a)
}
exp4.grid.rebuild()
assert.deepEqual(exp4.grid.neighbors(6).sort(), [5, 7])
assert.ok(exp4.powered(rr.structures[7]))
assert.ok(!clearLink(rr.structures[5], rr.structures[7], rr.structures))
pos.copy(hub(rr.structures[6]))
assert.ok(exp4.packUp(6))
assert.ok(!exp4.powered(rr.structures[6]))
assert.equal(rr.docked, 2)
console.log('Built modules share power until disconnected')
const deep = exp4.deep
pos.copy(deep.points[2])
assert.ok(!deep.tune())
for (const [i, p] of deep.points.entries()) {
  pos.copy(p)
  pos.z += 4.5
  update(i, 0, 0.05, 30)
  resolve(pos, 1.36)
  assert.ok(deep.action())
  const a = deep.hunters[i]
  a.mesh.position.copy(pos)
  a.heading.set(1, 0, 0)
  const hp = rr.health
  deep.update(0, 0.05, false)
  assert.equal(rr.health, hp)
  assert.match(deep.update(0.05, 0.05, true), /Scan to repel/)
  assert.equal(rr.health, hp)
  a.chase = 2
  deep.cooldown = 0
  deep.update(0.1, 0.05, true)
  assert.ok(rr.health < hp)
  assert.ok(deep.tune())
  assert.equal(rr.array, i + 1)
  assert.equal(a.fear, i === 2 ? 15 : 7)
  assert.equal(deep.update(0.5, 0.05, true), '')
  assert.ok(!deep.tune())
  validMeshes(deep.stations[i])
  validMeshes(a.mesh)
}
assert.equal(deep.young.visible, true)
assert.ok(deep.young.instanceMatrix.array.every(Number.isFinite))
assert.equal(rr.bag.ember, 6)
console.log('All three deep receivers, warning, damage, repulsion and hatchlings passed')

import { wings, hatchPoints, landing, plant, reap, step, refine, useConsole, atWing } from '../src/voyage.ts'
// Version four saves have no carrier, iridium or hydroponic data.
const legacy = { gear: ['sub'], stage: 2, array: 1, parked: [15, -4, 0], structures: [] }
const fleet = { ...fresh(), ...legacy }
const boatTest = new Expedition(scene, fleet, pos)
const shelf = boatTest.shelf
pos.copy(landing(fleet))
update(1, 1, 0.04, 30)
shelf.update(1, 0.01)
validMeshes(shelf.boat)
validMeshes(shelf.base)
assert.equal(doorAt(boatTest).kind, 'deck')
assert.ok(shelf.board())
assert.ok(!shelf.board())
assert.equal(fleet.aboard, true)
assert.equal(speed(fleet, true), 23)
for (let i = 0; i < 60; i++) {
  pos.z -= 0.12
  shelf.drive(0)
}
shelf.park()
assert.ok(shelf.boardable())
assert.ok(!fleet.flagship && !fleet.aboard)
assert.deepEqual(fleet.parked, [15, -4, 0])
assert.ok(shelf.board())
room.enter({ kind: 'deck', index: -1 }, 0, 0)
for (let i = 0; i < 4; i++) {
  fleet.deckDecor = { theme: i, display: i }
  room.applyDecor(fleet)
  validMeshes(room.scene)
}
for (const [x, z, station] of [
  [0, -9, 'Take helm'],
  [0, 9, 'Engine room'],
  [-1, 4, 'Hydroponics'],
  [1, 4, 'Leave Albatross'],
  [-1, -4, 'Mineral refinery'],
  [1, -4, 'Navigation chart'],
]) {
  room.walk.set(x, 1.52, z)
  assert.equal(room.station(0), station)
}
room.move(0, 0, 1, 1, 30)
assert.ok(room.walk.z >= -9.2 && room.walk.x < 1.41)
room.leave()
shelf.park()
console.log('Carrier boarding, cabin stations, sailing, Petrel preservation and anchoring passed')
assert.ok(!useConsole(fleet, 'archive') && !useConsole(fleet, 'turbine'))
pos.set(151, -50, -144.6)
assert.match(shelf.strike(), /1\/3/)
assert.match(shelf.strike(), /2\/3/)
assert.match(shelf.strike(), /iridium/)
assert.equal(fleet.iridium, 2)
assert.equal(shelf.strike(), '')
assert.ok(!shelf.available(0))
for (const [i, kind] of wings.entries()) {
  pos.copy(hatchPoints[i])
  pos.z += 2.2
  resolve(pos)
  assert.equal(atWing(pos), kind)
  const d = doorAt(boatTest)
  assert.equal(d.kind, kind)
  room.enter(d, 0, 0, styleFor(fleet, d))
  validMeshes(room.scene)
  room.move(0, 0, 0, 1, 5)
  assert.equal(room.station(0), 'Access console')
  if (i === 2) {
    assert.equal(step(fleet), 2)
    assert.ok(!useConsole(fleet, kind))
    assert.ok(plant(fleet, fleet.nursery, 0, 'sunbell'))
    assert.ok(!plant(fleet, fleet.nursery, 0, 'sunbell'))
    assert.ok(!reap(fleet, fleet.nursery, 0))
    fleet.age += 32
    fleet.nursery = JSON.parse(JSON.stringify(fleet.nursery))
    assert.ok(reap(fleet, fleet.nursery, 0))
    assert.equal(step(fleet), 3)
  }
  assert.ok(useConsole(fleet, kind))
  assert.ok(!useConsole(fleet, kind))
  room.applyDecor(fleet)
  validMeshes(room.scene)
  room.leave()
}
shelf.update(1, 0.05)
assert.equal(step(fleet), 4)
assert.ok(shelf.bloom.visible)
assert.ok(shelf.bloom.instanceMatrix.array.every(Number.isFinite))
fleet.bag.frond = 1
assert.ok(plant(fleet, fleet.beds, 0, 'frond'))
assert.equal(fleet.bag.frond, 0)
assert.equal(fleet.beds[0].ready - fleet.age, 14)
fleet.age += 110
assert.ok(shelf.available(0))
assert.ok(reap(fleet, fleet.beds, 0))
assert.equal(fleet.bag.frond, 4)
assert.ok(!refine(fleet, 'smelt'))
fleet.iridium = 6
assert.ok(refine(fleet, 'smelt') && refine(fleet, 'drive') && refine(fleet, 'cutter'))
assert.ok(!refine(fleet, 'cutter') && !refine(fleet, 'drive'))
assert.equal(fleet.iridium, 0)
pos.set(151, -50, -144.6)
shelf.strike()
assert.equal(fleet.iridium, 2)
console.log('Mining, station mission, harvesting, hardware upgrades and pollinators passed')

// Northern shelf, fleet damage, post network and acoustic nursery.
import { installYard, hitVehicle, patch, plan, extend, aurora, bayPoint } from '../src/yard.ts'
const v5 = {
  stage: 4,
  songs: 0,
  caldera: 3,
  drive: true,
  gear: ['sub'],
  docked: -1,
  parked: [13, -5, 0],
  structures: [],
}
const r6 = { ...fresh(), ...v5 }
installStation(r6)
installYard(r6)
installYard(r6)
assert.equal(r6.structures.length, 7)
assert.equal(r6.hull, 100)
const e6 = new Expedition(scene, r6, pos)
assert.deepEqual(bayPoint(r6.structures[4]), aurora)
pos.set(0, -581, -709)
r6.aboard = r6.flagship = true
update(0, 0, 0, 35)
e6.update(1, 0.1, 0, false)
e6.shelf.drive(0)
assert.equal(e6.bays.nearby(), 4)
const slip = e6.bays.entries.get(r6.structures[4])
validMeshes(slip.model.root)
assert.ok(!moor(r6, 2))
hitVehicle(r6, 38)
assert.equal(r6.hull, 62)
assert.equal(r6.health, 100)
assert.equal(r6.skiff, 100)
assert.ok(!patch(r6, 'hull'))
hitVehicle(r6, 38)
assert.equal(speed(r6, true), 7)
hitVehicle(r6, 38)
assert.equal(speed(r6, true), 2.8)
assert.equal(r6.hull, 0)
assert.ok(e6.bays.dock(4))
assert.equal(r6.berth, 4)
assert.equal(r6.hull, 100)
assert.equal(r6.bag.alloy, 9)
assert.equal(r6.bag.quartz, 6)
assert.ok(!e6.bays.dock(4))
assert.deepEqual(r6.parked, [13, -5, 0])
assert.ok(!plan(e6, 4, 'lab', 3))
assert.ok(extend(e6, 4, 'relay', 0))
assert.ok(!extend(e6, 4, 'relay', 0))
assert.equal(r6.bag.alloy, 6)
assert.ok(e6.grid.neighbors(4).includes(7))
assert.ok(e6.powered(r6.structures[7]))
room.enter({ kind: 'relay', index: 7 }, 0, 0)
validMeshes(room.scene)
room.walk.x = 1
assert.equal(room.station(-Math.PI / 2), 'Transit network')
room.leave()
assert.ok(e6.bays.launch(4))
assert.ok(!e6.bays.launch(4))
assert.deepEqual(pos, aurora)
for (let j = 0; j < 100; j++) {
  pos.z -= 0.25
  e6.shelf.drive(0)
  assert.ok(Math.abs(pos.x) < 0.1)
}
assert.ok(pos.z <= -754.9)
assert.ok(!e6.bays.dock(4))
pos.z += 1
assert.ok(e6.bays.dock(4))
assert.equal(r6.bag.alloy, 6)
assert.ok(e6.bays.launch(4))
r6.aboard = r6.flagship = false
const anchor = { kind: 'refuge', x: 6, z: -767, y: -590 }
e6.addModule(anchor)
r6.structures.push(anchor)
assert.ok(extend(e6, 8, 'bay', 3))
assert.equal(r6.bag.alloy, 1)
assert.equal(e6.bays.entries.size, 2)
pos.copy(bayPoint(anchor))
r6.flagship = r6.aboard = true
assert.equal(e6.bays.nearby(), 8)
assert.ok(!e6.bays.dock(8))
const gen6 = { kind: 'generator', x: 16, z: -767, y: -590 }
e6.addModule(gen6)
r6.structures.push(gen6)
e6.grid.rebuild()
assert.ok(e6.bays.dock(8))
pos.copy(airlock(anchor))
assert.ok(!e6.packUp(8))
assert.ok(e6.bays.launch(8))
e6.shelf.park()
pos.copy(airlock(anchor))
assert.ok(e6.packUp(8))
assert.equal(e6.bays.entries.size, 1)
r6.aboard = true
hitVehicle(r6, 27)
assert.equal(r6.skiff, 73)
assert.equal(r6.hull, 100)
assert.ok(patch(r6, 'skiff'))
assert.equal(r6.skiff, 100)
assert.ok(!patch(r6, 'skiff'))
console.log(
  'Migration, dock repair, power checks, expansion, undocking, bay removal and drive failure passed',
)
const reach = e6.reach
r6.flagship = true
pos.set(0, -582, -779)
update(0, 0, 0, 35)
e6.update(1, 0.1, 0, false)
validMeshes(reach.wild.root)
validMeshes(reach.flora[0])
validMeshes(reach.pearls[0])
assert.ok(reach.action())
pos.set(0, -580, -821)
reach.body.copy(pos).add(new V(-11, 0, 0))
reach.heading.set(1, 0, 0)
assert.equal(reach.update(1, 0.1, false), '')
assert.match(reach.update(1, 0.1, true), /warning/)
assert.ok(reach.repel())
assert.equal(reach.update(1, 0.1, true), '')
reach.retreat = 0
reach.alarm = 3
reach.body.copy(pos).add(new V(-11, 0, 0))
reach.heading.set(1, 0, 0)
assert.match(reach.update(2, 0.05, true), /Impact/)
assert.equal(r6.hull, 63)
assert.ok(!reach.answer(0))
for (const [i, seq] of [
  [0, 2, 1],
  [1, 0, 2, 1],
  [2, 1, 0, 1, 2],
].entries()) {
  pos.copy(reach.points[i])
  pos.z += 15
  assert.ok(!reach.answer((seq[0] + 1) % 3))
  assert.equal(reach.played, 0)
  for (const [k, n] of seq.entries()) assert.equal(reach.answer(n), k === seq.length - 1)
  assert.equal(r6.songs, i + 1)
}
reach.update(20, 0.2, true)
assert.ok(reach.young.visible)
assert.ok(reach.young.instanceMatrix.array.every(Number.isFinite))
assert.equal(reach.action(), '')
hitVehicle(r6, 20)
assert.equal(r6.hull, 52)
const again = { ...fresh(), ...JSON.parse(JSON.stringify(r6)) }
assert.equal(again.songs, 3)
assert.equal(again.structures[4].bay, -1)
assert.equal(again.hull, 52)
pos.set(-68, -900, -854)
resolve(pos)
assert.ok(pos.y < -650)
pos.set(0, -5.85, 12)
update(21, 0.1, 0.1, 35)
e6.update(21, 0.1, 0, false)
assert.ok(!reach.young.visible && !reach.wild.root.visible && reach.flora.every((g) => !g.visible))
console.log(
  'Reach migration, Oracle warning and retreat, echoes, hatchlings, damage reduction and depth passed',
)
import { cradle } from '../src/reach.ts'
pos.copy(cradle)
pos.y += 11
update(40, 1, 0.05, 32)
e6.update(40, 0.05, 0, false)
validMeshes(reach.relic)
assert.ok(reach.traceable())
assert.ok(reach.sample())
assert.ok(!reach.sample())
assert.equal(r6.skiff, 100)
r6.hull = 71
r6.age = 90.8
e6.update(41, 0.3, 0, false)
assert.equal(r6.hull, 73)
console.log('Mother pearl, one-time sample and living repairs passed')

// Bellfall, transponder, equipment, route guidance and migration
import { drops, nextDrop, recover, visit, lockReason, migrate } from '../src/descent.ts'
import { neighborhood } from '../src/world.ts'
{
  const r = fresh()
  for (let i = 0; i < sites.length; i++) {
    assert.equal(lockReason(r, i, false), '')
    assert.equal(!!lockReason(r, i, true), i !== 0 && i !== 7)
  }
  const [buoy, rim, deep] = drops
  assert.equal(nextDrop(r, rim), '')
  assert.equal(nextDrop(r, buoy), 'Read distress buoy')
  assert.ok(recover(r))
  assert.equal(nextDrop(r, buoy), '')
  visit(r, rim)
  assert.equal(lockReason(r, 18, true), '')
  assert.ok(nextDrop(r, rim))
  assert.ok(recover(r))
  assert.ok(!recover(r))
  assert.equal(make(r, 'suit'), false)
  const old = expedition.r
  expedition.r = r
  pos.copy(rim).add(new V(0, 1, 2))
  const [name, target] = destination(expedition)
  assert.match(name, /Alloy/)
  pos.copy(target).y += 1.1
  resolve(pos)
  assert.match(expedition.use(), /Alloy/)
  assert.equal(destination(expedition)[1], pos)
  assert.ok(make(r, 'suit'))
  assert.ok(floor(26, -58) < -78)
  assert.ok(floor(26, -44) > -27)
  for (let y = -17; y >= -72; y -= 0.2) {
    const p = new V(26, y, -56)
    resolve(p)
    assert.ok(Math.abs(p.y - y) < 0.05, 'shaft blocked at ' + y)
  }
  pos.copy(deep).add(new V(0, 2.5, 2.6))
  resolve(pos)
  assert.ok(nextDrop(r, pos))
  assert.ok(recover(r))
  assert.equal(tank(r), 150)
  assert.ok(!recover(r))
  assert.equal(destination(expedition)[0], 'Ascend the cable')
  pos.set(26, -20, -58)
  assert.equal(destination(expedition)[0], 'Recover the kelp recorder')
  pos.copy(expedition.signals[0]).z += 3
  assert.equal(expedition.use(), 'Kelp recorder')
  assert.equal(destination(expedition)[0], 'Craft Petrel in Gear')
  assert.ok(make(r, 'sub'))
  assert.equal(destination(expedition)[0], 'Restore the thermal relay')
  expedition.r = old
  for (const i of [13, 16, 17]) {
    const s = sites[i]
    visit(r, new V(s.x, s.y, s.z))
    assert.ok(lockReason(r, i, true))
  }
  r.command = true
  assert.equal(lockReason(r, 13, true), '')
  assert.equal(lockReason(r, 16, true), '')
  assert.ok(lockReason(r, 17, true))
  r.yardGrant = true
  assert.equal(lockReason(r, 17, true), '')
  const backup = { stage: 3, array: 3, gear: ['sub', 'suit'], track: 'reach', songs: 2 }
  const continued = { ...fresh(), ...backup }
  migrate(continued, backup)
  assert.equal(continued.track, 'reach')
  assert.equal(lockReason(continued, 17, true), '')
  assert.equal(lockReason(continued, 12, true), '')
  assert.equal(continued.stage, 3)
  assert.ok(continued.command)
  const candidates = neighborhood(0, 12)
  assert.ok(candidates.length < rocks.length * 0.3)
  scene.traverse((o) => {
    if (o.userData.far)
      assert.ok(o.userData.far.index.array.every((i) => i < o.userData.far.attributes.position.count))
  })
  console.log(
    'Bellfall depth, route, salvage, gear, mission handoff, travel gates, reduced-detail geometry and old saves passed',
  )
  console.log('Reef collision candidates', candidates.length, 'of', rocks.length)
}
