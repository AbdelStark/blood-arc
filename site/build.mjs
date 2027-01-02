// Builds the lab page into site/dist. No dependencies. Run site/draw.mjs first.
//   node site/build.mjs [--serve]
import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { dirname, extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'
import { crossmatch, specimens } from './lab.mjs'

const site = dirname(fileURLToPath(import.meta.url))
const dist = join(site, 'dist')
const base = 'https://abdelstark.github.io/blood-arc/'
const github = 'https://github.com/AbdelStark'
const git = (...args) => execFileSync('git', ['-C', site, ...args], { encoding: 'utf8' }).trim()
const commit = git('rev-parse', 'HEAD')
const today = new Date().toISOString().slice(0, 10)
const escape = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

if (!existsSync(join(site, 'specimens'))) throw new Error('There are no specimens. Run node site/draw.mjs first.')
rmSync(dist, { recursive: true, force: true })
mkdirSync(dist)
for (const part of ['assets', 'js', 'specimens']) cpSync(join(site, part), join(dist, part), { recursive: true })

const drawn = new Map(specimens.map(({ name }) => [name, JSON.parse(readFileSync(join(site, 'specimens', name, 'build.json'), 'utf8'))]))
const files = new Map(await Promise.all(specimens.map(async ({ name }) => [name, (await import(`./js/specimens/${name}.mjs`)).files])))
const mark = (name, attributes) => {
  const own = join(site, 'assets/marks', `${name}.svg`)
  const svg = readFileSync(existsSync(own) ? own : join(site, 'specimens', name, 'assets/logo/mark-mono.svg'), 'utf8').trim()
  if (!svg.startsWith('<svg ') || /<script|\son[a-z]+=|href/i.test(svg)) throw new Error(`${name}: the mark is not a plain drawing`)
  return svg.replace(/<title>.*?<\/title>/, '').replace('<svg ', `<svg aria-hidden="true" ${attributes} `).replace(' role="img"', '')
}

const tube = ({ name, does }, i) => `<button type="button" class="tube s-${name}" data-name="${name}" aria-pressed="${i === 0}">
<svg class="glass" viewBox="0 0 100 312" aria-hidden="true">
<path class="wall" d="M21 60V278a29 29 0 0 0 58 0V60Z"/>
<rect class="cap" x="12" y="4" width="76" height="60" rx="5"/><path class="ridges" d="M24 14V44M37 14V44M50 14V44M63 14V44M76 14V44M12 52H88"/>
<rect class="label" x="15" y="82" width="70" height="188"/>
${mark(name, 'x="27" y="90" width="46" height="46"')}
<text transform="translate(44 144) rotate(90)">${name}</text>
</svg>
<span class="says"><b>${name}</b><span>${does}</span></span></button>`

const links = ({ name, status: [label, page] = ['Status', 'status'] }) => `<ul class="links"><li><a href="https://abdelstark.github.io/${name}/">Website</a></li><li><a href="https://abdelstark.github.io/${name}/docs/">Docs</a></li><li><a href="https://abdelstark.github.io/${name}/docs/${page}.html">${label}</a></li><li><a href="${github}/${name}">Source</a></li></ul>`

const bench = (s, i) => {
  const build = drawn.get(s.name)
  const module = Object.entries(build.modules).find(([path]) => files.get(s.name).includes(path))
  return `<article class="bench s-${s.name}" id="${s.name}" data-ground="ink" aria-labelledby="${s.name}-name">
<div class="view"><svg class="figure" viewBox="0 0 640 480" role="img" aria-label="${s.name}">${mark(s.name, 'x="200" y="120" width="240" height="240" class="still"')}</svg>
<div class="controls" hidden><button type="button" class="act">${s.action}</button><p class="reading" role="status"></p></div></div>
<div class="notes">
<h2 id="${s.name}-name">${s.name}</h2>
<p class="tagline">${s.tagline}</p>
<p>${s.what}</p>
<h3>On the bench</h3>
<p>${s.watch}</p>
<p class="limit"><b>${s.stage ?? 'Pre-alpha.'}</b> ${s.limit}</p>
${links(s)}
<dl class="specimen"><div><dt>Specimen</dt><dd>${s.name}</dd></div>
<div><dt>Drawn</dt><dd><a href="${github}/${s.name}/commit/${build.commit}">${build.commit.slice(0, 7)}</a> ${build.drawn}</dd></div>
<div><dt>Toolchain</dt><dd>blood ${build.blood}</dd></div>
<div><dt>Runs</dt><dd>${module ? `${module[0].split('/').at(-1)}, ${module[1].bytes.toLocaleString('en')} bytes` : 'recordings of the Lean model'}</dd></div></dl>
</div></article>`
}

const tag = (name) => `<a class="tag s-${name}" href="#${name}"><i></i>${name}</a>`
const description = 'Six open source projects written in Blood, on one bench. Take a tube out of the rack and try its experiment in your browser.'
const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self'; font-src 'self'; base-uri 'none'; form-action 'none'">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>blood-arc: the lab</title>
<meta name="description" content="${description}">
<link rel="canonical" href="${base}">
<meta property="og:type" content="website">
<meta property="og:title" content="blood-arc: the lab">
<meta property="og:description" content="${description}">
<meta property="og:url" content="${base}">
<meta property="og:image" content="${base}assets/card.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#F3EEE6">
<link rel="icon" href="assets/favicon.svg" type="image/svg+xml">
<link rel="preload" href="assets/fonts/archivo-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="assets/lab.css">
<script type="module" src="js/lab.mjs"></script>
</head>
<body>
<a class="skip" href="#rack">Skip to the rack</a>
<header class="top"><a class="home" href="./">blood-arc</a>
<nav aria-label="Main"><a href="#crossmatch">Crossmatch</a><a href="#method">Method</a><a href="${github}/blood-arc">Source</a></nav></header>
<main>
<section class="hero">
<h1>Six tubes in the rack. Take one out.</h1>
<p>blood-arc is the lab for six open source projects written in <a href="https://blood-lang.org/">Blood</a>, a systems language. Each one has an experiment that you can try in your browser. None of them is ready for production.</p>
</section>
<section class="lab" aria-label="Specimens">
<div class="rack" id="rack" role="group" aria-label="The rack">${specimens.map(tube).join('\n')}</div>
<div class="benches">
${specimens.map(bench).join('\n')}
</div>
</section>
<section class="part" id="crossmatch"><div><h2>Crossmatch</h2>
<p>A lab mixes two samples before it lets them meet in earnest. These are the pairs that the design records plan. None of them is built yet.</p></div>
<ul class="pairs">${crossmatch.map(([a, b, what, where, path]) => `<li><p class="pair">${tag(a)}<span aria-hidden="true">+</span>${tag(b)}</p><p>${what}</p><a class="record" href="${github}/${where}/blob/main/${path}">${path.includes('/rfcs/') ? path.match(/RFC-\d+/)[0] : 'Overview'} of ${where}</a></li>`).join('\n')}</ul></section>
<section class="part" id="method"><div><h2>Method</h2><p>Five of the projects follow these three steps, and the status page of each says how far it is. bloodstream has no Lean model. It tests whole clusters in a simulation, and a TLA+ model covers its elections.</p></div>
<ol class="steps"><li><h3>Say what is right</h3><p>A model in Lean 4 fixes the behaviour. Theorems are about this model.</p></li>
<li><h3>Write it in Blood</h3><p>The implementation declares its effects, so a test can replace the network, the disk and the clock.</p></li>
<li><h3>Hold them side by side</h3><p>Tests compare the code with the model on the same inputs. That finds differences. It does not prove that there are none.</p></li></ol></section>
</main>
<footer class="foot"><dl class="specimen">
<div><dt>Lab</dt><dd>blood-arc</dd></div>
<div><dt>Commit</dt><dd><a href="${github}/blood-arc/commit/${commit}">${commit.slice(0, 7)}</a></dd></div>
<div><dt>Prepared</dt><dd>${today}</dd></div>
<div><dt>Specimens</dt><dd>${specimens.length}, none for production</dd></div></dl>
<p>The specimens are copies of what the project websites publish. The rack follows the order of draw, the order in which a clinic fills its tubes: light blue, red, gold, green, lavender, gray. Some labs use other colours.</p></footer>
</body>
</html>
`
writeFileSync(join(dist, 'index.html'), html)
writeFileSync(join(dist, '404.html'), `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Not found · blood-arc</title><link rel="stylesheet" href="/blood-arc/assets/lab.css"></head><body><header class="top"><a class="home" href="/blood-arc/">blood-arc</a></header><main class="hero"><h1>Nothing at this address.</h1><p>The specimens are <a href="/blood-arc/">in the rack</a>.</p></main></body></html>\n`)

const problems = []
const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]))
if (/<style|\sstyle="|\son[a-z]+="|<script(?![^>]*\ssrc=)/.test(html)) problems.push('inline code or style')
for (const [, attribute, url] of html.matchAll(/\s(href|src)="([^"]*)"/g)) {
  if (/^https:/.test(url)) { if (attribute === 'src') problems.push(`loads ${url}`) }
  else if (url.startsWith('#') ? !ids.has(url.slice(1)) : !existsSync(join(dist, url))) problems.push(`${url} does not exist`)
}
if (/[\u2013\u2014]/.test(html)) problems.push('a dash that the style does not use')
for (const [, , , where, path] of crossmatch) {
  const copy = join(site, '../projects', where)
  if (existsSync(join(copy, 'README.md')) && !existsSync(join(copy, path))) problems.push(`${where} has no ${path}`)
}
if (problems.length) throw new Error(problems.join('\n'))
console.log(`site/dist is ready, from ${commit.slice(0, 7)}`)

if (process.argv.includes('--serve')) {
  const types = { '.html': 'text/html', '.css': 'text/css', '.mjs': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.json': 'application/json' }
  const port = Number(process.env.PORT ?? 4180)
  createServer((request, response) => {
    const path = normalize(decodeURIComponent(new URL(request.url, 'http://x').pathname)).replace(/^\/blood-arc(?=\/)/, '')
    const file = join(dist, path.endsWith('/') ? `${path}index.html` : path)
    if (!file.startsWith(dist) || !existsSync(file)) return void response.writeHead(404).end('Not found')
    response.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file))
  }).listen(port, '127.0.0.1', () => console.log(`http://127.0.0.1:${port}/`))
}
