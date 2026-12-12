#!/usr/bin/env node
// One-command baseline verification for the B workspace and the API workspace.
// Order: root install/lint/typecheck/test/build, miniapp install, contract generation
// with a drift check, lint/typecheck/unit tests, production and staging WeChat builds
// with tools/check-build.mjs assertions, then the real-API integration tests.
//
// Usage (from apps/miniapp):
//   node tools/verify-baseline.mjs [--no-install] [--skip-integration] [--continue]
//
// Integration tests need a running synthetic API and these variables:
//   CFLS_B_API_URL, CFLS_B_SEED_FILE and optionally CFLS_B_ORIGIN.
import { spawnSync } from 'node:child_process'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const scriptDir = dirname(fileURLToPath(import.meta.url))
const miniappRoot = resolve(scriptDir, '..')
const repoRoot = resolve(scriptDir, '../../..')
const pnpm = process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm'

const flags = new Set(process.argv.slice(2))
if (flags.has('--help')) {
  console.log('Usage: node tools/verify-baseline.mjs [--no-install] [--skip-integration] [--continue]')
  process.exit(0)
}
const withInstall = !flags.has('--no-install')
const skipIntegration = flags.has('--skip-integration')
const keepGoing = flags.has('--continue')

const steps = []
function add(name, cwd, command, commandArgs = [], env = {}) {
  steps.push({ name, cwd, command, commandArgs, env })
}

if (withInstall) add('root install', repoRoot, pnpm, ['install', '--frozen-lockfile'])
add('root lint', repoRoot, pnpm, ['lint'])
add('root typecheck', repoRoot, pnpm, ['typecheck'])
add('root test', repoRoot, pnpm, ['test'])
add('root build', repoRoot, pnpm, ['build'])

if (withInstall) add('miniapp install', miniappRoot, pnpm, ['install', '--frozen-lockfile'])
add('miniapp generate:contract', miniappRoot, pnpm, ['generate:contract'])
add('miniapp contract drift', miniappRoot, 'git', ['diff', '--exit-code', '--', 'src/api/generated.ts'])
add('miniapp lint', miniappRoot, pnpm, ['lint'])
add('miniapp typecheck', miniappRoot, pnpm, ['typecheck'])
add('miniapp unit tests', miniappRoot, pnpm, ['test'])
add('miniapp production build', miniappRoot, pnpm, ['build:mp-weixin'], {
  VITE_API_BASE_URL: 'https://example.invalid',
  VITE_INQUIRY_ENABLED: 'true',
})
add('miniapp check-build (production)', miniappRoot, 'node', ['tools/check-build.mjs'])
add('miniapp staging build', miniappRoot, pnpm, ['build:staging'], {
  UNI_OUTPUT_DIR: resolve(miniappRoot, 'dist/staging/mp-weixin'),
  VITE_API_BASE_URL: 'http://127.0.0.1:3000',
  VITE_INQUIRY_ENABLED: 'true',
})
add('miniapp check-build (staging)', miniappRoot, 'node', [
  'tools/check-build.mjs', 'dist/staging/mp-weixin', '--inquiry',
])

const requiredIntegrationEnv = ['CFLS_B_API_URL', 'CFLS_B_SEED_FILE']
const missingIntegrationEnv = requiredIntegrationEnv.filter((name) => !process.env[name])
if (skipIntegration) {
  steps.push({ name: 'miniapp integration tests', skipped: 'skipped by --skip-integration' })
} else if (missingIntegrationEnv.length > 0) {
  steps.push({
    name: 'miniapp integration tests',
    skipped: 'missing ' + missingIntegrationEnv.join(', ') + '; pass --skip-integration to skip explicitly',
    failed: true,
  })
} else {
  add('miniapp integration tests', miniappRoot, pnpm, ['test:integration'])
}

const results = []
let failed = false

for (const [index, step] of steps.entries()) {
  const label = '[' + (index + 1) + '/' + steps.length + '] ' + step.name
  if (step.skipped) {
    console.log('')
    console.log('=== ' + label + ' ===')
    console.log('SKIPPED: ' + step.skipped)
    results.push({ name: step.name, status: step.failed ? 'FAIL' : 'SKIPPED', detail: step.skipped })
    if (step.failed) {
      failed = true
      if (!keepGoing) break
    }
    continue
  }

  const command = [step.command, ...step.commandArgs].join(' ')
  console.log('')
  console.log('=== ' + label + ' ===')
  console.log('$ ' + step.cwd + '> ' + command)
  const startedAt = Date.now()
  const result = spawnSync(step.command, step.commandArgs, {
    cwd: step.cwd,
    env: { ...process.env, ...step.env },
    encoding: 'utf8',
    shell: false,
  })
  const durationSeconds = ((Date.now() - startedAt) / 1000).toFixed(1)
  if (result.stdout) process.stdout.write(result.stdout)
  if (result.stderr) process.stderr.write(result.stderr)
  const exitCode = result.status ?? 1
  console.log('-> exit ' + exitCode + ' (' + durationSeconds + 's)')
  results.push({
    name: step.name,
    status: exitCode === 0 ? 'PASS' : 'FAIL',
    detail: 'exit ' + exitCode + ', ' + durationSeconds + 's',
  })
  if (exitCode !== 0) {
    failed = true
    if (!keepGoing) break
  }
}

console.log('')
console.log('=== summary ===')
for (const entry of results) {
  console.log(entry.status.padEnd(7) + ' ' + entry.name + ' (' + entry.detail + ')')
}
const executed = results.filter((entry) => entry.status !== 'SKIPPED').length
const failedCount = results.filter((entry) => entry.status === 'FAIL').length
const skippedCount = results.filter((entry) => entry.status === 'SKIPPED').length
console.log(executed + ' executed, ' + failedCount + ' failed, ' + skippedCount + ' skipped')
process.exit(failed ? 1 : 0)
