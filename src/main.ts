import { bloom } from './ocean.ts'
import { Little } from './little.ts'
import { daylight } from './ocean.ts'
import { Diver } from './diver.ts'
import { recover, nextDrop, migrate, lockReason, visit } from './descent.ts'
import { installYard, patch, extend, buildScreen, hitVehicle } from './yard.ts'
import { plant, reap, refine, landing, useConsole, wings, hatchPoints, isWing, type Crop } from './voyage.ts'
import { stationScreen, farmScreen, workshop, plot } from './systems.ts'
import { installStation, launch, moor, airlock, dockNear } from './network.ts'
import { quarters } from './quarters.ts'
import { Interior, styleFor, doorAt, roomName, type Door } from './interior.ts'
import { chamber, mouths, nodes, inVault, sample, sampleNearby, showVaults, field } from './vaults.ts'
import { Expedition, region, podPoint } from './expedition.ts'
import { gearScreen, chartScreen, navigation } from './console.ts'
import {
  fresh,
  lifeSupport,
  make,
  recipes,
  speed,
  tank,
  has,
  type Module,
  type Ore,
  type Run,
} from './progression.ts'
import * as T from 'three'
import './style.css'
import { scene, camera, setup, update, soundings } from './scene.ts'
import { V, clamp, pi, pulse, torch, eyeDir, sin, cos } from './ocean.ts'
import { resolve } from './world.ts'
import { targets, visible, type Target } from './life.ts'
import { Software } from './software.ts'
import { el, sites, species, ui } from './ui.ts'
import { ambient, startAudio, releaseAudio, note, chorus } from './audio.ts'

ui()
const canvas = el('sea') as HTMLCanvasElement
const context = canvas.getContext('webgl2', {
  alpha: false,
  antialias: !matchMedia('(pointer:coarse)').matches,
})
const gpu = context ? new T.WebGLRenderer({ canvas, context, antialias: true, alpha: false }) : null
const cpu = gpu ? null : new Software(canvas)
const diver = gpu ? new Diver() : null
const originalKey = 'abyssal.explorer.v1'
const expeditionKey = originalKey + '.expedition'
const slotKey = originalKey + '.slot'
function read(key: string) {
  try {
    return JSON.parse(localStorage.getItem(key) || '{}') || {}
  } catch {
    return {}
  }
}
const campaign = read(slotKey) === 'expedition'
const key = campaign ? expeditionKey : originalKey
const saved = read(key)
const switcher = el('switchDive') as HTMLButtonElement
switcher.textContent = campaign
  ? 'Return to original dive'
  : read(expeditionKey).run
    ? 'Continue Survival expedition'
    : 'Start Survival expedition'
el('slotInfo').textContent = campaign
  ? 'Survival expedition · Separate save'
  : 'Your original dive and Survival expedition save separately.'
switcher.onclick = () => {
  save()
  try {
    if (dirty) throw Error()
    localStorage.setItem(slotKey, JSON.stringify(campaign ? 'original' : 'expedition'))
    location.reload()
  } catch {
    el('slotInfo').textContent = 'Unable to switch dives. Check browser storage.'
  }
}
const room = new Interior()
const oceanView = camera.clone()
const run: Run = { ...fresh(), ...saved.run }
migrate(run, saved.run)
let expedition: Expedition,
  warning = ''
const settings = { quality: 1, volume: 54, sensitivity: 100, survival: false, ...saved.settings }
if (campaign) {
  if (!saved.settings) Object.assign(settings, read(originalKey).settings)
  settings.survival = true
}
const scanned = new Set<string>(saved.scanned ?? [])
const pos = camera.position,
  vel = new V(),
  wish = new V(),
  temp = new V(),
  up = new V(0, 1, 0)
const keys = new Set<string>(),
  taps = new Set<string>()
let playing = false,
  paused = false,
  yaw = innerWidth / innerHeight < 0.7 ? -0.145 : 0,
  pitch = -0.11,
  oxygen = 120,
  elapsed = 0,
  travel = 0,
  frames = 0,
  fps = 0
let noticeUntil = 0,
  scanTime = 0,
  focus: Target | undefined,
  dirty = false
const diveView = camera.clone()
let returnPaused = false
let previousTorch = 0,
  previousPulse = 0
const little = new Little(
  () => littleDive(false),
  () => {
    bloom.value.w = 0
    little.buddy.sea.visible = false
    pos.copy(diveView.position)
    camera.rotation.copy(diveView.rotation)
    torch.value = previousTorch
    pulse.value = previousPulse
    cpu?.invalidate()
    el('ui').hidden = false
    ambient(elapsed, 0, playing ? settings.volume * 0.01 : 0)
    if (location.search.includes('pip')) {
      const url = new URL(location.href)
      url.searchParams.delete('pip')
      try {
        history.replaceState(null, '', url)
      } catch {}
    }
    if (returnPaused) menu()
    else resume(false)
  },
  !!gpu,
)
scene.add(little.buddy.sea, little.oceanLife.root, little.house.root, little.book.root)
little.buddy.sea.visible = false
function littleDive(direct: boolean) {
  if (little.active) return
  if (!direct) save()
  returnPaused = direct || paused
  paused = true
  reset()
  if (document.pointerLockElement) document.exitPointerLock()
  diveView.copy(camera, false)
  previousTorch = torch.value
  previousPulse = pulse.value
  torch.value = 0
  pulse.value = 1000
  el('ui').hidden = true
  el('loading')?.remove()
  first = false
  little.start(direct)
}
function save() {
  if (little.active) return
  try {
    localStorage.setItem(
      key,
      JSON.stringify({
        cabin: room.active
          ? { ...room.door, x: room.walk.x, z: room.walk.z, yaw: room.outsideYaw, pitch: room.outsidePitch }
          : undefined,
        run,
        settings,
        scanned: [...scanned],
        where: [...pos.toArray(), yaw, pitch, oxygen],
      }),
    )
    dirty = false
  } catch {
    if (!dirty) notify('Local saves unavailable')
    dirty = true
  }
}
let adaptive = 1,
  slow = 0,
  fastFrames = 0
function resize() {
  const w = innerWidth,
    h = innerHeight,
    q = settings.quality
  camera.aspect = w / h
  camera.fov = camera.aspect < 0.92 ? 78 : 65
  camera.updateProjectionMatrix()
  if (gpu) {
    gpu.setPixelRatio(
      Math.max(
        0.32,
        adaptive *
          Math.min(
            devicePixelRatio,
            [0.69, 1.12, 1.7][q],
            Math.sqrt([660000, 1900000, 3400000][q] / (w * h)),
          ),
      ),
    )
    gpu.setSize(w, h, false)
  } else cpu!.resize(w, h, q)
}
function notify(msg: string, duration = 2.7) {
  el('notice').textContent = msg
  noticeUntil = elapsed + duration
}
function toggleLight() {
  torch.value = 1 - torch.value
  el('light').classList.toggle('active', !!torch.value)
  note(630, 190, 0.13, 0.08)
}
function target(tolerance: number) {
  let best: Target | undefined,
    score = 999
  const candidates = []
  for (const a of targets) {
    const v = temp.subVectors(a.point, pos),
      d = v.length(),
      z = v.dot(eyeDir.value)
    if (d > (a.id === 'oracle' ? 32 : 16) || z < 0.02) continue
    const off = Math.sqrt(Math.max(0, d * d - z * z))
    if (off > a.r + tolerance * z) continue
    const rank = Math.max(0, off - a.r * 0.68) / z + d * 0.003 + (scanned.has(a.id) ? 0.065 : 0)
    candidates.push({ a, rank })
  }
  for (const { a, rank } of candidates.sort((a, b) => a.rank - b.rank)) {
    if (rank >= score) break
    if (visible(pos, a.point)) {
      best = a
      score = rank
    }
  }
  return best
}
function scan() {
  if (room.active) {
    menu('chart')
    return
  }
  if (elapsed < scanTime) return
  scanTime = elapsed + 0.7
  pulse.value = 0
  const drivenBack = expedition.reach.repel() || expedition.deep.repel()
  expedition.repel()
  note(780, 340, 0.68)
  const a = focus ?? target(0.24)
  if (!run.aboard)
    diver?.scan(
      elapsed,
      pos,
      yaw,
      targets,
      a
        ? species[a.id][0]
        : drivenBack
          ? 'CLEAR'
          : run.track === 'bell' && run.bell < 3
            ? 'BELLFALL'
            : 'SONAR',
    )
  if (!a) {
    if (!drivenBack && run.track === 'bell' && run.bell < 3) {
      notify(
        [
          'Distress buoy · Swim north through the reef',
          'Trace the orange floats east of the arch',
          'The bell is at 76 m · Follow the orange line',
        ][run.bell],
        3.8,
      )
      return
    }
    if (drivenBack) {
      notify('Predator retreating')
      return
    }
    const relics = targets
      .filter((f) => ['lens', 'dial', 'helm'].includes(f.id) && !scanned.has(f.id))
      .sort((a, b) => pos.distanceTo(a.point) - pos.distanceTo(b.point))
    const p = relics[0]?.point
    if (!p) {
      notify('Aim at marine life within 16 m')
      return
    }
    const dir = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][
      (Math.round((Math.atan2(p.x - pos.x, pos.z - p.z) * 4) / pi) + 8) % 8
    ]
    notify(
      'Relic signal  ·  ' +
        dir +
        '  ' +
        Math.round(pos.distanceTo(p)) +
        ' m  ·  ' +
        Math.round(-p.y) +
        ' m deep',
      4,
    )
    return
  }
  const name = species[a.id][0]
  if (scanned.has(a.id)) {
    notify(name + '  ·  Logged')
    return
  }
  scanned.add(a.id)
  save()
  note(660, 660, 0.83, 0.1, 0.18)
  note(990, 990, 1.23, 0.09, 0.32)
  notify(scanned.size === 14 ? 'Survey complete  ·  14 / 14' : name + '  ·  Added to journal', 3.5)
}
function journal() {
  el('entries').innerHTML =
    '<p class="caption">Discoveries　' +
    scanned.size +
    ' / 14</p><p>Scan wildlife and three glowing relics. Scan open water to locate the nearest missing relic.</p>' +
    [...scanned]
      .reverse()
      .filter((k) => species[k])
      .map(
        (k, i) =>
          '<details ' +
          (!i ? 'open' : '') +
          '><summary>' +
          species[k][0] +
          '</summary><p>' +
          species[k][1] +
          '</p></details>',
      )
      .join('') +
    (scanned.size === 14
      ? '<p class="caption">Survey complete</p><p>The Meridian’s lost chart is whole again. Its seven stars mark the reef, the channel and the way home.</p>'
      : '')
}
let stickX = 0,
  stickY = 0,
  rise = 0
function reset() {
  keys.clear()
  taps.clear()
  stickX = stickY = rise = 0
  el('stick').children[0].removeAttribute('style')
}
function activate() {
  playing = true
  startAudio(settings.volume * 0.01)
}
function lock() {
  if (matchMedia('(pointer: fine)').matches && !document.pointerLockElement) {
    try {
      canvas.requestPointerLock?.()?.catch(() => {})
    } catch {}
  }
}
function menu(tab = 'dive') {
  paused = true
  reset()
  save()
  if (document.pointerLockElement) document.exitPointerLock()
  el('hud').hidden = true
  el('overlay').hidden = false
  expedition.cancel()
  if (tab === 'decor') {
    if (isWing(room.kind)) stationScreen(run, room)
    else quarters(expedition, room, settings.survival)
  }
  if (tab === 'entries') journal()
  if (tab === 'chart')
    chartScreen(expedition, room.kind === 'sub' || room.kind === 'deck' ? yaw + room.outsideYaw : yaw)
  if (tab === 'pack') {
    if (page === 'locker' && !expedition.near('locker')) page = 'gear'
    renderPack()
  }
  el('overlay').scrollTop = 0
  document.querySelectorAll<HTMLButtonElement>('[data-site]').forEach((b) => {
    const i = Number(b.dataset.site)
    const reason = lockReason(run, i, settings.survival)
    b.disabled = !!reason
    b.title = reason
    b.innerHTML = sites[i].title + (reason ? '<small>' + reason + '</small>' : '')
  })
  for (const [id, btn] of [
    ['dive', 'controls'],
    ['chart', 'maptab'],
    ['decor', 'layout'],
    ['pack', 'gear'],
    ['entries', 'book'],
    ['settings', 'options'],
  ]) {
    el(id).hidden = id !== tab
    el(btn).classList.toggle('chosen', id === tab)
  }
  el('fps').textContent = (gpu ? 'WebGL 2' : 'Software renderer') + '　' + fps + ' FPS'
  ambient(elapsed, 0, settings.volume * 0.002)
}
function resume(capture = true) {
  paused = false
  last = performance.now()
  el('overlay').hidden = true
  el('hud').hidden = false
  activate()
  if (capture) lock()
}
function go(i: number) {
  if (lockReason(run, i, settings.survival)) return
  if (room.active) leaveRoom()
  if (run.flagship) expedition.shelf.park()
  if ((i === 7 || i === 9 || i >= 13 || i === 0) && run.aboard) expedition.vehicle()
  if (i === 8) {
    run.track = run.echoes === 7 ? 'none' : 'vault'
    if (!torch.value) toggleLight()
  }
  if (i === 0 || i === 18) run.track = run.bell < 3 ? 'bell' : 'story'
  if (i === 4 && !settings.survival) run.track = 'story'
  if (i >= 10 && i <= 17) {
    run.track =
      i >= 13 ? (i === 13 ? 'albatross' : i === 14 ? 'ore' : 'caldera') : run.array < 3 ? 'array' : 'watch'
    if (!torch.value) toggleLight()
  }
  const site = sites[i]
  pos.set(site.x, site.y, site.z)
  pitch = site.pitch
  yaw = site.yaw - (i === 0 && camera.aspect < 0.7 ? 0.145 : 0)
  if (i === 18 && !torch.value) toggleLight()
  if (i === 16 || i === 17) {
    run.command = true
    run.aboard = run.flagship = true
    run.berth = -1
    run.course = yaw
    run.carrier = pos.toArray()
    run.track = i === 16 ? 'yard' : 'reach'
    expedition.reach.retreat = 5
  }
  if (i === 15 && run.caldera === 3) {
    pos.set(170, -44, -151)
    pitch = 0.07
  }
  if (i === 16) pitch = -0.245
  if (i === 13) {
    pos.copy(landing(run))
    resolve(pos)
    yaw = run.course + 1.18
    if (!expedition.shelf.boardable()) {
      pos.copy(new V(5.4, 0, 4).applyAxisAngle(up, run.course)).add(new V().fromArray(run.carrier))
      resolve(pos)
    }
  }
  vel.setScalar(0)
  oxygen = tank(run)
  travel = 0
  pulse.value = 1000
  focus = undefined
  save()
  notify(i === 18 && !run.bell ? 'Read the distress buoy at Sunveil Reef' : site.title, 2)
}
let page = 'gear'
function openGear() {
  menu('pack')
}
function renderPack(msg = '') {
  gearScreen(expedition, page, msg)
}
function enterRoom(door: Door) {
  if (door.kind === 'deck' && !run.flagship) {
    if (settings.survival && !run.command && !has(run, 'sub')) {
      notify('Bridge locked · Fabricate the Petrel first', 4)
      return
    }
    if (!expedition.shelf.board()) return
    run.command = true
    run.visits |= 1 << 13
    yaw = run.course
    pitch = 0
    if (run.track === 'albatross') run.track = run.caldera === 3 ? 'ore' : 'caldera'
  }
  room.enter(door, yaw, pitch, styleFor(run, door))
  reset()
  yaw = 0
  pitch = -0.093
  vel.setScalar(0)
  oxygen = tank(run)
  focus = undefined
  warning = ''
  pulse.value = 1000
  cpu?.invalidate()
  note(134, 48, 0.6, 0.13)
  note(465, 530, 0.23, 0.05, 0.32)
  notify(
    door.kind === 'deck'
      ? 'Albatross · Bridge ahead · Open Room for systems'
      : isWing(door.kind)
        ? room.name + ' · Walk to the front console'
        : door.kind === 'passage'
          ? 'Walk to the blue hatch'
          : door.kind === 'pod' || door.kind === 'sub'
            ? room.name + ' · Walk up to a console'
            : room.name + ' · Open Room for corridors',
    3,
  )
  save()
}
function openRoom() {
  if (!room.active || room.kind === 'passage') return
  if (paused && !el('decor').hidden) resume(false)
  else menu('decor')
}
function arrive(i: number) {
  const m = run.structures[i]
  pos.copy(airlock(m))
  room.leave()
  enterRoom({ kind: m.kind as Door['kind'], index: i })
  room.outsideYaw = 0
  room.outsidePitch = -0.12
  save()
}
function depart() {
  const i = room.door!.index
  if (!expedition.powered(run.structures[i])) {
    notify('Dock needs generator power')
    return
  }
  if (!launch(run, i, pos, !settings.survival)) {
    notify('Craft the Petrel in Gear')
    return
  }
  room.leave()
  reset()
  vel.setScalar(0)
  yaw = Math.PI
  pitch = 0
  oxygen = tank(run)
  if (!torch.value) toggleLight()
  cpu?.invalidate()
  note(60, 235, 1.3)
  notify('Petrel online · Q to dock')
  save()
}
function docking() {
  if (!run.aboard || run.flagship || expedition.building) return -1
  return dockNear(run, pos)
}
function walkTo(i: number) {
  const start = room.door!.index
  if (!expedition.grid.neighbors(start).includes(i)) return
  enterRoom({ kind: 'passage', index: start, to: i })
}
el('layout').onclick = openRoom
el('decor').onclick = (event) => {
  const btn = (event.target as Element).closest('button')
  if (!btn || btn.disabled) return
  const data = btn.dataset
  if (data.return) {
    resume(false)
    return
  }
  const reach = expedition.reach
  if (data.replay || data.tone !== undefined) {
    if (room.active || !reach.action()) return
    if (data.replay) {
      reach.play()
      return
    }
    if (reach.answer(+data.tone!)) {
      save()
      resume(false)
      oxygen = tank(run)
      pulse.value = 0
      notify(
        run.songs === 3
          ? 'Oracle attuned · Hull protection online · Check Chart'
          : 'Echo ' + run.songs + ' recorded · Follow the next pearl',
        4,
      )
    } else reach.screen(!reach.played)
    return
  }
  if (!room.door) return
  const idx = room.door.index,
    m = run.structures[idx]
  if (data.room) {
    menu('decor')
    return
  }
  if (data.expand) {
    buildScreen(expedition, idx)
    el('overlay').scrollTop = 0
    return
  }
  if (data.extend) {
    if (extend(expedition, idx, data.extend as Parameters<typeof extend>[2], Number(data.dir))) {
      cpu?.invalidate()
      note(275, 550, 0.95)
      note(550, 825, 0.6, 0.085, 0.22)
      menu('decor')
    } else buildScreen(expedition, idx)
    return
  }
  if (data.guide) {
    run.track = 'bay'
    save()
    resume(false)
    notify('Nearest bay marked on chart')
    return
  }
  if (data.sail && expedition.bays.launch(idx)) {
    room.leave()
    resume(false)
    yaw = 0
    pitch = -0.04
    vel.setScalar(0)
    oxygen = tank(run)
    run.track = m.fixed ? 'reach' : 'story'
    cpu?.invalidate()
    note(72, 235, 1.9)
    save()
    notify('Clamps open · Sail straight ahead')
    return
  }
  if (data.transit !== undefined) {
    const dest = run.structures[+data.transit]
    if (settings.survival && dest?.fixed && !(run.visits & (1 << 16))) return
    if (m.kind === 'relay' && dest?.kind === 'relay' && expedition.powered(m) && expedition.powered(dest)) {
      resume(false)
      arrive(+data.transit)
      note(210, 840, 1.35)
    }
    return
  }
  if (data.system) {
    systemAction(data.system)
    return
  }
  if (data.walk !== undefined) {
    resume(false)
    walkTo(+data.walk)
    return
  }
  if (data.launch) {
    resume(false)
    depart()
    return
  }
  const decor = styleFor(run, room.door)
  if (data.theme !== undefined) decor.theme = +data.theme
  if (data.display !== undefined) decor.display = +data.display
  room.applyDecor(run)
  save()
  note(410, 609, 0.12)
  quarters(expedition, room, settings.survival)
}
function leaveRoom() {
  if (!room.active) return
  yaw = room.outsideYaw
  pitch = room.outsidePitch
  room.leave()
  vel.setScalar(0)
  reset()
  cpu?.invalidate()
  note(60, 170, 0.4)
  notify(run.aboard ? 'At the helm' : 'Hatch sealed')
  save()
}
function hatch() {
  activate()
  if (room.active) {
    if (room.kind === 'passage') arrive(room.door!.index)
    else leaveRoom()
    return
  }
  const door = doorAt(expedition)
  if (door) enterRoom(door)
  else notify('Approach the pod or a habitat, or pilot the Petrel')
}
el('hatch').onclick = hatch
function systemAction(action: string) {
  const kind = room.kind
  if (!kind) return
  if (action === 'back') {
    resume(false)
    return
  }
  if (action === 'helm' || action === 'sea') {
    resume(false)
    leaveRoom()
    if (action === 'sea') pilot()
    return
  }
  if (action === 'ore' || action === 'route') {
    run.track = action === 'route' ? 'caldera' : 'ore'
    save()
    resume(false)
    notify('Bearing set · Leave the room to navigate')
    return
  }
  if (action.startsWith('tram') && run.caldera > 0) {
    const i = Number(action.slice(-1))
    resume(false)
    room.leave()
    pos.copy(hatchPoints[i])
    pos.z += 2.2
    yaw = 0
    pitch = 0
    note(56, 270, 0.73, 0.12)
    enterRoom({ kind: wings[i], index: -1 })
    return
  }
  if (action === 'restart' && isWing(kind) && room.station(yaw) === 'Access console') {
    if (useConsole(run, kind)) {
      if (run.caldera === 3) chorus()
      else {
        note(173, 346, 1.3, 0.14)
        note(346, 692, 1.2, 0.095, 0.45)
      }
      room.applyDecor(run)
      cpu?.invalidate()
      save()
      stationScreen(run, room, true)
    }
    return
  }
  if (['refinery', 'engines', 'smelt', 'cutter', 'drive', 'restore'].includes(action)) {
    const result = refine(run, action)
    workshop(
      run,
      ['engines', 'drive', 'restore'].includes(action) ? 'engines' : 'refinery',
      result
        ? (
            {
              smelt: 'Received 3 alloy and 2 quartz',
              cutter: 'Cutter installed',
              drive: 'Drive upgraded',
              restore: 'Vitals restored',
            } as Record<string, string>
          )[action]
        : '',
    )
    if (result) {
      note(83, 454, 0.61)
      save()
    }
    return
  }
  if (kind === 'lab' && !expedition.powered(run.structures[room.door!.index])) return
  const beds = plot(run, room)
  let msg = ''
  if (action.startsWith('reap')) {
    const i = Number(action.slice(-1))
    if (reap(run, beds, i)) {
      msg = 'Harvest collected'
      if (run.caldera === 2 && run.sunbells) {
        msg = 'Sunbell collected · Visit the signal archive'
        run.track = 'caldera'
      }
    }
  } else if (
    ['fruit', 'frond', 'sunbell'].includes(action) &&
    plant(run, beds, beds.indexOf(null), action as Crop)
  ) {
    msg = 'Planted · Resume play to grow'
  }
  if (msg) {
    save()
    note(390, 730, 0.4)
  }
  farmScreen(run, room, msg)
}
function station() {
  const a = room.station(yaw)
  const module = run.structures[room.door!.index]
  switch (a) {
    case 'Access console':
      menu('decor')
      stationScreen(run, room, true)
      return
    case 'Hydroponics':
      menu('decor')
      systemAction('farm')
      return
    case 'Mineral refinery':
      menu('decor')
      systemAction('refinery')
      return
    case 'Engine room':
      menu('decor')
      systemAction('engines')
      return
    case 'Leave Albatross':
      leaveRoom()
      pilot()
      return
    case 'Enter next room':
      arrive(room.door!.to!)
      return
    case 'Go back':
      arrive(room.door!.index)
      return
    case 'Transit network':
    case 'Service dock':
    case 'Launch Petrel':
      openRoom()
      return
    case 'Exit hatch':
      if (room.kind === 'sub') {
        leaveRoom()
        pilot()
      } else if (expedition.grid.neighbors(room.door!.index).length) openRoom()
      else leaveRoom()
      return
    case 'Take helm':
      leaveRoom()
      return
    case 'Navigation chart':
      menu('chart')
      return
    case 'Supplies':
      page = 'use'
      openGear()
      return
    case 'Acoustic survey':
      run.track = 'vault'
      menu('chart')
      return
    case 'Rest and resupply':
      run.health = run.water = run.food = 100
      if (run.age % 720 > 180 && run.age % 720 < 540) run.age = Math.ceil(run.age / 720) * 720
      notify('Supplies restored')
      break
    case 'Medical station':
    case 'Harvest garden':
      if (!module || !expedition.powered(module)) {
        notify('Place a tidal generator within 20 m')
        return
      }
      if (room.kind === 'lab') {
        run.water = run.food = 100
        notify('Food and water restored')
      } else {
        run.health = 100
        notify('Treatment complete')
      }
      break
    default:
      if (room.kind === 'passage') notify('Walk up to a hatch')
      else openRoom()
      return
  }
  note(356, 623, 0.23)
  save()
}
function pilot() {
  if (expedition.building) expedition.cancel()
  if (room.active) {
    const helm = room.kind === 'sub' || room.kind === 'deck'
    leaveRoom()
    if (helm) return
  }
  const wasLarge = run.flagship
  const msg = expedition.vehicle()
  if (wasLarge) {
    yaw = run.course + Math.PI / 2
    pitch = 0
    cpu?.invalidate()
  }
  vel.setScalar(0)
  if (run.aboard && !torch.value) toggleLight()
  note(100, 290, 0.8)
  save()
  notify(msg)
}
function canBoard() {
  if (run.stage === 3 && pos.distanceTo(podPoint) < 6) return false
  if (expedition.near('locker', 3.5)) return false
  return !(run.stage < 3 && pos.distanceTo(expedition.signals[run.stage]) < 6)
}
function interact() {
  activate()
  if (room.active) {
    station()
    return
  }
  if (!expedition.building && nextDrop(run, pos)) {
    if (!recover(run)) {
      run.track = 'bell'
      page = 'gear'
      openGear()
      renderPack('Fabricate a pressure suit to open the bell.')
      return
    }
    oxygen = tank(run)
    if (run.bell === 2 && !torch.value) toggleLight()
    pulse.value = 0
    note(185, 95, 1.15, 0.16)
    note(490, 735, 0.84, 0.1, 0.25)
    save()
    notify(
      [
        '',
        'Follow orange floats past the wreck',
        has(run, 'suit') ? 'Follow the cable to 76 m' : 'Air refilled · Check Gear for the suit',
        'Reserve fitted · +30 s air · Ascend the cable',
      ][run.bell],
      4,
    )
    menu('chart')
    return
  }
  if (!expedition.building && expedition.reach.sample()) {
    pulse.value = 0
    save()
    notify('Living film installed · Both hulls regenerate under way', 5)
    return
  }
  const yard = expedition.reach.action() ? -1 : expedition.bays.nearby()
  if (yard >= 0) {
    const grant = !run.yardGrant && run.structures[yard].fixed
    if (expedition.bays.dock(yard)) {
      arrive(yard)
      notify(
        grant
          ? 'Hull restored · Building supplies received · Open Room'
          : 'Albatross docked · Hull restored · Open Room',
        4,
      )
    } else notify('Power this base with a tidal generator')
    return
  }
  if (!expedition.building && expedition.reach.action()) {
    menu('echo')
    el('decor').hidden = false
    expedition.reach.played = 0
    expedition.reach.play()
    expedition.reach.screen()
    return
  }
  const berth = docking()
  if (berth >= 0) {
    const dock = run.structures[berth]
    if (!expedition.powered(dock)) {
      notify('Power the dock with a generator')
      return
    }
    if (moor(run, berth)) {
      run.health = run.food = run.water = 100
      arrive(berth)
      notify('Petrel docked · Supplies restored')
    }
    return
  }
  if (!expedition.building && expedition.deep.tune()) {
    oxygen = tank(run)
    save()
    if (run.array === 3) {
      notify('Array online · Scan repels predators for 15 s · M for log', 5)
    } else menu('chart')
    return
  }
  const scanIndex = sampleNearby(run, pos)
  if (scanIndex >= 0 && !expedition.building && sample(run, scanIndex)) {
    note(330, 330, 1.7)
    note(494, 494, 1.6, 0.08, 0.23)
    note(660, 660, 1.7, 0.07, 0.48)
    oxygen = tank(run)
    notify(
      run.echoes === 7 ? 'Survey complete · +90 s air capacity' : chamber[scanIndex] + ' · Chime recorded',
      4,
    )
    save()
    return
  }
  const door = doorAt(expedition)
  if (door && door.kind !== 'sub' && !(door.kind === 'deck' && run.flagship) && canBoard()) {
    enterRoom(door)
    return
  }
  if (!expedition.building && expedition.shelf.action()) {
    notify(expedition.shelf.strike())
    pulse.value = 0
    save()
    return
  }
  if (run.flagship && !expedition.building) {
    enterRoom({ kind: 'deck', index: -1 })
    return
  }
  const prev = run.stage
  if (expedition.building) expedition.preview(yaw)
  if (settings.survival && run.stage === 0 && run.bell < 3 && expedition.action() === 'Access signal') {
    run.track = 'bell'
    notify('Recorder locked · Recover the Bellfall transponder', 4)
    return
  }
  const result = expedition.use()
  if (diver && result.startsWith('+') && !run.aboard) {
    diver.grabAt = elapsed
    note(203, 80, 0.3, 0.09)
  }
  if (result.includes('deployed')) cpu?.invalidate()
  if (result === 'Cargo locker') {
    page = 'locker'
    openGear()
    return
  }
  if (result === 'Pod supplies replenished') oxygen = tank(run)
  if (result === 'Petrel online' && !torch.value) toggleLight()
  save()
  if (run.stage > prev) {
    menu('chart')
    return
  }
  notify(result)
  note(380, 690, 0.22)
}
el('use').onclick = interact
el('bag').onclick = openGear
el('gear').onclick = openGear
el('maptab').onclick = el('track').onclick = () => menu('chart')
for (const id of ['pack', 'chart'])
  el(id).onclick = (event) => {
    const b = (event.target as Element).closest('button')
    if (!b || b.disabled) return
    const d = b.dataset
    if (d.suit) {
      page = 'gear'
      openGear()
      return
    }
    if (d.follow) {
      resume()
      return
    }
    if (d.patch === 'hull' || d.patch === 'skiff') {
      if (patch(run, d.patch)) {
        note(205, 612, 0.69)
        save()
        renderPack('Hull patched · ' + run[d.patch] + '%')
      }
      return
    }
    if (d.op === 'parkship') {
      if (room.active) leaveRoom()
      pilot()
      resume(false)
      return
    }
    if (d.page) {
      page = d.page
      renderPack()
      return
    }
    if (d.pin) {
      run.track = settings.survival && d.pin === 'story' && !run.stage && run.bell < 3 ? 'bell' : d.pin
      save()
      resume(false)
      return
    }
    if (room.active && (d.packup !== undefined || (d.make && recipes[d.make].type === 'base'))) {
      renderPack('Exit the cabin before building or packing up')
      return
    }
    if (d.packup !== undefined) {
      if (run.berth === Number(d.packup)) {
        renderPack('Launch the Albatross before packing this bay')
        return
      }
      if (run.docked === Number(d.packup)) {
        renderPack('Launch the Petrel before packing the dock')
        return
      }
      if (expedition.packUp(Number(d.packup))) {
        save()
        cpu?.invalidate()
        renderPack('Module packed · Materials recovered')
      }
      return
    }
    if (d.make) {
      const rec = recipes[d.make]
      if (rec.type === 'base') {
        if (run.aboard) {
          renderPack('Park your vehicle before placing a module')
          return
        }
        expedition.startBuild(d.make as Module)
        expedition.preview(yaw)
        resume(false)
        pitch = -0.48
        notify('Choose a level site · Interact to place')
        return
      }
      if (d.make === 'sub' && run.flagship) {
        renderPack('Exit the Albatross before launching a Petrel')
        return
      }
      if (make(run, d.make)) {
        if (d.make === 'tank') oxygen = tank(run)
        if (d.make === 'beacon') run.track = 'story'
        if (d.make === 'suit' && run.bell === 2) {
          run.track = 'bell'
          notify('Pressure suit fitted · Follow the cable down', 4)
        }
        if (d.make === 'sub') {
          pilot()
          resume(false)
          return
        }
        note(523, 784, 0.52)
        save()
        renderPack(rec.name + (rec.type === 'gear' ? ' equipped' : ' used'))
      }
    }
    if (d.op === 'vehicle') {
      if (room.kind === 'sub') leaveRoom()
      pilot()
      resume(false)
    }
    if ((d.put || d.take) && expedition.near('locker')) {
      const k = (d.put || d.take) as Ore
      const [a, b] = d.put ? [run.bag, run.locker] : [run.locker, run.bag]
      if (a[k] > 0) {
        a[k]--
        b[k]++
        save()
        renderPack()
      }
    }
  }

el('resume').onclick = () => resume()
el('close').onclick = () => resume()
el('controls').onclick = () => menu()
el('book').onclick = () => menu('entries')
el('options').onclick = () => menu('settings')
el('pause').onclick = () => menu()
el('journal').onclick = () => menu('entries')
el('scan').onclick = () => {
  activate()
  scan()
}
el('light').onclick = () => {
  activate()
  toggleLight()
}
for (const b of document.querySelectorAll<HTMLButtonElement>('[data-site]'))
  b.onclick = () => {
    go(Number(b.dataset.site))
    resume(false)
  }
const quality = el('quality') as HTMLSelectElement
quality.selectedIndex = settings.quality
quality.onchange = () => {
  adaptive = 1
  slow = 0
  settings.quality = quality.selectedIndex
  resize()
  save()
}
for (let id of ['volume', 'sensitivity']) {
  const input = el(id) as HTMLInputElement
  input.value = settings[id]
  input.oninput = () => {
    settings[id] = +input.value
    activate()
    ambient(elapsed, 0, settings.volume * 0.01)
    if (id === 'volume') note(440, 330, 0.17)
    save()
  }
}
const survival = el('survival') as HTMLInputElement
survival.checked = settings.survival
survival.disabled = campaign
function mode() {
  el('mode').innerText = settings.survival
    ? 'Visit sites to unlock return trips. Craft the Petrel and board the Albatross in Lantern Quarry to unlock its helm. Surface to refill air. Use Gear for food and water. Below 65 m you need a pressure suit or a sub. A failed dive returns you to the pod with your gear.'
    : 'Peaceful dive. All crafting and missions are available without damage or hunger.'
}
mode()
survival.onchange = () => {
  settings.survival = survival.checked
  oxygen = tank(run)
  mode()
  save()
}
el('fullscreen').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    el('fullscreen').textContent = 'Use browser fullscreen'
  }
}
function look(dx: number, dy: number, touch = false) {
  const gain = settings.sensitivity * 0.000025 * (touch ? 1.9 : 1)
  yaw -= dx * gain
  pitch = clamp(pitch - dy * gain, -1.53, 1.53)
}
let pointer = -1,
  lastX = 0,
  lastY = 0
canvas.onpointerdown = (e) => {
  if (paused) return
  activate()
  pointer = e.pointerId
  lastX = e.clientX
  lastY = e.clientY
  if (e.pointerType === 'mouse') {
    if (!document.pointerLockElement) lock()
    else scan()
  } else canvas.setPointerCapture(pointer)
}
document.addEventListener('pointermove', (e) => {
  if (paused) return
  if (document.pointerLockElement) return
  if (e.pointerId !== pointer) return
  look(e.clientX - lastX, e.clientY - lastY, e.pointerType !== 'mouse')
  lastX = e.clientX
  lastY = e.clientY
})
document.addEventListener('mousemove', (e) => {
  if (!paused && document.pointerLockElement === canvas) look(e.movementX, e.movementY)
})
document.addEventListener('pointerlockchange', () => {
  if (!document.pointerLockElement && !paused) menu()
})
window.addEventListener('pointerup', (e) => {
  if (e.pointerId === pointer) pointer = -1
})
canvas.onpointercancel = () => (pointer = -1)
const stick = el('stick')
stick.onpointerdown = (e) => {
  activate()
  stick.setPointerCapture(e.pointerId)
  const r = stick.getBoundingClientRect()
  const move = (event: PointerEvent) => {
    if (event.pointerId !== e.pointerId) return
    let x = event.clientX - r.left - r.width / 2,
      y = event.clientY - r.top - r.height / 2
    const len = Math.max(37, Math.hypot(x, y))
    stickX = x / len
    stickY = -y / len
    ;(stick.children[0] as HTMLElement).style.transform =
      'translate(' + stickX * 32 + 'px,' + -stickY * 32 + 'px)'
  }
  stick.onpointermove = move
  move(e)
  stick.onlostpointercapture = () => {
    stick.onpointermove = null
    stickX = stickY = 0
    stick.children[0].removeAttribute('style')
  }
}
for (let id of ['up', 'down']) {
  const b = el(id)
  b.onpointerdown = (e) => {
    activate()
    b.setPointerCapture(e.pointerId)
    rise = id === 'up' ? 1 : -1
  }
  b.onlostpointercapture = () => (rise = 0)
}
window.addEventListener('keydown', (e) => {
  if (little.active) {
    if (e.altKey || (e.ctrlKey && !e.code.startsWith('Control')) || e.metaKey || e.code === 'Tab') return
    if (e.code.startsWith('Arrow') && document.activeElement instanceof HTMLElement)
      document.activeElement.blur()
    if (
      (e.code === 'Space' || e.code === 'Enter') &&
      document.activeElement?.matches('#little button:focus-visible')
    )
      return
    e.preventDefault()
    if (!e.repeat) little.key(e.code)
    return
  }
  if (['KeyI', 'KeyM', 'KeyB', 'Tab'].includes(e.code) && !e.metaKey && !e.altKey && !e.ctrlKey) {
    if (paused && e.code === 'Tab') return
    e.preventDefault()
    if (e.repeat) return
    if (e.code === 'KeyB' && room.active) {
      openRoom()
      return
    }
    const tab = e.code === 'KeyM' ? 'chart' : 'pack'
    if (paused && !el(tab).hidden) {
      resume(false)
      return
    }
    page = e.code === 'KeyB' ? 'base' : 'gear'
    menu(tab)
    return
  }
  if (e.code === 'Escape' || e.code === 'KeyP' || e.code === 'KeyJ') {
    if (!e.repeat && !document.pointerLockElement && paused) resume(false)
    else if (!e.repeat && !paused) menu(e.code === 'KeyJ' ? 'entries' : 'dive')
    return
  }
  if (paused || e.metaKey || e.altKey) return
  if (!/^(Key[WASDCEFQVH]|Arrow.*|Shift.*|Control.*|Space)$/.test(e.code)) return
  e.preventDefault()
  if (e.repeat) return
  activate()
  keys.add(e.code)
  taps.add(e.code)
  if (e.code === 'KeyF' && !room.active) toggleLight()
  if (e.code === 'KeyH') hatch()
  if (e.code === 'KeyQ') interact()
  if (e.code === 'KeyV' && (has(run, 'sub') || run.flagship)) pilot()
  if (e.code === 'KeyE') scan()
})
window.addEventListener('keyup', (e) => keys.delete(e.code))
window.addEventListener('blur', () => {
  reset()
  if (playing && !paused) menu()
})
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return
  if (playing && !paused) menu()
  releaseAudio()
})
// Touch joysticks start on pointerdown. Some browsers only grant activation at touchend.
document.addEventListener(
  'touchend',
  () => {
    if (playing && !paused && !little.active && !document.hidden && settings.volume > 0)
      startAudio(settings.volume * 0.01)
  },
  { passive: true },
)
window.addEventListener('pagehide', save)
window.addEventListener('resize', resize)
const down = (...codes: string[]) => Number(codes.some((k) => keys.has(k) || taps.has(k)))
function swim(dt: number) {
  yaw += dt * 1.55 * (down('ArrowLeft') - down('ArrowRight'))
  pitch = clamp(pitch + dt * 1.24 * (down('ArrowUp') - down('ArrowDown')), -1.53, 1.53)
  let side = down('KeyD') - down('KeyA') + stickX
  const fwd = down('KeyW') - down('KeyS') + stickY
  if (room.active) {
    room.move(yaw, pitch, side, fwd, dt)
    oxygen = tank(run)
    ambient(elapsed, 0, settings.volume * 0.01, true)
    return
  }
  const climb = down('Space') - down('ControlLeft', 'ControlRight', 'KeyC') + rise
  const fast = down('ShiftLeft', 'ShiftRight') || Math.hypot(stickX, stickY) > 0.93
  camera.rotation.set(
    pitch + (cpu ? 0 : 0.0025 * sin(elapsed * 1.1)),
    yaw,
    -0.023 * side + (cpu ? 0 : 0.003 * sin(elapsed * 0.7)),
  )
  camera.getWorldDirection(eyeDir.value)
  wish
    .set(cos(yaw) * side, 0, -sin(yaw) * side)
    .addScaledVector(eyeDir.value, fwd)
    .addScaledVector(up, climb)
  wish.clampLength(0, 1).multiplyScalar(speed(run, !!fast))
  if (playing) {
    vel.lerp(wish, 1 - Math.exp(-dt * (run.aboard ? 2.3 : wish.lengthSq() ? 3.8 : 4.5)))
    if (vel.lengthSq() < 0.0001) vel.setScalar(0)
    const n = Math.ceil(dt * (run.aboard ? 105 : 65))
    for (let i = 0; i < n; i++) {
      pos.addScaledVector(vel, dt / n)
      const collision = settings.survival && run.aboard && elapsed >= impactUntil && vel.lengthSq() > 15 ** 2
      if (collision) temp.copy(pos)
      resolve(pos, run.aboard ? 1.36 : 0.39)
      if (collision && temp.sub(pos).dot(vel) > (8 * vel.length() * dt) / n && pos.y < -2) {
        hitVehicle(run, run.flagship ? 12 : 16)
        vel.multiplyScalar(0.19)
        impactUntil = elapsed + 2
        expedition.hit = 1
        note(110, 25, 0.52, 0.25)
        notify('Impact · Hull damaged')
      }
    }
    if (run.flagship) expedition.shelf.drive(yaw)
    else if (expedition.shelf.boat && pos.distanceToSquared(expedition.shelf.boat.position) < 22 ** 2)
      expedition.shelf.keepOutside()
    warning = ''
    if (settings.survival) {
      const refuge = expedition.near('refuge')
      const pod = pos.distanceTo(podPoint) < 5
      const support = lifeSupport(run, dt, -pos.y, oxygen, !!fast, pod || !!refuge)
      if (oxygen > 20 && support.air <= 20) note(305, 198, 1)
      oxygen = support.air
      warning = support.warning
      if (pod || (refuge && expedition.powered(refuge))) run.health = Math.min(100, run.health + dt * 8)
      if (run.health <= 0) {
        run.health = run.water = run.food = 100
        if (!run.flagship && run.docked < 0) run.parked = null
        run.flagship = false
        run.aboard = false
        run.launches++
        go(0)
        pos.set(0, -4.7, 15)
        yaw = Math.PI
        save()
        notify('Recovered at the pod · Equipment retained', 4)
      }
    }
    ambient(elapsed, vel.length(), settings.volume * 0.01)
  }
}
function hud() {
  el('depth').textContent = (-pos.y).toFixed(1)
  el('hud').classList.toggle('surviving', settings.survival)
  el('oxygen').textContent = settings.survival
    ? 'O₂ ' +
      Math.ceil(oxygen) +
      's　HP ' +
      Math.ceil(run.health) +
      '　Food ' +
      Math.ceil(run.food) +
      '　H₂O ' +
      Math.ceil(run.water)
    : ''
  el('surge').style.opacity = String(Math.max(expedition.hit, warning ? 0.35 : 0))
  const door = doorAt(expedition)
  el('hud').classList.toggle('inside', room.active)
  el('layout').hidden = !room.active || room.kind === 'passage'
  el('hatch').hidden = !room.active && !door
  el('hatch').querySelector('span')!.textContent = room.active
    ? room.kind === 'sub' || room.kind === 'deck'
      ? 'Helm'
      : 'Exit'
    : door?.kind === 'sub' || run.flagship
      ? 'Cabin'
      : 'Enter'
  el('cockpit').hidden = !run.aboard || room.active
  if (run.aboard) {
    const integrity = run.flagship ? run.hull : run.skiff
    el('cockpit').classList.toggle('breached', integrity <= 35)
    el('cockpit').classList.toggle('hurt', integrity < 100)
    el('cockpit').querySelector('span')!.textContent =
      (run.flagship ? 'ALBATROSS　' : 'PETREL　') +
      vel.length().toFixed(1) +
      ' m/s' +
      (settings.survival || run[run.flagship ? 'hull' : 'skiff'] < 100
        ? '　Hull ' + run[run.flagship ? 'hull' : 'skiff'] + '%'
        : '')
  }
  if (run.track === 'exit' && mouths.some((n) => pos.distanceTo(nodes[n]) < 4)) {
    run.track = 'story'
    notify('Open water · Vault route complete')
  }
  if (room.active) {
    el('waypoint').hidden = true
    el('track').textContent = room.name
  } else navigation(expedition, yaw, pitch)
  el('oxygen').style.color = oxygen < 20 ? '#ffb270' : 'white'
  const heading = room.kind === 'sub' || room.kind === 'deck' ? yaw + room.outsideYaw : yaw
  const bearing = ((((-heading * 180) / pi) % 360) + 360) % 360
  el('tape').style.transform = 'translateX(' + -bearing * 2.8 + 'px)'
  el('site').textContent = room.active
    ? 'Pressurized'
    : inVault(pos) ||
        ((run.track === 'vault' || run.track === 'exit') && mouths.some((n) => pos.distanceTo(nodes[n]) < 10))
      ? 'Chime Vaults'
      : region(pos)
  const act = room.active
    ? room.station(yaw) === 'Exit hatch' && expedition.grid.neighbors(room.door!.index).length
      ? 'Room connections'
      : room.station(yaw)
    : !expedition.building && nextDrop(run, pos)
      ? nextDrop(run, pos)
      : !expedition.building && expedition.reach.traceable()
        ? 'Sample mother pearl'
        : !expedition.building && expedition.reach.action()
          ? expedition.reach.action()
          : expedition.bays.nearby() >= 0
            ? 'Dock Albatross'
            : !expedition.building && expedition.shelf.action() && (!door || run.aboard)
              ? expedition.shelf.action()
              : docking() >= 0
                ? 'Dock Petrel'
                : !expedition.building && expedition.deep.action()
                  ? expedition.deep.action()
                  : !expedition.building && sampleNearby(run, pos) >= 0
                    ? 'Record chime'
                    : run.flagship
                      ? 'Walk the deck'
                      : door && door.kind !== 'sub' && canBoard()
                        ? 'Enter ' + roomName[door.kind]
                        : expedition.action()
  el('use').classList.toggle('ready', !!act)
  el('use').querySelector('span')!.textContent = expedition.building
    ? 'Place'
    : act.startsWith('Gather')
      ? 'Gather'
      : 'Interact'
  const danger = room.active ? '' : expedition.risk || warning
  if (danger) notify(danger, 0.25)
  else if (!room.active && run.aboard && run[run.flagship ? 'hull' : 'skiff'] <= 35 && elapsed > noticeUntil)
    notify('Drive damaged · Repair in Gear or dock', 1.5)
  if (elapsed > noticeUntil) el('notice').textContent = ''
  focus = room.active ? undefined : target(0.048)
  el('aim').classList.toggle('focus', !!focus || !!act)
  el('hint').textContent =
    act && act !== 'Walk the deck'
      ? (matchMedia('(pointer:coarse),(max-width:760px)').matches ? '◇  ' : 'Q   ') + act
      : focus && playing
        ? scanned.has(focus.id)
          ? species[focus.id][0]
          : 'Scan'
        : ''
}
let impactUntil = 0
let last = 0,
  stamp = 0,
  autosave = 0,
  first = true
function loop(now: number) {
  requestAnimationFrame(loop)
  if ((paused && !little.active) || document.hidden) {
    last = now
    stamp = now
    frames = 0
    return
  }
  const previousAge = run.age
  const raw = first ? 0 : Math.max(0, (now - last) * 0.001)
  const dt = Math.min(0.48, raw)
  // Avoid slowing down the expedition clock on slow GPU frames.
  if (playing && !little.active) run.age += Math.min(raw, 2) - dt
  if (gpu && raw > 0) {
    slow = raw > 0.055 ? slow + 1 : Math.max(0, slow - 1)
    fastFrames = raw < 0.026 ? fastFrames + 1 : 0
    if (slow >= 6 && adaptive > 0.43) {
      adaptive = Math.max(0.42, adaptive * (raw > 0.15 ? 0.65 : 0.85))
      slow = 0
      resize()
    } else if (fastFrames >= 180 && adaptive < 1) {
      adaptive = Math.min(1, adaptive + 0.08)
      fastFrames = 0
      resize()
    }
  }
  last = now
  elapsed += dt
  if (little.active) {
    little.update(dt, elapsed)
    const buddy = little.buddy
    buddy.sea.visible = little.swimming
    if (little.inStory) {
      bloom.value.w = 0
      little.storyFrame(camera, dt)
    } else if (little.atHome) {
      bloom.value.w = 0
      little.roomFrame(camera, dt)
    } else if (little.watching) {
      bloom.value.w = 0
      little.observe(camera, Math.min(raw, 1))
    } else if (little.swimming) buddy.move(camera, dt)
    else if (little.exploring) {
      // Keep the current seabed resident while browsing the map or pausing.
      pos.copy(buddy.position)
      camera.rotation.set(buddy.pitch, buddy.yaw, 0, 'YXZ')
    } else {
      bloom.value.w = 0
      pos.set(0, -5.85, 12)
      camera.rotation.set(-0.11, 0, 0)
    }
    daylight.value = 1
    update(elapsed, travel + buddy.time, Math.min(dt, 0.12), adaptive < 0.64 ? 18 : 27, true)
    // The first streamed frame after a map jump can add new rock colliders.
    if (little.swimming) {
      resolve(pos, 0.52)
      pos.y = Math.min(-1, pos.y)
      if (pos.x > 124 && pos.z < -100 && pos.z > -160) expedition.shelf.keepOutside(true)
      buddy.position.copy(pos)
      camera.updateMatrixWorld()
    }
    torch.value = little.exploring ? clamp((-pos.y - 10) / 19, 0, 0.92) : 0
    soundings(pos, elapsed, 3, false)
    showVaults(scene, pos, elapsed, run)
    expedition.visitWithPip(elapsed)
    if (little.swimming) little.follow(camera, dt)
    // updateLife restores visibility on the next frame. Keep wild swimmers clear of the close-up.
    if (little.watching || little.atHome || little.inStory)
      for (const obj of scene.children)
        if (obj.userData.species || (obj instanceof T.InstancedMesh && obj.material.name === 'FISH'))
          obj.visible = false
    if (gpu) {
      gpu.render(scene, camera)
      little.draw(gpu, dt, elapsed)
    } else cpu!.render(scene, camera)
    return
  }
  if (playing) travel += dt
  pulse.value += dt * 21
  // Bound integration steps so boosting remains safe across slow frames.
  const steps = Math.max(1, Math.ceil(dt / 0.06))
  for (let i = 0; i < steps; i++) {
    swim(dt / steps)
    taps.clear()
  }
  update(
    elapsed,
    travel,
    playing ? Math.min(dt, 0.12) : 0,
    adaptive < 0.64 ? 18 : [24, 34, 43][settings.quality],
  )
  expedition.update(elapsed, playing ? dt : 0, yaw, settings.survival && !room.active)
  if (playing && Math.floor(previousAge) !== Math.floor(run.age)) {
    const ready = (beds: typeof run.beds) =>
      beds.some((b) => b && Math.ceil(b.ready) > previousAge && Math.ceil(b.ready) <= run.age)
    const where = ready(run.nursery)
      ? 'Seed nursery'
      : ready(run.beds)
        ? 'Albatross'
        : run.structures.some((s) => s.beds && ready(s.beds))
          ? 'Observation lab'
          : ''
    if (where) {
      note(659, 659, 0.77, 0.05)
      note(988, 988, 1, 0.04, 0.21)
      notify(where + ' · Harvest ready')
    }
  }
  if (playing && !room.active) visit(run, pos)
  soundings(pos, elapsed, run.bell, playing && !room.active)
  showVaults(scene, pos, elapsed, run)
  hud()
  let view = camera
  let shell: T.Object3D | null = null
  if (room.active) {
    view = oceanView.copy(camera, false)
    shell = room.view(expedition, view)
    view.getWorldDirection(eyeDir.value)
  }
  const panel = room.active || run.aboard
  if (run.aboard && !room.active)
    room.helm(view.aspect, vel.length(), elapsed, run.flagship ? run.deckDecor : run.subDecor, run.flagship)
  if (gpu) {
    gpu.render(scene, view)
    if (!panel && !expedition.building) diver?.render(gpu, elapsed, dt, view.aspect, vel.length())
    if (panel) {
      gpu.autoClear = false
      gpu.clearDepth()
      gpu.render(room.scene, room.camera)
      gpu.autoClear = true
    }
  } else cpu!.render(scene, view, panel ? room : undefined)
  if (shell) shell.visible = true
  if (first) {
    el('loading').remove()
    first = false
    stamp = now
  }
  frames++
  if (now - stamp >= 1000) {
    fps = Math.round((1000 * frames) / (now - stamp))
    frames = 0
    stamp = now
  }
  if (playing && elapsed - autosave > 6) {
    save()
    autosave = elapsed
  }
}
setup()
installStation(run)
installYard(run)
expedition = new Expedition(scene, run, pos)
resize()
if (Array.isArray(saved.where) && saved.where.length === 6 && saved.where.every(Number.isFinite)) {
  pos.fromArray(saved.where)
  yaw = saved.where[3]
  pitch = saved.where[4]
  oxygen = saved.where[5]
  if (field(pos.x, pos.y, pos.z) < 0) {
    // A dive saved before the vaults existed can now be inside the ridge.
    for (let i = 0; i < 65 && field(pos.x, pos.y, pos.z) < 0.5; i++) pos.y = Math.min(-0.3, pos.y + 1)
  }
  resolve(pos)
  const c = saved.cabin
  let door = doorAt(expedition)
  if (c && isWing(c.kind) && pos.distanceTo(hatchPoints[wings.indexOf(c.kind)]) < 7)
    door = { kind: c.kind, index: -1 }
  if (c && Number.isInteger(c.index) && run.structures[c.index]) {
    if (c.kind === 'passage' && expedition.grid.neighbors(c.index).includes(c.to))
      door = { kind: 'passage', index: c.index, to: c.to }
    else if (run.structures[c.index].kind === c.kind && ['refuge', 'relay', 'dock', 'lab'].includes(c.kind))
      door = { kind: c.kind, index: c.index }
  }
  if (
    c &&
    door &&
    door.kind === c.kind &&
    door.index === c.index &&
    [c.x, c.z, c.yaw, c.pitch].every(Number.isFinite)
  ) {
    room.enter(door, c.yaw, c.pitch, styleFor(run, door))
    room.walk.set(c.x, 1.52, c.z)
  }
}
requestAnimationFrame(loop)

if (new URLSearchParams(location.search).has('pip')) littleDive(true)
