// Runs every experiment of the page in Node, on the specimens that were drawn.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import * as bloodline from './js/specimens/bloodline.mjs'
import * as sanguine from './js/specimens/sanguine.mjs'
import * as bloodtorch from './js/specimens/bloodtorch.mjs'
import * as hemoterm from './js/specimens/hemoterm.mjs'
import * as hematome from './js/specimens/hematome.mjs'
import * as bloodstream from './js/specimens/bloodstream.mjs'

const from = (name) => async (path) => new Uint8Array(await readFile(new URL(`specimens/${name}/${path}`, import.meta.url)))

test('bloodline: the same seed breaks one build and not the other', async () => {
  const loaded = await bloodline.load(from('bloodline'))
  const [broken, repaired] = [0, 1].map((turn) => bloodline.run(loaded, { turn }))
  assert.equal(broken.violation.name, 'CommittedEntryLost')
  assert.equal(repaired.violation, null)
  assert.equal(broken.seed, repaired.seed)
})

test('sanguine: both sides hold the same new secret', async () => {
  const loaded = await sanguine.load(from('sanguine'))
  const [a, b] = [sanguine.run(loaded), sanguine.run(loaded)]
  assert.ok(a.equal && b.equal)
  assert.notDeepEqual(a.sent, b.sent)
  assert.notDeepEqual(a.bytes, b.bytes)
})

test('bloodtorch: the logits are close to the Lean model, and no row sees the future', async () => {
  const loaded = await bloodtorch.load(from('bloodtorch'))
  const { logits } = await bloodtorch.evaluate(loaded, loaded.ids)
  assert.ok(logits.every((x, i) => Math.abs(x - loaded.logits[i]) < 1e-4))
  for (let turn = 1; turn < 12; turn++) {
    const r = await bloodtorch.run(loaded, { turn })
    assert.equal(r.same, r.above)
    assert.ok(r.moved > 0)
  }
})

test('hemoterm: the bytes of the prototype lead to every frame', async () => {
  const loaded = await hemoterm.load(from('hemoterm'))
  for (let turn = 0; turn < hemoterm.frames.length; turn++) {
    const r = hemoterm.run(loaded, { turn })
    assert.ok(r.changed > 0 && r.sent < r.whole + 60)
  }
})

test('hematome: every escape ends as the Lean model says', async () => {
  const loaded = await hematome.load(from('hematome'))
  for (let turn = 0; turn < hematome.attempts.length; turn++) assert.ok((await hematome.run(loaded, { turn })).equal)
})

test('bloodstream: a fork shares the steps before it, and a power cut takes nothing that was confirmed', async () => {
  const loaded = await bloodstream.load(from('bloodstream'))
  assert.deepEqual((await bloodstream.run(loaded, { turn: 0 })).history, [1, 2, 3, 4, 5])
  for (const [turn, history] of [[1, [1, 2, 6, 7]], [4, [1, 2, 3, 6, 7]], [7, [1, 2, 3, 4, 6, 7]]]) {
    assert.deepEqual((await bloodstream.run(loaded, { turn })).history, history)
  }
  // The cut falls at a random place, so look at several.
  for (let i = 0; i < 20; i++) {
    const { records, before, cut } = await bloodstream.run(loaded, { turn: 2 })
    assert.equal(records.length, before + cut.kept)
  }
})
