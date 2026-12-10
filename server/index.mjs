// 独立生产级轻量 Node 服务器：同时托管构建后的 dist/ 静态页面与 /api/* 实时接口
import http from 'node:http'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { extname, join, resolve } from 'node:path'
import { handleApiRequest } from './api-handler.mjs'

const PORT = Number(process.env.PORT || 4173)
const DIST_DIR = resolve(process.cwd(), 'dist')

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
}

const server = http.createServer(async (req, res) => {
  try {
    const handled = await handleApiRequest(req, res)
    if (handled) return

    const urlPath = new URL(req.url || '/', 'http://localhost').pathname
    const safePath = urlPath === '/' ? '/index.html' : urlPath
    let filePath = join(DIST_DIR, safePath)

    if (!existsSync(filePath) || statSync(filePath).isDirectory()) {
      filePath = join(DIST_DIR, 'index.html')
    }

    if (!existsSync(filePath)) {
      res.statusCode = 404
      res.end('请先运行 pnpm build 构建前端页面')
      return
    }

    const ext = extname(filePath)
    res.setHeader('Content-Type', MIME[ext] || 'application/octet-stream')
    res.end(readFileSync(filePath))
  } catch (err) {
    res.statusCode = 500
    res.end(err instanceof Error ? err.message : 'Internal Server Error')
  }
})

server.listen(PORT, () => {
  console.log(`[房价实时看板] 服务已启动：http://localhost:${PORT}`)
})
