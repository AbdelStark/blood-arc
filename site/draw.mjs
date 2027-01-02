// Draws the specimens: copies what the project sites publish into site/specimens.
//   node site/draw.mjs              from the live sites
//   node site/draw.mjs ../dist-dirs from local builds, as DIR/<name>/site/dist
import { createHash } from 'node:crypto'
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const names = ['bloodline', 'sanguine', 'bloodtorch', 'hemoterm', 'hematome', 'bloodstream']
const out = join(dirname(fileURLToPath(import.meta.url)), 'specimens')
// The site of this project does not publish the mark that the rack needs, so the lab keeps a copy in site/assets/marks.
const kept = ['bloodstream']
const local = process.argv[2]

async function get(name, path) {
  if (local) return readFile(join(local, name, 'site/dist', path))
  const url = `https://abdelstark.github.io/${name}/${path}`
  const response = await fetch(url, { signal: AbortSignal.timeout(30000) })
  if (!response.ok) throw new Error(`${url} answered ${response.status}`)
  return Buffer.from(await response.arrayBuffer())
}

await rm(out, { recursive: true, force: true })
await Promise.all(names.map(async (name) => {
  const { files } = await import(`./js/specimens/${name}.mjs`)
  const build = JSON.parse(await get(name, 'data/build.json'))
  if (build.project !== name || !/^[0-9a-f]{40}$/.test(build.commit) || !/^\d{4}-\d\d-\d\d$/.test(build.drawn) || !/^[\w.-]+$/.test(build.blood)) throw new Error(`${name}: build.json is not what the lab expects`)
  for (const path of kept.includes(name) ? files : [...files, 'assets/logo/mark-mono.svg']) {
    const bytes = await get(name, path)
    const expected = build.modules[path]?.sha256
    if (path.endsWith('.wasm') && !path.includes('/guests/') && !expected) throw new Error(`${name}: build.json has no hash for ${path}`)
    if (expected && createHash('sha256').update(bytes).digest('hex') !== expected) throw new Error(`${name}: ${path} does not have the hash in build.json`)
    await mkdir(dirname(join(out, name, path)), { recursive: true })
    await writeFile(join(out, name, path), bytes)
  }
  await writeFile(join(out, name, 'build.json'), JSON.stringify(build, null, 2) + '\n')
  console.log(`${name.padEnd(11)}${build.commit.slice(0, 7)}  ${build.drawn}  blood ${build.blood}`)
}))
