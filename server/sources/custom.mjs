// 自定义 JSON 数据源适配器：支持用户接入任意标准 JSON 房价接口
import { CITIES, getCity } from '../cities.mjs'

export function buildCustomMeta(customUrl, customName) {
  return {
    id: 'custom',
    name: customName || '自定义数据源',
    shortName: customName || '自定义源',
    badge: '自定义API',
    description: `实时拉取用户配置的 JSON 数据接口：${customUrl}`,
    unit: '元/㎡',
    isLive: true,
    supportsCities: CITIES.map((c) => c.code),
    supportsDistrictDetail: false,
  }
}

function isSafeHttpUrl(raw) {
  try {
    const u = new URL(raw)
    return u.protocol === 'https:' || u.protocol === 'http:'
  } catch {
    return false
  }
}

export async function fetchCustomOverview(cityCode = 'cq', customUrl, customName) {
  if (!customUrl || !isSafeHttpUrl(customUrl)) {
    throw new Error('请先在「数据源管理」中配置有效的 http/https JSON 接口地址')
  }
  const city = getCity(cityCode)
  const resolvedUrl = customUrl.replaceAll('{city}', encodeURIComponent(city.code))
  const res = await fetch(resolvedUrl, {
    headers: { accept: 'application/json' },
    signal: AbortSignal.timeout(10000),
  })
  if (!res.ok) throw new Error(`自定义接口响应异常 (HTTP ${res.status})`)
  const raw = await res.json()

  // 兼容标准格式及本项目旧版 snapshot.json 格式
  const cityInfo = raw.city ?? {}
  const districts = Array.isArray(raw.districts)
    ? raw.districts.map((d, i) => ({
        id: String(d.id ?? i + 1),
        name: String(d.name ?? `区域${i + 1}`),
        avg: Number(d.avg ?? 0),
        prevAvg: d.prevAvg != null ? Number(d.prevAvg) : null,
        mom: d.mom != null ? Number(d.mom) : null,
        yoy: d.yoy != null ? Number(d.yoy) : null,
        areas: Array.isArray(d.areas) ? d.areas : [],
      }))
    : []
  const communities = Array.isArray(raw.communities)
    ? raw.communities.map((c, i) => ({
        id: String(c.id ?? i + 1),
        name: String(c.name ?? `小区${i + 1}`),
        district: String(c.district ?? ''),
        districtId: String(c.districtId ?? ''),
        area: String(c.area ?? ''),
        avg: c.avg != null ? Number(c.avg) : null,
        mom: c.mom != null ? Number(c.mom) : null,
        yoy: c.yoy != null ? Number(c.yoy) : null,
        saleCount: c.saleCount ?? c.sale ?? undefined,
        followers: c.followers ?? undefined,
      }))
    : []
  const trend = Array.isArray(raw.trend)
    ? raw.trend
    : cityInfo.avg
      ? [{ date: cityInfo.month || new Date().toISOString().slice(0, 7), avg: Number(cityInfo.avg), mom: Number(cityInfo.mom ?? 0) }]
      : []

  const meta = buildCustomMeta(customUrl, customName)
  return {
    source: meta,
    city: {
      code: city.code,
      name: cityInfo.name || city.name,
      avg: cityInfo.avg != null ? Number(cityInfo.avg) : null,
      mom: cityInfo.mom != null ? Number(cityInfo.mom) : null,
      yoy: cityInfo.yoy != null ? Number(cityInfo.yoy) : null,
      month: cityInfo.month || new Date().toISOString().slice(0, 7),
      unit: raw.unit || meta.unit,
    },
    trend,
    districts,
    communities,
    fetchedAt: new Date().toISOString(),
  }
}
