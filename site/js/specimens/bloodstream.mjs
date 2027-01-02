// Runs the server of bloodstream on a simulated disk, with the host and the client that its site publishes.
export const files = ['bloodstream.wasm', 'js/machine.mjs', 'js/board/client.mjs']
export const steps = ['find the invoice', 'read the total', 'draft the email', 'send the email', 'close the task']
const retry = ['ask a person', 'send the email']
const last = ['note the answer', 'close the task']
const stream = 'agents'

export async function load(get) {
  const [{ Machine }, { Client, FORK, Lost }] = await Promise.all(files.slice(1).map((path) => import(`../../specimens/bloodstream/${path}`)))
  return { module: await WebAssembly.compile(await get(files[0])), Machine, Client, FORK, Lost }
}

// Each turn starts from an empty disk and repeats the turns before it: a run, a fork, a power cut.
export async function run({ module, Machine, Client, FORK, Lost }, { turn }) {
  const phase = turn % 3
  const at = 2 + Math.floor(turn / 3) % 3
  const machine = new Machine(module)
  if (!machine.start()) throw new Error('The server of bloodstream did not start.')
  let client = new Client(machine.connect())
  const publish = (subject, texts) => client.publish(stream, texts.map((payload) => ({ subject, payload })))
  const read = async () => (await client.log(stream)).records
  await client.createStream(stream)
  for (const step of steps) await publish('run.1', [step])
  if (phase > 0) {
    await client.fork(stream, 'run.1', 'run.2', at)
    for (const step of retry) await publish('run.2', [step])
  }
  const before = await read()
  let cut = null
  if (phase === 2) {
    const back = new Promise((resolve) => { machine.onpower = (on) => { if (!on) resolve() } })
    machine.pullPlug()
    const confirmed = await publish('run.2', last).then(() => true, (error) => { if (error instanceof Lost) return false; throw error })
    await back
    if (!machine.start()) throw new Error('The server of bloodstream did not start again.')
    client = new Client(machine.connect())
    const after = await read()
    const key = (r) => `${r.seq} ${r.time} ${r.kind} ${r.subject} ${r.payload}`
    const kept = after.length - before.length
    if (!before.every((r, i) => after[i] && key(after[i]) === key(r))) throw new Error('A confirmed record is missing after the power cut.')
    if ((kept !== 0 && kept !== last.length) || (confirmed && !kept)) throw new Error('The last commit came back in part.')
    cut = { confirmed, kept }
  }
  const log = await read()
  const branch = phase > 0 ? 'run.2' : 'run.1'
  const history = (await client.history(stream, branch)).map((r) => r.seq)
  client.close()
  // A fork has no number of its own. It carries the number of the message that it starts from.
  return { records: log.map((r) => ({ seq: r.seq, fork: r.kind === FORK, subject: r.subject })), history, branch, at, cut, before: before.length }
}
