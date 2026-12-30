// Runs the WebAssembly module of sanguine, which asks its host for sixteen bytes of entropy.
export const files = ['wasm/sanguine.wasm']

export async function load(get) {
  let drawn = null
  const { instance } = await WebAssembly.instantiate(await get(files[0]), { env: { sg_host_entropy(at, length) {
    drawn = crypto.getRandomValues(new Uint8Array(instance.exports.memory.buffer, at >>> 0, length)).slice()
    return 0
  } } })
  const e = instance.exports
  e.__wasm_call_ctors?.()
  if (e.sg_abi_version() !== 1) throw new Error('The module of sanguine has an interface that this page does not know.')
  const session = e.sg_session_new()
  return () => {
    drawn = null
    // Mode 0 selects live entropy, and the module draws once to check the source.
    const status = e.sg_marrow_mode(session, 0)
    if (status !== 0 || drawn?.length !== 16) throw new Error(`The module of sanguine answered with status ${status}.`)
    return drawn
  }
}

export const run = (draw) => ({ bytes: draw() })
