// All four postcards use the same 380 × 140 drawing grid.
const gold = 'var(--lp-accent)'
const green = 'var(--lp-sky)'
const paper = 'var(--lp-bg)'

function repeat(count: number, draw: (index: number) => string) {
  return Array.from({ length: count }, (_, index) => draw(index)).join('')
}

function palm(x: number, y: number, scale = 1) {
  return `<g transform="translate(${x} ${y}) scale(${scale})">
    <path d="M-3 0 Q3 -17 0 -33 L2 -33 Q7 -17 2 0Z" fill="${gold}"/>
    <path fill="${green}" d="M1 -33 Q-12 -47 -20 -26 Q-11 -34 1 -33 Q-14 -32 -10 -17 Q-5 -28 1 -33 Q12 -29 12 -19 Q18 -34 1 -33 Q14 -37 21 -30 Q15 -47 1 -33 Q8 -47 -4 -49Z"/>
  </g>`
}

function auto(x: number) {
  return `<g transform="translate(${x} 112)">
    <path fill="${gold}" d="M0 13V2Q0 -2 5 -2H17Q21 -2 25 8L28 10V13Z"/>
    <path fill="${green}" d="M0 7H24L28 10V13H0Z"/>
    <path fill="${paper}" d="M4 1H12V7H4ZM16 1H20L23 7H16Z"/>
    <circle cx="5" cy="13" r="3" fill="currentColor"/><circle cx="23" cy="13" r="3" fill="currentColor"/>
  </g>`
}

const scenes = {
  Bangalore: `
    <path fill="${gold}" d="M157 30l16 4-16 5ZM108 88h98v6h-98Z"/>
    <path d="M130 81H184M144 73Q157 35 170 73M116 122H198M113 125H202"/>
    ${repeat(4, i => `<path fill="${green}" d="M${126+i*17} 118v-13q5-9 10 0v13Z"/>`)}
    ${repeat(4, i => `<path d="M268 ${67+i*12}h28" stroke="${green}" stroke-width="5"/>`)}
    ${[17,57,101,214,306,364].map((x,i)=>`<g transform="translate(${x} 128)">
      <path d="M0 0V-19" stroke-width="3"/><circle cy="-24" r="${i%2?11:14}" fill="${green}"/>
      <path stroke="${paper}" d="M-6 -24q0 -6 6 -6"/></g>`).join('')}
    ${auto(246)}`,
  Hyderabad: `
    ${[138,159,195,216].map((x,i)=>`<g transform="translate(${x} ${i===0||i===3?44:59})">
      <path fill="${gold}" d="M-7 0Q-11 -8 0 -15Q11 -8 7 0Z"/>
      <path d="M0 -19V-15M-8 1H8M-8 9H8M-8 15H8M-8 23H8"/>
    </g>`).join('')}
    ${repeat(7,i=>`<path fill="${green}" d="M${147+i*9} 86v-4q3-6 6 0v4Z"/>`)}
    <path d="M145 90H209M153 128V101Q153 94 177 89Q201 94 201 101V128"/>
    <path fill="${gold}" d="M50 128v-12q10-15 20 0v12ZM254 92h28v8h-28Z"/>
    ${repeat(5,i=>`<path d="M${309+i*5} 72v44"/>`)}
    ${palm(112,128,0.8)}${auto(75)}${auto(274)}`,
  Chennai: `
    ${repeat(5,i=>`<path fill="${gold}" d="M${150-i*3} ${43+i*13}h${48+i*6}l-3 4h-${42+i*6}Z"/>
      ${repeat(5,j=>`<circle cx="${158-i*2+j*(8+i)}" cy="${51+i*13}" r="2" fill="${green}"/>`)}`)}
    ${repeat(5,i=>`<circle cx="${158+i*8}" cy="28" r="2.5" fill="${gold}"/>`)}
    ${repeat(6,i=>`<path fill="${green}" d="M${28+i*13} 121v-18q5-10 10 0v18Z"/>`)}
    <path fill="${gold}" d="M252 48H270L272 63H250ZM248 83H274L276 98H246Z"/>
    <path d="M261 26v10M66 65v4h3M26 93h80"/>
    ${palm(119,128)}${palm(294,128,1.15)}${palm(354,128,0.8)}${auto(65)}`,
  Mumbai: `
    <path d="M8 111H115M8 115H115M27 116v12M90 116v12M60 49L38 111M60 49L82 111M60 49L48 111M60 49L72 111"/>
    <path fill="${gold}" d="M129 60H219V66H129ZM241 78Q258 40 275 78Z"/>
    ${repeat(9,i=>`<circle cx="${142+i*8}" cy="71" r="2" fill="${green}"/>`)}
    <path d="M146 128V93Q146 82 174 76Q202 82 202 93V128M236 84H280M301 44V118M309 44V118M317 44V118"/>
    ${repeat(6,i=>`<path stroke="${green}" stroke-width="4" d="M337 ${63+i*10}h16"/>`)}
    <path fill="${gold}" d="M71 120h36l-6 8H77ZM87 117V87l16 30Z"/>
    ${palm(228,128,0.78)}${auto(268)}`,
}

export function cityArt(city: keyof typeof scenes, landmarks: string) {
  const sun = { Bangalore: 110, Hyderabad: 236, Chennai: 222, Mumbai: 83 }[city]
  return `<svg viewBox="0 0 380 150" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-full h-full">
    <circle cx="${sun}" cy="51" r="32" fill="${gold}" stroke="none" opacity=".5"/>
    <g fill="${green}" stroke="none" opacity=".13">
      ${repeat(23,i=>`<rect x="${8+i*15.7}" y="${62+(i*17)%46}" width="18" height="${66-(i*17)%46}"/>`)}
    </g>
    <path d="M37 39q5 -2 8 4q3 -6 8 -4M54 25q4 -2 7 3q3 -5 7 -3M308 26q5 -2 8 4q3 -6 8 -4"/>
    <g fill="${paper}">${landmarks}</g>
    <g stroke-width="1.45">${scenes[city]}</g>
    <path stroke="${green}" opacity=".55" d="M40 135h92m8 0h10m73 0h90m8 0h18M98 141h27m61 0h69"/>
  </svg>`
}
