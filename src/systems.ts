import type { Run } from './progression.ts'
import type { Interior } from './interior.ts'
import { el } from './ui.ts'
import {
  garden,
  plants,
  step,
  tasks,
  wingNames,
  wings,
  isWing,
  files,
  type Garden,
  type Crop,
} from './voyage.ts'

const button = (id: string, title: string, sub = '', disabled = false) =>
  '<button class="connection" data-system="' +
  id +
  '" ' +
  (disabled ? 'disabled' : '') +
  '>' +
  title +
  '<small>' +
  sub +
  '</small></button>'
const label = (text: string) => '<p class="caption">' + text + '</p>'
const heading = (text: string, note: string) =>
  '<div class="roomline"><strong>' + text + '</strong><small>' + note + '</small></div>'
const back = button('back', 'Back to room')
export function plot(r: Run, room: Interior): Garden {
  if (room.kind === 'nursery') return r.nursery
  if (room.kind === 'lab') return (r.structures[room.door!.index].beds ??= garden())
  return r.beds
}
export function shortcut(r: Run, room: Interior, power: boolean) {
  if (room.kind === 'lab') return button('farm', 'Hydroponics', power ? 'Tend beds' : 'Needs power', !power)
  if (room.kind !== 'deck') return ''
  return (
    button('helm', 'Take helm', 'Bridge') +
    button('farm', 'Hydroponics', 'Port · Aft') +
    button('refinery', 'Mineral refinery', 'Port · Forward') +
    button('engines', 'Engine room', 'Aft') +
    button('sea', 'Leave Albatross', 'Starboard hatch')
  )
}
function sprout(crop: Crop, progress: number) {
  const color = { frond: '#78fbc2', fruit: '#ffd87a', sunbell: '#ff9cdc' }[crop]
  const bloom = crop !== 'frond' && progress > 0.65
  let body = ''
  for (let i = 0; i < 7; i++) {
    body +=
      '<path d="M30 56 Q15 30 30 ' +
      (4 + Math.abs(i - 3) * 7) +
      ' Q40 34 30 56" transform="rotate(' +
      (i - 3) * 18 +
      ' 30 56)" opacity="' +
      (0.52 + i * 0.07) +
      '"/>'
  }
  return (
    '<svg aria-hidden="true" viewBox="0 0 60 62"><g fill="' +
    color +
    '" transform="translate(0 ' +
    (1 - progress) * 32 +
    ') scale(1 ' +
    (0.43 + progress * 0.57) +
    ')">' +
    body +
    (bloom
      ? '<circle cx="30" cy="10" r="8" fill="#fff5ba"/><circle cx="14" cy="21" r="5"/><circle cx="46" cy="21" r="5"/>'
      : '') +
    '</g></svg>'
  )
}
export function farmScreen(r: Run, room: Interior, msg = '') {
  const beds = plot(r, room),
    full = beds.every(Boolean)
  const trays = beds
    .map((a, i) => {
      if (!a) return '<div class="tray">Empty bed</div>'
      const done = r.age >= a.ready,
        f = Math.min(1, (r.age - a.start) / (a.ready - a.start))
      return (
        '<button class="tray" data-system="reap' +
        i +
        '" ' +
        (done ? '' : 'disabled') +
        '>' +
        sprout(a.crop, f) +
        plants[a.crop].name +
        '<small>' +
        (done ? 'Harvest ×' + plants[a.crop].yield : Math.ceil(a.ready - r.age) + ' s') +
        '</small><i style="width:' +
        100 * f +
        '%"></i></button>'
      )
    })
    .join('')
  const options = (Object.keys(plants) as Crop[])
    .map((c) => {
      const p = plants[c],
        have = c === 'sunbell' ? r.caldera >= 2 : r.bag[c] > 0
      return button(
        c,
        'Plant ' + p.name.toLowerCase(),
        (c === 'sunbell'
          ? have
            ? 'Free cutting'
            : 'Visit nursery'
          : have
            ? 'Use 1 of ' + r.bag[c]
            : 'Need 1') +
          ' · ' +
          p.time * (r.climate ? 0.5 : 1) +
          ' s',
        full || !have,
      )
    })
    .join('')
  el('decor').innerHTML =
    heading('Hydroponics', r.sunbells + (r.sunbells === 1 ? ' sunbell' : ' sunbells')) +
    '<div class="beds">' +
    trays +
    '</div><p class="helper">' +
    (msg || 'Crops grow during play. Return to these beds to harvest.') +
    '</p>' +
    options +
    back
}
export function workshop(r: Run, mode: string, msg = '') {
  el('decor').innerHTML =
    heading(mode === 'engines' ? 'Engine room' : 'Mineral refinery', r.iridium + ' iridium') +
    '<p class="helper">' +
    (msg || 'Mine the violet and turquoise crystals in Lantern Quarry. Use Interact three times per seam.') +
    '</p>' +
    (mode === 'engines'
      ? button(
          'drive',
          'Boost to 30 m/s',
          r.drive ? 'Installed' : '3 iridium · 2 alloy',
          r.drive || r.iridium < 3 || r.bag.alloy < 2,
        ) + button('restore', 'Restore vitals', '1 sunbell', r.sunbells <= (r.caldera === 2 ? 1 : 0))
      : button('smelt', 'Smelt 3 alloy + 2 quartz', '1 iridium', !r.iridium) +
        button(
          'cutter',
          'Single-pass cutter',
          r.cutter ? 'Installed' : '2 iridium · 1 quartz',
          r.cutter || r.iridium < 2 || r.bag.quartz < 1,
        )) +
    button('ore', 'Track a seam') +
    back
}
export function instructions(r: Run) {
  return [
    r.iridium >= 2
      ? 'Take your iridium to the front console in the west turbine hall.'
      : 'Visit Lantern Quarry. Use Interact three times at a glowing crystal to mine two iridium.',
    'Visit the east nursery to recover the last live cutting.',
    'Plant a free sunbell cutting in the nursery, a powered lab or the Albatross. Harvest it after 32 seconds of play.',
    'Bring one sunbell to the central signal archive.',
    'The reef is singing again. New crops grow twice as fast.',
  ][step(r)]
}
export function stationScreen(r: Run, room: Interior, consoleAccess = false, msg = '') {
  const w = room.kind
  if (!isWing(w)) return
  const idx = wings.indexOf(w)
  const ready = r.caldera === idx && (idx === 0 ? r.iridium >= 2 : idx === 1 || r.sunbells > 0)
  const done = r.caldera > idx
  const travel = wings
    .map((a, j) => (j === idx ? '' : button('tram' + j, wingNames[a], ['West', 'East', 'Center'][j])))
    .join('')
  el('decor').innerHTML =
    heading(wingNames[w], done ? 'Online' : 'Emergency power') +
    label(tasks[step(r)]) +
    '<p>' +
    (msg || instructions(r)) +
    '</p>' +
    (done
      ? label(files[idx][0]) + '<p>' + files[idx][1] + '</p>'
      : consoleAccess
        ? button(
            'restart',
            ['Repair turbine', 'Recover cutting', 'Play the chorus'][idx],
            ['2 iridium', 'Seed bank', '1 sunbell'][idx],
            !ready,
          )
        : '<p class="helper">Walk to the front console and press Interact.</p>') +
    (w === 'nursery' && done ? button('farm', 'Hydroponics', 'Tend beds') : '') +
    (r.caldera ? label('Station tram') + travel : '') +
    button('route', 'Track objective') +
    back
}
