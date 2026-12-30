// Runs the kernels of bloodtorch on the small model that its Lean specification also evaluates.
export const files = ['demo/bloodtorch-site.wasm', 'demo/model.json']
const floats = (bits) => new Float32Array(new Uint32Array(bits.map((b) => parseInt(b, 16))).buffer)

export async function load(get) {
  const [wasm, json] = await Promise.all(files.map(get))
  const known = JSON.parse(new TextDecoder().decode(json)).cases[0]
  const weights = Float32Array.from(known.inputs.flatMap((t) => [...floats(t.bits)]))
  return { module: await WebAssembly.compile(wasm), weights, ids: known.attrs.ids, logits: floats(known.outputs.at(-1).bits) }
}

export async function evaluate({ module, weights }, ids) {
  const e = (await WebAssembly.instantiate(module, {})).exports
  e.__wasm_call_ctors()
  const n = ids.length
  const put = (values) => {
    const at = e.blood_alloc(values.byteLength, 16) >>> 0
    new values.constructor(e.memory.buffer, at, values.length).set(values)
    return at
  }
  const [w, i, a, l] = [weights, new Uint32Array(ids), new Float32Array(8 * n * n), new Float32Array(32 * n)].map(put)
  const status = e.btsite_run(w, weights.length, i, n, a, 8 * n * n, l, 32 * n)
  if (status) throw new Error(`The module of bloodtorch answered with status ${status}.`)
  return { attention: new Float32Array(e.memory.buffer, a, 8 * n * n).slice(), logits: new Float32Array(e.memory.buffer, l, 32 * n).slice() }
}

export async function run(loaded, { turn }) {
  const n = loaded.ids.length
  const before = await evaluate(loaded, loaded.ids)
  if (turn === 0) return { ids: loaded.ids, n, attention: before.attention, changed: null }
  // Change one token in the middle. Rows above it may not notice.
  const changed = 2 + (turn * 2 + 1) % (n - 2)
  const ids = loaded.ids.map((id, i) => (i === changed ? (id + 7 + turn) % 32 : id))
  const after = await evaluate(loaded, ids)
  let same = 0
  let above = 0
  let moved = 0
  let below = 0
  for (let k = 0; k < 8; k++) for (let row = 0; row < n; row++) for (let column = 0; column <= row; column++) {
    const at = (k * n + row) * n + column
    const equal = before.attention[at] === after.attention[at]
    if (row < changed) { above++; same += equal } else { below++; moved += !equal }
  }
  return { ids, n, attention: after.attention, changed, same, above, moved, below }
}
