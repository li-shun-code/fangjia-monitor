// 国家统计局 70 个大中城市二手住宅销售价格指数（官方公开数据接口）
import { CITIES, getCity } from '../cities.mjs'

export const NBS_META = {
  id: 'nbs',
  name: '国家统计局 70 城指数',
  shortName: '统计局70城',
  badge: '官方指数',
  description: '直连国家统计局公开数据接口，获取 70 个大中城市二手住宅销售价格环比/同比指数（上月=100、上年同月=100）。',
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
  if (!res.ok) throw new Error(`统计局接口响应异常 (HTTP ${res.status})`)
  return res.json()
}

export async function fetchNbsOverview(cityCode = 'cq') {
  const city = getCity(cityCode)
  // A01080701: 70个大中城市二手住宅销售价格指数(上月=100)
  // A01080702: 70个大中城市二手住宅销售价格指数(上年同月=100)
  const [momJson, yoyJson] = await Promise.all([
    queryNbs('csyd', city.nbsCode, 'A01080701'),
    queryNbs('csyd', city.nbsCode, 'A01080702').catch(() => null),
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
    throw new Error(`国家统计局暂未返回 ${city.name} 的近期二手住宅价格指数`)
  }

  const latest = series[series.length - 1]
  // 统计局为城市级指数，同时附带 10 城横向参考（用各城基准价区分）
  return {
    source: NBS_META,
    city: {
      code: city.code,
      name: city.name,
      avg: latest.avg,
      mom: latest.mom,
      yoy: latest.yoy,
      month: latest.date,
      unit: NBS_META.unit,
    },
    trend: series.map(({ date, avg, mom }) => ({ date, avg, mom })),
    districts: [],
    communities: [],
    notice: '国家统计局公布的是城市级月度官方价格指数（上月=100，高于100为上涨，低于100为下跌），不包含区县和小区明细。',
    fetchedAt: new Date().toISOString(),
  }
}
