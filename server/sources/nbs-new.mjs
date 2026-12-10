// 国家统计局 70 个大中城市新建商品住宅销售价格指数（官方公开数据接口）
import { CITIES, getCity } from '../cities.mjs'

export const NBS_NEW_META = {
  id: 'nbs_new',
  name: '统计局 70 城新房指数',
  shortName: '统计局新房',
  badge: '官方新房',
  description: '直连国家统计局公开数据接口，获取 70 个大中城市新建商品住宅销售价格环比/同比指数（上月=100、上年同月=100）。',
  unit: '指数(上月=100)',
  isLive: true,
  supportsCities: CITIES.map((c) => c.code),
  supportsDistrictDetail: false,
}

const NBS_API = 'https://data.stats.gov.cn/easyquery.htm'

async function queryNbs(dbcode, regCode, zbCode) {
  const dfwds = JSON.stringify([
    { wdcode: 'zb', valuecode: zbCode },
    { wdcode: 'reg', valuecode: regCode },
    { wdcode: 'sj', valuecode: 'LAST13' },
  ])
  const url = `${NBS_API}?m=QueryData&dbcode=${dbcode}&rowcode=zb&colcode=sj&wds=${encodeURIComponent(
    JSON.stringify([{ wdcode: 'reg', valuecode: regCode }])
  )}&dfwds=${encodeURIComponent(dfwds)}`

  const res = await fetch(url, {
    headers: { accept: 'application/json' },
    signal: AbortSignal.timeout(10000),
  })
  if (!res.ok) throw new Error(`统计局新房接口响应异常 (HTTP ${res.status})`)
  return res.json()
}

export async function fetchNbsNewOverview(cityCode = 'cq') {
  const city = getCity(cityCode)
  // A01080101: 70个大中城市新建商品住宅销售价格指数(上月=100)
  // A01080102: 70个大中城市新建商品住宅销售价格指数(上年同月=100)
  const [momJson, yoyJson] = await Promise.all([
    queryNbs('csyd', city.nbsCode, 'A01080101'),
    queryNbs('csyd', city.nbsCode, 'A01080102').catch(() => null),
  ])

  const nodes = momJson?.returndata?.datanodes ?? []
  const yoyNodes = yoyJson?.returndata?.datanodes ?? []
  const yoyMap = new Map()
  for (const n of yoyNodes) {
    const sj = n.wds?.find((w) => w.wdcode === 'sj')?.valuecode
    if (sj && n.data?.hasdata) yoyMap.set(sj, Number(n.data.data))
  }

  const series = nodes
    .filter((n) => n.data?.hasdata)
    .map((n) => {
      const sj = n.wds?.find((w) => w.wdcode === 'sj')?.valuecode ?? ''
      const idxVal = Number(n.data.data)
      const mom = Number((idxVal - 100).toFixed(2))
      const yoyIdx = yoyMap.get(sj)
      const yoy = yoyIdx ? Number((yoyIdx - 100).toFixed(2)) : null
      const date = sj.length === 6 ? `${sj.slice(0, 4)}-${sj.slice(4, 6)}` : sj
      return { sj, date, avg: idxVal, mom, yoy }
    })
    .sort((a, b) => a.sj.localeCompare(b.sj))

  if (series.length === 0) {
    throw new Error(`国家统计局暂未返回 ${city.name} 的近期新建商品住宅价格指数`)
  }

  const latest = series[series.length - 1]
  return {
    source: NBS_NEW_META,
    city: {
      code: city.code,
      name: city.name,
      avg: latest.avg,
      mom: latest.mom,
      yoy: latest.yoy,
      month: latest.date,
      unit: NBS_NEW_META.unit,
    },
    trend: series.map(({ date, avg, mom }) => ({ date, avg, mom })),
    districts: [],
    communities: [],
    notice: '国家统计局公布的是城市级月度新建商品住宅官方指数（上月=100），可与二手房指数同屏对比。',
    fetchedAt: new Date().toISOString(),
  }
}
