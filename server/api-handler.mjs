// 统一实时 API 路由处理器（Vite dev 中间件与独立 Node 服务器共用）
import { CITIES } from './cities.mjs'
import { cache } from './cache.mjs'
import { BUILTIN_SOURCES, loadOverview, loadDistrictDetail } from './sources/index.mjs'

function sendJson(res, status, data) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  res.end(JSON.stringify(data))
}

export async function handleApiRequest(req, res) {
  const url = new URL(req.url || '/', 'http://localhost')
  const pathname = url.pathname

  if (!pathname.startsWith('/api/')) return false

  try {
    // 1. 元信息：支持的城市列表 & 内置数据源列表
    if (pathname === '/api/meta') {
      sendJson(res, 200, {
        cities: CITIES.map(({ code, name }) => ({ code, name })),
        sources: BUILTIN_SOURCES,
        serverTime: new Date().toISOString(),
      })
      return true
    }

    // 2. 城市行情总览（支持切换数据源 & refresh=1 强制刷新）
    if (pathname === '/api/overview') {
      const sourceId = url.searchParams.get('source') || 'demo'
      const city = url.searchParams.get('city') || 'cq'
      const refresh = url.searchParams.get('refresh') === '1'
      const customUrl = url.searchParams.get('customUrl') || ''
      const customName = url.searchParams.get('customName') || ''

      const cacheKey = `overview:${sourceId}:${city}:${customUrl}`
      if (!refresh) {
        const hit = cache.get(cacheKey)
        if (hit) {
          sendJson(res, 200, { ...hit.value, fromCache: true, cachedAt: hit.cachedAt })
          return true
        }
      }

      const data = await loadOverview({ sourceId, city, customUrl, customName })
      const entry = cache.set(cacheKey, data)
      sendJson(res, 200, { ...data, fromCache: false, cachedAt: entry.cachedAt })
      return true
    }

    // 3. 区县详情（按需拉取商圈与小区）
    if (pathname === '/api/district') {
      const sourceId = url.searchParams.get('source') || 'demo'
      const city = url.searchParams.get('city') || 'cq'
      const districtId = url.searchParams.get('id') || ''
      const refresh = url.searchParams.get('refresh') === '1'

      if (!districtId) {
        sendJson(res, 400, { error: '缺少区县参数 id' })
        return true
      }

      const cacheKey = `district:${sourceId}:${city}:${districtId}`
      if (!refresh) {
        const hit = cache.get(cacheKey)
        if (hit) {
          sendJson(res, 200, { ...hit.value, fromCache: true, cachedAt: hit.cachedAt })
          return true
        }
      }

      const data = await loadDistrictDetail({ sourceId, city, districtId })
      const entry = cache.set(cacheKey, data)
      sendJson(res, 200, { ...data, fromCache: false, cachedAt: entry.cachedAt })
      return true
    }

    // 4. 多数据源同屏对比（并发拉取多个数据源当前城市行情）
    if (pathname === '/api/compare-sources') {
      const city = url.searchParams.get('city') || 'cq'
      const sourceIds = (url.searchParams.get('sources') || 'demo,nbs,nbs_new,local_archive')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
      const customUrl = url.searchParams.get('customUrl') || ''
      const customName = url.searchParams.get('customName') || ''

      const results = await Promise.all(
        sourceIds.map(async (sourceId) => {
          const started = Date.now()
          try {
            const data = await loadOverview({ sourceId, city, customUrl, customName })
            return {
              sourceId,
              ok: true,
              latencyMs: Date.now() - started,
              source: data.source,
              city: data.city,
              districtCount: data.districts.length,
              communityCount: data.communities.length,
              trend: data.trend,
              fetchedAt: data.fetchedAt,
            }
          } catch (err) {
            const meta = BUILTIN_SOURCES.find((s) => s.id === sourceId)
            return {
              sourceId,
              ok: false,
              latencyMs: Date.now() - started,
              source: meta ?? { id: sourceId, name: customName || sourceId, shortName: sourceId, badge: '异常', unit: '' },
              error: err instanceof Error ? err.message : String(err),
            }
          }
        })
      )

      sendJson(res, 200, { city, results, fetchedAt: new Date().toISOString() })
      return true
    }

    // 5. 数据源连通性测速
    if (pathname === '/api/health') {
      const city = url.searchParams.get('city') || 'cq'
      const sourceId = url.searchParams.get('source') || 'demo'
      const customUrl = url.searchParams.get('customUrl') || ''
      const customName = url.searchParams.get('customName') || ''
      const started = Date.now()
      try {
        const data = await loadOverview({ sourceId, city, customUrl, customName })
        sendJson(res, 200, {
          ok: true,
          sourceId,
          latencyMs: Date.now() - started,
          avg: data.city.avg,
          unit: data.city.unit,
          month: data.city.month,
        })
      } catch (err) {
        sendJson(res, 200, {
          ok: false,
          sourceId,
          latencyMs: Date.now() - started,
          error: err instanceof Error ? err.message : String(err),
        })
      }
      return true
    }

    sendJson(res, 404, { error: `未知接口：${pathname}` })
    return true
  } catch (err) {
    sendJson(res, 502, {
      error: err instanceof Error ? err.message : '数据源请求失败',
    })
    return true
  }
}
