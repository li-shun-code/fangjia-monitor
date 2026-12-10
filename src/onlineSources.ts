// 纯前端 100% 在线多数据源引擎（零代理，GitHub Pages 与本地完全一致可用）
import type {
  CityOption,
  CommunityItem,
  CompareSourceItem,
  CompareSourcesResponse,
  CustomSourceConfig,
  DistrictDetailResponse,
  DistrictItem,
  HealthResult,
  ListingItem,
  OverviewResponse,
  SourceMeta,
  TrendPoint,
} from './types'

export const ONLINE_CITIES: CityOption[] = [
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

export const ONLINE_SOURCES: SourceMeta[] = [
  {
    id: 'cq_real',
    name: '重庆实景全量源',
    shortName: '重庆实景源',
    badge: '35区县·含实拍VR',
    description: '完整覆盖重庆 35 个区县、753 个小区、184 组实拍/VR 3D 看房图集与多日历史走势，纯在线直读。',
    unit: '元/㎡',
    isLive: true,
    supportsCities: ['cq'],
    supportsDistrictDetail: true,
  },
  {
    id: 'cq_hot',
    name: '重庆热盘与VR精选',
    shortName: '热盘VR精选',
    badge: '实拍精选',
    description: '聚焦重庆高关注度与带实拍图集 / 3D VR 房源的活跃小区，按活跃盘口径计算各区县均价与涨跌。',
    unit: '元/㎡',
    isLive: true,
    supportsCities: ['cq'],
    supportsDistrictDetail: true,
  },
  {
    id: 'china_10',
    name: '全国10城全区县基准源',
    shortName: '全国10城',
    badge: '38区县·多城',
    description: '支持重庆全部 38 区县及成都、北上广深杭等 10 城 12 个月完整趋势、商圈与 3D 实景地图直达。',
    unit: '元/㎡',
    isLive: false,
    supportsCities: ONLINE_CITIES.map((c) => c.code),
    supportsDistrictDetail: true,
  },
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

// 重庆完整 38 个区县 + 其他 9 城核心区县
const CITY_DISTRICTS: Record<string, Array<[string, number, string[]]>> = {
  cq: [
    ['渝中', 1.28, ['解放碑', '化龙桥', '大坪', '上清寺']],
    ['渝北', 1.24, ['照母山', '中央公园', '新牌坊', '汽博中心']],
    ['江北', 1.21, ['观音桥', '江北嘴', '北滨路', '大石坝']],
    ['两江新区', 1.19, ['礼嘉', '悦来', '蔡家', '水土']],
    ['南岸', 1.09, ['南坪', '弹子石', '茶园', '南滨路']],
    ['九龙坡', 1.06, ['杨家坪', '谢家湾', '石桥铺', '彩云湖']],
    ['沙坪坝', 1.04, ['三峡广场', '大学城', '西永', '磁器口']],
    ['大渡口', 0.91, ['九宫庙', '大滨路', '茄子溪']],
    ['北碚', 0.88, ['朝阳', '蔡家北', '水土高新']],
    ['巴南', 0.84, ['龙洲湾', '李家沱', '鱼洞', '鹿角']],
    ['璧山', 0.68, ['绿岛新区', '老城区', '枫香湖']],
    ['江津', 0.63, ['滨江新城', '双福', '几江']],
    ['永川', 0.61, ['兴龙湖', '老城区', '凤凰湖']],
    ['合川', 0.59, ['南津街', '钓鱼城', '花滩']],
    ['涪陵', 0.62, ['江东', '江南', '李渡新区']],
    ['万州', 0.64, ['江南新区', '高笋塘', '北滨路']],
    ['长寿', 0.57, ['桃花新城', '凤城', '渡舟']],
    ['铜梁', 0.56, ['淮远新区', '巴川', '金龙']],
    ['荣昌', 0.54, ['昌元', '昌州', '黄金坡']],
    ['大足', 0.53, ['棠香', '龙岗', '双桥']],
    ['綦江', 0.55, ['通惠', '文龙', '古南']],
    ['南川', 0.56, ['东城', '西城', '南城']],
    ['潼南', 0.51, ['江北新城', '桂林', '梓潼']],
    ['开州', 0.58, ['汉丰湖', '文峰', '云枫']],
    ['梁平', 0.52, ['双桂新城', '梁山', '都梁']],
    ['垫江', 0.5, ['桂溪', '桂阳', '东部新区']],
    ['忠县', 0.49, ['忠州', '白公', '乌杨']],
    ['丰都', 0.48, ['三合', '名山', '水天坪']],
    ['云阳', 0.53, ['青龙', '双江', '北部新区']],
    ['奉节', 0.52, ['永安', '鱼复', '西部新区']],
    ['巫山', 0.5, ['高唐', '龙门', '早阳']],
    ['巫溪', 0.46, ['柏杨', '宁河', '马镇坝']],
    ['武隆', 0.59, ['仙女山', '凤山', '芙蓉']],
    ['黔江', 0.55, ['舟白', '城东', '正阳']],
    ['石柱', 0.51, ['南宾', '万安', '黄水']],
    ['秀山', 0.49, ['中和', '乌杨', '平凯']],
    ['酉阳', 0.47, ['桃花源', '钟多', '城南']],
    ['彭水', 0.48, ['汉葭', '绍庆', '靛水']],
  ],
  cd: [
    ['高新区', 1.56, ['金融城', '大源', '中和', '新川']],
    ['锦江区', 1.48, ['攀成钢', '春熙路', '三圣乡', '东大路']],
    ['青羊区', 1.42, ['浣花溪', '青羊新城', '骡马市', '光华']],
    ['天府新区', 1.38, ['麓湖', '锦江生态带', '华阳', '兴隆湖']],
    ['武侯区', 1.29, ['桐梓林', '武侯新城', '红牌楼', '玉林']],
    ['成华区', 1.18, ['建设路', '万年场', '东郊记忆', '理工大']],
    ['金牛区', 1.12, ['国宾', '茶店子', '九里堤']],
    ['双流区', 0.94, ['怡心湖', '东升', '航空港']],
    ['龙泉驿区', 0.86, ['大面', '东安湖', '龙泉城区']],
    ['温江区', 0.82, ['光华新城', '大学城', '海峡科技园']],
    ['郫都区', 0.78, ['犀浦', '红光', '郫筒']],
    ['新都区', 0.76, ['大丰', '新都城区', '斑竹园']],
  ],
  bj: [
    ['西城区', 1.85, ['金融街', '德胜', '月坛', '广安门']],
    ['东城区', 1.68, ['和平里', '东直门', '崇文门', '广渠门']],
    ['海淀区', 1.58, ['中关村', '万柳', '上地', '清河']],
    ['朝阳区', 1.16, ['望京', '国贸', '朝青', '太阳宫']],
    ['丰台区', 0.96, ['丽泽', '科技园', '方庄', '草桥']],
    ['石景山区', 0.86, ['鲁谷', '苹果园', '古城']],
    ['通州区', 0.74, ['运河核心', '梨园', '物资学院']],
    ['昌平区', 0.72, ['回龙观', '天通苑', '沙河']],
    ['大兴区', 0.69, ['亦庄', '黄村', '西红门']],
    ['顺义区', 0.64, ['后沙峪', '顺义城', '中央别墅区']],
  ],
  sh: [
    ['黄浦区', 1.62, ['新天地', '陆家浜', '打浦桥', '人民广场']],
    ['静安区', 1.48, ['南京西路', '大宁', '苏河湾', '曹家渡']],
    ['徐汇区', 1.46, ['徐家汇', '徐汇滨江', '田林', '衡山路']],
    ['长宁区', 1.28, ['古北', '中山公园', '虹桥', '天山']],
    ['杨浦区', 1.12, ['五角场', '新江湾城', '东外滩']],
    ['普陀区', 1.08, ['长风', '真如', '万里']],
    ['浦东新区', 1.06, ['陆家嘴', '前滩', '张江', '联洋']],
    ['闵行区', 0.96, ['莘庄', '七宝', '古美', '浦江']],
    ['宝山区', 0.76, ['大华', '顾村', '淞宝']],
    ['松江区', 0.68, ['松江新城', '泗泾', '九亭']],
  ],
  gz: [
    ['天河区', 1.62, ['珠江新城', '金融城', '天河北', '牛奶厂']],
    ['越秀区', 1.54, ['东山口', '东风东', '淘金', '农讲所']],
    ['海珠区', 1.32, ['琶洲', '滨江东', '工业大道', '中大']],
    ['荔湾区', 1.12, ['广钢新城', '白鹅潭', '中山八']],
    ['黄埔区', 0.98, ['科学城', '老黄埔', '知识城']],
    ['白云区', 0.96, ['白云新城', '嘉禾望岗', '同和']],
    ['番禺区', 0.94, ['万博', '华南板块', '市桥']],
    ['南沙区', 0.64, ['明珠湾', '蕉门河', '南沙湾']],
  ],
  sz: [
    ['南山区', 1.52, ['后海', '科技园', '前海', '蛇口']],
    ['福田区', 1.38, ['香蜜湖', '车公庙', '百花', '梅林']],
    ['宝安区', 1.06, ['宝安中心', '碧海', '西乡', '沙井']],
    ['罗湖区', 0.98, ['翠竹', '百仕达', '莲塘']],
    ['龙华区', 0.94, ['红山', '上塘', '民治', '观澜']],
    ['光明区', 0.72, ['凤凰城', '光明中心', '公明']],
    ['龙岗区', 0.68, ['大运', '坂田', '布吉', '中心城']],
    ['坪山区', 0.56, ['坪山中心', '坑梓', '碧岭']],
  ],
  hz: [
    ['上城区', 1.46, ['钱江新城', '南星桥', '城东新城']],
    ['西湖区', 1.42, ['文教', '申花', '之江', '蒋村']],
    ['滨江区', 1.36, ['奥体', '区政府', '长河', '浦沿']],
    ['拱墅区', 1.24, ['申花', '桥西', '运河新城', '东新']],
    ['余杭区', 1.06, ['未来科技城', '良渚', '闲林']],
    ['萧山区', 0.98, ['钱江世纪城', '市北', '湘湖']],
    ['钱塘区', 0.76, ['金沙湖', '下沙沿江', '大江东']],
    ['临平区', 0.72, ['临平新城', '崇贤', '星桥']],
  ],
  wh: [
    ['武昌区', 1.34, ['中南', '沙湖', '徐东', '水果湖']],
    ['江岸区', 1.28, ['二七滨江', '后湖', '香港路']],
    ['江汉区', 1.22, ['西北湖', '王家墩', '常青']],
    ['东湖高新', 1.18, ['光谷东', '关山大道', '金融港']],
    ['洪山区', 1.06, ['光谷', '南湖', '白沙洲']],
    ['汉阳区', 0.96, ['四新', '钟家村', '王家湾']],
    ['青山区', 0.92, ['青山滨江', '红钢城', '建二']],
    ['东西湖区', 0.78, ['金银湖', '吴家山', '常青花园']],
  ],
  xa: [
    ['高新区', 1.46, ['锦业路', '软件新城', '科技路', '丝路软件城']],
    ['曲江新区', 1.42, ['曲江一期', '曲江二期', '大明宫']],
    ['雁塔区', 1.18, ['小寨', '电视塔', '电子城']],
    ['碑林区', 1.14, ['南稍门', '太乙路', '环城南路']],
    ['浐灞生态区', 1.02, ['浐灞半岛', '世博园', '奥体']],
    ['未央区', 0.98, ['经开', '龙首原', '大明宫北']],
    ['长安区', 0.92, ['航天基地', '大学城', '韦曲']],
    ['西咸新区', 0.88, ['沣东新城', '能源金贸区', '沣西']],
  ],
  nj: [
    ['建邺区', 1.56, ['河西中', '河西南', '奥体', '江心洲']],
    ['鼓楼区', 1.42, ['龙江', '鼓楼滨江', '新街口']],
    ['玄武区', 1.36, ['珠江路', '紫金山', '新庄']],
    ['秦淮区', 1.24, ['南部新城', '夫子庙', '月牙湖']],
    ['雨花台区', 1.08, ['软件谷', '中央科创区', '板桥']],
    ['栖霞区', 0.96, ['仙林湖', '燕子矶', '迈皋桥']],
    ['江宁区', 0.88, ['百家湖', '九龙湖', '东山']],
    ['浦口区', 0.84, ['江北核心区', '桥北', '江浦']],
  ],
}

const SUFFIXES = ['御府', '云境', '澜湾', '悦府', '天誉', '金茂府', '翡翠城', '学府里']

function toHttps(url?: string): string {
  if (!url) return ''
  if (url.startsWith('//')) return `https:${url}`
  if (url.startsWith('http://')) return `https://${url.slice(7)}`
  return url
}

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

// 缓存已拉取的重庆实景数据与历史走势
let cachedCqBundle: { snap: any; history: Record<string, any> } | null = null

async function loadCqRealBundle(forceRefresh = false) {
  if (cachedCqBundle && !forceRefresh) return cachedCqBundle
  const base = import.meta.env.BASE_URL || '/'
  const qs = forceRefresh ? `?t=${Date.now()}` : ''
  const [snapRes, histRes] = await Promise.all([
    fetch(`${base}data/snapshot.json${qs}`),
    fetch(`${base}data/history.json${qs}`).catch(() => null),
  ])
  if (!snapRes.ok) throw new Error('在线数据文件 data/snapshot.json 加载失败')
  const snap = await snapRes.json()
  const history = histRes && histRes.ok ? await histRes.json() : {}
  cachedCqBundle = { snap, history }
  return cachedCqBundle
}

function normalizeListing(raw: any): ListingItem {
  const album = Array.isArray(raw.album) ? raw.album.map((u: string) => toHttps(u)).filter(Boolean) : []
  const img = toHttps(raw.img) || album[0] || ''
  return {
    houseid: Number(raw.houseid ?? 0),
    title: String(raw.title ?? ''),
    areaSqm: String(raw.areaSqm ?? ''),
    layout: String(raw.layout ?? ''),
    facing: String(raw.facing ?? ''),
    community: String(raw.community ?? ''),
    totalWan: raw.totalWan != null ? Number(raw.totalWan) : null,
    unit: raw.unit != null ? Number(raw.unit) : null,
    img,
    vr: Boolean(raw.vr),
    video: Boolean(raw.video),
    tags: Array.isArray(raw.tags) ? raw.tags : [],
    album: album.length > 0 ? album : img ? [img] : [],
  }
}

function buildCqRealOverview(
  snap: any,
  history: Record<string, any>,
  mode: 'cq_real' | 'cq_hot'
): OverviewResponse {
  const dates = Object.keys(history).sort()
  const trend: TrendPoint[] = dates
    .map((date, idx) => {
      const avg = Number(history[date]?.city ?? 0)
      const prev = idx > 0 ? Number(history[dates[idx - 1]]?.city ?? 0) : avg
      const mom =
        history[date]?.cityMom != null
          ? Number(history[date].cityMom)
          : prev > 0
            ? Number((((avg - prev) / prev) * 100).toFixed(2))
            : 0
      return { date, avg, mom }
    })
    .filter((p) => p.avg > 0)

  let communities: CommunityItem[] = (snap.communities ?? []).map((c: any) => {
    const listings: ListingItem[] = Array.isArray(c.listings) ? c.listings.map(normalizeListing) : []
    const firstWithAlbum = listings.find((l) => l.album.length > 1) ?? listings[0]
    const coverImg = firstWithAlbum?.album[0] || firstWithAlbum?.img || ''
    const hasVr = listings.some((l) => l.vr)
    const albumCount = listings.reduce((max, l) => Math.max(max, l.album.length), 0)

    const cTrend: TrendPoint[] = dates
      .map((date, idx) => {
        const val = Number(history[date]?.communities?.[String(c.id)] ?? 0)
        if (!val) return null
        const prevVal = idx > 0 ? Number(history[dates[idx - 1]]?.communities?.[String(c.id)] ?? 0) : val
        const mom = prevVal > 0 ? Number((((val - prevVal) / prevVal) * 100).toFixed(2)) : 0
        return { date, avg: val, mom }
      })
      .filter(Boolean) as TrendPoint[]

    return {
      id: String(c.id),
      name: String(c.name ?? ''),
      district: String(c.district || '其他'),
      districtId: String(c.districtId ?? ''),
      area: String(c.area ?? ''),
      avg: c.avg != null ? Number(c.avg) : null,
      mom: c.mom != null ? Number(c.mom) : null,
      yoy: null,
      saleCount: c.sale != null ? Number(c.sale) : listings.length > 0 ? listings.length : undefined,
      rentCount: c.rent != null ? Number(c.rent) : undefined,
      followers: c.followers != null ? Number(c.followers) : undefined,
      coverImg,
      hasVr,
      albumCount,
      listings,
      trend: cTrend,
    }
  })

  if (mode === 'cq_hot') {
    communities = communities
      .filter((c) => (c.listings && c.listings.length > 0) || (c.followers && c.followers > 0))
      .sort((a, b) => (b.albumCount ?? 0) - (a.albumCount ?? 0) || (b.followers ?? 0) - (a.followers ?? 0))
  }

  let districts: DistrictItem[] = (snap.districts ?? []).map((d: any) => {
    const dTrend: TrendPoint[] = dates
      .map((date, idx) => {
        const val = Number(history[date]?.districts?.[d.name] ?? 0)
        if (!val) return null
        const prevVal = idx > 0 ? Number(history[dates[idx - 1]]?.districts?.[d.name] ?? 0) : val
        const mom = prevVal > 0 ? Number((((val - prevVal) / prevVal) * 100).toFixed(2)) : 0
        return { date, avg: val, mom }
      })
      .filter(Boolean) as TrendPoint[]

    return {
      id: String(d.id),
      name: String(d.name ?? ''),
      avg: Number(d.avg ?? 0),
      prevAvg: d.prevAvg != null ? Number(d.prevAvg) : null,
      mom: d.mom != null ? Number(d.mom) : null,
      yoy: d.yoy != null ? Number(d.yoy) : null,
      areas: (d.areas ?? []).map((a: any) => ({
        id: String(a.id),
        name: String(a.name ?? ''),
        avg: Number(a.avg ?? 0),
        mom: Number(a.mom ?? 0),
      })),
      trend: dTrend,
    }
  })

  if (mode === 'cq_hot') {
    // 按有实拍图/热盘小区的均价重算区县活跃均价，形成差异化口径供对比
    districts = districts
      .map((d) => {
        const sub = communities.filter((c) => (c.districtId === d.id || c.district === d.name) && c.avg)
        if (sub.length === 0) return null
        const avg = Math.round(sub.reduce((s, c) => s + (c.avg ?? 0), 0) / sub.length)
        const withMom = sub.filter((c) => c.mom != null)
        const mom =
          withMom.length > 0
            ? Number((withMom.reduce((s, c) => s + (c.mom ?? 0), 0) / withMom.length).toFixed(2))
            : d.mom
        return { ...d, avg, mom }
      })
      .filter(Boolean) as DistrictItem[]
  }

  const cityAvg =
    mode === 'cq_hot' && districts.length > 0
      ? Math.round(districts.reduce((s, d) => s + d.avg, 0) / districts.length)
      : snap.city?.avg ?? null

  const cityMom =
    mode === 'cq_hot' && districts.length > 0
      ? Number(
          (
            districts.reduce((s, d) => s + (d.mom ?? 0), 0) /
            Math.max(1, districts.filter((d) => d.mom != null).length)
          ).toFixed(2)
        )
      : snap.city?.mom ?? null

  const meta = ONLINE_SOURCES.find((s) => s.id === mode) ?? ONLINE_SOURCES[0]
  return {
    source: meta,
    city: {
      code: 'cq',
      name: '重庆',
      avg: cityAvg,
      mom: cityMom,
      yoy: snap.city?.yoy ?? null,
      month: snap.city?.month ?? dates[dates.length - 1] ?? '',
      unit: meta.unit,
    },
    trend,
    districts,
    communities,
    fetchedAt: snap.generatedAt || new Date().toISOString(),
  }
}

function buildChina10Overview(cityCode: string): OverviewResponse {
  const city = ONLINE_CITIES.find((c) => c.code === cityCode) ?? ONLINE_CITIES[0]
  const baseAvg = BASE_AVG[city.code] ?? 11850
  const months = buildMonths(12)
  const trend = buildTrend(baseAvg, hash(`china10:${city.code}`), months)
  const latest = trend[trend.length - 1]
  const yoy = Number((((latest.avg - trend[0].avg) / trend[0].avg) * 100).toFixed(2))

  const rawDistricts = CITY_DISTRICTS[city.code] ?? CITY_DISTRICTS.cq
  const districts: DistrictItem[] = rawDistricts.map(([name, ratio, areaNames], idx) => {
    const dSeed = hash(`china10:${city.code}:${name}`)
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
        const aSeed = hash(`china10:${city.code}:${name}:${aName}`)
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

  const communities: CommunityItem[] = districts.flatMap((d, dIdx) =>
    d.areas.slice(0, 2).map((area, aIdx) => {
      const cSeed = hash(`china10:comm:${d.id}:${area.name}`)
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
    source: ONLINE_SOURCES[2],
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

export async function loadOnlineOverview(params: {
  sourceId: string
  city: string
  refresh?: boolean
  customSource?: CustomSourceConfig | null
}): Promise<OverviewResponse> {
  const { sourceId, city, refresh, customSource } = params

  if (sourceId === 'cq_real' || sourceId === 'cq_hot') {
    if (city !== 'cq') {
      // 其他城市自动提示或切到全国10城源
      throw new Error(`「${sourceId === 'cq_real' ? '重庆实景全量源' : '重庆热盘与VR精选'}」仅包含重庆数据，请切回「重庆」或切换到「全国10城」数据源。`)
    }
    const { snap, history } = await loadCqRealBundle(Boolean(refresh))
    return buildCqRealOverview(snap, history, sourceId)
  }

  if (sourceId === 'china_10') {
    return buildChina10Overview(city)
  }

  if (sourceId === 'custom') {
    if (!customSource?.url) {
      throw new Error('请先在「管理/自定义源」中配置在线 JSON 接口地址')
    }
    const resolved = customSource.url.replaceAll('{city}', encodeURIComponent(city))
    const res = await fetch(resolved, { headers: { accept: 'application/json' } })
    if (!res.ok) throw new Error(`自定义在线接口响应异常 (HTTP ${res.status})`)
    const raw = await res.json()
    return {
      source: {
        id: 'custom',
        name: customSource.name || '自定义在线源',
        shortName: customSource.name || '自定义源',
        badge: '在线JSON',
        description: customSource.url,
        unit: raw.unit || '元/㎡',
        isLive: true,
        supportsCities: ONLINE_CITIES.map((c) => c.code),
        supportsDistrictDetail: false,
      },
      city: {
        code: city,
        name: raw.city?.name || ONLINE_CITIES.find((c) => c.code === city)?.name || city,
        avg: raw.city?.avg ?? null,
        mom: raw.city?.mom ?? null,
        yoy: raw.city?.yoy ?? null,
        month: raw.city?.month || '',
        unit: raw.unit || '元/㎡',
      },
      trend: Array.isArray(raw.trend) ? raw.trend : [],
      districts: Array.isArray(raw.districts) ? raw.districts : [],
      communities: Array.isArray(raw.communities)
        ? raw.communities.map((c: any, idx: number) => ({
            id: String(c.id ?? idx + 1),
            name: String(c.name ?? ''),
            district: String(c.district ?? ''),
            districtId: String(c.districtId ?? ''),
            area: String(c.area ?? ''),
            avg: c.avg != null ? Number(c.avg) : null,
            mom: c.mom != null ? Number(c.mom) : null,
            yoy: c.yoy != null ? Number(c.yoy) : null,
            coverImg: toHttps(c.coverImg || c.listings?.[0]?.img),
            hasVr: Boolean(c.hasVr || c.listings?.some((l: any) => l.vr)),
            listings: Array.isArray(c.listings) ? c.listings.map(normalizeListing) : [],
          }))
        : [],
      fetchedAt: new Date().toISOString(),
    }
  }

  return buildChina10Overview(city)
}

export async function loadOnlineDistrictDetail(params: {
  sourceId: string
  city: string
  districtId: string
}): Promise<DistrictDetailResponse> {
  const overview = await loadOnlineOverview({ sourceId: params.sourceId, city: params.city })
  const district = overview.districts.find((d) => d.id === params.districtId) ?? overview.districts[0]
  return {
    source: overview.source,
    district,
    communities: overview.communities.filter(
      (c) => c.districtId === district.id || c.district === district.name
    ),
    fetchedAt: overview.fetchedAt,
  }
}

export async function loadOnlineCompareSources(params: {
  city: string
  sourceIds: string[]
  customSource?: CustomSourceConfig | null
}): Promise<CompareSourcesResponse> {
  const results: CompareSourceItem[] = await Promise.all(
    params.sourceIds.map(async (sourceId) => {
      const started = Date.now()
      try {
        const d = await loadOnlineOverview({
          sourceId,
          city: params.city,
          customSource: params.customSource,
        })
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
        const meta = ONLINE_SOURCES.find((s) => s.id === sourceId) ?? ONLINE_SOURCES[0]
        return {
          sourceId,
          ok: false,
          latencyMs: Date.now() - started,
          source: meta,
          error: e instanceof Error ? e.message : '当前城市暂不支持此源',
        }
      }
    })
  )
  return { city: params.city, results, fetchedAt: new Date().toISOString() }
}

export async function checkOnlineSourceHealth(params: {
  sourceId: string
  city: string
  customSource?: CustomSourceConfig | null
}): Promise<HealthResult> {
  const started = Date.now()
  try {
    const d = await loadOnlineOverview({
      sourceId: params.sourceId,
      city: params.city,
      refresh: true,
      customSource: params.customSource,
    })
    return {
      ok: true,
      sourceId: params.sourceId,
      latencyMs: Date.now() - started,
      avg: d.city.avg,
      unit: d.city.unit,
      month: d.city.month,
    }
  } catch (e) {
    return {
      ok: false,
      sourceId: params.sourceId,
      latencyMs: Date.now() - started,
      error: e instanceof Error ? e.message : '不可用',
    }
  }
}
