// Original vector puppets. Reusable symbols keep the pictures sharp at every touch size.
const eye = (x: number, y: number, r: number) => `<g transform="translate(${x} ${y}) scale(${r / 10})">
<circle cy="-1" r="11" fill="#fffdf5"/><circle r="10" fill="#115470"/><circle cy="-1" r="8" fill="#081737"/>
<circle cx="-3" cy="-4" r="3.4" fill="white"/><circle cx="4" cy="3" r="1.7" fill="#8cfafa"/></g>`
const smile = (x: number, y: number) =>
  `<path d="M${x - 6} ${y}q6 8 12 0" fill="none" stroke="#401e38" stroke-width="2.4" stroke-linecap="round"/>`
const gradient = (id: string, a: string, b: string, c: string) =>
  `<radialGradient id="${id}" cx=".42" cy=".24" r=".78"><stop stop-color="${a}"/><stop offset=".63" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></radialGradient>`
const flip = (shape: string) => shape + `<g transform="translate(120 0) scale(-1 1)">${shape}</g>`
const symbol = (name: string, art: string) => `<symbol id="art-${name}" viewBox="0 0 120 120">${art}</symbol>`
export const drawings = `<svg width="0" height="0" style="position:absolute;width:0;height:0" aria-hidden="true"><defs>
${gradient('sun', '#fff893', '#ffbd17', '#f67b23')}
${gradient('water', '#b2fff9', '#10dac7', '#087eab')}
${gradient('green', '#efff98', '#7dda63', '#0ca086')}
${gradient('violet', '#ffeefd', '#ec77e7', '#8759dc')}
${gradient('orange', '#ffe16c', '#ff8736', '#ed4653')}
${gradient('cream', '#fff', '#fff7cc', '#ffc670')}

${gradient('lagoon', '#d3ffff', '#73c9f9', '#3571bf')}
${symbol('heart', '<path d="M60 105C50 97 7 70 7 38C7 6 48 1 60 29C72 1 113 6 113 38C113 70 70 97 60 105" fill="currentColor" stroke="#fffbeb" stroke-width="6"/><path d="M22 39Q23 23 38 25" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round"/>')}
${symbol('dolphin', `<path d="M25 76Q20 53 38 38Q31 26 25 25Q43 15 54 28Q94 15 102 54Q122 58 107 69Q90 80 71 77Q55 102 43 93L48 74Q36 70 30 79Q34 95 18 107L16 90Q6 88 4 74Q14 69 25 76Z" fill="url(#lagoon)" stroke="#cbffff" stroke-width="2.4"/><path fill="#e9ffff" d="M32 73Q56 49 100 62L110 63Q100 81 70 76Q57 96 47 93L52 73Z"/>${eye(81, 48, 10)}${smile(94, 65)}`)}
${symbol('star', `<path d="M60 5Q68 5 76 38Q142 34 89 70Q110 130 60 92Q6 130 31 70Q-22 35 44 38Q52 5 60 5Z" fill="url(#orange)" stroke="#fff3ac" stroke-width="3"/>${eye(44, 56, 9)}${eye(76, 56, 9)}${smile(60, 69)}`)}
${symbol('egg', `<path d="M60 8C24 8 -5 109 60 109S96 8 60 8Z" fill="url(#water)" stroke="#baffee" stroke-width="3"/><g fill="#7166de"><circle cx="52" cy="33" r="8"/><circle cx="82" cy="49" r="7"/><circle cx="41" cy="82" r="9"/><circle cx="69" cy="93" r="7"/></g><path d="M24 59L40 51L56 68L73 58L95 70" stroke="#fff3a0" stroke-width="6" fill="none"/>`)}
${symbol('pearl', '<use href="#art-shell0"/><circle cx="60" cy="70" r="20" fill="url(#cream)" stroke="white" stroke-width="3"/><circle cx="54" cy="62" r="6" fill="white"/>')}
${symbol(
  'pip',
  `
<g fill="url(#water)" stroke="#acf9ec" stroke-width="1.6">
${flip('<path d="M32 57Q7 30 3 46Q-2 62 21 71Q2 82 19 85Q30 85 36 72Z"/>')}
<path d="M42 28Q57 -2 76 10Q68 13 67 19Q86 9 84 31Z"/></g>
<path fill="url(#sun)" stroke="#fff5ac" stroke-width="2" d="M60 18C5 18 0 103 60 103C120 103 115 18 60 18Z"/>
<path fill="url(#cream)" d="M24 79Q60 56 96 79C84 109 36 109 24 79"/>
${flip('<ellipse cx="29" cy="69" rx="8" ry="4.5" fill="#ff7954"/><path d="M40 34l4 5 4-7-5-3ZM27 46l4-3-2-3Z" fill="#fffba9"/>')}
<path d="M60 24l5 8-5 9-5-9Z" fill="#fffde3"/>
${eye(39, 55, 11)}${eye(81, 55, 11)}${smile(60, 66)}
<g opacity="var(--talk,0)" style="transform-origin:60px 70px;transform:scaleY(calc(.48 + var(--talk,0) * .52))"><ellipse cx="60" cy="70" rx="7" ry="6.4" fill="#522042"/><ellipse cx="60" cy="73" rx="5" ry="2.8" fill="#ff8381"/></g>
`,
)}
${symbol(
  'turtle',
  `
<path fill="url(#green)" d="M54 57Q36 13 12 25Q6 33 36 59L7 53Q8 72 32 72Q17 78 15 93Q38 98 49 72Q70 113 94 105Q98 92 83 69Z"/>
<path fill="#0c6667" stroke="#cffda2" stroke-width="3.5" d="M11 63C20 8 88 14 91 65Q58 89 11 63Z"/>
<path fill="none" stroke="#65cb79" stroke-width="3" d="M25 39L39 43L58 35L75 45M39 43L33 57L49 68L65 58L58 35M33 57L13 60M49 68V75"/>
<path fill="url(#green)" d="M55 70Q57 103 86 108Q99 105 76 72M70 68C48 21 117 14 116 54Q114 79 75 77Z"/>
<path fill="#f8f6ab" d="M72 66Q97 76 115 59Q106 85 78 75Z"/>
${eye(82, 50, 7.5)}${eye(107, 48, 6)}${smile(96, 59)}
<circle cx="86" cy="34" r="3" fill="#e1ff9e"/><circle cx="95" cy="31" r="2" fill="#e1ff9e"/>
`,
)}
${symbol(
  'fish',
  `
<path fill="url(#orange)" stroke="#712f45" stroke-width="3" d="M42 44Q62 6 91 42L85 57L105 37Q117 39 113 80Q111 88 89 70L66 99Q46 101 44 77Z"/>
<path fill="url(#orange)" d="M8 61Q31 10 93 54V69Q31 102 8 61"/>
<path stroke="#482844" stroke-width="3" fill="white" d="M30 39Q46 59 29 79L44 83Q60 56 45 34ZM67 37Q58 56 69 80L80 75Q73 58 81 45Z"/>
<path fill="#ffbf48" stroke="#d25444" stroke-width="2" d="M48 58Q66 47 63 72Q50 72 48 58"/>
${eye(25, 55, 7)}${smile(20, 66)}`,
)}
${symbol(
  'jelly',
  `
${[0, 1, 2, 3, 4].map((i) => `<path d="M${29 + i * 15} 58q-12 15 0 25t-3 ${i % 2 ? 25 : 17}" fill="none" stroke="${i % 2 ? '#ffa6dd' : '#c6a4ff'}" stroke-width="${i % 2 ? 9 : 5}" stroke-linecap="round"/>`).join('')}
<path fill="url(#violet)" stroke="#ffdaf4" stroke-width="2" d="M16 56C23 -5 97 -5 104 56Q104 76 85 65Q74 78 60 67Q44 78 35 65Q16 76 16 56"/>
<ellipse cx="41" cy="29" rx="10" ry="4" fill="#fff" opacity=".72" transform="rotate(-32 41 29)"/>
${eye(40, 49, 6.8)}${eye(80, 49, 6.8)}${smile(60, 53)}`,
)}
${symbol(
  'seed',
  `
<path fill="url(#green)" stroke="#cdff81" stroke-width="2" d="M60 67Q2 64 14 22Q47 24 56 51Q56 14 106 11Q106 60 60 67"/>
<path stroke="#e3ff90" stroke-width="4" fill="none" d="M26 33L59 61L93 22"/>
<path fill="url(#sun)" stroke="#fff9ad" stroke-width="3" d="M60 49C131 91 56 132 33 94Q22 71 60 49"/>
<path fill="white" d="M55 61q0 16 13 17q-12 2-13 16q-1-14-12-16q12-1 12-17"/>`,
)}
${['violet', 'sun', 'water']
  .map((g, i) =>
    symbol(
      'shell' + i,
      `
<path d="M43 91Q23 113 58 103Q94 111 78 90L109 58Q119 39 99 37Q98 18 80 21Q60 3 40 21Q20 18 21 37Q1 39 11 58Z" stroke="#fff6cf" stroke-width="2.5" fill="url(#${g})"/>
<g stroke="#fff" stroke-width="4" opacity=".68" stroke-linecap="round" fill="none">
${flip('<path d="M46 89Q19 51 22 39M54 91Q35 36 41 22"/>')}<path d="M60 86V22"/></g><circle cx="60" cy="89" r="13" fill="url(#cream)"/>`,
    ),
  )
  .join('')}
</defs></svg>`
export const art = (name: string) =>
  `<svg aria-hidden="true" viewBox="0 0 120 120"><use href="#art-${name}"/></svg>`
export const glyph = (path: string) =>
  `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="${path}"/></svg>`
