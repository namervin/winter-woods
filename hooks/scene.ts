// Pure scene builder: level 0..1 is how full the context is.

const rnd = (i: number): number => {
  const v = Math.sin(i * 12.9898 + 4.1414) * 43758.5453

  return v - Math.floor(v)
}
const f = (n: number): string => String(Math.round(n * 10) / 10)

export type Counts = { vac?: string; xmas: string; nye: string; year: number; party: boolean }

const LEAF = ['#c9661f', '#a33d1d', '#d99a2b', '#8f2f1a', '#b9801f']

type Pt = [number, number]

function grad(id: string, stops: [number, string][], horizontal = false): string {
  const s = stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')

  return `<linearGradient id="${id}" x1="0" y1="0" x2="${horizontal ? 1 : 0}" y2="${horizontal ? 0 : 1}">${s}</linearGradient>`
}

// A natural ridge line through the given peaks, by midpoint displacement.
function ridge(points: Pt[], rough: number, seed: number): Pt[] {
  let out = points

  for (let pass = 0; pass < 4; pass++) {
    const next: Pt[] = [out[0]!]

    for (let i = 1; i < out.length; i++) {
      const [x0, y0] = out[i - 1]!
      const [x1, y1] = out[i]!
      next.push([(x0 + x1) / 2, (y0 + y1) / 2 + ((rnd(seed + pass * 131 + i) - 0.5) * rough) / (pass + 1) ** 1.3])
      next.push([x1, y1])
    }
    out = next
  }

  return out
}

const pts = (p: Pt[]): string => p.map(([x, y]) => `${f(x)},${f(y)}`).join(' ')

// Snow lying on a mountain: soft lower edge, long fingers in the gullies, a
// shaded flank and a few weathered rock bands.
function peak(line: Pt[], x: number, h: number, seed: number, grow: number): string {
  const near = line.filter(([px]) => Math.abs(px - x) < h * 1.7)
  const summit = Math.min(...near.map(p => p[1]))
  const depth = h * (1 + grow * 0.6)
  const cap = line.filter(([px, py]) => Math.abs(px - x) < h * (1.7 + grow) && py < summit + depth)

  if (cap.length < 3) {
    return ''
  }
  const top = cap.reduce((a, b) => (b[1] < a[1] ? b : a))
  const first = cap[0]!
  const last = cap[cap.length - 1]!
  let edge = ''

  // From the right end back to the left, each lobe a gentle curve.
  for (let i = 1; i <= 9; i++) {
    const t = i / 9
    const ex = last[0] + (first[0] - last[0]) * t
    const belly = summit + depth * (0.75 + rnd(seed + i) * 0.35) - (i === 9 ? depth * 0.1 : 0)
    const ey = i === 9 ? first[1] : summit + depth * (0.55 + rnd(seed + i + 20) * 0.3)
    edge += ` Q${f(ex + (last[0] - first[0]) / 18 + (rnd(seed + i + 40) - 0.5) * 9)} ${f(belly + (i % 2 ? 8 : -14))} ${f(ex)} ${f(ey)}`
  }
  let gullies = ''
  let rocks = ''

  for (let i = 0; i < 7; i++) {
    const side = (i - 3) / 3
    const gx = top[0] + side * depth * 0.45
    const gy = summit + depth * (0.6 + Math.abs(side) * 0.15)
    const len = depth * (0.2 + rnd(seed + i + 70) * 0.35)
    gullies += `M${f(gx - 5)} ${f(gy)} Q${f(gx + side * 14)} ${f(gy + len * 0.5)} ${f(gx + side * 24 + 2)} ${f(gy + len)} Q${f(gx + side * 12 + 5)} ${f(gy + len * 0.4)} ${f(gx + 7)} ${f(gy)}Z`
    const rx = top[0] + side * depth * 0.65 + 6
    const ry = summit + depth * (0.28 + rnd(seed + i + 90) * 0.45)
    rocks += `M${f(rx)} ${f(ry)} q${f(side * 5 + 3)} ${f(depth * 0.07)} ${f(side * 9 + 4)} ${f(depth * 0.17)} q-4 -3 -7 -2 q1 ${f(-depth * 0.08)} ${f(-side * 4 - 3)} ${f(-depth * 0.1)}Z`
  }

  return (
    `<path d="M${pts(cap).replace(/ /g, ' L')}${edge}Z" fill="url(#cap)"/>` +
    `<path d="${gullies}" fill="#d3def3" opacity="0.5"/>` +
    `<polygon points="${pts(cap.filter(p => p[0] >= top[0]))} ${f(top[0] + depth * 0.32)},${f(summit + depth * 0.95)} ${f(top[0] + depth * 0.04)},${f(summit + depth * 0.5)}" fill="#3a4a7a" opacity="0.3"/>` +
    `<path d="${rocks}" fill="#4a5480" opacity="0.65"/>`
  )
}

// A strip of landscape plus a mirrored copy on each side, so a window wider than
// 16:9 shows more country instead of a hard edge.
function wide(id: string, content: string): string {
  return `<g id="${id}">${content}</g><use href="#${id}" transform="scale(-1 1)"/><use href="#${id}" transform="matrix(-1 0 0 1 3200 0)"/>`
}

// Distant forest silhouette as one path.
function forest(baseY: number, h: number, step: number, seed: number, fill: string): string {
  let d = `M0 900 L0 ${baseY}`

  for (let x = 0, i = 0; x <= 1600; x += step, i++) {
    const th = h * (0.45 + rnd(seed + i) * 0.9)
    const y = baseY + Math.sin(x / 190 + seed) * 14
    d += ` L${f(x)} ${f(y)} L${f(x + step * 0.3)} ${f(y - th * 0.55)} L${f(x + step * 0.22)} ${f(y - th * 0.5)} L${f(x + step * 0.5)} ${f(y - th)} L${f(x + step * 0.78)} ${f(y - th * 0.5)} L${f(x + step * 0.7)} ${f(y - th * 0.55)}`
  }

  return `<path d="${d} L1620 900Z" fill="${fill}"/>`
}

// One spruce, 100 units tall with its foot at 0,0. Drawn once, reused by <use>.
function spruceShape(id: string, seed: number, snow: number): string {
  let boughs = '<rect x="-2.5" y="-12" width="5" height="13" fill="#2a1d15"/>'
  let caps = ''

  for (let t = 0; t < 8; t++) {
    const k = seed * 13 + t * 17
    const base = -8 - t * 10.8
    const half = 31 * (1 - t * 0.108)
    const top = base - 17
    let edge = ''

    for (let i = 0; i <= 8; i++) {
      const u = 1 - i / 4
      const tip = i % 2 === 0
      edge += ` L${f(u * half * (tip ? 0.85 + rnd(k + i + 30) * 0.32 : 0.68))} ${f(base - (1 - Math.abs(u)) * 3.5 + (tip ? 1.4 : -2.6) + (rnd(k + i) - 0.5) * 2.6)}`
    }
    boughs += `<path d="M0 ${f(top)} Q${f(half * 0.35)} ${f(base - 6)} ${f(half)} ${f(base)}${edge} Q${f(-half * 0.35)} ${f(base - 6)} 0 ${f(top)}Z" fill="url(#pine)"/>`
    caps += `M0 ${f(top)} Q${f(half * 0.3)} ${f(base - 6.5)} ${f(half * (0.7 + rnd(k + 50) * 0.2))} ${f(base - 1)} Q${f(half * 0.45)} ${f(base - 5.5)} ${f(half * 0.18)} ${f(base - 3.5)} Q0 ${f(base - 9)} ${f(-half * 0.28)} ${f(base - 3.8)} Q${f(-half * 0.5)} ${f(base - 5)} ${f(-half * (0.68 + rnd(k + 60) * 0.2))} ${f(base - 1.2)} Q${f(-half * 0.3)} ${f(base - 6.8)} 0 ${f(top)}Z`
  }

  return `<g id="${id}">${boughs}<path d="${caps}" fill="url(#cap)" opacity="${f(Math.min(1, snow * 1.7))}"/></g>`
}

function tree(x: number, y: number, h: number, kind: number, shadow = true): string {
  const s = h / 100

  return (
    (shadow ? `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(h * 0.33)}" ry="${f(h * 0.035)}" fill="#060a16" opacity="0.3"/>` : '') +
    `<use href="#sp${kind % 3}" transform="translate(${f(x)} ${f(y)}) scale(${Math.round(s * 1000) / 1000})"/>`
  )
}

function maple(x: number, y: number, h: number, level: number, seed: number): string {
  let out =
    `<path d="M${f(x - h * 0.045)} ${f(y)} Q${f(x - h * 0.01)} ${f(y - h * 0.3)} ${f(x - h * 0.02)} ${f(y - h * 0.55)} L${f(x + h * 0.02)} ${f(y - h * 0.55)} Q${f(x + h * 0.012)} ${f(y - h * 0.3)} ${f(x + h * 0.05)} ${f(y)}Z" fill="#33231a"/>` +
    `<path d="M${f(x)} ${f(y - h * 0.35)} Q${f(x - h * 0.12)} ${f(y - h * 0.45)} ${f(x - h * 0.28)} ${f(y - h * 0.68)} M${f(x)} ${f(y - h * 0.42)} Q${f(x + h * 0.14)} ${f(y - h * 0.52)} ${f(x + h * 0.27)} ${f(y - h * 0.74)} M${f(x)} ${f(y - h * 0.53)} Q${f(x - h * 0.04)} ${f(y - h * 0.7)} ${f(x - h * 0.08)} ${f(y - h * 0.9)} M${f(x)} ${f(y - h * 0.5)} L${f(x + h * 0.09)} ${f(y - h * 0.88)} M${f(x - h * 0.15)} ${f(y - h * 0.52)} l${f(-h * 0.04)} ${f(-h * 0.2)} M${f(x + h * 0.15)} ${f(y - h * 0.57)} l${f(h * 0.14)} ${f(-h * 0.05)}" stroke="#33231a" stroke-width="${f(h * 0.02)}" fill="none" stroke-linecap="round"/>`
  out += `<g opacity="${f(Math.max(0, 1 - level * 1.15))}">`

  for (let i = 0; i < 44; i++) {
    const a = rnd(seed + i) * Math.PI * 2
    const r = Math.sqrt(rnd(seed + i + 100))
    out += `<ellipse cx="${f(x + Math.cos(a) * r * h * 0.34)}" cy="${f(y - h * 0.72 + Math.sin(a) * r * h * 0.25)}" rx="${f(h * (0.04 + rnd(seed + i + 200) * 0.04))}" ry="${f(h * 0.037)}" fill="${LEAF[(seed + i) % 5]}" opacity="0.9"/>`
  }

  return (
    out +
    '</g>' +
    `<path d="M${f(x - h * 0.27)} ${f(y - h * 0.69)} L${f(x)} ${f(y - h * 0.38)} M${f(x + h * 0.26)} ${f(y - h * 0.75)} L${f(x + h * 0.03)} ${f(y - h * 0.46)}" stroke="#eef4ff" stroke-width="${f(h * 0.014)}" fill="none" stroke-linecap="round" opacity="${f(Math.min(1, level * 1.4))}"/>`
  )
}

function birch(x: number, y: number, h: number, seed: number): string {
  let marks = ''
  let limbs = ''

  for (let i = 0; i < 9; i++) {
    marks += `M${f(x - 3 + rnd(seed + i) * 2)} ${f(y - h * (0.05 + i * 0.09))} h${f(3 + rnd(seed + i + 5) * 4)}`
  }

  for (let i = 0; i < 6; i++) {
    const by = y - h * (0.45 + i * 0.1)
    const d = i % 2 ? 1 : -1
    limbs += `M${f(x)} ${f(by)} q${f(d * h * 0.07)} ${f(-h * 0.03)} ${f(d * h * 0.13)} ${f(-h * (0.1 + rnd(seed + i) * 0.06))}`
  }

  return (
    `<path d="M${x - 4} ${y} L${x - 1.5} ${f(y - h)} h3 L${x + 4} ${y}Z" fill="#cfd2cf"/>` +
    `<path d="${marks}" stroke="#2d2a28" stroke-width="2"/><path d="${limbs}" stroke="#8d8983" stroke-width="1.6" fill="none"/>`
  )
}

// A person sitting or standing, as a warm silhouette against the lamp light.
function person(x: number, y: number, s: number, delay: number): string {
  return (
    `<g class="sw" style="animation-delay:-${delay}s" fill="#4a2512">` +
    `<circle cx="${x}" cy="${y}" r="${f(6.5 * s)}"/>` +
    `<path d="M${f(x - 11 * s)} ${f(y + 26 * s)} Q${f(x - 11 * s)} ${f(y + 7 * s)} ${x} ${f(y + 7 * s)} Q${f(x + 11 * s)} ${f(y + 7 * s)} ${f(x + 11 * s)} ${f(y + 26 * s)}Z"/></g>`
  )
}

function dinner(): string {
  return (
    '<ellipse cx="556" cy="678" rx="112" ry="70" fill="url(#glow)"/>' +
    '<rect x="482" y="634" width="148" height="80" fill="url(#room)" stroke="#3a2416" stroke-width="6"/>' +
    // a wall picture and a hanging lamp
    '<rect x="494" y="642" width="20" height="14" fill="#8a5a30" stroke="#5a3418" stroke-width="2"/><path d="M556 637 v9 M547 651 q9 -9 18 0Z" stroke="#4a2512" stroke-width="2" fill="#4a2512"/>' +
    person(503, 668, 1, 1) + person(530, 663, 0.9, 3) + person(584, 664, 0.95, 2) + person(610, 669, 1, 4) +
    // table with a cloth
    '<path d="M488 689 H624 L627 697 H485Z" fill="#fff3dc"/><path d="M485 697 H627 V711 q-9 -5 -18 0 t-18 0 t-18 0 t-18 0 t-18 0 t-18 0 t-18 0 t-16 0Z" fill="#a8322a"/>' +
    // turkey on a platter
    '<ellipse cx="557" cy="689" rx="22" ry="4" fill="#cfd6e0"/>' +
    '<path d="M541 687 C540 674 552 671 559 672 C570 673 576 680 573 687Z" fill="url(#turkey)"/>' +
    '<path d="M566 682 q8 -9 12 -7 q3 3 -2 5 l-7 6Z M547 682 q-8 -8 -12 -6 q-2 4 3 5 l7 5Z" fill="#9a531c"/><circle cx="579" cy="674" r="2.2" fill="#fff1d8"/><circle cx="534" cy="675" r="2.2" fill="#fff1d8"/>' +
    '<path d="M548 677 q8 -4 17 1" stroke="#e8a355" stroke-width="1.5" fill="none"/>' +
    // sides, glasses, candles
    '<ellipse cx="512" cy="689" rx="8" ry="3" fill="#c9661f"/><ellipse cx="602" cy="689" rx="8" ry="3" fill="#5f8a3c"/><path d="M497 680 h5 l-1 6 h-3Z M617 680 h5 l-1 6 h-3Z" fill="#a8322a"/>' +
    '<path d="M526 689 v-12 M590 689 v-12" stroke="#fff1d8" stroke-width="2.5"/>' +
    '<ellipse class="tw" cx="526" cy="673" rx="2.2" ry="4" fill="#ffe27a"/><ellipse class="tw" cx="590" cy="673" rx="2.2" ry="4" fill="#ffe27a" style="animation-delay:-1.4s"/>' +
    '<path d="M532 634 V714 M580 634 V714" stroke="#3a2416" stroke-width="2.2" opacity="0.8"/>' +
    '<path d="M482 634 q18 14 37 0 q18 14 37 0 q18 14 37 0 q18 14 37 0" stroke="#2f6b3f" stroke-width="5" fill="none"/><circle cx="519" cy="636" r="3" fill="#d8433a"/><circle cx="556" cy="636" r="3" fill="#e0b04a"/><circle cx="593" cy="636" r="3" fill="#d8433a"/>'
  )
}

function lodge(L: number): string {
  const snow = f(Math.min(1, L * 2))
  let logs = ''

  for (let i = 0; i < 9; i++) {
    const y = 612 + i * 13.5
    logs += `<rect x="468" y="${f(y)}" width="384" height="13.5" rx="6.7" fill="url(#log)"/><circle cx="468" cy="${f(y + 6.7)}" r="6.7" fill="#9a6c46"/><circle cx="468" cy="${f(y + 6.7)}" r="3" fill="none" stroke="#5a3820"/><circle cx="852" cy="${f(y + 6.7)}" r="6.7" fill="#9a6c46"/><circle cx="852" cy="${f(y + 6.7)}" r="3" fill="none" stroke="#5a3820"/>`
  }
  let foundation = ''

  for (let i = 0; i < 24; i++) {
    foundation += `<rect x="${f(466 + i * 16.2)}" y="${f(730 + rnd(i + 3) * 2)}" width="${f(14 + rnd(i) * 3)}" height="10" rx="4" fill="${i % 3 ? '#625e66' : '#7b7680'}"/>`
  }
  let shingles = ''

  for (let row = 1; row < 8; row++) {
    const y = 514 + row * 13
    const half = (y - 512) * 1.9

    for (let x = 660 - half + 6; x < 660 + half - 12; x += 15) {
      shingles += `M${f(x + (row % 2) * 6)} ${y} q6 6 12 0`
    }
  }
  let windows = ''

  for (const x of [724, 792]) {
    windows +=
      `<ellipse cx="${x + 22}" cy="670" rx="50" ry="44" fill="url(#glow)"/>` +
      `<rect x="${x}" y="646" width="44" height="46" fill="url(#room)" stroke="#3a2416" stroke-width="5"/>` +
      (x === 724 ? person(739, 663, 1, 2) + person(757, 675, 0.7, 5) : person(812, 662, 1.05, 3) + '<path d="M820 674 l7 -8 M824 662 h7 l-2 6 h-3Z" stroke="#4a2512" stroke-width="2.5" fill="#4a2512"/>') +
      `<path d="M${x + 22} 646 V692 M${x} 662 H${x + 44}" stroke="#3a2416" stroke-width="2" opacity="0.8"/>` +
      `<rect x="${x - 6}" y="692" width="56" height="6" rx="3" fill="url(#cap)" opacity="${snow}"/>`
  }
  let stones = ''

  for (let i = 0; i < 20; i++) {
    stones += `<rect x="${f(786 + (i % 2) * 17 + rnd(i + 40) * 3)}" y="${f(490 + Math.floor(i / 2) * 10)}" width="${f(14 + rnd(i + 2) * 4)}" height="9" rx="3.5" fill="${['#6d6a70', '#85808a', '#57545c'][i % 3]}"/>`
  }
  let wood = ''

  for (let i = 0; i < 12; i++) {
    const row = i < 5 ? 0 : i < 9 ? 1 : 2
    const col = row === 0 ? i : row === 1 ? i - 5 + 0.5 : i - 9 + 1
    wood += `<circle cx="${f(866 + col * 12)}" cy="${734 - row * 10}" r="6" fill="#8a5f3c" stroke="#3c2214" stroke-width="1.5"/>`
  }
  let lights = ''
  const lc = ['#ff5148', '#ffd24d', '#4fd87f', '#8fd0ff']

  for (let i = 0; i < 22; i++) {
    const x = 470 + i * 18.4
    const y = 615 + Math.abs(Math.sin(i * 0.9)) * 8
    lights += `<circle cx="${f(x)}" cy="${f(y)}" r="7" fill="${lc[i % 4]}" opacity="0.22"/><circle class="tw" cx="${f(x)}" cy="${f(y)}" r="2.8" fill="${lc[i % 4]}" style="animation-delay:-${f((i % 4) * 0.8)}s"/>`
  }

  return (
    '<ellipse cx="670" cy="742" rx="250" ry="16" fill="#060a16" opacity="0.4"/>' +
    stones +
    '<circle class="sm" cx="803" cy="478" r="11" fill="#c8cfe0"/><circle class="sm" cx="812" cy="476" r="15" fill="#b9c2d6" style="animation-delay:-2s"/><circle class="sm" cx="806" cy="474" r="19" fill="#aab4ca" style="animation-delay:-4s"/>' +
    logs +
    foundation +
    '<polygon points="468,614 660,514 852,614" fill="url(#log)"/>' +
    '<polygon points="434,620 660,500 886,620 872,632 660,520 448,632" fill="#24160f"/>' +
    '<polygon points="446,618 660,505 874,618" fill="#3d2a22"/>' +
    `<path d="${shingles}" stroke="#1d120d" stroke-width="1.6" fill="none"/>` +
    '<circle cx="660" cy="578" r="17" fill="url(#room)" stroke="#3a2416" stroke-width="4"/><path d="M660 561 v34 M643 578 h34" stroke="#3a2416" stroke-width="2"/>' +
    `<path d="M432 618 L660 496 L888 618 Q876 628 864 616 Q850 622 838 604 L780 574 Q766 584 752 561 L660 516 L604 546 Q590 564 574 560 L512 594 Q500 612 484 606 L462 620 Q446 630 432 618Z" fill="url(#cap)" opacity="${f(0.18 + L * 0.82)}"/>` +
    dinner() +
    windows +
    '<rect x="646" y="652" width="52" height="80" rx="20" fill="#5a3520" stroke="#2a1a13" stroke-width="4"/><path d="M659 656 v75 M672 653 v78 M685 656 v75" stroke="#3c2214" stroke-width="1.5"/><circle cx="688" cy="700" r="3" fill="#e0b04a"/>' +
    '<circle cx="672" cy="674" r="12" fill="none" stroke="#2f6b3f" stroke-width="7"/><path d="M665 686 L672 681 L679 686 L677 693 L672 687 L667 693Z" fill="#c0392b"/>' +
    '<ellipse cx="710" cy="664" rx="20" ry="22" fill="url(#glow)"/><rect x="706" y="657" width="8" height="13" rx="2" fill="#ffd77a" stroke="#241a12" stroke-width="2"/>' +
    '<rect x="636" y="732" width="72" height="7" fill="#4a2f1f"/><rect x="628" y="739" width="88" height="6" fill="#3a2418"/>' +
    wood +
    `<path d="M860 713 q30 -24 60 0Z" fill="url(#cap)" opacity="${snow}"/>` +
    lights
  )
}

// The wooden countdown sign, placed in scene units so it scales with the landscape.
function sign(c: Counts, L: number): string {
  const text = (x: number, y: number, size: number, fill: string, anchor: string, s: string): string => {
    const a = `font-family="serif" font-weight="700" font-size="${size}" text-anchor="${anchor}"`

    return `<text x="${x + 1.5}" y="${y + 2}" ${a} fill="#2a160a">${s}</text><text x="${x}" y="${y}" ${a} fill="${fill}">${s}</text>`
  }
  const plank = (y: number, label: string, value: string, seed: number): string => {
    const tilt = f((rnd(seed) - 0.5) * 2.4)
    let grain = ''

    for (let i = 0; i < 5; i++) {
      const gy = y + 6 + i * 7.5
      grain += `M${f(18 + rnd(seed + i) * 30)} ${f(gy)} C100 ${f(gy - 4 + rnd(seed + i + 9) * 8)} 210 ${f(gy - 4 + rnd(seed + i + 19) * 8)} ${f(304 - rnd(seed + i + 29) * 34)} ${f(gy)}`
    }

    return (
      `<g transform="rotate(${tilt} 160 ${y + 21})">` +
      `<path d="M14 ${y + 2} Q70 ${y - 2} 130 ${y + 2} T250 ${y + 1} L308 ${y + 3} L300 ${y + 14} L312 ${y + 22} L304 ${y + 41} Q240 ${y + 44} 180 ${y + 40} T60 ${y + 42} L10 ${y + 39} L19 ${y + 27} L8 ${y + 17}Z" fill="url(#wood)" stroke="#2e1a0c" stroke-width="2.5"/>` +
      `<path d="${grain}" stroke="#452612" stroke-width="1" fill="none" opacity="0.6"/>` +
      `<path d="M16 ${y + 4} Q70 ${y + 1} 130 ${y + 4} T250 ${y + 3} L304 ${y + 5}" stroke="#d09a62" stroke-width="1.5" fill="none" opacity="0.8"/>` +
      `<ellipse cx="${f(150 + rnd(seed + 3) * 40)}" cy="${y + 33}" rx="7" ry="3.5" fill="none" stroke="#3e200e" stroke-width="1.4"/>` +
      `<circle cx="26" cy="${y + 21}" r="3" fill="#2b2b30"/><circle cx="294" cy="${y + 21}" r="3" fill="#2b2b30"/>` +
      text(36, y + 28, 19, '#ffe9bd', 'start', label) +
      text(284, y + 28, 19, '#fff7e6', 'end', value) +
      '</g>'
    )
  }
  const post = (x: number): string =>
    `<path d="M${x} 28 Q${x - 4} 150 ${x - 3} 272 H${x + 21} Q${x + 17} 150 ${x + 19} 28Z" fill="url(#bark)"/>` +
    `<path d="M${x + 4} 40 q3 40 0 80 M${x + 12} 60 q-3 50 1 110 M${x + 6} 180 q2 30 0 70 M${x + 15} 210 v50" stroke="#241309" stroke-width="1.4" fill="none"/>` +
    `<ellipse cx="${x + 9.5}" cy="28" rx="10" ry="4" fill="#a97a4c"/>`
  const noVac = c.vac === undefined

  return (
    '<svg x="1206" y="697" width="173" height="158" viewBox="0 0 320 290" preserveAspectRatio="xMinYMax meet">' +
    '<ellipse cx="160" cy="270" rx="148" ry="16" fill="#140d07" opacity="0.45"/>' +
    post(48) +
    post(253) +
    '<path d="M24 30 Q90 4 160 8 T296 28 L300 58 Q230 66 160 56 T20 64Z" fill="url(#wood)" stroke="#2e1a0c" stroke-width="3"/>' +
    '<path d="M40 40 Q120 24 200 34 T286 38 M36 52 Q110 44 180 48 T282 50" stroke="#452612" stroke-width="1" fill="none" opacity="0.6"/>' +
    text(160, 44, 24, '#ffd9a0', 'middle', 'Countdown') +
    (c.vac === undefined ? '' : plank(74, 'Vacation', c.vac, 3)) +
    plank(noVac ? 92 : 124, 'Christmas', c.xmas, 41) +
    plank(noVac ? 154 : 174, `New Year ${c.year}`, c.nye, 77) +
    `<path d="M20 32 Q70 6 160 2 Q250 4 300 30 Q290 42 274 30 Q258 22 240 27 Q222 36 204 20 Q180 12 160 17 Q140 28 118 18 Q100 20 88 28 Q70 24 56 38 Q36 46 20 32Z" fill="url(#cap)" opacity="${f(0.5 + L * 0.5)}"/>` +
    '<path d="M26 58 q24 18 46 -1 M246 57 q24 18 48 1" stroke="#2f6b3f" stroke-width="7" fill="none" stroke-linecap="round"/><circle cx="49" cy="67" r="5" fill="#c0392b"/><circle cx="270" cy="67" r="5" fill="#c0392b"/>' +
    signSnow(L) +
    '</svg>'
  )
}

// Snow banked around the sign: it climbs both posts as the context fills, and
// stops just under the bottom plank so the countdowns stay readable.
function signSnow(L: number): string {
  if (L <= 0) {
    return ''
  }
  const y = 282 - 60 * L
  const op = f(Math.min(1, L * 6))

  return (
    `<path d="M0 290 C12 ${f(y + 22)} 32 ${f(y + 2)} 58 ${f(y)} C84 ${f(y + 2)} 106 ${f(y + 22)} 160 ${f(y + 20)} C214 ${f(y + 22)} 236 ${f(y + 2)} 262 ${f(y)} C290 ${f(y + 2)} 308 ${f(y + 22)} 320 290Z" fill="url(#bank)" opacity="${op}"/>` +
    `<path d="M44 ${f(y + 6)} Q57 ${f(y - 9)} 72 ${f(y + 6)}Z M248 ${f(y + 6)} Q262 ${f(y - 9)} 277 ${f(y + 6)}Z" fill="#fbfdff" opacity="${op}"/>`
  )
}

function chairlift(): string {
  const bx = 1468
  const by = 668
  const dx = -252
  const dy = -334
  let towers = ''

  for (const t of [0.04, 0.35, 0.66, 0.96]) {
    const x = bx + dx * t
    const y = by + dy * t
    const s = 1 - t * 0.35
    towers +=
      `<path d="M${f(x - 5 * s)} ${f(y + 36 * s)} L${f(x - 1.5)} ${f(y - 6)} L${f(x + 1.5)} ${f(y - 6)} L${f(x + 5 * s)} ${f(y + 36 * s)} M${f(x - 3 * s)} ${f(y + 20 * s)} L${f(x + 3 * s)} ${f(y + 8 * s)}" stroke="#8f9ab8" stroke-width="${f(2 * s)}" fill="none"/>` +
      `<path d="M${f(x - 15 * s)} ${f(y - 6)} h${f(30 * s)}" stroke="#c3cbe0" stroke-width="${f(3 * s)}"/>` +
      `<circle cx="${f(x - 13 * s)}" cy="${f(y - 5)}" r="${f(3 * s)}" fill="#2a3048"/><circle cx="${f(x + 13 * s)}" cy="${f(y - 5)}" r="${f(3 * s)}" fill="#2a3048"/>`
  }
  const chair = (x: number, y: number, a: string, b: string, riders: boolean): string =>
    `<path d="M${x} ${y} v12 q0 3 3 3 h5 M${x - 7} ${y + 12} v10 h17" stroke="#d5dbea" stroke-width="1.5" fill="none"/>` +
    (riders
      ? `<circle cx="${x - 3}" cy="${y + 13}" r="2.6" fill="#f0c9a0"/><rect x="${x - 5.5}" y="${y + 15}" width="5" height="7" rx="1.5" fill="${a}"/>` +
        `<circle cx="${x + 5}" cy="${y + 13}" r="2.6" fill="#f0c9a0"/><rect x="${x + 2.5}" y="${y + 15}" width="5" height="7" rx="1.5" fill="${b}"/>` +
        `<path d="M${x - 4} ${y + 22} v6 l-4 2 M${x + 5} ${y + 22} v6 l-4 2" stroke="#11131f" stroke-width="1.3" fill="none"/>`
      : '')
  let chairs = ''

  for (let i = 0; i < 5; i++) {
    chairs += `<g class="up" style="animation-delay:-${f(i * 6.4)}s">${chair(bx + 13, by - 5, '#d8433a', '#3f8fd0', true)}</g>`
    chairs += `<g class="dn" style="animation-delay:-${f(i * 6.4 + 3.2)}s">${chair(bx - 13, by - 5, '#e6b13c', '#4fb06a', i % 2 === 0)}</g>`
  }

  return (
    `<path d="M${bx + 13} ${by - 5} l${dx} ${dy} M${bx - 13} ${by - 5} l${dx} ${dy}" stroke="#aab4d0" stroke-width="1.2" fill="none"/>` +
    towers +
    chairs +
    // top and bottom stations
    '<path d="M1200 336 h34 v-13 l-17 -9 l-17 9Z" fill="#3a2a30"/><rect x="1212" y="326" width="10" height="8" fill="#ffc867"/>' +
    '<path d="M1446 690 h46 v-18 l-23 -12 l-23 12Z" fill="#3a2a30"/><rect x="1458" y="675" width="9" height="9" fill="#ffc867"/><rect x="1474" y="675" width="9" height="9" fill="#ffc867"/>'
  )
}

const RUNS = [
  'M1190 338 C1150 395 1215 420 1180 468 C1140 520 1195 548 1150 590 C1110 625 1150 650 1128 676',
  'M1228 372 C1300 420 1245 460 1318 500 C1385 538 1300 575 1370 610 C1420 636 1385 655 1402 678',
]

// Points along a run (an 'M x y C ...' path), so skiers can follow it with a CSS animation.
function along(d: string): [number, number][] {
  const n = (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number)
  const pts: [number, number][] = []
  let x = n[0]!
  let y = n[1]!

  for (let i = 2; i + 5 < n.length; i += 6) {
    const [ax, ay, bx, by, ex, ey] = n.slice(i, i + 6) as [number, number, number, number, number, number]

    for (const t of [0, 0.25, 0.5, 0.75]) {
      const u = 1 - t
      pts.push([
        u * u * u * x + 3 * u * u * t * ax + 3 * u * t * t * bx + t * t * t * ex,
        u * u * u * y + 3 * u * u * t * ay + 3 * u * t * t * by + t * t * t * ey,
      ])
    }
    x = ex
    y = ey
  }
  pts.push([x, y])

  return pts
}

function slopes(): string {
  let out = ''
  const tracks = RUNS.map(along)

  for (const d of RUNS) {
    out +=
      `<path d="${d}" stroke="#b9c7ea" stroke-width="30" fill="none" opacity="0.35" stroke-linecap="round"/>` +
      `<path d="${d}" stroke="#e4ecfd" stroke-width="18" fill="none" opacity="0.85" stroke-linecap="round"/>`
  }
  const jackets = ['#e0352b', '#1f7fe0', '#f2a516', '#2aa65a', '#b04fd0', '#e0352b', '#1f7fe0']

  // CSS keyframes, like the snow: SVG animateMotion does not run in every host.
  out +=
    '<style>' +
    tracks
      .map((pts, r) => {
        const stops = pts
          .map(([x, y], i) => `${f((i / (pts.length - 1)) * 100)}%{transform:translate(${f(x)}px,${f(y)}px);opacity:${i === 0 || i === pts.length - 1 ? 0 : 1}}`)
          .join('')

        return `.sk${r}{animation:sk${r} 20s linear infinite}@keyframes sk${r}{${stops}}`
      })
      .join('') +
    '</style>'

  jackets.forEach((col, i) => {
    const dur = 15 + rnd(i + 5) * 9
    // Spread the skiers down both runs; the transform attribute places them if animation is off.
    const phase = (Math.floor(i / 2) + 0.5 + (i % 2) * 0.4) / 4.5
    const pts = tracks[i % 2]!
    const [sx, sy] = pts[Math.round(phase * (pts.length - 1))]!
    out +=
      `<g class="sk${i % 2}" transform="translate(${f(sx)},${f(sy)})" style="animation-duration:${f(dur)}s;animation-delay:-${f(phase * dur)}s"><g transform="scale(.55)">` +
      '<path d="M-7 -9 q5 5 4 8" stroke="#fff" stroke-width="2.5" opacity="0.7" fill="none"/>' +
      `<path d="M-6 1 L7 3" stroke="#151826" stroke-width="1.5"/><path d="M-1 1 L1 -3 L-1 -7" stroke="#151826" stroke-width="2" fill="none"/><path d="M-1 -4 L1 -10" stroke="${col}" stroke-width="4.2" stroke-linecap="round"/><circle cx="2" cy="-13" r="2.3" fill="#f0c9a0"/><path d="M0 -8 L7 -3" stroke="#151826" stroke-width="0.9"/></g></g>`
  })

  // Small trees lining the runs.
  const spots: Pt[] = [[1105, 520], [1095, 545], [1118, 560], [1082, 590], [1060, 615], [1085, 625], [1235, 520], [1250, 545], [1228, 575], [1255, 590], [1215, 615], [1262, 625], [1290, 640], [1215, 650], [1340, 470], [1362, 495], [1405, 560], [1432, 585], [1190, 640], [1045, 650], [1092, 660], [1320, 655], [1135, 440], [1118, 462]]

  spots.forEach(([x, y], i) => {
    out += tree(x, y, 16 + (y - 430) * 0.07 + rnd(i) * 8, i, false)
  })

  return out
}

function fireworks(): string {
  const colors = ['#ff5d52', '#ffd24d', '#6ee7a0', '#7cc4ff', '#e59bff', '#ffffff']
  const spots: [number, number, number][] = [[180, 190, 1.1], [420, 110, 0.9], [640, 230, 1.3], [820, 90, 0.8], [980, 210, 1.15], [1130, 120, 1], [1340, 200, 1.25], [1500, 100, 0.85], [300, 330, 0.7], [760, 370, 0.65]]
  let out = ''

  spots.forEach(([x, y, s], i) => {
    let rays = ''
    let tips = ''

    for (let k = 0; k < 14; k++) {
      const a = (k / 14) * Math.PI * 2
      const r = 70 + rnd(i * 31 + k) * 30
      rays += `M${f(Math.cos(a) * 22)} ${f(Math.sin(a) * 22)}L${f(Math.cos(a) * r)} ${f(Math.sin(a) * r + 6)}`
      tips += `<circle cx="${f(Math.cos(a) * (r + 9))}" cy="${f(Math.sin(a) * (r + 9) + 10)}" r="2.6"/>`
    }
    const col = colors[i % 6]
    out +=
      `<g transform="translate(${x} ${y}) scale(${s})"><g class="fw" style="animation-delay:-${f(rnd(i + 8) * 3)}s;animation-duration:${f(2.4 + rnd(i) * 1.4)}s">` +
      `<circle r="60" fill="${col}" opacity="0.12"/><path d="${rays}" stroke="${col}" stroke-width="2.4" stroke-linecap="round"/><g fill="${col}">${tips}</g></g></g>`
  })

  return out
}

export type Phase = 'dawn' | 'day' | 'dusk' | 'night'

type Stops = [number, string][]

// Sky and hill colors for each time of day.
const LIGHT: Record<Phase, { sky: Stops; far: Stops; mid: Stops }> = {
  dawn: {
    sky: [[0, '#2a3a6e'], [0.4, '#6a6fa8'], [0.65, '#c78aa0'], [0.88, '#ffcf9a']],
    far: [[0, '#7681ac'], [1, '#b08a9c']],
    mid: [[0, '#5a6a9c'], [0.45, '#3d4c76'], [1, '#26324f']],
  },
  day: {
    sky: [[0, '#3f78b8'], [0.4, '#6aa3d6'], [0.65, '#9cc6e8'], [0.88, '#dcebf6']],
    far: [[0, '#8facd0'], [1, '#b9cbe0']],
    mid: [[0, '#6d8cb8'], [0.45, '#4d6a94'], [1, '#2f466a']],
  },
  dusk: {
    sky: [[0, '#070c1f'], [0.4, '#1b2450'], [0.65, '#4a3d68'], [0.78, '#a45f68'], [0.88, '#e0925a']],
    far: [[0, '#55628f'], [1, '#7a6584']],
    mid: [[0, '#46548a'], [0.45, '#2f3b66'], [1, '#1f2946']],
  },
  night: {
    sky: [[0, '#040714'], [0.4, '#0b1230'], [0.65, '#172047'], [0.88, '#2b3763']],
    far: [[0, '#34406a'], [1, '#2c3358']],
    mid: [[0, '#2b3763'], [0.45, '#1d2748'], [1, '#141c34']],
  },
}

function sun(x: number, y: number, core: string, halo: string): string {
  return `<circle cx="${x}" cy="${y}" r="100" fill="${halo}" opacity="0.16"/><circle cx="${x}" cy="${y}" r="64" fill="${halo}" opacity="0.24"/><circle cx="${x}" cy="${y}" r="38" fill="${core}"/>`
}

function celestial(phase: Phase): string {
  if (phase === 'dawn') {
    return sun(1010, 395, '#ffe3b0', '#ffb36b')
  }
  if (phase === 'dusk') {
    return sun(310, 400, '#ffb067', '#ff7a45')
  }
  if (phase === 'day') {
    const clouds = [[560, 130, 1], [900, 220, 0.7], [1420, 110, 0.9], [120, 260, 0.6]]
      .map(([x, y, s]) => `<g transform="translate(${x} ${y}) scale(${s})"><ellipse rx="80" ry="22"/><ellipse cx="-24" cy="-16" rx="40" ry="24"/><ellipse cx="28" cy="-10" rx="34" ry="20"/></g>`)
      .join('')

    return sun(310, 140, '#fff4c2', '#ffe27a') + `<g fill="#fff" opacity="0.85">${clouds}</g>`
  }

  return '<circle cx="310" cy="140" r="110" fill="url(#moon)"/><circle cx="310" cy="140" r="36" fill="#fbf1d6"/><circle cx="299" cy="131" r="8" fill="#e6d9b8"/><circle cx="322" cy="152" r="5" fill="#e6d9b8"/><circle cx="303" cy="156" r="3.5" fill="#e6d9b8"/>'
}

export function buildScene(level: number, c: Counts, phase: Phase): string {
  const light = LIGHT[phase]
  const L = Math.max(0, Math.min(1, level))
  const snowOp = f(Math.min(1, L * 6))
  const top = 838 - 100 * L

  let stars = ''

  for (let i = 0; i < (phase === 'night' ? 64 : 0); i++) {
    stars += `<circle${i % 3 ? '' : ' class="tw"'} cx="${f(rnd(i) * 1600)}" cy="${f(rnd(i + 90) * 340)}" r="${f(0.5 + rnd(i + 50) * 1.2)}" fill="#fff6e0" opacity="${f(0.4 + rnd(i + 8) * 0.6)}"/>`
  }
  let flakes = ''

  for (let i = 0; i < 8 + Math.round(L * 60); i++) {
    flakes += `<circle class="fl" cx="${f(rnd(i + 200) * 1600)}" cy="-200" r="${f(1 + rnd(i + 300) * 2.8)}" fill="#fff" opacity="${f(0.45 + rnd(i + 350) * 0.5)}" style="animation-duration:${f(8 + rnd(i + 400) * 10)}s;animation-delay:-${f(rnd(i + 500) * 18)}s"/>`
  }
  let leaves = ''

  for (let i = 0; i < Math.round((1 - L) * 16); i++) {
    leaves += `<g transform="translate(${f(rnd(i + 600) * 1600)} -20)"><path class="lf" d="M0 -9 L3 -3 L9 -4 L5 2 L7 7 L1 5 L0 10 L-1 5 L-7 7 L-5 2 L-9 -4 L-3 -3Z" fill="${LEAF[i % 5]}" style="animation-duration:${f(10 + rnd(i + 700) * 9)}s;animation-delay:-${f(rnd(i + 800) * 18)}s"/></g>`
  }
  let litter = ''

  for (let i = 0; i < 60; i++) {
    litter += `<ellipse cx="${f(rnd(i + 900) * 1600)}" cy="${f(748 + rnd(i + 1000) * 145)}" rx="${f(3 + rnd(i + 1100) * 5)}" ry="2.5" fill="${LEAF[i % 5]}"/>`
  }
  let grass = ''

  for (let i = 0; i < 110; i++) {
    const gx = rnd(i + 1200) * 1600
    const gy = 734 + rnd(i + 1400) * 163
    grass += `M${f(gx)} ${f(gy)}q-1 -6 -5 -9M${f(gx)} ${f(gy)}q2 -7 1 -13M${f(gx)} ${f(gy)}q2 -5 7 -8`
  }
  let rocks = ''

  for (let i = 0; i < 20; i++) {
    const x = rnd(i + 1600) * 1600
    const y = 752 + rnd(i + 1700) * 135
    const w = 6 + rnd(i + 1800) * 12
    rocks += `<path d="M${f(x - w)} ${f(y)} Q${f(x - w * 0.7)} ${f(y - w * 0.8)} ${f(x)} ${f(y - w * 0.7)} Q${f(x + w)} ${f(y - w * 0.5)} ${f(x + w)} ${f(y)}Z" fill="${i % 2 ? '#6b6764' : '#504c4a'}"/><path d="M${f(x - w * 0.7)} ${f(y - w * 0.55)} Q${f(x)} ${f(y - w * 0.95)} ${f(x + w * 0.7)} ${f(y - w * 0.45)}" stroke="#f1f5ff" stroke-width="3" fill="none" stroke-linecap="round" opacity="${snowOp}"/>`
  }
  let bushes = ''

  for (const [x, y, s] of [[770, 752, 1], [1010, 790, 1.3], [235, 770, 1.1], [1190, 748, 0.9], [330, 800, 0.8]] as const) {
    let twigs = ''
    let berries = ''

    for (let i = 0; i < 11; i++) {
      const tx = (i - 5) * 4.5 * s
      const ty = -(14 + rnd(x + i) * 18) * s
      twigs += `M${x} ${y}q${f(tx * 0.3)} ${f(ty * 0.7)} ${f(tx)} ${f(ty)}`
      berries += `<circle cx="${f(x + tx)}" cy="${f(y + ty)}" r="${f(2.2 * s)}"/>`
    }
    bushes += `<path d="${twigs}" stroke="#3d2b20" stroke-width="1.5" fill="none"/><g fill="#b5342c">${berries}</g>`
  }

  // Forest belt in the middle distance, in uneven clusters.
  let belt = ''

  for (let i = 0; i < 46; i++) {
    const x = rnd(i + 2000) * 1620 - 10
    const nearCabin = x > 170 && x < 780
    belt += tree(x, nearCabin ? 700 + rnd(i + 2100) * 10 : 705 + rnd(i + 2100) * 28, 46 + rnd(i + 2200) * 52, i, false)
  }

  const creek =
    '<path d="M1060 716 C1010 735 1075 755 1000 778 C915 805 990 840 900 900 L1010 900 C1075 845 1000 815 1065 786 C1125 760 1045 738 1085 716Z" fill="url(#ice)"/>' +
    '<path d="M1060 735 q10 8 2 18 M1010 790 q-14 10 -4 22 M975 845 q-12 18 -26 30" stroke="#eef6ff" stroke-width="2" fill="none" opacity="0.7"/>' +
    // a little plank bridge
    '<path d="M968 790 Q1030 766 1092 786" stroke="#6b4126" stroke-width="9" fill="none"/><path d="M975 788 v-18 M1004 779 v-18 M1032 776 v-18 M1060 778 v-18 M1086 784 v-18 M975 771 Q1030 750 1086 767" stroke="#4a2c18" stroke-width="3" fill="none"/>'

  const deer =
    '<g transform="translate(880 748)" fill="#5a3c28" stroke="#5a3c28"><ellipse cx="0" cy="-22" rx="17" ry="9" stroke="none"/><path d="M10 -27 L19 -44 L24 -42 L18 -22Z" stroke="none"/><ellipse cx="24" cy="-45" rx="8" ry="4.5" stroke="none"/><path d="M-12 -16 L-14 0 M-6 -16 L-4 0 M8 -16 L7 0 M13 -17 L16 0" stroke-width="2.6" fill="none"/><path d="M21 -49 q-4 -9 -10 -11 m6 5 l1 -9 M25 -49 q3 -10 10 -12 m-6 5 l-1 -9" stroke-width="1.7" fill="none"/><circle cx="-17" cy="-25" r="3.5" fill="#eadfca" stroke="none"/></g>'

  const snowman =
    `<g opacity="${f(Math.max(0, Math.min(1, (L - 0.25) * 4)))}"><circle cx="800" cy="790" r="22" fill="url(#cap)"/><circle cx="800" cy="758" r="15" fill="url(#cap)"/><circle cx="800" cy="736" r="11" fill="url(#cap)"/><path d="M788 727 h24 M792 727 v-12 h16 v12" stroke="#1c1c28" stroke-width="4" fill="#1c1c28"/><path d="M801 737 l13 3 l-13 2Z" fill="#e8852a"/><path d="M787 747 q13 6 26 0" stroke="#c0392b" stroke-width="5" fill="none"/><path d="M786 757 l-20 -14 M814 757 l20 -12" stroke="#3b2a22" stroke-width="2.5"/><circle cx="796" cy="734" r="1.6" fill="#222"/><circle cx="805" cy="734" r="1.6" fill="#222"/></g>`

  const css =
    '.tw{animation:tw 3.5s ease-in-out infinite}' +
    '@keyframes tw{0%,100%{opacity:.35}50%{opacity:1}}' +
    '.fl{animation:fl 12s linear infinite}' +
    '@keyframes fl{0%{transform:translate(0,0)}50%{transform:translate(45px,565px)}100%{transform:translate(15px,1130px)}}' +
    '.lf{animation:lf 14s linear infinite}' +
    '@keyframes lf{0%{transform:translate(0,0) rotate(0deg)}50%{transform:translate(70px,460px) rotate(220deg)}100%{transform:translate(-30px,930px) rotate(430deg)}}' +
    '.up{animation:up 32s linear infinite}' +
    '@keyframes up{from{transform:translate(0,0)}to{transform:translate(-252px,-334px)}}' +
    '.dn{animation:dn 32s linear infinite}' +
    '@keyframes dn{from{transform:translate(-252px,-334px)}to{transform:translate(0,0)}}' +
    '.sm{animation:sm 6s ease-out infinite;opacity:.25}' +
    '@keyframes sm{0%{opacity:.5;transform:translate(0,0)}100%{opacity:0;transform:translate(26px,-70px)}}' +
    '.sw{animation:sw 5s ease-in-out infinite}' +
    '@keyframes sw{0%,100%{transform:translateX(0)}50%{transform:translateX(2px)}}' +
    (c.party ? '.fw{animation:fw 3s ease-out infinite}@keyframes fw{0%{transform:scale(.08);opacity:0}12%{opacity:1}70%{opacity:.85}100%{transform:scale(1.15);opacity:0}}' : '')

  const defs =
    grad('sky', light.sky) +
    grad('far', light.far) +
    grad('mid', light.mid) +
    grad('cap', [[0, '#ffffff'], [1, '#c3d3ef']]) +
    grad('pine', [[0, '#27533f'], [1, '#0e2822']]) +
    grad('earth', [[0, '#5b4a2c'], [1, '#2b2116']]) +
    grad('drift', [[0, '#fbfdff'], [0.5, '#d5e1f6'], [1, '#93a9d1']]) +
    grad('ice', [[0, '#9fb9dc'], [1, '#41608f']]) +
    grad('log', [[0, '#8a5a36'], [0.45, '#6b4126'], [1, '#3c2214']]) +
    grad('bark', [[0, '#3a2112'], [0.4, '#7a4c2a'], [1, '#2c180b']], true) +
    grad('wood', [[0, '#a9713f'], [0.5, '#8a5630'], [1, '#5f361b']]) +
    grad('room', [[0, '#ffd98a'], [1, '#e8963f']]) +
    grad('turkey', [[0, '#d98a34'], [1, '#7a3c12']]) +
    '<linearGradient id="bank" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbfdff"/><stop offset="0.55" stop-color="#e6eefc" stop-opacity="0.95"/><stop offset="1" stop-color="#e6eefc" stop-opacity="0"/></linearGradient>' +
    '<linearGradient id="mist" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b9a7c4" stop-opacity="0"/><stop offset="0.6" stop-color="#b9a7c4" stop-opacity="0.24"/><stop offset="1" stop-color="#b9a7c4" stop-opacity="0"/></linearGradient>' +
    '<radialGradient id="glow"><stop offset="0" stop-color="#ffb347" stop-opacity="0.55"/><stop offset="1" stop-color="#ffb347" stop-opacity="0"/></radialGradient>' +
    '<radialGradient id="moon"><stop offset="0" stop-color="#fff3d0" stop-opacity="0.45"/><stop offset="1" stop-color="#fff3d0" stop-opacity="0"/></radialGradient>' +
    spruceShape('sp0', 12, L) +
    spruceShape('sp1', 41, L) +
    spruceShape('sp2', 77, L)

  const farRidge = ridge([[0, 545], [180, 420], [320, 505], [520, 335], [720, 495], [880, 405], [1010, 500], [1180, 455], [1390, 490], [1520, 385], [1600, 430]], 32, 11)
  const midRidge = ridge([[0, 600], [250, 530], [430, 610], [700, 540], [920, 625], [1060, 470], [1200, 300], [1310, 420], [1450, 545], [1600, 515]], 24, 71)

  const scenery =
    // The whole 1600x900 scene always fits; spare room fills with sky and landscape.
    '<svg x="0" y="0" width="100%" height="100%" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax meet" overflow="visible">' +
    `<rect x="-1600" y="-2000" width="4800" height="2001" fill="${light.sky[0]![1]}"/>` +
    wide('bgsky', '<rect width="1600" height="900" fill="url(#sky)"/>') +
    stars +
    celestial(phase) +
    wide(
      'bghills',
      `<polygon points="${pts(farRidge)} 1600,900 0,900" fill="url(#far)"/>` +
        peak(farRidge, 520, 72, 5, L) +
        peak(farRidge, 180, 48, 25, L) +
        peak(farRidge, 1520, 48, 45, L) +
        '<rect x="0" y="455" width="1600" height="150" fill="url(#mist)"/>' +
        `<polygon points="${pts(midRidge)} 1600,900 0,900" fill="url(#mid)"/>` +
        peak(midRidge, 1200, 110, 65, L),
    ) +
    slopes() +
    chairlift() +
    '<rect x="0" y="590" width="1600" height="110" fill="url(#mist)"/>' +
    wide(
      'bgwoods',
      forest(668, 40, 20, 2, '#1a2c3e') +
        forest(698, 46, 28, 9, '#122a2a') +
        '<path d="M0 722 C300 686 600 742 900 718 C1200 694 1400 670 1600 712 L1600 900 L0 900Z" fill="url(#earth)"/>',
    ) +
    belt +
    '<path d="M0 738 C200 718 380 752 640 736 C900 720 1200 726 1600 734 L1600 900 L0 900Z" fill="url(#earth)"/>' +
    '<path d="M458 742 C450 790 395 825 410 900 L540 900 C505 832 515 790 496 742Z" fill="#8b7a5a" opacity="0.5"/>' +
    `<path d="${grass}" stroke="#9a8040" stroke-width="1.3" fill="none" opacity="0.75"/>` +
    creek +
    rocks +
    litter +
    birch(782, 742, 150, 4) +
    birch(806, 736, 118, 19) +
    birch(1148, 752, 165, 33) +
    maple(862, 752, 150, L, 301) +
    maple(1105, 744, 118, L, 502) +
    tree(120, 770, 190, 0) +
    tree(176, 744, 128, 1) +
    tree(1212, 770, 125, 2) +
    tree(1315, 786, 205, 0) +
    '<ellipse cx="470" cy="752" rx="320" ry="36" fill="url(#glow)" opacity="0.7"/>' +
    `<g transform="translate(-355 -184.5) scale(1.25)">${lodge(L)}</g>` +
    '<ellipse cx="742" cy="756" rx="20" ry="15" fill="#d96a1f"/><path d="M742 741 q-11 15 0 30 q11 -15 0 -30" stroke="#a84c12" stroke-width="2" fill="none"/><rect x="739" y="735" width="5" height="8" fill="#4a5a2a"/><ellipse cx="770" cy="763" rx="13" ry="10" fill="#e0852f"/><rect x="768" y="749" width="3" height="6" fill="#4a5a2a"/>' +
    bushes +
    deer +
    wide('bgsnow', `<path d="M0 ${f(top)} L1600 ${f(top - 14)} L1600 900 L0 900Z" fill="url(#drift)" opacity="${snowOp}"/><rect y="${f(top + 40)}" width="1600" height="${f(860 - top)}" fill="#e8effc" opacity="${f(Math.min(0.75, L * 3))}"/>`) +
    `<path d="M0 ${f(top)} C150 ${f(top - 26)} 300 ${f(top + 16)} 480 ${f(top - 8)} S800 ${f(top + 18)} 1000 ${f(top - 16)} S1400 ${f(top + 12)} 1600 ${f(top - 14)} L1600 900 L0 900Z" fill="url(#drift)" opacity="${snowOp}"/>` +
    `<path d="M0 ${f(top + 46)} C240 ${f(top + 12)} 420 ${f(top + 66)} 720 ${f(top + 38)} S1300 ${f(top + 62)} 1600 ${f(top + 26)} L1600 900 L0 900Z" fill="#e8effc" opacity="${f(Math.min(0.75, L * 3))}"/>` +
    `<path d="M90 ${f(top + 40)} q60 -14 130 2 M520 ${f(top + 62)} q80 -16 170 4 M1140 ${f(top + 38)} q60 -14 150 3" stroke="#9fb4da" stroke-width="3" fill="none" opacity="${snowOp}"/>` +
    snowman +
    tree(40, 872, 300, 1) +
    tree(1592, 862, 280, 2) +
    (c.party ? fireworks() : '') +
    leaves +
    flakes +
    sign(c, L) +
    '</svg>'

  return `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%"><style>${css}</style><defs>${defs}</defs>${scenery}</svg>`
}
