// Runs small guests in the interpreter of hematome and compares each run with the Lean model.
// The trace format is RFC-0012 of hematome.
export const attempts = [
  { vector: 'fuel', tried: 'Outlast the budget', ended: 'OutOfFuel', means: 'The budget is spent. No loop is free.' },
  { vector: 'memory-end', tried: 'Reach past the end of memory', ended: 'MemoryOutOfBounds', means: 'The address is outside. Nothing was touched.' },
  { vector: 'grow-limit', tried: 'Grow beyond the page limit', ended: 'MemoryLimitExceeded', means: 'It asked for more pages than its limit.' },
  { vector: 'depth', tried: 'Call yourself forever', ended: 'CallDepthExceeded', means: 'One call too deep.' },
  { vector: 'host-none', tried: 'Ask the host for something', ended: 'CapabilityDenied', means: 'Nobody granted that.' },
]
const codes = { OutOfFuel: 8, MemoryOutOfBounds: 4, MemoryLimitExceeded: 11, CallDepthExceeded: 9, CapabilityDenied: 12 }
const guests = ['countdown', 'memory', 'grow', 'depth', 'host']
export const files = ['demo/hematome-site.wasm', 'demo/guests/index.json', ...guests.map((g) => `demo/guests/${g}.wasm`)]
export const limits = { memory: 256, slots: 65536, depth: 1024 }

export async function load(get) {
  const [wasm, index, ...modules] = await Promise.all(files.map(get))
  const module = await WebAssembly.compile(wasm)
  if (WebAssembly.Module.imports(module).length) throw new Error('The machine has imports.')
  return { module, vectors: JSON.parse(new TextDecoder().decode(index)), guests: new Map(guests.map((g, i) => [g, modules[i]])) }
}

export async function run({ module, vectors, guests }, { turn }) {
  const attempt = attempts[turn % attempts.length]
  const vector = vectors.find((v) => v.name === attempt.vector)
  const guest = guests.get(vector.module)
  // A new machine for each run, because a trap in Blood leaves an instance unusable.
  const machine = (await WebAssembly.instantiate(module, {})).exports
  machine.__wasm_call_ctors()
  const input = machine.blood_alloc(guest.length, 16) >>> 0
  new Uint8Array(machine.memory.buffer, input, guest.length).set(guest)
  const room = 8 << 20
  const output = machine.blood_alloc(room, 16) >>> 0
  const size = BigInt.asUintN(64, machine.hmsite_run(input, guest.length, BigInt(vector.args[0]?.split(':')[1] ?? 0), BigInt(vector.fuel), output, room))
  if (size > BigInt(room)) throw new Error('The machine refused the run.')
  const trace = new Uint8Array(machine.memory.buffer, output, Number(size)).slice()
  const sha256 = [...new Uint8Array(await crypto.subtle.digest('SHA-256', trace))].map((b) => b.toString(16).padStart(2, '0')).join('')

  const view = new DataView(trace.buffer)
  const places = new Set()
  let steps = 0
  let slots = 0
  let depth = 0
  for (let at = 40; at < trace.length; at += 64) {
    const kind = view.getBigUint64(at, true)
    if (kind === 0xfffffffffffffffen) continue
    const place = `${view.getUint32(at + 8, true)}:${view.getUint32(at + 12, true)}`
    places.add(place)
    if (kind !== 0xffffffffffffffffn) {
      steps++
      slots = view.getUint32(at + 20, true)
      depth = view.getUint32(at + 60, true)
      continue
    }
    const code = view.getUint16(at + 16, true)
    if (code !== codes[attempt.ended]) throw new Error(`The guest ended with code ${code}, and this page expected ${attempt.ended}.`)
    const order = [...places].map((p) => p.split(':').map(Number)).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((p) => p.join(':'))
    return {
      ...attempt, code, steps, slots, depth, fuel: vector.fuel, spent: vector.fuel - Number(view.getBigUint64(at + 24, true)),
      pages: Number(view.getBigUint64(at + 40, true)), places: order.length, at: order.indexOf(place), equal: sha256 === vector.sha256,
    }
  }
  throw new Error('The trace has no end.')
}
