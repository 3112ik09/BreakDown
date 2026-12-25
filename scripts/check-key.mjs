#!/usr/bin/env node
/**
 * Fails the build if a secret is in any file git could commit, or in the built bundle.
 *
 * Runs as `prebuild`, so `npm run build` cannot produce a deployable artifact with a key
 * in it. Added in Stage 1.5, before Stage 2 introduces the Sarvam key, because a key that
 * reaches a public repository has to be rotated, not deleted - git keeps history.
 *
 * It never prints a secret. Findings show the file, the line and a masked hint.
 */
import { execFileSync } from 'node:child_process'
import { readFileSync, existsSync, statSync, readdirSync } from 'node:fs'
import { join, extname } from 'node:path'

const MAX_BYTES = 2_000_000
const SKIP_EXT = new Set([
  '.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg', '.ico', '.woff', '.woff2',
  '.ttf', '.otf', '.mp3', '.mp4', '.wav', '.glb', '.gltf', '.pdf', '.zip',
])

/** Key shapes we know. Each needs enough trailing characters to not fire on a placeholder. */
const PATTERNS = [
  { name: 'Sarvam API key', re: /\bsk_[A-Za-z0-9_-]{16,}/g },
  { name: 'Anthropic API key', re: /\bsk-ant-[A-Za-z0-9_-]{16,}/g },
  { name: 'OpenAI API key', re: /\bsk-proj-[A-Za-z0-9_-]{16,}/g },
  { name: 'Google API key', re: /\bAIza[A-Za-z0-9_-]{30,}/g },
  { name: 'Google OAuth token', re: /\bAQ\.[A-Za-z0-9_-]{20,}/g },
  // Any VITE_ variable that looks like a secret: Vite inlines these into the browser
  // bundle, so naming a key this way ships it to every visitor.
  { name: 'secret behind a VITE_ prefix (inlined into the browser bundle)', re: /\bVITE_[A-Z0-9_]*(KEY|SECRET|TOKEN|PASSWORD)\b/g },
]

const mask = (s) => `${s.slice(0, 6)}…${s.slice(-2)} (${s.length} chars)`

/** The literal secret values in .env, so we can find them verbatim anywhere else. */
function literalsFromEnv() {
  const out = []
  for (const file of ['.env', '.env.local']) {
    if (!existsSync(file)) continue
    for (const line of readFileSync(file, 'utf8').split('\n')) {
      const m = /^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/.exec(line)
      if (!m) continue
      const name = m[1]
      const value = m[2].trim().replace(/^['"]|['"]$/g, '')
      // Short values are words like "local", not secrets, and would match everywhere.
      if (value.length >= 12) out.push({ name, value })
    }
  }
  return out
}

/** Directories a tree walk must never descend into. */
const SKIP_DIRS = new Set(['.git', 'node_modules', 'dist', '.shots'])

/** Walk the working tree. Used when git is unavailable (e.g. a Docker build with no .git). */
function walkFiles(dir = '.', acc = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue
      walkFiles(join(dir, entry.name), acc)
    } else {
      acc.push(join(dir, entry.name).replace(/^\.\//, ''))
    }
  }
  return acc
}

/**
 * Every file git could commit: tracked, plus untracked that is not ignored.
 * Falls back to a tree walk where git is unavailable, so the guard still runs in a
 * container build (.git is excluded from the image) instead of crashing the build.
 */
function candidateFiles() {
  try {
    const out = execFileSync('git', ['ls-files', '-co', '--exclude-standard'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
    return out.split('\n').filter(Boolean)
  } catch {
    return walkFiles()
  }
}

/** Built output. It is gitignored, but a key here means the key reached the browser. */
function builtFiles(dir = 'dist', acc = []) {
  if (!existsSync(dir)) return acc
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name)
    if (entry.isDirectory()) builtFiles(p, acc)
    else acc.push(p)
  }
  return acc
}

function scan(files, literals, { label }) {
  const findings = []
  for (const file of files) {
    if (SKIP_EXT.has(extname(file).toLowerCase())) continue
    let text
    try {
      if (statSync(file).size > MAX_BYTES) continue
      text = readFileSync(file, 'utf8')
    } catch {
      continue
    }
    if (text.includes('\u0000')) continue

    const lines = text.split('\n')
    lines.forEach((line, i) => {
      for (const { name, value } of literals) {
        if (line.includes(value)) {
          findings.push({ file, line: i + 1, what: `the real value of ${name}`, hint: mask(value), label })
        }
      }
      for (const { name, re } of PATTERNS) {
        re.lastIndex = 0
        let m
        while ((m = re.exec(line)) !== null) {
          findings.push({ file, line: i + 1, what: name, hint: mask(m[0]), label })
        }
      }
    })
  }
  return findings
}

const literals = literalsFromEnv()
const findings = [
  ...scan(candidateFiles(), literals, { label: 'git could commit this' }),
  ...scan(builtFiles(), literals, { label: 'this shipped to the browser' }),
]

// .env.example must stay a template. A value there is a key someone pasted by mistake.
if (existsSync('.env.example')) {
  for (const line of readFileSync('.env.example', 'utf8').split('\n')) {
    const m = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.+)$/.exec(line)
    if (m && m[2].trim().length >= 12 && !m[2].trim().startsWith('#')) {
      findings.push({ file: '.env.example', line: 0, what: `${m[1]} has a value; it must stay empty`, hint: mask(m[2].trim()), label: 'template' })
    }
  }
}

if (findings.length === 0) {
  const n = literals.length
  console.log(`check-key: clean. No secret in any file git could commit or in dist/.${n ? ` (${n} value${n > 1 ? 's' : ''} from .env checked verbatim)` : ''}`)
  process.exit(0)
}

console.error('\ncheck-key FAILED - a secret is where it must not be.\n')
for (const f of findings) {
  console.error(`  ${f.file}${f.line ? `:${f.line}` : ''}`)
  console.error(`    ${f.what} - ${f.hint}`)
  console.error(`    ${f.label}\n`)
}
console.error('Remove it, then rotate the key: a secret that reached a commit stays in git history.\n')
process.exit(1)
