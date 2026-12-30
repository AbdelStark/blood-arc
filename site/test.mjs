// Runs every experiment of the page in Node, on the specimens that were drawn.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import * as bloodline from './js/specimens/bloodline.mjs'
import * as sanguine from './js/specimens/sanguine.mjs'
import * as bloodtorch from './js/specimens/bloodtorch.mjs'
import * as hemoterm from './js/specimens/hemoterm.mjs'
import * as hematome from './js/specimens/hematome.mjs'

const from = (name) => async (path) => new Uint8Array(await readFile(new URL(`specimens/${name}/${path}`, import.meta.url)))

test('bloodline: the same seed breaks one build and not the other', async () => {
  const loaded = await bloodline.load(from('bloodline'))
  const [broken, repaired] = [0, 1].map((turn) => bloodline.run(loaded, { turn }))
  assert.equal(broken.violation.name, 'CommittedEntryLost')
  assert.equal(repaired.violation, null)
  assert.equal(broken.seed, repaired.seed)
})

test('sanguine: the module asks for sixteen bytes each time', async () => {
  const draw = await sanguine.load(from('sanguine'))
  const [a, b] = [sanguine.run(draw).bytes, sanguine.run(draw).bytes]
  assert.equal(a.length, 16)
  assert.notDeepEqual(a, b)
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
