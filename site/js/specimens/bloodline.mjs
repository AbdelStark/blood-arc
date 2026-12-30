// Reads the recordings that the Lean model of bloodline wrote.
// The format is RFC-0006 of bloodline: a header of 96 bytes, then records of 32 bytes.
const VIOLATION = 14
const names = { 1: 'TwoLeaders', 2: 'LogMismatch', 3: 'CommitDivergence', 4: 'CommittedEntryLost', 5: 'StaleRead', 6: 'OrderViolation', 7: 'IndexReused', 15: 'MalformedObservation' }

export const files = ['recordings/index.json', 'recordings/seed-118-bug-2.log', 'recordings/seed-118-bug-0.log']

export async function load(get) {
  const [index, broken, repaired] = await Promise.all(files.map(get))
  const list = JSON.parse(new TextDecoder().decode(index))
  const about = (file) => list.find((r) => `recordings/${r.file}` === file)
  return { broken: { bytes: broken, about: about(files[1]) }, repaired: { bytes: repaired, about: about(files[2]) } }
}

export function run(loaded, { turn }) {
  const { bytes, about } = turn % 2 ? loaded.repaired : loaded.broken
  let hash = 14695981039346656037n
  for (const byte of bytes) hash = BigInt.asUintN(64, (hash ^ BigInt(byte)) * 1099511628211n)
  if (String(hash) !== about.hash) throw new Error('The recording does not have the hash that its index gives.')
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const records = []
  for (let at = 96; at < bytes.length; at += 32) {
    records.push({
      time: Number(view.getBigUint64(at, true)), kind: view.getUint8(at + 8), node: view.getUint8(at + 9), peer: view.getUint8(at + 10),
      tag: view.getUint8(at + 11), aux: view.getUint32(at + 12, true), a: Number(view.getBigUint64(at + 16, true)),
    })
  }
  const found = records.find((r) => r.kind === VIOLATION)
  return { records, seed: about.seed, steps: about.steps, hash: about.hash, repaired: turn % 2 === 1, violation: found ? { name: names[found.tag] ?? 'Violation', node: found.node, time: found.time } : null }
}
