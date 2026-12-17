// GitHub Pages build. `next build` with `output: 'export'` cannot include Payload's admin UI
// or the Razorpay route handlers - both need a running Node server, which GitHub Pages doesn't
// provide. This script moves those two folders out of src/app for the duration of the build
// only, then puts them straight back (in a `finally`, so a failed build still restores them).
// The original full-stack app is never modified: `pnpm build` / `pnpm dev` are untouched.
import { existsSync, renameSync, writeFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const appDir = path.join(root, 'src', 'app')
const moves = [
  [path.join(appDir, '(payload)'), path.join(root, '.ghpages-excluded-payload')],
  [path.join(appDir, 'api'), path.join(root, '.ghpages-excluded-api')],
  [path.join(appDir, '.well-known'), path.join(root, '.ghpages-excluded-well-known')],
  // Dynamic route handler that proxies the Figma favicon/social image from disk - also needs a server.
  [
    path.join(appDir, '(frontend)', '.figma', 'make', '[asset]'),
    path.join(root, '.ghpages-excluded-figma-asset-route'),
  ],
]

function moveOut() {
  for (const [from, to] of moves) {
    if (existsSync(from)) renameSync(from, to)
  }
}
function moveBack() {
  for (const [from, to] of moves) {
    if (existsSync(to)) renameSync(to, from)
  }
}

let result
try {
  moveOut()
  result = spawnSync(
    process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm',
    ['exec', 'next', 'build'],
    {
      cwd: root,
      stdio: 'inherit',
      env: { ...process.env, STATIC_EXPORT: 'true' },
    },
  )
} finally {
  moveBack()
}

if (!result || result.status !== 0) {
  console.error('\nGitHub Pages build failed - see the Next.js output above.')
  process.exit(result?.status ?? 1)
}
writeFileSync(path.join(root, 'out', '.nojekyll'), '')
console.log('\nStatic export written to ./out')
