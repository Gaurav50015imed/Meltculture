// Finds image files that are Git LFS pointer stubs (tiny text files) instead of real images.
// Usage: pnpm check:assets   (exits 1 if any pointer is found)
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const dir = fileURLToPath(new URL('../public/assets', import.meta.url))
const pointers = []
for (const name of readdirSync(dir)) {
  const file = join(dir, name)
  if (statSync(file).size > 300) continue
  const text = readFileSync(file, 'utf8')
  if (text.startsWith('version https://git-lfs.github.com/spec/')) {
    pointers.push(`${name}  (real size: ${text.match(/size (\d+)/)?.[1] ?? '?'} bytes)`)
  }
}
if (pointers.length) {
  console.error(`\n${pointers.length} file(s) in public/assets are Git LFS pointers, not real images:\n`)
  console.error(pointers.map((p) => '  ' + p).join('\n'))
  console.error('\nFix: in your original repository run `git lfs install && git lfs pull`, then copy the real files into public/assets/ (same filenames).\n')
  process.exit(1)
}
console.log('All public/assets images are real files.')
