import { readdirSync } from 'node:fs'
import { defineConfig, loadEnv, type ViteDevServer, type PreviewServer } from 'vite'
import react from '@vitejs/plugin-react'
import { endpoint } from './server/stats.ts'
import { sources } from './src/data/profile.ts'

export default defineConfig(({ mode }) => {
  const token = loadEnv(mode, process.cwd(), 'GITHUB_TOKEN').GITHUB_TOKEN
  function stats(server: ViteDevServer | PreviewServer) {
    server.middlewares.use('/api/stats', (req, res, next) => {
      const id = sources.find((key) => req.url?.split('?')[0] === '/' + key)
      if (!id) return next()
      void endpoint(id, token)(req, res)
    })
  }
  return {
    esbuild: { pure: ['console.log'] },
    define: { __RECORDINGS__: JSON.stringify(readdirSync('public/audio').filter(name => name.endsWith('.mp3'))) },
    plugins: [
      react(),
      {
        name: 'social-url',
        transformIndexHtml(html) {
          const url = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL
          return url
            ? html.replace('content="/og.png"', 'content="https://' + url + '/og.png"')
            : html
        },
      },
      { name: 'profile-stats', configureServer: stats, configurePreviewServer: stats },
    ],
  }
})
