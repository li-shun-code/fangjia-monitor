import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { handleApiRequest } from './server/api-handler.mjs'

function realtimeApiPlugin() {
  const attach = (middlewares: { use: (fn: (req: any, res: any, next: () => void) => void) => void }) => {
    middlewares.use((req, res, next) => {
      if (!req.url?.startsWith('/api/')) {
        next()
        return
      }
      handleApiRequest(req, res).catch((err) => {
        res.statusCode = 500
        res.setHeader('Content-Type', 'application/json; charset=utf-8')
        res.end(JSON.stringify({ error: err instanceof Error ? err.message : 'API 错误' }))
      })
    })
  }
  return {
    name: 'fangjia-realtime-api',
    configureServer(server: { middlewares: any }) {
      attach(server.middlewares)
    },
    configurePreviewServer(server: { middlewares: any }) {
      attach(server.middlewares)
    },
  }
}

export default defineConfig({
  base: process.env.PAGES_BASE ?? '/',
  plugins: [react(), realtimeApiPlugin()],
})
