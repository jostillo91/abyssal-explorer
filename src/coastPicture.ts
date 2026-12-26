// One silhouette per species, drawn in the same coordinate space as the other guide pictures.
const portraits = {
  octopus:
    '<path fill="#ff7256" stroke="#9f294e" stroke-width="4" d="M32 62C5 5 115 1 88 62Q93 79 104 62C118 67 105 96 84 81Q93 107 76 103L61 85Q56 117 40 103L42 84C22 110 5 85 16 74Q28 87 32 62Z"/><path fill="#ffcd89" d="M31 45Q39 14 69 25Q38 29 31 45"/><g fill="#ffcd56" stroke="#9f294e" stroke-width="3"><circle cx="43" cy="58" r="14"/><circle cx="77" cy="58" r="14"/></g><g fill="#201332"><ellipse cx="43" cy="58" rx="11" ry="6"/><ellipse cx="77" cy="58" rx="11" ry="6"/></g><g fill="white"><circle cx="39" cy="55" r="3"/><circle cx="73" cy="55" r="3"/></g>',
  otter:
    '<path fill="#5c3332" d="M30 38C1 34 19 6 36 26H84C102 7 118 34 90 38Q107 99 60 109Q13 99 30 38"/><ellipse cx="60" cy="49" rx="39" ry="33" fill="#e3a166"/><g fill="#251c30"><circle cx="42" cy="44" r="7"/><circle cx="78" cy="44" r="7"/></g><g fill="#fff4cd"><circle cx="40" cy="42" r="2.5"/><circle cx="76" cy="42" r="2.5"/><ellipse cx="51" cy="60" rx="13" ry="10"/><ellipse cx="69" cy="60" rx="13" ry="10"/></g><path fill="#21142c" d="M51 53Q60 47 69 53Q61 67 51 53"/><path stroke="#fff6d8" stroke-width="2" d="M46 57L14 52M46 62L13 69M74 57L106 52M74 62L107 69"/><path fill="#ff997c" stroke="#ffe4aa" stroke-width="3" d="M57 103L40 85Q61 63 80 85L63 103ZM60 100V77M60 100L50 81M60 100L70 81"/>',
  whale:
    '<path fill="#487ab1" stroke="#223163" stroke-width="3" d="M24 57Q5 59 7 34L23 44Q30 31 43 34Q40 50 31 55C52 56 63 27 95 42Q113 49 111 68Q109 90 66 88Q37 85 24 57Z"/><path fill="#ecfbff" d="M38 67Q82 81 109 65Q106 89 64 85Z"/><path fill="#b8f2ff" stroke="#345c9b" stroke-width="3" d="M63 66Q51 96 31 96Q30 87 46 71"/><circle cx="81" cy="58" r="6" fill="#112044"/><circle cx="83" cy="56" r="2" fill="white"/><path fill="none" stroke="#b3ffff" stroke-linecap="round" stroke-width="5" d="M74 28Q76 15 85 16M68 28Q63 19 58 24"/>',
}
export const coastPicture = (id: keyof typeof portraits) =>
  '<svg viewBox="0 0 120 120" aria-hidden="true">' + portraits[id] + '</svg>'
