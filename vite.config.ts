import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { apiDevServer } from './server/devMiddleware'

export default defineConfig(({ mode }) => {
  // Vite only exposes VITE_ variables, and only to the browser. Our server code runs in
  // this same Node process and reads process.env, so the server-only names are copied
  // across by hand. The '' prefix means "load every variable", and nothing here is given
  // a VITE_ prefix, so none of it can reach the bundle.
  const env = loadEnv(mode, process.cwd(), '')
  for (const name of ['SARVAM_API_KEY', 'AI_PROVIDER']) {
    if (env[name] && !process.env[name]) process.env[name] = env[name]
  }

  return {
    // apiDevServer mounts /api/* on the dev server, so `npm run dev` is the only
    // process to run. The same handlers deploy as serverless functions unchanged.
    plugins: [react(), tailwindcss(), apiDevServer()],
    server: {
      host: true,
      port: 5173,
    },
  }
})
