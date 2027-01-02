// Agrees on a secret with ML-KEM-768 in the WebAssembly module of sanguine, through the host file that its site publishes.
export const files = ['wasm/sanguine.wasm', 'js/sanguine.mjs']
// data/build.json of sanguine describes the module alone.
export const record = 'data/site.json'

export async function load(get) {
  const { Sanguine, PROFILES } = await import(`../../specimens/sanguine/${files[1]}`)
  return { module: await WebAssembly.compile(await get(files[0])), Sanguine, profile: PROFILES['ML-KEM-768'] }
}

export function run({ module, Sanguine, profile }) {
  const drawn = []
  const host = new Sanguine(module, (view) => { crypto.getRandomValues(view); drawn.push(view.slice()) })
  const session = host.sessionNew()
  const sizes = host.profileSizes(profile)
  const [publicKey, secretKey, ciphertext] = [sizes.publicKey, sizes.secretKey, sizes.ciphertext].map((n) => new Uint8Array(n))
  const [sent, received] = [new Uint8Array(32), new Uint8Array(32)]
  host.keygen(session, profile, publicKey, secretKey)
  const bytes = drawn[0]
  host.transfuse(session, profile, publicKey, ciphertext, sent)
  host.absorb(session, profile, secretKey, ciphertext, received)
  host.sessionFree(session)
  if (!(bytes?.length >= 2)) throw new Error('The module of sanguine drew no entropy.')
  return { bytes, sent, received, equal: sent.every((byte, i) => byte === received[i]), publicKey: publicKey.length, ciphertext: ciphertext.length }
}
