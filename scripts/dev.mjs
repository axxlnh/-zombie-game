import { spawn } from 'node:child_process'
import { mkdirSync } from 'node:fs'

const processes = new Set()
const run = (entry, ...args) => {
  const child = spawn(process.execPath, [entry, ...args], { stdio: 'inherit' })
  processes.add(child)
  child.on('exit', () => processes.delete(child))
  return child
}

mkdirSync('dist', { recursive: true })
const wrangler = 'node_modules/wrangler/bin/wrangler.js'
const vite = run('node_modules/vite/bin/vite.js', '--strictPort')
let stopping = false
function stop(code = 0) {
  if (stopping) return
  stopping = true
  for (const child of processes) child.kill('SIGTERM')
  process.exitCode = code
}
vite.on('exit', code => stop(code ?? 1))
run(wrangler, 'd1', 'execute', 'DB', '--local', '--file', 'schema.sql').on('exit', code => {
  if (stopping) return
  if (code === 0) run(wrangler, 'dev', '--ip', '127.0.0.1', '--port', '8787')
  else console.error('순위표 저장 공간을 준비하지 못했어요.')
})
process.on('SIGTERM', () => stop())
process.on('SIGINT', () => stop())
