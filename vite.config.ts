import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

// `npm run build`          -> normal static build in dist/ (GitHub Pages, Firebase, Netlify…)
// `npm run build:single`   -> one self-contained HTML file in dist-single/ (open straight from disk)
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [react(), devApi(mode), ...(mode === 'single' ? [viteSingleFile()] : [])],
  build: {
    outDir: mode === 'single' ? 'dist-single' : 'dist',
  },
  test: {
    include: ['tests/**/*.test.ts'],
  },
}))

/**
 * In `npm run dev`, serve the Vercel Functions in /api (Sarvam voice) from the dev server,
 * so localhost works like the deployed site. SARVAM_API_KEY comes from .env.local
 * (`npx vercel env pull .env.local`). Without it, /api/voice says so and the app uses
 * the browser's own voice.
 */
function devApi(mode: string): Plugin {
  return {
    name: 'dev-api',
    apply: 'serve',
    configureServer(server) {
      const env = loadEnv(mode, process.cwd(), '')
      for (const k of ['SARVAM_API_KEY', 'SARVAM_TTS_MODEL', 'SARVAM_SPEAKER', 'SARVAM_PACE', 'SARVAM_PACE_MAHACHARYA', 'SARVAM_CALM', 'SARVAM_STT_MODEL', 'SARVAM_CHAT_MODEL']) {
        if (env[k] && !process.env[k]) process.env[k] = env[k]
      }
      server.middlewares.use(async (req, res, next) => {
        const route = req.url?.match(/^\/api\/(voice|tts|stt|talk|place|about)(?:\?|$)/)?.[1]
        if (!route) return next()
        try {
          const mod = await server.ssrLoadModule(`/api/${route}.ts`)
          const handler = mod[req.method ?? 'GET'] as ((r: Request) => Response | Promise<Response>) | undefined
          if (!handler) {
            res.statusCode = 405
            return res.end()
          }
          const chunks: Buffer[] = []
          if (req.method === 'POST') for await (const c of req) chunks.push(c as Buffer)
          const headers = new Headers()
          for (const h of ['content-type', 'origin', 'referer']) {
            const v = req.headers[h]
            if (typeof v === 'string') headers.set(h, v)
          }
          const request = new Request(`http://${req.headers.host}${req.url}`, {
            method: req.method,
            headers,
            body: chunks.length ? Buffer.concat(chunks) : undefined,
          })
          const response = await handler(request)
          res.statusCode = response.status
          response.headers.forEach((v, k) => res.setHeader(k, v))
          res.end(Buffer.from(await response.arrayBuffer()))
        } catch (e) {
          server.config.logger.error(`api/${route}: ${(e as Error).message}`)
          res.statusCode = 500
          res.end()
        }
      })
    },
  }
}
