/**
 * Production server.
 *
 * One long-running Node process serves the built client from dist/ and mounts the same
 * /api handlers the dev server uses — so `npm run build && npm start` gives a deployable
 * app with voice, and the Sarvam key stays on the server (BUG-12).
 *
 * The handlers are plain (Request) => Response functions shared with devMiddleware.ts;
 * this file is only the Node adapter around them, plus static file serving with a sane
 * single-page-app fallback.
 */
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import { createReadStream, existsSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join, normalize, extname } from 'node:path'
import { ROUTES } from './routes'

// Default to production so the dev-only voice-sample route stays disabled even if the host
// forgot to set NODE_ENV. Loading .env is best-effort, for running the prod server locally.
process.env.NODE_ENV ??= 'production'
try {
  process.loadEnvFile?.()
} catch {
  // No .env file — the host provides the variables directly.
}

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist')
const PORT = Number(process.env.PORT) || 8080

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.mp3': 'audio/mpeg',
  '.glb': 'model/gltf-binary',
  '.hdr': 'image/vnd.radiance',
  '.wasm': 'application/wasm',
  '.map': 'application/json; charset=utf-8',
}

/** Collect a Node request body into a Blob — the one BodyInit that stays assignable. */
function readBody(req: IncomingMessage): Promise<Blob | undefined> {
  if (req.method === 'GET' || req.method === 'HEAD') return Promise.resolve(undefined)
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = []
    req.on('data', (c: Buffer) => chunks.push(c))
    req.on('end', () => resolve(new Blob([Buffer.concat(chunks)])))
    req.on('error', reject)
  })
}

async function handleApi(req: IncomingMessage, res: ServerResponse, url: string) {
  const path = url.split('?')[0] ?? ''
  const handler = ROUTES[path]
  if (!handler) {
    res.statusCode = 404
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify({ problem: `No such route: ${path}` }))
    return
  }

  const request = new Request(`http://localhost${url}`, {
    method: req.method,
    headers: req.headers as Record<string, string>,
    body: await readBody(req),
  })

  const response = await handler(request)
  res.statusCode = response.status
  response.headers.forEach((v, k) => res.setHeader(k, v))

  if (!response.body) {
    res.end()
    return
  }
  // Stream the reply so Bulbul's first words play while the rest is still arriving.
  const reader = response.body.getReader()
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    res.write(Buffer.from(value))
  }
  res.end()
}

/** Resolve a URL path to a real file inside dist/, or null if it escapes or is missing. */
function fileFor(pathname: string): string | null {
  const rel = normalize(decodeURIComponent(pathname)).replace(/^(\.\.[/\\])+/, '')
  const full = join(ROOT, rel)
  if (!full.startsWith(ROOT)) return null
  if (existsSync(full) && statSync(full).isFile()) return full
  return null
}

function serveFile(res: ServerResponse, file: string, status = 200) {
  const ext = extname(file).toLowerCase()
  res.statusCode = status
  res.setHeader('Content-Type', MIME[ext] ?? 'application/octet-stream')
  // Vite fingerprints everything under /assets, so those are safe to cache forever.
  // index.html must never be cached, or a deploy serves stale asset references.
  res.setHeader(
    'Cache-Control',
    file.includes(`${normalize('/assets/')}`) ? 'public, max-age=31536000, immutable' : 'no-cache',
  )
  createReadStream(file).pipe(res)
}

const server = createServer((req, res) => {
  const url = req.url ?? '/'
  void (async () => {
    try {
      if (url.startsWith('/api/')) {
        await handleApi(req, res, url)
        return
      }

      const pathname = url.split('?')[0] ?? '/'
      const file = fileFor(pathname)
      if (file) {
        serveFile(res, file)
        return
      }

      // Single-page-app fallback: any unknown non-asset path renders the client, which
      // then shows the scan screen. A missing build is the one thing worth shouting about.
      const index = join(ROOT, 'index.html')
      if (!existsSync(index)) {
        res.statusCode = 500
        res.end('Build missing. Run `npm run build` before `npm start`.')
        return
      }
      serveFile(res, index)
    } catch (e) {
      console.error(`[prod] ${String(e)}`)
      if (!res.headersSent) {
        res.statusCode = 500
        res.setHeader('Content-Type', 'application/json')
        res.end(JSON.stringify({ problem: 'The server failed. Try again.' }))
      } else {
        res.end()
      }
    }
  })()
})

server.listen(PORT, () => {
  console.log(`BreakDown is serving on http://0.0.0.0:${PORT}`)
})
