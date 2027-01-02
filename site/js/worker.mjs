// Runs every experiment, so that nothing a specimen does can hold up the page.
import * as bloodline from './specimens/bloodline.mjs'
import * as sanguine from './specimens/sanguine.mjs'
import * as bloodtorch from './specimens/bloodtorch.mjs'
import * as hemoterm from './specimens/hemoterm.mjs'
import * as hematome from './specimens/hematome.mjs'
import * as bloodstream from './specimens/bloodstream.mjs'

const specimens = { bloodline, sanguine, bloodtorch, hemoterm, hematome, bloodstream }
const loaded = new Map()

onmessage = async ({ data: { name, turn } }) => {
  const get = async (path) => {
    const response = await fetch(new URL(`../specimens/${name}/${path}`, import.meta.url))
    if (!response.ok) throw new Error(`${path} did not arrive.`)
    return new Uint8Array(await response.arrayBuffer())
  }
  try {
    if (!loaded.has(name)) loaded.set(name, specimens[name].load(get))
    postMessage({ name, turn, result: await specimens[name].run(await loaded.get(name), { turn }) })
  } catch (error) {
    loaded.delete(name)
    postMessage({ name, turn, problem: error.message })
  }
}
