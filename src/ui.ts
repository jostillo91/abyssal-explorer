export const species: Record<string, [string, string]> = {
  oracle: [
    'Veilback Oracle',
    'Thirty-four meters of luminous sails carry sound through Nocturne Reach. Its lures turn red to warn intruders away from its eggs. A scanner pulse breaks the charge. Echo all three pearls and it will let you pass.',
  ],
  eel: [
    'Gilt ribbon eel',
    'Gold bands break up the silhouette of this fast hunter in the Ghost Forest. It follows bright lights. A sonar pulse sends it back among the trees.',
  ],
  squid: [
    'Blood squid',
    'At 26 meters long, this animal guards the lowest receiver. Its luminous mantle flashes before the hunting arms reach forward.',
  ],
  siren: [
    'Crown siren',
    'A deep-water hunter drawn to propeller noise. Its lure brightens just before a charge. Go dark and swim away or pulse the scanner to drive it back.',
  ],
  manta: [
    'Reef manta',
    'Paired lobes guide plankton into its wide mouth. The dark spots on its underside form a pattern unique to each ray.',
  ],
  turtle: [
    'Green sea turtle',
    'The broad front flippers provide thrust. Watch for slow climbs toward the surface, where the turtle breathes.',
  ],
  shark: [
    'Grey reef shark',
    'A patrolling predator of the outer reef. Tiny pores around its snout sense electrical signals from nearby prey.',
  ],
  jelly: [
    'Lantern jelly',
    'Each contraction pushes water from the bell. In the grotto, its luminous rim pulses above a curtain of trailing tentacles.',
  ],
  sun: [
    'Sunset anthias',
    'These little orange fish feed on passing plankton. At the first hint of danger the shoal folds back toward the coral.',
  ],
  banner: [
    'Pennant butterflyfish',
    'Dark bands cross the eyes and flank. Among the shifting shadows of a reef they make the head difficult to distinguish.',
  ],
  tang: [
    'Blue surgeonfish',
    'The bright tail keeps the school visible in open water. A small spine at its base gives surgeonfish their name.',
  ],
  helm: [
    'Meridian’s log',
    'The final entry reads “West of the arch, a tunnel lit by living stars. We left the lens there before the storm.”',
  ],
  lens: [
    'Tide lens',
    'Under the salt crust, the lens shows a circle of seven stars. Its longest mark points toward a deep basin to the southeast.',
  ],
  dial: [
    'The star dial',
    'Seven grooves match the stars on the tide lens. A mariner could read the season by watching sunlight cross the stone ring.',
  ],
}
export const sites = [
  { title: 'Sunveil Reef', x: 0, y: -5.85, z: 12, pitch: -0.11, yaw: 0 },
  { title: 'Meridian Wreck', x: 20, y: -7.5, z: -16, pitch: -0.25, yaw: 0.08 },
  { title: 'Lantern Grotto', x: -18.5, y: -10.5, z: -2, pitch: -0.14, yaw: Math.PI / 2 },
  { title: 'Starfall Basin', x: -5, y: -20, z: -43, pitch: -0.14, yaw: 0 },
  { title: 'Ribbon Forest', x: 0, y: -37, z: -123, pitch: -0.34, yaw: 0 },
  { title: 'Cinder Vents', x: -25, y: -78, z: -194, pitch: -0.21, yaw: 0 },
  { title: 'Siren Trench', x: 10, y: -141, z: -284, pitch: -0.18, yaw: 0 },
  { title: 'Escape pod', x: 0, y: -5.2, z: 13, pitch: 0.46, yaw: Math.PI },
  { title: 'Chime Vaults', x: -39, y: -18, z: -57, pitch: 0, yaw: Math.PI / 2 },
  { title: 'Tidewatch', x: 86, y: -6.9, z: 10, pitch: -0.12, yaw: 0 },
  { title: 'Ghost Forest', x: 0, y: -234, z: -404, pitch: -0.24, yaw: 0 },
  { title: 'Ember Rift', x: 25, y: -344, z: -503, pitch: -0.24, yaw: 0 },
  { title: 'Midnight Array', x: -12, y: -444, z: -593, pitch: -0.24, yaw: 0 },
  { title: 'Albatross', x: 159.4, y: -40.75, z: -125.8, pitch: -0.12, yaw: 1.16 },
  { title: 'Lantern Quarry', x: 151, y: -50, z: -144.6, pitch: -0.45, yaw: 0 },
  { title: 'Caldera Station', x: 151, y: -46, z: -156, pitch: -0.08, yaw: 0 },
  { title: 'Aurora Yard', x: 0, y: -581, z: -709, pitch: -0.11, yaw: 0 },
  { title: 'Nocturne Reach', x: 0, y: -582, z: -779, pitch: -0.16, yaw: 0 },
  { title: 'Bellfall Chasm', x: 26, y: -19.4, z: -40.2, pitch: -0.53, yaw: 0 },
]
export const el = (id: string) => document.getElementById(id)!
const paths: Record<string, string> = {
  layout: 'M3 5h18M3 12h18M3 19h18M7 2v6m9 1v6m-6 1v6',
  hatch: 'M4 21V3h16v18M2 21h20M8 7h8v5H8zM15 16h1',
  bag: 'M5 9a7 7 0 0 1 14 0l1 10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2L5 9ZM8 20v-6a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v6M10 7h4',
  use: 'M12 3 20 8v9l-8 4-8-4V8l8-5ZM4 8l8 5 8-5m-8 5v8',
  depth: 'M2 7q2.5-3 5 0t5 0 5 0 5 0M2 12q2.5-3 5 0t5 0 5 0 5 0M2 17q2.5-3 5 0t5 0 5 0 5 0',
  pause: 'M8 5v14M16 5v14',
  journal: 'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
  light: 'M3 3h13v5l-3 4v9H6v-9L3 8ZM4 8h11M9.5 14v2M19 4l1-2m-1 6 3-1m-3 5 2 2',
  scan: 'M3 9V5q0-2 2-2h4m6 0h4q2 0 2 2v4m0 6v4q0 2-2 2h-4m-6 0H5q-2 0-2-2v-4M2 12h20',
  pin: 'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 0 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  up: 'M5 15l7-7 7 7',
  down: 'M5 9l7 7 7-7',
  close: 'M5 5l14 14M5 19 19 5',
  full: 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
}
const icon = (s: string) =>
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' +
  (s === 'pause' ? 3 : 1.65) +
  '" stroke-linejoin="round" stroke-linecap="round"><path d="' +
  paths[s] +
  '"/></svg>'
const btn = (id: string, label: string, key = '') =>
  '<button title="' +
  label +
  '" aria-label="' +
  label +
  '" id="' +
  id +
  '">' +
  icon(id) +
  (key ? '<span>' + label + '</span><kbd>' + key + '</kbd>' : '') +
  '</button>'
export function ui() {
  el('ui').innerHTML = `
 <div id="hud">
  <div id="meter">${icon('depth')}<b id="depth">5.8</b><small>m</small><div id="oxygen"></div></div>
  <div id="compass"><div id="tape"></div></div>
  <div id="cockpit" hidden><span></span>
  <svg viewBox="0 0 1000 600" preserveAspectRatio="none" aria-hidden="true">
  <g stroke="#caf8ff" fill="none" stroke-width="1.15">
    <path d="M0 151 51 164 65 195 118 198 169 251 215 261 M117 198 118 165 103 144 136 68 M64 195 42 230 19 234 0 271 M95 197 105 239 140 271 152 314 M117 165 71 154 65 106 31 77 M18 156 66 178 84 153"/>
    <path d="M1000 462 910 406 882 437 823 410 784 364 M910 406 940 402 963 347 988 329 1000 285 M882 437 878 482 810 510 782 560 M910 406 908 379 862 356 842 296 M910 406 922 451 952 473 947 510 973 538 M970 440 944 429 934 445 904 452 M882 437 837 455 826 484 789 498"/>
  </g></svg></div>
  <div id="surge"></div>
  <div id="mission"><button id="track"></button></div>
  <div id="waypoint" hidden></div>
  <div id="top"><button id="pipLaunch" aria-label="Play with Pip" title="Play with Pip"></button>${btn('bag', 'Inventory')}${btn('journal', 'Journal')}${btn('pause', 'Pause')}</div>
  <div id="aim"></div><div id="hint"></div><div id="notice" role="status"></div>
  <div id="area">${icon('pin')}<span id="site"></span></div>
  <div id="actions">${btn('layout', 'Room', 'B')}${btn('hatch', 'Hatch', 'H')}${btn('use', 'Collect', 'Q')}${btn('light', 'Light', 'F')}${btn('scan', 'Scan', 'E')}</div>
  <div id="stick"><i></i></div><div id="vertical">${btn('up', 'Ascend')}${btn('down', 'Descend')}</div>
 </div>
 <div id="overlay" hidden><main>
 <header><h1>Abyssal Explorer</h1>${btn('close', 'Resume')}</header>
 <nav><button id="controls">Dive</button><button id="gear">Gear</button><button id="maptab">Chart</button><button id="book">Journal</button><button id="options">Settings</button></nav>
 <section id="dive">
 <button id="resume">Resume dive</button>
 <button id="pipMenu"></button><button id="switchDive"></button><p id="slotInfo"></p>
 <p class="caption">Dive sites</p>
 <div id="sites">${sites
   .slice(0, 16)
   .map((s, i) => '<button data-site="' + i + '">' + s.title + '</button>')
   .join('')}<button data-site="18">Bellfall Chasm</button></div>
 <p class="caption">Deploy Albatross</p>
 <div class="bearings"><button data-site="16">Aurora Yard</button><button data-site="17">Nocturne Reach</button></div>
 <div class="desktop instructions">W A S D &nbsp; Swim　·　Mouse &nbsp; Look　·　Shift &nbsp; Sprint<br>Space &nbsp; Ascend　·　Ctrl / C &nbsp; Descend<br>Q &nbsp; Interact　·　I &nbsp; Gear　·　M &nbsp; Chart<br>B &nbsp; Build / Room　·　V &nbsp; Pilot or park　·　H &nbsp; Hatch<br>F &nbsp; Light　·　E &nbsp; Scan　·　J &nbsp; Journal　·　Esc &nbsp; Pause</div>
 <div class="touch instructions">Drag the left stick to swim. Push to the edge to sprint. Drag the water to look. Use the chevrons to change depth. Use the cube to interact and the hatch to enter or exit. Use the sliders inside to change the room or enter a corridor.</div>
 </section>
 <section id="decor" hidden></section><section id="pack" hidden></section><section id="chart" hidden></section><section id="entries" hidden></section>
 <section id="settings" hidden>
 <label>Graphics<select id="quality"><option>Low</option><option>Balanced</option><option>High</option></select></label>
 <label>Sound<input type="range" id="volume" min="0" max="100"></label>
 <label>Look sensitivity<input type="range" id="sensitivity" min="25" max="210"></label>
 <label>Survival mode<input id="survival" type="checkbox"></label>
 <p id="mode"></p>
 <button id="fullscreen">${icon('full')} Fullscreen</button>
 <div id="fps"></div>
 </section>
 </main></div>`
  let tape = ''
  for (let i = -9; i < 82; i++)
    tape +=
      '<i style="left:' +
      i * 14 +
      'px">' +
      (i % 9 ? '' : ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][((i + 72) / 9) % 8]) +
      '</i>'
  el('tape').innerHTML = tape
}
