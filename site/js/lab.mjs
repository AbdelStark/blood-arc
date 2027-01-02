// Takes a tube out of the rack and shows its experiment. Only one element is red: the live one.
const names = ['bloodline', 'sanguine', 'bloodtorch', 'hemoterm', 'hematome', 'bloodstream']
const still = matchMedia('(prefers-reduced-motion: reduce)')
const turns = new Map()
const el = (name, attributes = {}, ...children) => {
  const node = document.createElementNS('http://www.w3.org/2000/svg', name)
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, typeof value === 'number' ? +value.toFixed(2) : value)
  node.append(...children)
  return node
}
const number = (n) => n.toLocaleString('en')
const hex = (bytes) => [...bytes.slice(0, 4)].map((n) => n.toString(16).padStart(2, '0')).join(' ')

const draw = {
  bloodline({ records, seed, steps, repaired, violation }) {
    const [left, right, end] = [96, 616, records.at(-1).time]
    const x = (time) => left + time / end * (right - left)
    const lane = (node) => 110 + node * 130
    const nodes = [el('path', { class: 'line', d: `M36 240H66M66 110V370M66 110H${left}M66 240H${left}M66 370H${left}` })]
    const sent = new Map()
    for (const r of records) {
      if (r.kind === 4) sent.set(r.a, r)
      if (r.kind === 6 && sent.has(r.a)) {
        const s = sent.get(r.a)
        nodes.push(el('path', { class: 'message', d: `M${x(s.time).toFixed(1)} ${lane(s.node)}L${x(r.time).toFixed(1)} ${lane(r.node)}` }))
      }
    }
    for (const node of [0, 1, 2]) {
      let since = null
      for (const r of records.filter((r) => r.node === node)) {
        if (r.kind === 2) since = r.time
        if (r.kind === 3) {
          nodes.push(el('path', { class: 'life', d: `M${x(since).toFixed(1)} ${lane(node)}H${x(r.time).toFixed(1)}` }), el('path', { class: 'life', d: `M${x(r.time).toFixed(1)} ${lane(node) - 15}v30` }))
          since = null
        }
      }
      if (since !== null) nodes.push(el('path', { class: 'life', d: `M${x(since).toFixed(1)} ${lane(node)}H${right}` }))
      nodes.push(el('text', { class: 'word', x: left, y: lane(node) - 14 }, `node ${node}`))
    }
    nodes.push(el('circle', { class: violation ? 'solid' : 'live', cx: 36, cy: 240, r: 15 }), el('text', { class: 'word', x: 36, y: 280, 'text-anchor': 'middle' }, `${seed}`))
    if (violation) nodes.push(el('circle', { class: 'live', cx: x(violation.time), cy: lane(violation.node), r: 13 }))
    return {
      nodes, next: repaired ? 'Break it again' : 'Repair the build',
      label: `Three horizontal lines for three nodes, with messages between them, from seed ${seed}.`,
      reading: violation ? `CommittedEntryLost on node ${violation.node}, ${(violation.time / 1000).toFixed(0)} ms into the run. The cluster forgot an entry that it had confirmed.`
        : `Same seed, same ${steps} steps, no violation. This build syncs its disk before it answers.`,
    }
  },
  sanguine({ bytes, sent, received, equal, publicKey, ciphertext }) {
    const [a, b] = [[78, -18], [18, 78]]
    const at = (i, j) => [320 + i * a[0] + j * b[0], 240 + i * a[1] + j * b[1]]
    const nodes = []
    for (let k = -7; k <= 7; k++) for (const [p, q] of [[at(-7, k), at(7, k)], [at(k, -7), at(k, 7)]]) nodes.push(el('path', { class: 'faint', d: `M${p}L${q}` }))
    for (let i = -7; i <= 7; i++) for (let j = -7; j <= 7; j++) {
      const [x, y] = at(i, j)
      if (x > -10 && x < 650 && y > -10 && y < 490) nodes.push(el('circle', { class: i || j ? 'solid' : 'hollow', cx: x, cy: y, r: 9 }))
    }
    // At most 0.42 of a step along each edge, so the nearest lattice point stays the one that it left.
    const [s, t] = [bytes[0], bytes[1]].map((n) => (n / 127.5 - 1) * .42)
    const [x, y] = [s * 78 + t * 18, t * 78 - s * 18]
    nodes.push(el('path', { class: 'line', d: `M320 240L${(320 + x).toFixed(1)} ${(240 + y).toFixed(1)}` }), el('circle', { class: 'live', cx: 320 + x, cy: 240 + y, r: 13 }))
    return { nodes, from: [-x, -y], label: 'A lattice of points. One point sits a little off its place.',
      reading: `ML-KEM-768. One side holds ${hex(sent)}, the other holds ${hex(received)}. ${equal ? 'All 32 bytes are equal.' : 'They differ. Please report this.'} A key of ${number(publicKey)} bytes and a ciphertext of ${number(ciphertext)} bytes went between them.` }
  },
  bloodtorch({ ids, n, attention, changed, same, above, moved, below }) {
    const size = 53
    const [left, top] = [126, 30]
    const live = changed ?? n - 1
    const nodes = []
    for (let row = 0; row < n; row++) {
      nodes.push(el('text', { class: `word${row === changed ? ' strong' : ''}`, x: left - 14, y: top + row * size + 33, 'text-anchor': 'end' }, `${row === changed ? 'new ' : ''}${ids[row]}`))
      const weights = Array.from({ length: row + 1 }, (_, c) => attention[row * n + c])
      const most = Math.max(...weights)
      for (let column = 0; column < n; column++) {
        const [x, y] = [left + column * size, top + row * size]
        if (column > row) nodes.push(el('circle', { class: 'dark', cx: x + size / 2, cy: y + size / 2, r: 3 }))
        else {
          const here = row === live && column === live
          nodes.push(el('rect', { class: here ? 'live' : 'solid', x: x + 2, y: y + 2, width: size - 4, height: size - 4, 'fill-opacity': here ? 1 : .14 + .86 * (weights[column] / most) ** 2 }))
        }
      }
    }
    return {
      nodes, label: `Attention of ${n} tokens. The lower left triangle is lit, and the future is dark.`,
      reading: changed === null ? 'Brighter means more attention within a row. The dots are the future, and every one is dark.'
        : `Token ${changed + 1} changed. Above it, ${same === above ? `all ${above}` : `only ${same} of ${above}`} weights kept every bit. From its row down, ${moved} of ${below} moved, over all 8 heads.`,
    }
  },
  hemoterm({ cells, changed, last, sent, whole }) {
    const [w, h, left, top] = [25, 58, 20, 37]
    const nodes = []
    cells.forEach((cell, i) => {
      const [x, y] = [left + (i % 24) * w, top + Math.floor(i / 24) * h]
      if (!cell.tail || cell.changed) nodes.push(el('rect', { class: i === last ? 'live' : cell.changed ? 'changed' : 'cell', x, y, width: w, height: h }))
      if (!cell.tail && cell.glyph.trim()) nodes.push(el('text', { class: `glyph${cell.green ? ' strong' : ''}`, x: x + (cell.wide ? w : w / 2), y: y + 37, 'text-anchor': 'middle' }, cell.glyph))
    })
    // Text goes above the background of the next cell, which a wide character covers.
    nodes.sort((a, b) => (a.nodeName === 'text') - (b.nodeName === 'text'))
    return {
      nodes, label: `A terminal: ${cells.map((c, i) => (c.glyph || '') + (i % 24 === 23 ? '. ' : '')).join('').replace(/\s+/g, ' ')}`,
      reading: `${changed} of ${cells.length} cells changed. ${sent} bytes sent. The whole frame would take ${whole}. Red marks the last cell.`,
    }
  },
  hematome({ tried, ended, means, code, steps, spent, fuel, pages, slots, depth, places, at, equal }) {
    const [wall, orbit] = [168, 196]
    const nodes = [el('circle', { class: 'wall', r: wall + 8 })]
    for (let i = 0; i < places; i++) {
      const angle = 2 * Math.PI * i / places - Math.PI / 2
      const [c, s] = [Math.cos(angle), Math.sin(angle)]
      nodes.push(el('path', { class: 'line', d: `M${c * (orbit - 9)} ${s * (orbit - 9)}L${c * (orbit + 9)} ${s * (orbit + 9)}` }))
    }
    // As in the mark, a smaller disc sits further towards the lower right.
    for (const r of [[spent, fuel], [pages, 256], [slots, 65536], [depth, 1024]].map(([value, limit]) => wall * Math.log1p(value) / Math.log1p(limit)).filter((r) => r > 0).sort((a, b) => b - a)) {
      nodes.push(el('circle', { class: 'disc', r, cx: (wall - r) * .3, cy: (wall - r) * .3 }))
    }
    const angle = 2 * Math.PI * at / places - Math.PI / 2
    const [x, y] = [orbit * Math.cos(angle), orbit * Math.sin(angle)]
    nodes.push(el('circle', { class: 'live', cx: x, cy: y, r: 14 }))
    return {
      nodes: [el('g', { transform: 'translate(320 240)' }, ...nodes)], from: [x * .05, y * .05], label: `A ring around discs that show used fuel, memory, stack and depth. The guest stopped at one mark on the ring.`,
      reading: `${tried}: trap ${code}, ${ended}, after ${number(steps)} ${steps === 1 ? 'step' : 'steps'}. ${means} ${equal ? 'The trace equals the one of the Lean model.' : 'The trace differs from the one of the Lean model. Please report this.'}`,
    }
  },
  bloodstream({ records, history, branch, at, cut }) {
    // Room for nine messages, so that they stay where they are from turn to turn.
    const x = (seq) => 48 + (seq - 1) * 68
    const line = 260
    const newest = records.at(-1).seq
    const nodes = [el('path', { class: 'line', d: `M14 ${line}H626` })]
    const latest = new Map()
    for (const { seq, fork, subject } of records) {
      const from = latest.get(subject)
      latest.set(subject, seq)
      // A fork only says where the next arc of its run begins.
      if (fork) continue
      const own = history.includes(seq)
      // Arcs of the first run go above the log, and arcs of the fork go below it.
      if (from) {
        const [a, b, up] = [x(from), x(seq), subject === 'run.1' ? -1 : 1]
        const [edge, far] = [line + up * 32, line + up * (44 + (b - a) * .62)]
        nodes.push(el('path', { class: own ? 'line' : 'faint hollowed', d: `M${a} ${edge + (a === x(at) && up > 0 ? 36 : 0)}C${a} ${far} ${b} ${far} ${b} ${edge}` }))
      }
      nodes.push(el('rect', { class: seq === newest ? 'live' : own ? 'solid' : 'hollow', x: x(seq) - 15, y: line - 27, width: 30, height: 54 }))
      nodes.push(el('text', { class: 'word', x: x(seq), y: line + (subject === 'run.1' ? 56 : -42), 'text-anchor': 'middle' }, `${seq}`))
    }
    nodes.push(el('text', { class: 'word', x: 33, y: 110 }, 'run.1'))
    if (records.some((r) => r.subject === 'run.2')) nodes.push(el('text', { class: 'word', x: 33, y: 462 }, `run.2, from step ${at}`))
    const path = history.join(', ')
    const messages = records.filter((r) => !r.fork).length
    return {
      nodes, next: cut ? 'Start over' : branch === 'run.2' ? 'Pull the plug' : 'Fork the run',
      label: `A log of ${messages} messages. An arc joins each message to the one before it in the same run.`,
      reading: cut ? `The power failed during a commit of two messages. All ${messages - cut.kept} confirmed messages and the fork are back. The commit ${cut.kept ? 'had reached the disk, so both its messages are there' : 'had not reached the disk, so neither message is there'}.`
        : branch === 'run.2' ? `run.2 starts from step ${at} of run.1. Its history is ${path}. The steps that they share are stored once.`
          : `An agent took ${messages} steps. The history of run.1 is ${path}.`,
    }
  },
}

const bench = (name) => document.getElementById(name)
const worker = new Worker(new URL('worker.mjs', import.meta.url), { type: 'module' })
const say = (name, text) => { bench(name).querySelector('.reading').textContent = text }

function run(name) {
  bench(name).querySelector('.act').setAttribute('aria-disabled', 'true')
  worker.postMessage({ name, turn: turns.get(name) ?? 0 })
}
worker.onmessage = ({ data: { name, turn, result, problem } }) => {
  bench(name).querySelector('.act').removeAttribute('aria-disabled')
  if (problem) return say(name, `This experiment failed. ${problem}`)
  turns.set(name, turn + 1)
  const { nodes, reading, label, next, from = [0, 0] } = draw[name](result)
  const figure = bench(name).querySelector('.figure')
  figure.replaceChildren(...nodes)
  figure.setAttribute('aria-label', label)
  if (next) bench(name).querySelector('.act').textContent = next
  say(name, reading)
  if (turn > 0 && !still.matches) figure.querySelector('.live').animate([{ transform: `translate(${from[0]}px, ${from[1]}px)`, opacity: from[0] || from[1] ? 1 : .2 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: 'ease-out' })
}
worker.onerror = () => names.forEach((name) => say(name, 'The experiments did not start. This browser may be too old for them.'))

function take(name) {
  for (const other of names) {
    bench(other).hidden = other !== name
    document.querySelector(`.tube[data-name="${other}"]`).setAttribute('aria-pressed', other === name)
  }
  if (!turns.has(name)) run(name)
}
const wanted = () => names.find((name) => `#${name}` === location.hash)

for (const button of document.querySelectorAll('.tube')) button.addEventListener('click', () => {
  history.replaceState(null, '', `#${button.dataset.name}`)
  take(button.dataset.name)
})
document.getElementById('rack').addEventListener('keydown', (event) => {
  const by = { ArrowRight: 1, ArrowLeft: -1 }[event.key]
  const tubes = [...document.querySelectorAll('.tube')]
  const at = tubes.indexOf(document.activeElement)
  if (by && at >= 0) tubes[(at + by + tubes.length) % tubes.length].focus()
})
for (const name of names) {
  bench(name).querySelector('.controls').hidden = false
  bench(name).querySelector('.act').addEventListener('click', (event) => { if (!event.currentTarget.hasAttribute('aria-disabled')) run(name) })
}
addEventListener('hashchange', () => { if (wanted()) { take(wanted()); bench(wanted()).scrollIntoView() } })
document.documentElement.classList.add('ready')
take(wanted() ?? names[0])
if (wanted()) bench(wanted()).scrollIntoView()
