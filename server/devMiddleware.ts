import type { Plugin, ViteDevServer } from 'vite'
import type { IncomingMessage, ServerResponse } from 'node:http'

/**
 * Serves the /api routes from the Vite dev server, so `npm run dev` is the only process
 * anyone has to run. The handlers are plain (Request) => Response functions, so the same
 * code runs here and on a serverless deploy with only the adapter changing.
 *
 * The routes are imported through Vite's module loader rather than at the top of this
 * file, so editing a handler takes effect without restarting the dev server.
 */
export function apiDevServer(): Plugin {
  return {
    name: 'breakdown-api-dev',
    configureServer(server: ViteDevServer) {
      server.middlewares.use(async (req: IncomingMessage, res: ServerResponse, next) => {
        const url = req.url ?? ''
        if (!url.startsWith('/api/')) return next()

        try {
          const { ROUTES } = (await server.ssrLoadModule('/server/routes.ts')) as {
            ROUTES: Record<string, (r: Request) => Promise<Response>>
          }
          const path = url.split('?')[0]
          const handler = ROUTES[path]
          if (!handler) {
            res.statusCode = 404
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({ problem: `No such route: ${path}` }))
            return
          }

          const body =
            req.method === 'GET' || req.method === 'HEAD'
              ? undefined
              : await new Promise<Blob>((resolve, reject) => {
                  const chunks: Buffer[] = []
                  req.on('data', (c: Buffer) => chunks.push(c))
                  // A Blob is the one BodyInit that stays assignable across TypeScript's
                  // change making Uint8Array generic over its buffer type.
                  req.on('end', () => resolve(new Blob([Buffer.concat(chunks)])))
                  req.on('error', reject)
                })

          const request = new Request(`http://localhost${url}`, {
            method: req.method,
            headers: req.headers as Record<string, string>,
            body,
          })

          const response = await handler(request)
          res.statusCode = response.status
          response.headers.forEach((v, k) => res.setHeader(k, v))

          if (!response.body) {
            res.end()
            return
          }
          // Stream the reply through, so Bulbul's first words play while the rest arrives.
          const reader = response.body.getReader()
          for (;;) {
            const { done, value } = await reader.read()
            if (done) break
            res.write(value)
          }
          res.end()
        } catch (e) {
          server.config.logger.error(`[api] ${String(e)}`)
          res.statusCode = 500
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ problem: 'The local API failed. See the dev server log.' }))
        }
      })
    },
  }
}
