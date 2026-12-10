// 本地只读档案源：直接读取项目已有 public/data/snapshot.json 与 data/history.json（不再执行采集）
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

export const LOCAL_ARCHIVE_META = {
  id: 'local_archive',
  name: '重庆本地历史档案',
  shortName: '本地档案',
  badge: '本地只读',
  description: '直接读取项目内已有的重庆区县与小区行情档案（仅展示已有记录，不再执行任何定时采集）。',
  unit: '元/㎡',
  isLive: false,
  supportsCities: ['cq'],
  supportsDistrictDetail: true,
}

function loadJson(relPath) {
  const full = resolve(process.cwd(), relPath)
  if (!existsSync(full)) return null
  return JSON.parse(readFileSync(full, 'utf8'))
}

export async function fetchLocalArchiveOverview(cityCode = 'cq') {
  if (cityCode !== 'cq') {
    throw new Error('本地历史档案仅包含「重庆」数据，请切换至其他多城数据源或将城市切回重庆。')
  }
  const snap = loadJson('public/data/snapshot.json')
  if (!snap) {
    throw new Error('未找到本地档案文件 public/data/snapshot.json')
  }
  const history = loadJson('data/history.json') ?? {}
  const dates = Object.keys(history).sort()
  const trend = dates.map((d) => ({
    date: d,
    avg: Number(history[d]?.city ?? 0),
    mom: Number(history[d]?.cityMom ?? 0),
  })).filter((p) => p.avg > 0)

  const districts = (snap.districts ?? []).map((d) => {
    const dTrend = dates
      .map((dt) => {
        const val = history[dt]?.districts?.[d.name]
        return val ? { date: dt, avg: Number(val), mom: 0 } : null
      })
      .filter(Boolean)
    return {
      id: String(d.id),
      name: d.name,
      avg: Number(d.avg ?? 0),
      prevAvg: d.prevAvg != null ? Number(d.prevAvg) : null,
      mom: d.mom != null ? Number(d.mom) : null,
      yoy: d.yoy != null ? Number(d.yoy) : null,
      areas: (d.areas ?? []).map((a) => ({
        id: String(a.id),
        name: a.name,
        avg: Number(a.avg ?? 0),
        mom: a.mom != null ? Number(a.mom) : 0,
      })),
      trend: dTrend,
    }
  })

  const communities = (snap.communities ?? []).map((c) => ({
    id: String(c.id),
    name: c.name,
    district: c.district || '其他',
    districtId: String(c.districtId ?? ''),
    area: c.area || '',
    avg: c.avg != null ? Number(c.avg) : null,
    mom: c.mom != null ? Number(c.mom) : null,
    yoy: null,
    saleCount: c.sale,
    followers: c.followers,
  }))

  return {
    source: LOCAL_ARCHIVE_META,
    city: {
      code: 'cq',
      name: '重庆',
      avg: snap.city?.avg ?? null,
      mom: snap.city?.mom ?? null,
      yoy: snap.city?.yoy ?? null,
      month: snap.city?.month ?? dates[dates.length - 1] ?? '',
      unit: LOCAL_ARCHIVE_META.unit,
    },
    trend,
    districts,
    communities,
    fetchedAt: snap.generatedAt || new Date().toISOString(),
  }
}

export async function fetchLocalArchiveDistrictDetail(cityCode, districtId) {
  const overview = await fetchLocalArchiveOverview(cityCode)
  const district = overview.districts.find((d) => String(d.id) === String(districtId)) ?? overview.districts[0]
  if (!district) throw new Error('未找到对应区县档案')
  const communities = overview.communities.filter((c) => String(c.districtId) === String(district.id))
  return {
    source: LOCAL_ARCHIVE_META,
    district,
    communities,
    fetchedAt: overview.fetchedAt,
  }
}
