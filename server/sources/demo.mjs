// 内置基准演示数据源：覆盖 10 个核心城市的 12 个月走势、区县、商圈与小区，零延迟且永不离线
import { CITIES, getCity } from '../cities.mjs'

export const DEMO_META = {
  id: 'demo',
  name: '基准行情演示源',
  shortName: '演示源',
  badge: '离线可用',
  description: '内置 10 城 12 个月完整走势、区县与小区行情数据，适合离线预览、功能体验与多源对比基准。',
  unit: '元/㎡',
  isLive: false,
  supportsCities: CITIES.map((c) => c.code),
  supportsDistrictDetail: true,
}

const CITY_DISTRICTS = {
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
    ['璧山区', 0.66, ['绿岛新区', '老城区', '枫香湖']],
    ['江津区', 0.61, ['滨江新城', '双福', '几江']],
  ],
  cd: [
    ['高新区', 1.56, ['金融城', '大源', '中和', '新川']],
    ['锦江区', 1.48, ['攀成钢', '春熙路', '三圣乡', '东大路']],
    ['青羊区', 1.42, ['浣花溪', '青羊新城', '骡马市', '光华']],
    ['武侯区', 1.29, ['桐梓林', '武侯新城', '红牌楼', '玉林']],
    ['天府新区', 1.38, ['麓湖', '锦江生态带', '华阳', '兴隆湖']],
    ['成华区', 1.18, ['建设路', '万年场', '东郊记忆', '理工大']],
    ['金牛区', 1.12, ['国宾', '茶店子', '九里堤']],
    ['双流区', 0.94, ['怡心湖', '东升', '航空港']],
    ['龙泉驿区', 0.86, ['大面', '东安湖', '龙泉城区']],
    ['温江区', 0.82, ['光华新城', '大学城', '海峡科技园']],
  ],
  bj: [
    ['西城区', 1.85, ['金融街', '德胜', '月坛', '广安门']],
    ['海淀区', 1.58, ['中关村', '万柳', '上地', '清河']],
    ['东城区', 1.68, ['和平里', '东直门', '崇文门', '广渠门']],
    ['朝阳区', 1.16, ['望京', '国贸', '朝青', '太阳宫']],
    ['丰台区', 0.96, ['丽泽', '科技园', '方庄', '草桥']],
    ['石景山区', 0.86, ['鲁谷', '苹果园', '古城']],
    ['昌平区', 0.72, ['回龙观', '天通苑', '沙河']],
    ['通州区', 0.74, ['运河核心', '梨园', '物资学院']],
    ['大兴区', 0.69, ['亦庄', '黄村', '西红门']],
  ],
  sh: [
    ['静安区', 1.48, ['南京西路', '大宁', '苏河湾', '曹家渡']],
    ['黄浦区', 1.62, ['新天地', '陆家浜', '打浦桥', '人民广场']],
    ['徐汇区', 1.46, ['徐家汇', '徐汇滨江', '田林', '衡山路']],
    ['长宁区', 1.28, ['古北', '中山公园', '虹桥', '天山']],
    ['浦东新区', 1.06, ['陆家嘴', '前滩', '张江', '联洋']],
    ['杨浦区', 1.12, ['五角场', '新江湾城', '东外滩']],
    ['闵行区', 0.96, ['莘庄', '七宝', '古美', '浦江']],
    ['普陀区', 1.08, ['长风', '真如', '万里']],
    ['宝山区', 0.76, ['大华', '顾村', '淞宝']],
  ],
  gz: [
    ['天河区', 1.62, ['珠江新城', '金融城', '天河北', '牛奶厂']],
    ['越秀区', 1.54, ['东山口', '东风东', '淘金', '农讲所']],
    ['海珠区', 1.32, ['琶洲', '滨江东', '工业大道', '中大']],
    ['荔湾区', 1.12, ['广钢新城', '白鹅潭', '中山八']],
    ['白云区', 0.96, ['白云新城', '嘉禾望岗', '同和']],
    ['番禺区', 0.94, ['万博', '华南板块', '市桥']],
    ['黄埔区', 0.98, ['科学城', '老黄埔', '知识城']],
    ['南沙区', 0.64, ['明珠湾', '蕉门河', '南沙湾']],
  ],
  sz: [
    ['南山区', 1.52, ['后海', '科技园', '前海', '蛇口']],
    ['福田区', 1.38, ['香蜜湖', '车公庙', '百花', '梅林']],
    ['宝安区', 1.06, ['宝安中心', '碧海', '西乡', '沙井']],
    ['罗湖区', 0.98, ['翠竹', '百仕达', '莲塘']],
    ['龙华区', 0.94, ['红山', '上塘', '民治', '观澜']],
    ['龙岗区', 0.68, ['大运', '坂田', '布吉', '中心城']],
    ['光明区', 0.72, ['凤凰城', '光明中心', '公明']],
  ],
  hz: [
    ['上城区', 1.46, ['钱江新城', '南星桥', '城东新城']],
    ['西湖区', 1.42, ['文教', '申花', '之江', '蒋村']],
    ['滨江区', 1.36, ['奥体', '区政府', '长河', '浦沿']],
    ['拱墅区', 1.24, ['申花', '桥西', '运河新城', '东新']],
    ['余杭区', 1.06, ['未来科技城', '良渚', '闲林']],
    ['萧山区', 0.98, ['钱江世纪城', '市北', '湘湖']],
    ['钱塘区', 0.76, ['金沙湖', '下沙沿江', '大江东']],
  ],
  wh: [
    ['武昌区', 1.34, ['中南', '沙湖', '徐东', '水果湖']],
    ['江岸区', 1.28, ['二七滨江', '后湖', '香港路']],
    ['江汉区', 1.22, ['西北湖', '王家墩', '常青']],
    ['洪山区', 1.06, ['光谷', '南湖', '白沙洲']],
    ['汉阳区', 0.96, ['四新', '钟家村', '王家湾']],
    ['东湖高新', 1.18, ['光谷东', '关山大道', '金融港']],
    ['东西湖区', 0.78, ['金银湖', '吴家山', '常青花园']],
  ],
  xa: [
    ['高新区', 1.46, ['锦业路', '软件新城', '科技路', '丝路软件城']],
    ['曲江新区', 1.42, ['曲江一期', '曲江二期', '大明宫']],
    ['雁塔区', 1.18, ['小寨', '电视塔', '电子城']],
    ['碑林区', 1.14, ['南稍门', '太乙路', '环城南路']],
    ['未央区', 0.98, ['经开', '龙首原', '大明宫北']],
    ['浐灞生态区', 1.02, ['浐灞半岛', '世博园', '奥体']],
    ['长安区', 0.92, ['航天基地', '大学城', '韦曲']],
  ],
  nj: [
    ['建邺区', 1.56, ['河西中', '河西南', '奥体', '江心洲']],
    ['鼓楼区', 1.42, ['龙江', '鼓楼滨江', '新街口']],
    ['玄武区', 1.36, ['珠江路', '紫金山', '新庄']],
    ['秦淮区', 1.24, ['南部新城', '夫子庙', '月牙湖']],
    ['雨花台区', 1.08, ['软件谷', '中央科创区', '板桥']],
    ['江宁区', 0.88, ['百家湖', '九龙湖', '东山']],
    ['浦口区', 0.84, ['江北核心区', '桥北', '江浦']],
  ],
}

const COMMUNITY_SUFFIXES = ['御府', '云境', '澜湾', '悦府', '天誉', '金茂府', '翡翠城', '学府里']

function hash(str) {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return Math.abs(h)
}

function seededFloat(seed, min, max) {
  const x = Math.sin(seed * 9301 + 49297) * 233280
  const frac = x - Math.floor(x)
  return min + frac * (max - min)
}

function buildMonths(count = 12) {
  const now = new Date()
  const months = []
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    months.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`)
  }
  return months
}

function buildTrend(basePrice, seed, months) {
  const points = []
  let price = Math.round(basePrice * seededFloat(seed + 1, 1.01, 1.07))
  for (let i = 0; i < months.length; i++) {
    const delta = seededFloat(seed + i * 17, -0.018, 0.015)
    if (i > 0) price = Math.round(price * (1 + delta))
    const prev = i > 0 ? points[i - 1].avg : Math.round(price / (1 + delta))
    const mom = Number((((price - prev) / prev) * 100).toFixed(2))
    points.push({ date: months[i], avg: price, mom })
  }
  // 最后一个点贴近目标均价
  const last = points[points.length - 1]
  const prev = points[points.length - 2]
  last.avg = Math.round(basePrice)
  last.mom = Number((((last.avg - prev.avg) / prev.avg) * 100).toFixed(2))
  return points
}

export async function fetchDemoOverview(cityCode = 'cq') {
  const city = getCity(cityCode)
  const months = buildMonths(12)
  const citySeed = hash(`demo:${city.code}`)
  const trend = buildTrend(city.baseAvg, citySeed, months)
  const latest = trend[trend.length - 1]
  const first = trend[0]
  const yoy = Number((((latest.avg - first.avg) / first.avg) * 100).toFixed(2))

  const rawDistricts = CITY_DISTRICTS[city.code] ?? CITY_DISTRICTS.cq
  const districts = rawDistricts.map(([name, ratio, areaNames], idx) => {
    const dSeed = hash(`demo:${city.code}:${name}`)
    const avg = Math.round(city.baseAvg * ratio)
    const dTrend = buildTrend(avg, dSeed, months)
    const dLatest = dTrend[dTrend.length - 1]
    const dPrev = dTrend[dTrend.length - 2]
    const dYoy = Number((((dLatest.avg - dTrend[0].avg) / dTrend[0].avg) * 100).toFixed(2))
    const areas = areaNames.map((aName, aIdx) => {
      const aSeed = hash(`demo:${city.code}:${name}:${aName}`)
      const aAvg = Math.round(avg * seededFloat(aSeed, 0.9, 1.16))
      const aMom = Number(seededFloat(aSeed + 3, -2.4, 2.2).toFixed(2))
      return { id: `${city.code}-a-${idx}-${aIdx}`, name: aName, avg: aAvg, mom: aMom }
    })
    return {
      id: `${city.code}-d-${idx + 1}`,
      name,
      avg: dLatest.avg,
      prevAvg: dPrev.avg,
      mom: dLatest.mom,
      yoy: dYoy,
      areas,
      trend: dTrend,
    }
  })

  const communities = []
  districts.forEach((d, dIdx) => {
    d.areas.slice(0, 3).forEach((area, aIdx) => {
      const cSeed = hash(`demo:comm:${d.id}:${area.name}`)
      const suffix = COMMUNITY_SUFFIXES[(dIdx + aIdx) % COMMUNITY_SUFFIXES.length]
      const cAvg = Math.round(area.avg * seededFloat(cSeed, 0.92, 1.15))
      const cMom = Number(seededFloat(cSeed + 9, -3.6, 3.4).toFixed(2))
      const cYoy = Number(seededFloat(cSeed + 13, -7.2, 5.1).toFixed(2))
      communities.push({
        id: `${city.code}-c-${dIdx + 1}-${aIdx + 1}`,
        name: `${area.name}·${suffix}`,
        district: d.name,
        districtId: d.id,
        area: area.name,
        avg: cAvg,
        mom: cMom,
        yoy: cYoy,
        saleCount: Math.round(seededFloat(cSeed + 21, 18, 190)),
        followers: Math.round(seededFloat(cSeed + 29, 120, 2600)),
        trend: buildTrend(cAvg, cSeed + 37, months.slice(-6)),
      })
    })
  })

  return {
    source: DEMO_META,
    city: {
      code: city.code,
      name: city.name,
      avg: latest.avg,
      mom: latest.mom,
      yoy,
      month: latest.date,
      unit: DEMO_META.unit,
    },
    trend,
    districts,
    communities,
    fetchedAt: new Date().toISOString(),
  }
}

export async function fetchDemoDistrictDetail(cityCode, districtId) {
  const overview = await fetchDemoOverview(cityCode)
  const district = overview.districts.find((d) => String(d.id) === String(districtId)) ?? overview.districts[0]
  const communities = overview.communities.filter((c) => String(c.districtId) === String(district.id))
  return {
    source: DEMO_META,
    district,
    communities,
    fetchedAt: new Date().toISOString(),
  }
}
