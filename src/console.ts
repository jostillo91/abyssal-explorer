import { drops, bearings, messages, missing } from './descent.ts'
import { aurora, bayPoint } from './yard.ts'
import { replies, verses, cradle } from './reach.ts'
import { files, tasks, step, vessel, hatchPoints } from './voyage.ts'
import { instructions } from './systems.ts'
import { buried, nodes, links, chimes, mouths, vaultPin, chamber, traces, inVault } from './vaults.ts'
import { stationSite } from './network.ts'
import { receivers, calls, logs } from './hadal.ts'
import { V, pi, cos, sin, clamp } from './ocean.ts'
import { Expedition, podPoint, colors, type Point } from './expedition.ts'
import { has, recipes, affordable, materials, objective, records, type Ore } from './progression.ts'
import { el } from './ui.ts'
import { floor } from './world.ts'

const ores = Object.keys(materials) as Ore[]
export function destination(e: Expedition): [string, Point] | undefined {
  const r = e.r,
    id = r.track
  if (id === 'bell' && r.bell < 3) {
    if (r.bell === 1 && e.pos.z > -27 && e.pos.x < 14) return ['Follow the floats', new V(7, -6, -32)]
    if (r.bell === 2) {
      if (!has(r, 'suit')) {
        const need = missing(r, 'suit')
        const n = need ? e.nearest(need) : undefined
        return n ? ['Suit · ' + materials[n.kind], n.p] : ['Craft pressure suit in Gear', e.pos]
      }
      if (e.pos.y > -28 && Math.hypot(e.pos.x - 26, e.pos.z + 58) > 5.5)
        return ['Over the chasm', new V(26, -23, -58)]
    }
    return [bearings[r.bell], drops[r.bell]]
  }
  if (id === 'story' && r.bell === 3 && e.pos.y < -23 && Math.hypot(e.pos.x - 26, e.pos.z + 58) < 16)
    return ['Ascend the cable', new V(26, -18, -58)]
  if (id === 'story' && r.stage === 1 && !has(r, 'sub')) {
    const need = missing(r, 'sub')
    const n = need ? e.nearest(need) : undefined
    return n ? ['Petrel · ' + materials[n.kind], n.p] : ['Craft Petrel in Gear', e.pos]
  }
  if (id === 'cradle' && r.songs === 3) return ['Mother pearl', cradle]
  if (id === 'yard') return ['Aurora Yard', aurora]
  if (id === 'reach')
    return r.songs < 3 ? [verses[r.songs], e.reach.points[r.songs]] : ['Oracle', e.reach.head]
  if (id === 'bay') {
    const a = r.structures
      .filter((m) => m.bay)
      .sort((a, b) => bayPoint(a).distanceToSquared(e.pos) - bayPoint(b).distanceToSquared(e.pos))[0]
    if (a) return ['Service bay', bayPoint(a)]
  }
  if (['albatross', 'ore', 'caldera'].includes(id)) return e.shelf.pin()
  if (id === 'story' && r.stage === 2 && !has(r, 'beacon')) {
    const need = r.bag.ember < 2 ? 'ember' : r.bag.quartz < 2 ? 'quartz' : null
    if (need) {
      const ore = e.nearest(need)
      if (ore) return ['Amplifier · ' + materials[need], ore.p]
    }
    return ['Craft amplifier in Gear', e.pos]
  }
  if (id === 'story' && r.stage < 4) return [objective(r), e.signals[r.stage]]
  if (id === 'vault' || id === 'exit') return vaultPin(r, e.pos)
  if (id === 'array' && r.array < 3) return [calls[r.array], receivers[r.array]]
  if (id === 'watch' || id === 'array') return ['Tidewatch', stationSite]
  if (id === 'home') return ['Escape pod', podPoint]
  if (id === 'ship' && r.parked) return ['Petrel', new V().fromArray(r.parked)]
  if (id.startsWith('base')) {
    const a = r.structures[Number(id.slice(4))]
    if (a) return [recipes[a.kind].name, new V(a.x, a.y + 1, a.z)]
  }
  if (ores.includes(id as Ore)) {
    const n = e.nearest(id as Ore)
    if (n) return [materials[n.kind], n.p]
  }
}
function distance(p: Point, q: Point) {
  const angle = Math.atan2(q.x - p.x, p.z - q.z)
  return (
    ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][(Math.round((angle * 4) / pi) + 8) % 8] +
    '　' +
    Math.round(p.distanceTo(q)) +
    ' m'
  )
}
export function navigation(e: Expedition, yaw: number, pitch: number) {
  const r = e.r,
    target = destination(e),
    marker = el('waypoint'),
    line = el('track')
  marker.hidden = true
  if (!target) {
    line.textContent = r.stage === 4 ? 'Rescue complete' : 'Chart'
    return
  }
  const [name, q] = target,
    p = e.pos
  const angle = Math.atan2(q.x - p.x, p.z - q.z) + yaw
  const d = p.distanceTo(q)
  const compact = innerWidth < 760
  line.textContent = q === p ? name : name + '　·　' + distance(p, q)
  if (r.track === 'reach' && r.songs === 3 && d < 40) return
  if (
    d > (r.track === 'bell' ? 4.65 : r.track === 'vault' || r.track === 'exit' ? 3.8 : 6.2) &&
    Math.cos(angle) > 0.35
  ) {
    marker.hidden = false
    const h = Math.atan2(q.y - p.y, Math.hypot(q.x - p.x, q.z - p.z)) - pitch
    const scale = (innerHeight * 0.5) / Math.tan(((innerWidth / innerHeight < 0.92 ? 78 : 65) * pi) / 360)
    marker.style.left = clamp(innerWidth * 0.5 + Math.tan(angle) * scale, 40, innerWidth - 40) + 'px'
    marker.style.top =
      clamp(
        innerHeight * 0.5 - Math.tan(clamp(h, -1.5, 1.5)) * scale,
        compact ? 185 : 135,
        innerHeight * (compact ? 0.73 : 0.84),
      ) + 'px'
    marker.textContent =
      d < 8 || (Math.abs(angle) < 0.09 && Math.abs(h) < 0.15) ? '' : Math.round(-q.y) + ' m deep'
  }
}
export function gearScreen(e: Expedition, page: string, feedback: string) {
  const r = e.r,
    locker = !!e.near('locker')
  const stock = ores
    .map(
      (k) =>
        '<button data-pin="' +
        k +
        '" title="Track ' +
        materials[k] +
        '"><i style="background:' +
        colors[k] +
        '"></i><strong>' +
        r.bag[k] +
        '</strong>' +
        materials[k] +
        '</button>',
    )
    .join('')
  const row = (id: string) => {
    if (id === 'sub' && r.flagship) return ''
    const rec = recipes[id],
      owned = has(r, id),
      missing = (rec.stage || 0) > r.stage
    const cost = Object.entries(rec.cost)
      .map(
        ([k, n]) =>
          '<span class="' +
          (r.bag[k as Ore] < n ? 'missing' : '') +
          '">' +
          n +
          ' ' +
          materials[k as Ore] +
          '</span>',
      )
      .join(' · ')
    const status = missing ? (rec.stage === 1 ? 'Find the kelp recorder' : 'Restore the thermal relay') : cost
    return (
      '<div class="recipe"><div><b>' +
      rec.name +
      '</b><small>' +
      rec.info +
      '</small>' +
      (owned ? '' : '<em>' + status + '</em>') +
      '</div>' +
      (owned && id === 'sub'
        ? '<button data-op="vehicle">' + (r.aboard ? 'Exit' : 'Pilot') + '</button>'
        : '<button data-make="' +
          id +
          '" ' +
          (!affordable(r, id) ? 'disabled' : '') +
          '>' +
          (owned ? 'Equipped' : rec.type === 'base' ? 'Place' : rec.type === 'use' ? 'Use' : 'Craft') +
          '</button>') +
      '</div>'
    )
  }
  const content = Object.keys(recipes)
    .filter((id) => recipes[id].type === page)
    .sort((a, b) => {
      const first = r.bell === 2 && !has(r, 'suit') ? 'suit' : r.stage === 1 ? 'sub' : ''
      return Number(b === first) - Number(a === first)
    })
    .map(row)
    .join('')
  const deployed =
    page !== 'base'
      ? ''
      : r.structures
          .map((a, i) => {
            const d = e.pos.distanceTo(new V(a.x, a.y + 1.5, a.z))
            if (a.fixed || (d > 7 && !buried(a))) return ''
            const state = buried(a)
              ? 'Inside new terrain'
              : a.kind === 'refuge' || a.kind === 'lab' || a.kind === 'relay' || a.kind === 'dock'
                ? e.powered(a)
                  ? 'Powered'
                  : 'No power'
                : 'Deployed'
            return (
              '<div class="recipe"><div><b>' +
              recipes[a.kind].name +
              '</b><small>' +
              state +
              ' · ' +
              Math.ceil(d) +
              ' m · Full refund</small></div><button data-packup="' +
              i +
              '">Pack up</button></div>'
            )
          })
          .join('')
  const storage = ores
    .map(
      (k) =>
        '<div class="transfer"><span>' +
        materials[k] +
        ' · ' +
        r.locker[k] +
        ' stored</span><button data-put="' +
        k +
        '" ' +
        (!r.bag[k] ? 'disabled' : '') +
        '>Store</button><button data-take="' +
        k +
        '" ' +
        (!r.locker[k] ? 'disabled' : '') +
        '>Take</button></div>',
    )
    .join('')
  const damage = (['hull', 'skiff'] as const)
    .map((k) =>
      r[k] >= 100
        ? ''
        : '<div class="recipe"><div><b>' +
          (k === 'hull' ? 'Albatross' : 'Petrel') +
          ' · ' +
          r[k] +
          '% hull</b><small>' +
          (r[k] === 0 ? 'Auxiliary drive only' : r[k] <= 35 ? 'Boost offline' : 'Hull damaged') +
          ' · 1 alloy repairs 40%</small></div><button data-patch="' +
          k +
          '" ' +
          (!r.bag.alloy ? 'disabled' : '') +
          '>Repair</button></div>',
    )
    .join('')
  el('pack').innerHTML =
    '<div class="stock">' +
    stock +
    '</div><p class="helper">' +
    (feedback || 'Select a material to track the nearest deposit.') +
    '</p><div class="categories">' +
    Object.entries({
      gear: 'Equipment',
      base: 'Build',
      use: 'Supplies',
      ...(locker ? { locker: 'Locker' } : {}),
    })
      .map(
        ([k, v]) =>
          '<button data-page="' + k + '" class="' + (k === page ? 'chosen' : '') + '">' + v + '</button>',
      )
      .join('') +
    '</div>' +
    (page === 'gear'
      ? '<div class="recipe"><div><b>Albatross</b><small>' +
        r.iridium +
        ' iridium · ' +
        r.sunbells +
        (r.sunbells === 1 ? ' sunbell' : ' sunbells') +
        '</small></div>' +
        (r.flagship
          ? '<button data-op="parkship">Park</button>'
          : '<button data-pin="albatross">Locate</button>') +
        '</div>'
      : '') +
    (page === 'gear' ? damage : '') +
    deployed +
    (page === 'locker' && locker ? storage : content) +
    (page === 'use'
      ? '<p>Health ' +
        Math.ceil(r.health) +
        '　Food ' +
        Math.ceil(r.food) +
        '　Water ' +
        Math.ceil(r.water) +
        '</p>'
      : '') +
    (page === 'base'
      ? '<p class="helper">Place rooms 9–16 m apart over open sand. The preview shows when a corridor will connect. Confirm with Interact or open Gear to cancel.</p>'
      : '')
}
let bathymetry: HTMLCanvasElement
function drawChart(e: Expedition, yaw: number) {
  const canvas = el('survey') as HTMLCanvasElement,
    ctx = canvas.getContext('2d')!
  const w = canvas.width,
    h = canvas.height
  if (!bathymetry) {
    bathymetry = document.createElement('canvas')
    bathymetry.width = w
    bathymetry.height = h
    const background = bathymetry.getContext('2d')!,
      pixels = background.createImageData(w, h)
    for (let y = 0, k = 0; y < h; y++)
      for (let x = 0; x < w; x++, k += 4) {
        const depth = -floor(x / 1.325 - 119, y / 0.82 - 930),
          v = 1 - Math.min(1, depth / 680)
        const line = depth % 8 < 0.48 ? 22 : 0
        pixels.data[k] = 4 + 15 * v
        pixels.data[k + 1] = 20 + 93 * v + line
        pixels.data[k + 2] = 45 + 86 * v + line
        pixels.data[k + 3] = 255
      }
    background.putImageData(pixels, 0, 0)
    background.strokeStyle = '#b5eeee26'
    for (let x = 0; x < w; x += 80) background.strokeRect(x, 0, 80, h)
    for (let y = 0; y < h; y += 80) background.strokeRect(0, y, w, 80)
    background.fillStyle = '#b7fffaad'
    background.font = '600 20px sans-serif'
    background.textAlign = 'center'
    for (const [name, y] of [
      ['NOCTURNE REACH', 42],
      ['AURORA YARD', 135],
      ['MIDNIGHT ARRAY', 240],
      ['EMBER RIFT', 320],
      ['GHOST FOREST', 406],
      ['SIREN TRENCH', 487],
      ['CINDER VENTS', 567],
      ['RIBBON FOREST', 627],
      ['STARFALL BASIN', 693],
      ['SUNVEIL REEF', 750],
    ] as const)
      background.fillText(name, 158, y)
    background.textAlign = 'left'
    background.fillText('BELLFALL', 207, 717)
    background.textAlign = 'center'
    background.fillText('CALDERA', 382, 584)
    background.fillText('QUARRY', 382, 682)
  }
  ctx.drawImage(bathymetry, 0, 0)
  const xy = (p: Point): [number, number] => [157.675 + 1.325 * p.x, 762.6 + 0.82 * p.z]
  const dot = (p: Point, c: string, n = 8) => {
    ctx.fillStyle = c
    ctx.beginPath()
    ctx.arc(...xy(p), n, 0, 2 * pi)
    ctx.fill()
  }
  ctx.strokeStyle = '#7fffe3a8'
  ctx.lineWidth = 4
  for (const [a, b] of links) {
    ctx.beginPath()
    ctx.moveTo(...xy(nodes[a]))
    ctx.lineTo(...xy(nodes[b]))
    ctx.stroke()
  }
  for (const i of mouths) dot(nodes[i], '#adefe3', 5)
  chimes.forEach((n, i) => dot(nodes[n], e.r.echoes & (1 << i) ? '#76f7aa' : '#ffd075', 8))
  receivers.forEach((p, i) => dot(p, i < e.r.array ? '#5effc3' : '#ff79b6', 7))
  e.reach.points.forEach((p, i) => dot(p, i < e.r.songs ? '#61fbc4' : '#ffc861', 7))
  for (const a of e.r.structures) if (a.bay) dot(bayPoint(a), '#fbb969', 9)
  dot(podPoint, '#fda663')
  for (const h of hatchPoints) dot(h, '#ffb565', 6)
  dot(vessel(e.r), '#abdeff', 8)
  for (const n of e.shelf.seams) if (e.shelf.available(n.id)) dot(n.p, '#b58afd', 2.7)
  for (const l of e.grid.links) {
    ctx.beginPath()
    ctx.strokeStyle = e.grid.power.has(l.a) ? '#7bfad4' : '#7594a1'
    ctx.lineWidth = 3
    ctx.moveTo(...xy(l.line.start))
    ctx.lineTo(...xy(l.line.end))
    ctx.stroke()
  }
  for (const a of e.r.structures) dot(new V(a.x, a.y, a.z), '#7bfad4', 6)
  for (const p of e.signals.slice(0, 3)) dot(p, '#ffd494', 5)
  const dest = destination(e)
  if (dest && dest[1] !== e.pos) {
    ctx.beginPath()
    ctx.strokeStyle = '#ffdb90'
    ctx.lineWidth = 3
    ctx.setLineDash([9, 9])
    ctx.moveTo(...xy(e.pos))
    ctx.lineTo(...xy(dest[1]))
    ctx.stroke()
    ctx.setLineDash([])
    ctx.beginPath()
    ctx.arc(...xy(dest[1]), 15, 0, 2 * pi)
    ctx.stroke()
  }
  ctx.translate(...xy(e.pos))
  ctx.rotate(-yaw)
  ctx.beginPath()
  ctx.moveTo(0, -20)
  ctx.lineTo(-11, 12)
  ctx.lineTo(0, 7)
  ctx.lineTo(11, 12)
  ctx.closePath()
  ctx.fillStyle = 'white'
  ctx.fill()
}
export function chartScreen(e: Expedition, yaw: number) {
  const r = e.r
  const pin = (id: string, title: string) =>
    '<button data-pin="' + id + '" class="' + (r.track === id ? 'chosen' : '') + '">' + title + '</button>'
  const target = destination(e)
  const report =
    r.bell > 0 &&
    (r.track === 'bell' ||
      (r.bell === 3 && r.track === 'story' && Math.hypot(e.pos.x - 26, e.pos.z + 58) < 18))
  const needsStock = r.bell === 2 && !has(r, 'suit') && !!missing(r, 'suit')
  el('chart').innerHTML =
    (report
      ? '<div class="transmission"><strong>Bellfall　' +
        r.bell +
        ' / 3</strong><p>' +
        (r.bell === 2 && has(r, 'suit')
          ? 'Your suit is ready. Swim above the winch and follow the lit cable down to the bell.'
          : messages[r.bell - 1]) +
        (needsStock ? ' Gather the marked material near the winch.' : '') +
        '</p>' +
        (r.bell === 2 && !has(r, 'suit') && !needsStock
          ? '<button data-suit="1">Open Gear</button>'
          : '<button data-follow="1">Continue dive</button>') +
        '</div>'
      : '') +
    '<div class="survey"><canvas id="survey" width="460" height="808"></canvas><div><strong>' +
    (r.track === 'bell' && r.bell < 3
      ? 'Bellfall Chasm'
      : r.track === 'cradle'
        ? 'Western rift'
        : r.track === 'reach'
          ? 'Nocturne Reach'
          : r.track === 'yard'
            ? 'Aurora Yard'
            : r.track === 'bay'
              ? 'Service bay'
              : r.track === 'caldera'
                ? tasks[step(r)]
                : r.track === 'ore'
                  ? 'Lantern Quarry'
                  : r.track === 'albatross'
                    ? 'Albatross'
                    : r.track === 'array'
                      ? 'Midnight Array'
                      : r.track === 'watch'
                        ? 'Tidewatch'
                        : r.track === 'vault' || r.track === 'exit'
                          ? 'Chime Vaults'
                          : objective(r)) +
    '</strong><p>' +
    (target
      ? target[1] === e.pos
        ? r.flagship && r.track === 'albatross'
          ? 'At the helm'
          : 'Ready to craft in Gear'
        : (![objective(r), 'Aurora Yard', 'Albatross', 'Tidewatch'].includes(target[0])
            ? target[0] + '<br>'
            : '') +
          distance(e.pos, target[1]) +
          '<br>' +
          Math.round(-target[1].y) +
          ' m deep'
      : 'No bearing selected') +
    '</p>' +
    (r.bell < 3 ? pin('bell', 'Bellfall Chasm') : '') +
    pin('story', 'Rescue mission') +
    pin('reach', 'Nocturne Reach') +
    (r.songs === 3 ? pin('cradle', 'Western rift') : '') +
    pin('yard', 'Aurora Yard') +
    pin('bay', 'Nearest bay') +
    pin('caldera', 'Caldera Station') +
    pin('albatross', 'Albatross') +
    pin('ore', 'Iridium') +
    pin('array', 'Midnight Array') +
    pin('watch', 'Tidewatch') +
    pin('home', 'Escape pod') +
    pin('vault', 'Chime Vaults') +
    (inVault(e.pos) ? pin('exit', 'Find exit') : '') +
    (r.parked ? pin('ship', 'Petrel') : '') +
    r.structures
      .map((a, i) =>
        a.fixed
          ? ''
          : pin(
              'base' + i,
              recipes[a.kind].name + ' · ' + Math.round(e.pos.distanceTo(new V(a.x, a.y, a.z))) + ' m',
            ),
      )
      .join('') +
    pin('none', 'Hide marker') +
    '</div></div><p class="helper">North is up　·　Deepest dive ' +
    Math.floor(r.maxDepth) +
    ' m<br>Track individual materials from Gear.</p>' +
    messages
      .slice(0, r.bell)
      .map((m, i) => '<p class="caption">Bellfall · ' + bearings[i] + '</p><p>' + m + '</p>')
      .join('') +
    (r.bell === 3 ? '<p>Reserve installed · +30 seconds of air</p>' : '') +
    '<p class="caption">Nocturne Reach　' +
    r.songs +
    ' / 3</p><p>' +
    (r.songs === 3
      ? r.symbiosis
        ? 'The pearl’s living film repairs your hull as you pilot.'
        : 'Oracle attuned. Follow the Western rift bearing to the mother pearl. Descend to 700 m west of the nursery and collect its living film.'
      : 'At each pearl, use Interact to repeat its call. Scan when the Oracle flashes red. Dock the Albatross at Aurora Yard for repairs and base construction.') +
    '</p>' +
    replies
      .slice(0, r.songs)
      .map((s, i) => '<p class="caption">' + verses[i] + '</p><p>' + s + '</p>')
      .join('') +
    '<p class="caption">Caldera Station　' +
    r.caldera +
    ' / 3</p><p>' +
    instructions(r) +
    '</p>' +
    files
      .slice(0, r.caldera)
      .reverse()
      .map(([name, log]) => '<p class="caption">' + name + '</p><p>' + log + '</p>')
      .join('') +
    '<p class="caption">Midnight Array　' +
    r.array +
    ' / 3</p><p>' +
    (r.array === 3
      ? 'Array online. Repel deep predators for 15 seconds.'
      : calls[r.array] + '. Use Interact at the glowing receiver. Each station refills your tank.') +
    '</p>' +
    logs
      .slice(0, r.array)
      .reverse()
      .map(([label, text]) => '<p class="caption">' + label + '</p><p>' + text + '</p>')
      .join('') +
    '<p class="caption">Chime Vaults　' +
    chimes.filter((_, i) => r.echoes & (1 << i)).length +
    ' / 3</p><p>' +
    (r.echoes === 7
      ? 'Resonant filter installed. Your air tank holds 90 extra seconds.'
      : 'Follow the glowing trail west of Starfall Basin. Record all three chimes to extend your air supply. Each chime refills your tank.') +
    '</p>' +
    chamber
      .map((name, i) =>
        r.echoes & (1 << i) ? '<p class="caption">' + name + '</p><p>' + traces[i] + '</p>' : '',
      )
      .join('') +
    records
      .slice(0, r.stage)
      .reverse()
      .map(([title, log]) => '<p class="caption">' + title + '</p><p>' + log + '</p>')
      .join('')
  drawChart(e, yaw)
}
