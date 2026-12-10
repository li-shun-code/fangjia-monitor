// 纯静态托管（如 GitHub Pages）下的前端本地兜底数据源引擎
// 当 /api/* 实时代理不可用时，无缝支持 demo 10城数据、本地历史档案与自定义 CORS 接口
import type {
  CityOption,
  CompareSourceItem,
  CompareSourcesResponse,
  CustomSourceConfig,
  DistrictDetailResponse,
  DistrictItem,
  HealthResult,
  OverviewResponse,
  SourceMeta,
  TrendPoint,
} from './types'

export const STATIC_CITIES: CityOption[] = [
  { code: 'cq', name: '重庆' },
  { code: 'cd', name: '成都' },
  { code: 'bj', name: '北京' },
  { code: 'sh', name: '上海' },
  { code: 'gz', name: '广州' },
  { code: 'sz', name: '深圳' },
  { code: 'hz', name: '杭州' },
  { code: 'wh', name: '武汉' },
  { code: 'xa', name: '西安' },
  { code: 'nj', name: '南京' },
]

const BASE_AVG: Record<string, number> = {
  cq: 11850,
  cd: 15620,
  bj: 57800,
  sh: 61200,
  gz: 34200,
  sz: 58900,
  hz: 31400,
  wh: 14950,
  xa: 15280,
  nj: 26300,
}

const CITY_DISTRICTS: Record<string, Array<[string, number, string[]]>> = {
  cq: [
    ['渝北区', 1.24, ['照母山', '中央公园', '新牌坊', '汽博中心']],
    ['江北区', 1.21, ['观音桥', '江北嘴', '北滨路', '大石坝']],
    ['渝中区', 1.28, ['解放碑', '化龙桥', '大坪', '上清寺']],
    ['南岸区', 1.09, ['南坪', '弹子石', '茶园', '南滨路']],
    ['九龙坡区', 1.06, ['杨家坪', '谢家湾', '石桥铺', '彩云湖']],
    ['沙坪坝区', 1.04, ['三峡广场', '大学城', '西永', '磁器口']],
    ['两江新区', 1.19, ['礼嘉', '悦来', '蔡家', '水土']],
    ['巴南区', 0.84, ['龙洲湾', '李家沱', '鱼洞', '鹿角']],
    ['大渡口区', 0.91, ['九宫庙', '大滨路', '茄子溪']],
    ['北碚区', 0.88, ['朝阳', '蔡家北', '水土高新']],
  ],
  cd: [
    ['高新区', 1.56, ['金融城', '大源', '中和', '新川']],
    ['锦江区', 1.48, ['攀成钢', '春熙路', '三圣乡', '东大路']],
    ['青羊区', 1.42, ['浣花溪', '青羊新城', '骡马市', '光华']],
    ['武侯区', 1.29, ['桐梓林', '武侯新城', '红牌楼', '玉林']],
    ['天府新区', 1.38, ['麓湖', '锦江生态带', '华阳', '兴隆湖']],
    ['成华区', 1.18, ['建设路', '万年场', '东郊记忆']],
    ['金牛区', 1.12, ['国宾', '茶店子', '九里堤']],
    ['双流区', 0.94, ['怡心湖', '东升', '航空港']],
  ],
  bj: [
    ['西城区', 1.85, ['金融街', '德胜', '月坛']],
    ['海淀区', 1.58, ['中关村', '万柳', '上地']],
    ['东城区', 1.68, ['和平里', '东直门', '崇文门']],
    ['朝阳区', 1.16, ['望京', '国贸', '朝青']],
    ['丰台区', 0.96, ['丽泽', '科技园', '方庄']],
    ['昌平区', 0.72, ['回龙观', '天通苑', '沙河']],
  ],
  sh: [
    ['黄浦区', 1.62, ['新天地', '陆家浜', '打浦桥']],
    ['静安区', 1.48, ['南京西路', '大宁', '苏河湾']],
    ['徐汇区', 1.46, ['徐家汇', '徐汇滨江', '田林']],
    ['长宁区', 1.28, ['古北', '中山公园', '虹桥']],
    ['浦东新区', 1.06, ['陆家嘴', '前滩', '张江']],
    ['闵行区', 0.96, ['莘庄', '七宝', '古美']],
  ],
  gz: [
    ['天河区', 1.62, ['珠江新城', '金融城', '天河北']],
    ['越秀区', 1.54, ['东山口', '东风东', '淘金']],
    ['海珠区', 1.32, ['琶洲', '滨江东', '工业大道']],
    ['荔湾区', 1.12, ['广钢新城', '白鹅潭']],
    ['番禺区', 0.94, ['万博', '华南板块']],
    ['黄埔区', 0.98, ['科学城', '老黄埔']],
  ],
  sz: [
    ['南山区', 1.52, ['后海', '科技园', '前海']],
    ['福田区', 1.38, ['香蜜湖', '车公庙', '百花']],
    ['宝安区', 1.06, ['宝安中心', '碧海', '西乡']],
    ['罗湖区', 0.98, ['翠竹', '百仕达']],
    ['龙华区', 0.94, ['红山', '上塘', '民治']],
    ['龙岗区', 0.68, ['大运', '坂田', '布吉']],
  ],
  hz: [
    ['上城区', 1.46, ['钱江新城', '南星桥']],
    ['西湖区', 1.42, ['文教', '申花', '之江']],
    ['滨江区', 1.36, ['奥体', '区政府', '长河']],
    ['拱墅区', 1.24, ['申花', '桥西', '运河新城']],
    ['余杭区', 1.06, ['未来科技城', '良渚']],
    ['萧山区', 0.98, ['钱江世纪城', '市北']],
  ],
  wh: [
    ['武昌区', 1.34, ['中南', '沙湖', '徐东']],
    ['江岸区', 1.28, ['二七滨江', '后湖']],
    ['江汉区', 1.22, ['西北湖', '王家墩']],
    ['东湖高新', 1.18, ['光谷东', '关山大道']],
    ['洪山区', 1.06, ['光谷', '南湖']],
    ['汉阳区', 0.96, ['四新', '钟家村']],
  ],
  xa: [
    ['高新区', 1.46, ['锦业路', '软件新城', '科技路']],
    ['曲江新区', 1.42, ['曲江一期', '曲江二期']],
    ['雁塔区', 1.18, ['小寨', '电视塔']],
    ['碑林区', 1.14, ['南稍门', '太乙路']],
    ['未央区', 0.98, ['经开', '龙首原']],
    ['长安区', 0.92, ['航天基地', '大学城']],
  ],
  nj: [
    ['建邺区', 1.56, ['河西中', '河西南', '奥体']],
    ['鼓楼区', 1.42, ['龙江', '鼓楼滨江']],
    ['玄武区', 1.36, ['珠江路', '紫金山']],
    ['秦淮区', 1.24, ['南部新城', '夫子庙']],
    ['雨花台区', 1.08, ['软件谷', '板桥']],
    ['江宁区', 0.88, ['百家湖', '九龙湖']],
  ],
}

export const STATIC_SOURCES: SourceMeta[] = [
  {
    id: 'demo',
    name: '基准行情演示源',
    shortName: '演示源',
    badge: '离线可用',
    description: '内置 10 城 12 个月完整走势、区县与小区行情数据，适合离线预览与多源对比基准。',
    unit: '元/㎡',
    isLive: false,
    supportsCities: STATIC_CITIES.map((c) => c.code),
    supportsDistrictDetail: true,
  },
  {
    id: 'local_archive',
    name: '重庆本地历史档案',
    shortName: '本地档案',
    badge: '本地只读',
    description: '直接读取项目内已有的重庆区县与小区行情档案（不再执行采集）。',
    unit: '元/㎡',
    isLive: false,
    supportsCities: ['cq'],
    supportsDistrictDetail: true,
  },
  {
    id: 'nbs',
    name: '国家统计局 70 城指数',
    shortName: '统计局70城',
    badge: '需本地代理',
    description: '本地运行 pnpm dev / pnpm start 时直连国家统计局官方二手住宅价格指数接口。',
    unit: '指数(上月=100)',
    isLive: true,
    supportsCities: STATIC_CITIES.map((c) => c.code),
    supportsDistrictDetail: false,
  },
  {
    id: 'nbs_new',
    name: '统计局 70 城新房指数',
    shortName: '统计局新房',
    badge: '需本地代理',
    description: '本地运行 pnpm dev / pnpm start 时直连国家统计局官方新建商品住宅价格指数接口。',
    unit: '指数(上月=100)',
    isLive: true,
    supportsCities: STATIC_CITIES.map((c) => c.code),
    supportsDistrictDetail: false,
  },
]

const SUFFIXES = ['御府', '云境', '澜湾', '悦府', '天誉', '金茂府', '翡翠城', '学府里']

function hash(str: string) {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return Math.abs(h)
}

function seededFloat(seed: number, min: number, max: number) {
  const x = Math.sin(seed * 9301 + 49297) * 233280
  const frac = x - Math.floor(x)
  return min + frac * (max - min)
}

function buildMonths(count = 12): string[] {
  const now = new Date()
  const out: string[] = []
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    out.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`)
  }
  return out
}

function buildTrend(basePrice: number, seed: number, months: string[]): TrendPoint[] {
  const points: TrendPoint[] = []
  let price = Math.round(basePrice * seededFloat(seed + 1, 1.01, 1.07))
  for (let i = 0; i < months.length; i++) {
    const delta = seededFloat(seed + i * 17, -0.018, 0.015)
    if (i > 0) price = Math.round(price * (1 + delta))
    const prev = i > 0 ? points[i - 1].avg : Math.round(price / (1 + delta))
    const mom = Number((((price - prev) / prev) * 100).toFixed(2))
    points.push({ date: months[i], avg: price, mom })
  }
  const last = points[points.length - 1]
  const prev = points[points.length - 2]
  last.avg = Math.round(basePrice)
  last.mom = Number((((last.avg - prev.avg) / prev.avg) * 100).toFixed(2))
  return points
}

function buildDemoOverview(cityCode: string): OverviewResponse {
  const city = STATIC_CITIES.find((c) => c.code === cityCode) ?? STATIC_CITIES[0]
  const baseAvg = BASE_AVG[city.code] ?? 11850
  const months = buildMonths(12)
  const trend = buildTrend(baseAvg, hash(`demo:${city.code}`), months)
  const latest = trend[trend.length - 1]
  const yoy = Number((((latest.avg - trend[0].avg) / trend[0].avg) * 100).toFixed(2))

  const rawDistricts = CITY_DISTRICTS[city.code] ?? CITY_DISTRICTS.cq
  const districts: DistrictItem[] = rawDistricts.map(([name, ratio, areaNames], idx) => {
    const dSeed = hash(`demo:${city.code}:${name}`)
    const avg = Math.round(baseAvg * ratio)
    const dTrend = buildTrend(avg, dSeed, months)
    const dLatest = dTrend[dTrend.length - 1]
    const dPrev = dTrend[dTrend.length - 2]
    const dYoy = Number((((dLatest.avg - dTrend[0].avg) / dTrend[0].avg) * 100).toFixed(2))
    return {
      id: `${city.code}-d-${idx + 1}`,
      name,
      avg: dLatest.avg,
      prevAvg: dPrev.avg,
      mom: dLatest.mom,
      yoy: dYoy,
      areas: areaNames.map((aName, aIdx) => {
        const aSeed = hash(`demo:${city.code}:${name}:${aName}`)
        return {
          id: `${city.code}-a-${idx}-${aIdx}`,
          name: aName,
          avg: Math.round(avg * seededFloat(aSeed, 0.9, 1.16)),
          mom: Number(seededFloat(aSeed + 3, -2.4, 2.2).toFixed(2)),
        }
      }),
      trend: dTrend,
    }
  })

  const communities = districts.flatMap((d, dIdx) =>
    d.areas.slice(0, 3).map((area, aIdx) => {
      const cSeed = hash(`demo:comm:${d.id}:${area.name}`)
      const cAvg = Math.round(area.avg * seededFloat(cSeed, 0.92, 1.15))
      return {
        id: `${city.code}-c-${dIdx + 1}-${aIdx + 1}`,
        name: `${area.name}·${SUFFIXES[(dIdx + aIdx) % SUFFIXES.length]}`,
        district: d.name,
        districtId: d.id,
        area: area.name,
        avg: cAvg,
        mom: Number(seededFloat(cSeed + 9, -3.6, 3.4).toFixed(2)),
        yoy: Number(seededFloat(cSeed + 13, -7.2, 5.1).toFixed(2)),
        saleCount: Math.round(seededFloat(cSeed + 21, 18, 190)),
        followers: Math.round(seededFloat(cSeed + 29, 120, 2600)),
        trend: buildTrend(cAvg, cSeed + 37, months.slice(-6)),
      }
    })
  )

  return {
    source: STATIC_SOURCES[0],
    city: {
      code: city.code,
      name: city.name,
      avg: latest.avg,
      mom: latest.mom,
      yoy,
      month: latest.date,
      unit: '元/㎡',
    },
    trend,
    districts,
    communities,
    fetchedAt: new Date().toISOString(),
  }
}

async function fetchStaticLocalArchive(cityCode: string): Promise<OverviewResponse> {
  if (cityCode !== 'cq') {
    throw new Error('本地历史档案仅包含「重庆」数据，请切回重庆或切换到「演示源」。')
  }
  const base = import.meta.env.BASE_URL || '/'
  const res = await fetch(`${base}data/snapshot.json`)
  if (!res.ok) throw new Error('静态站点未找到 data/snapshot.json 档案文件')
  const snap = await res.json()
  return {
    source: STATIC_SOURCES[1],
    city: {
      code: 'cq',
      name: '重庆',
      avg: snap.city?.avg ?? null,
      mom: snap.city?.mom ?? null,
      yoy: snap.city?.yoy ?? null,
      month: snap.city?.month ?? '',
      unit: '元/㎡',
    },
    trend: snap.city?.avg ? [{ date: snap.city?.month || '最新', avg: snap.city.avg, mom: snap.city?.mom ?? 0 }] : [],
    districts: (snap.districts ?? []).map((d: any) => ({
      id: String(d.id),
      name: d.name,
      avg: Number(d.avg ?? 0),
      prevAvg: d.prevAvg != null ? Number(d.prevAvg) : null,
      mom: d.mom != null ? Number(d.mom) : null,
      yoy: d.yoy != null ? Number(d.yoy) : null,
      areas: (d.areas ?? []).map((a: any) => ({
        id: String(a.id),
        name: a.name,
        avg: Number(a.avg ?? 0),
        mom: Number(a.mom ?? 0),
      })),
    })),
    communities: (snap.communities ?? []).map((c: any) => ({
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
    })),
    fetchedAt: snap.generatedAt || new Date().toISOString(),
  }
}

export async function fallbackOverview(
  sourceId: string,
  cityCode: string,
  customSource?: CustomSourceConfig | null
): Promise<OverviewResponse> {
  if (sourceId === 'demo') return buildDemoOverview(cityCode)
  if (sourceId === 'local_archive') return fetchStaticLocalArchive(cityCode)
  if (sourceId === 'custom' && customSource?.url) {
    const resolved = customSource.url.replaceAll('{city}', encodeURIComponent(cityCode))
    const res = await fetch(resolved)
    if (!res.ok) throw new Error(`自定义接口响应异常 (HTTP ${res.status})`)
    const raw = await res.json()
    return {
      source: {
        id: 'custom',
        name: customSource.name || '自定义源',
        shortName: customSource.name || '自定义源',
        badge: '自定义API',
        description: customSource.url,
        unit: raw.unit || '元/㎡',
        isLive: true,
        supportsCities: STATIC_CITIES.map((c) => c.code),
        supportsDistrictDetail: false,
      },
      city: {
        code: cityCode,
        name: raw.city?.name || cityCode,
        avg: raw.city?.avg ?? null,
        mom: raw.city?.mom ?? null,
        yoy: raw.city?.yoy ?? null,
        month: raw.city?.month || '',
        unit: raw.unit || '元/㎡',
      },
      trend: Array.isArray(raw.trend) ? raw.trend : [],
      districts: Array.isArray(raw.districts) ? raw.districts : [],
      communities: Array.isArray(raw.communities) ? raw.communities : [],
      fetchedAt: new Date().toISOString(),
    }
  }
  throw new Error('当前为纯静态页面环境，国家统计局实时接口需在本地执行 pnpm dev / pnpm start 启动代理后访问。')
}

export async function fallbackDistrictDetail(sourceId: string, cityCode: string, districtId: string): Promise<DistrictDetailResponse> {
  const overview = await fallbackOverview(sourceId, cityCode)
  const district = overview.districts.find((d) => d.id === districtId) ?? overview.districts[0]
  return {
    source: overview.source,
    district,
    communities: overview.communities.filter((c) => c.districtId === district.id),
    fetchedAt: overview.fetchedAt,
  }
}

export async function fallbackCompareSources(
  cityCode: string,
  sourceIds: string[],
  customSource?: CustomSourceConfig | null
): Promise<CompareSourcesResponse> {
  const results: CompareSourceItem[] = await Promise.all(
    sourceIds.map(async (sourceId) => {
      const started = Date.now()
      try {
        const d = await fallbackOverview(sourceId, cityCode, customSource)
        return {
          sourceId,
          ok: true,
          latencyMs: Date.now() - started,
          source: d.source,
          city: d.city,
          districtCount: d.districts.length,
          communityCount: d.communities.length,
          trend: d.trend,
          fetchedAt: d.fetchedAt,
        }
      } catch (e) {
        const meta = STATIC_SOURCES.find((s) => s.id === sourceId) ?? STATIC_SOURCES[0]
        return {
          sourceId,
          ok: false,
          latencyMs: Date.now() - started,
          source: meta,
          error: e instanceof Error ? e.message : '不可用',
        }
      }
    })
  )
  return { city: cityCode, results, fetchedAt: new Date().toISOString() }
}

export async function fallbackHealth(
  sourceId: string,
  cityCode: string,
  customSource?: CustomSourceConfig | null
): Promise<HealthResult> {
  const started = Date.now()
  try {
    const d = await fallbackOverview(sourceId, cityCode, customSource)
    return {
      ok: true,
      sourceId,
      latencyMs: Date.now() - started,
      avg: d.city.avg,
      unit: d.city.unit,
      month: d.city.month,
    }
  } catch (e) {
    return {
      ok: false,
      sourceId,
      latencyMs: Date.now() - started,
      error: e instanceof Error ? e.message : '不可用',
    }
  }
}
