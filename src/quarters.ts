import { yardControls } from './yard.ts'
import { shortcut } from './systems.ts'
import { roomName, styleFor, type Interior, type Room } from './interior.ts'
import type { Expedition } from './expedition.ts'
import { has } from './progression.ts'
import { gap } from './network.ts'
import { el } from './ui.ts'

export function quarters(e: Expedition, room: Interior, survival: boolean) {
  const d = room.door!
  const r = e.r,
    m = r.structures[d.index]
  const theme = styleFor(r, d)
  const choices = (id: 'theme' | 'display', labels: string[]) =>
    '<div class="finish">' +
    labels
      .map(
        (name, i) =>
          '<button data-' +
          id +
          '="' +
          i +
          '" aria-pressed="' +
          (theme[id] === i) +
          '">' +
          (id === 'theme'
            ? '<i style="background:' + ['#ffc075', '#52e3ef', '#ed8ad9', '#ffc434'][i] + '"></i>'
            : '') +
          name +
          '</button>',
      )
      .join('') +
    '</div>'
  const dock = d.kind === 'dock'
  const launchable = has(r, 'sub') || (!survival && m?.fixed)
  const powered = m && e.powered(m)
  const rooms = e.grid.neighbors(d.index)
  const docked = r.docked === d.index && dock
  const linkList = rooms
    .map((i) => {
      const a = r.structures[i]
      return (
        '<button class="connection" data-walk="' +
        i +
        '">' +
        roomName[a.kind as Room] +
        '<small>' +
        Math.round(gap(m, a)) +
        ' m</small></button>'
      )
    })
    .join('')
  el('decor').innerHTML =
    '<div class="roomline"><strong>' +
    room.name +
    '</strong><small>' +
    (m ? (powered ? 'Power online' : 'No generator') : 'Cabin power') +
    '</small></div>' +
    shortcut(r, room, !!powered) +
    yardControls(e, d.index, survival) +
    (dock
      ? '<button id="depart" class="connection" data-launch="1" ' +
        (powered && launchable ? '' : 'disabled') +
        '>' +
        (docked
          ? 'Undock Petrel'
          : has(r, 'sub')
            ? 'Launch Petrel'
            : launchable
              ? 'Claim and launch Petrel'
              : 'Craft the Petrel in Gear') +
        '</button>' +
        (!powered
          ? '<p>Connect a generator within 20 m.</p>'
          : launchable && !has(r, 'sub')
            ? '<p class="helper">Peaceful mode includes a free Petrel at Tidewatch. Claiming it adds it to your gear permanently.</p>'
            : '')
      : '') +
    (m
      ? '<p class="caption">Walk through a corridor</p>' +
        (linkList || '<p>Build a lab, shelter or dock 9–16 m away on level ground to connect it.</p>')
      : '') +
    '<p class="caption">Cabin finish</p>' +
    choices('theme', ['Pearl', 'Lagoon', 'Orchid', 'Carbon']) +
    '<p class="caption">Console display</p>' +
    choices('display', ['Clear', 'Plants', 'Crystals', 'Orrery']) +
    '<button class="connection" data-return="1">Back to room</button>'
}
