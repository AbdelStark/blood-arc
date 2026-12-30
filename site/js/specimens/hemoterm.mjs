// Asks the renderer prototype of hemoterm for the bytes between two frames, and plays them.
import { blankGrid, diff, GREEN, layout, same, terminal, widths } from './grid.mjs'

export const files = ['demo/renderer-prototype.wasm', 'demo/width.tsv']
export const [rows, cols] = [7, 24]
export const frames = [
  '$ hemoterm\n\nRead src/tube.blood\nOne line is wrong.',
  '$ hemoterm\n\nRead src/tube.blood\nOne line is wrong.\n\n- let cap = red',
  '$ hemoterm\n\nRead src/tube.blood\nOne line is wrong.\n\n- let cap = red\n+ let cap = green',
  '$ hemoterm\n\nRead src/tube.blood\nOne line is right.\n\n- let cap = red\n+ let cap = green',
  '$ hemoterm\n\nRead src/tube.blood\n血液 takes four cells.',
]

export async function load(get) {
  const [wasm, table] = await Promise.all(files.map(get))
  return { module: await WebAssembly.compile(wasm), width: widths(new TextDecoder().decode(table)) }
}

export function run({ module, width }, { turn }) {
  const at = turn % frames.length
  const before = layout(frames[(at + frames.length - 1) % frames.length], rows, cols, width).cells
  const wanted = layout(frames[at], rows, cols, width).cells
  const bytes = diff(module, before, wanted, rows, cols)
  const drawn = terminal(before, bytes, rows, cols, width)
  if (!drawn.every((cell, i) => same(cell, wanted[i]))) throw new Error('The bytes of the prototype do not lead to the wanted frame.')
  const changed = drawn.map((cell, i) => !same(cell, before[i]))
  return {
    cells: drawn.map((cell, i) => ({ glyph: cell.glyph, wide: cell.kind === 2, tail: cell.kind === 0, green: cell.style === GREEN, changed: changed[i] })),
    changed: changed.filter(Boolean).length, last: changed.lastIndexOf(true), sent: bytes.length,
    whole: diff(module, blankGrid(rows, cols), wanted, rows, cols).length,
  }
}
