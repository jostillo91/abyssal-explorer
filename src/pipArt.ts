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

${symbol('lens', `<path d="M73 73L104 104" stroke="#f9842a" stroke-width="22" stroke-linecap="round"/><path d="M73 70L105 101" stroke="#ffd758" stroke-width="14" stroke-linecap="round"/><circle cx="48" cy="47" r="38" fill="url(#water)" stroke="#ffda56" stroke-width="11"/><path d="M25 45Q29 25 49 23" fill="none" stroke="white" stroke-width="7" stroke-linecap="round"/><use href="#art-badge" color="#fff9c1" x="30" y="30" width="45" height="45"/>`)}
${symbol('jelly', `<g fill="none" stroke="#ffc5fb" stroke-width="7" stroke-linecap="round">${[31, 50, 69, 88].map((x, i) => '<path d="M' + x + ' 56q-14 11 0 23t0 ' + (20 + (i % 2) * 8) + '"/>').join('')}</g><path d="M12 58C12 -8 108 -8 108 58Q98 76 84 65Q74 78 60 65Q45 78 36 65Q20 78 12 58" fill="url(#violet)" stroke="#fff0ff" stroke-width="3"/>${eye(39, 47, 8)}${eye(81, 47, 8)}${smile(60, 52)}`)}
${symbol('manta', `<path d="M60 64Q54 93 76 107" fill="none" stroke="#8bbafb" stroke-width="5"/><path d="M3 40Q27 42 40 34L39 20L49 33H71L81 20L80 34Q94 42 117 40Q98 66 80 70Q60 90 40 70Q20 66 3 40Z" fill="url(#lagoon)" stroke="#ceffff" stroke-width="2.5"/><path d="M28 60Q60 70 92 60Q60 95 28 60" fill="#e5fffe"/><ellipse cx="60" cy="56" rx="14" ry="5" fill="#172649"/>${eye(36, 47, 7)}${eye(84, 47, 7)}`)}
${symbol(
  'coral',
  `<path d="M60 100V22M58 67Q25 65 25 39M60 82Q95 82 95 42M59 48Q77 48 77 32M37 95L80 95" fill="none" stroke="url(#orange)" stroke-width="15" stroke-linecap="round"/>${[
    [25, 39],
    [60, 22],
    [95, 42],
    [77, 32],
  ]
    .map(
      ([x, y]) =>
        '<g transform="translate(' +
        x +
        ' ' +
        y +
        ')" stroke="#ffe084" fill="none" stroke-width="4" stroke-linecap="round"><path d="M-10 -8Q0 10 10 -8 M0 -12V0"/></g>',
    )
    .join('')}`,
)}
${symbol('map', `<g stroke="#fff5c8" stroke-linejoin="round" stroke-width="5"><path fill="#ffd476" d="M8 29L41 12L79 26L112 11V93L79 109L41 95L8 110Z"/><path fill="#df974d" d="M41 12L79 26V109L41 95Z"/></g><path d="M20 78Q48 35 61 69T96 37" fill="none" stroke="#784642" stroke-width="7" stroke-dasharray="3 12" stroke-linecap="round"/><path d="M83 35L104 53M104 35L83 53" stroke="#e03543" stroke-width="10" stroke-linecap="round"/>`)}
${symbol('badge', '<path d="M60 6L76 40L113 44L86 70L92 109L60 90L27 109L34 70L7 44L44 40Z" fill="currentColor" stroke="#fffde2" stroke-width="7" stroke-linejoin="round"/>')}
${symbol('ship', `<path d="M52 12V83M86 37V81" stroke="#693d34" stroke-width="6"/><path d="M54 15L88 20L54 31Z" fill="#ff5051"/><path d="M48 20Q22 39 20 62H48ZM57 33Q77 46 79 62H57Z" fill="url(#cream)" stroke="#fff3cb" stroke-width="2"/><path d="M11 64L66 71L110 56Q101 97 80 100H36Z" fill="#b25c30" stroke="#ffc95b" stroke-width="6" stroke-linejoin="round"/><g fill="#ffe688"><circle cx="43" cy="82" r="5"/><circle cx="63" cy="84" r="5"/><circle cx="83" cy="79" r="5"/></g><path d="M15 97Q28 87 43 97T72 97T101 97" fill="none" stroke="#70e9ff" stroke-width="7" stroke-linecap="round"/>`)}
${symbol('forest', `<g fill="none" stroke="url(#green)" stroke-width="11" stroke-linecap="round"><path d="M29 95Q7 80 27 58T24 24M95 91Q71 77 94 51T98 28"/></g><path d="M55 88Q61 81 66 93C73 109 44 110 41 91Q39 75 55 68Q35 50 51 33Q46 12 66 17Q83 16 83 33L93 42L84 51L69 44Q62 49 73 62Q78 77 62 81Z" fill="url(#sun)" stroke="#fff495" stroke-width="3"/>${eye(72, 31, 6)}`)}
${symbol('lagoon', '<use href="#art-dolphin"/>')}
${symbol('cave', `<path d="M12 90Q15 10 62 13T109 91Z" fill="#392e7d" stroke="#8783eb" stroke-width="9"/><g stroke="#daffff" stroke-width="2.4"><path fill="url(#water)" d="M56 98L28 75L24 44L45 52L61 86L88 40L95 63L78 97Z"/><path fill="url(#violet)" d="M47 90L44 51L62 28L77 57L68 100Z"/></g><path fill="white" d="M85 14L89 25L99 29L89 32L85 43L82 32L71 29L82 25Z"/>`)}
${symbol('rainbow', `<g fill="none" stroke-width="10" stroke-linecap="round">${['#ff6671', '#ffd955', '#6bf79c', '#50d9ff', '#b788ff'].map((c, i) => '<path stroke="' + c + '" d="M' + (12 + i * 9) + ' 72a' + (48 - i * 9) + ' ' + (48 - i * 9) + ' 0 0 1 ' + (96 - i * 18) + ' 0"/>').join('')}</g><path d="M14 83Q31 72 44 83T74 83T106 83M29 99Q37 93 51 99T88 96" stroke="#afffff" fill="none" stroke-width="7" stroke-linecap="round"/>`)}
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
  'shell0',
  `
<path d="M43 91Q23 113 58 103Q94 111 78 90L109 58Q119 39 99 37Q98 18 80 21Q60 3 40 21Q20 18 21 37Q1 39 11 58Z" stroke="#fff6cf" stroke-width="2.5" fill="url(#violet)"/>
<g stroke="#fff" stroke-width="4" opacity=".68" stroke-linecap="round" fill="none">
${flip('<path d="M46 89Q19 51 22 39M54 91Q35 36 41 22"/>')}<path d="M60 86V22"/></g><circle cx="60" cy="89" r="13" fill="url(#cream)"/>`,
)}
</defs></svg>`
export const art = (name: string) =>
  `<svg aria-hidden="true" viewBox="0 0 120 120"><use href="#art-${name}"/></svg>`
export const glyph = (path: string) =>
  `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="${path}"/></svg>`
