// 支持的核心城市清单及各数据源城市代码映射
export const CITIES = [
  { code: 'cq', name: '重庆', fang: 'cq', lianjia: 'cq', nbsCode: '500000', baseAvg: 11850 },
  { code: 'cd', name: '成都', fang: 'cd', lianjia: 'cd', nbsCode: '510100', baseAvg: 15620 },
  { code: 'bj', name: '北京', fang: 'bj', lianjia: 'bj', nbsCode: '110000', baseAvg: 57800 },
  { code: 'sh', name: '上海', fang: 'sh', lianjia: 'sh', nbsCode: '310000', baseAvg: 61200 },
  { code: 'gz', name: '广州', fang: 'gz', lianjia: 'gz', nbsCode: '440100', baseAvg: 34200 },
  { code: 'sz', name: '深圳', fang: 'sz', lianjia: 'sz', nbsCode: '440300', baseAvg: 58900 },
  { code: 'hz', name: '杭州', fang: 'hz', lianjia: 'hz', nbsCode: '330100', baseAvg: 31400 },
  { code: 'wh', name: '武汉', fang: 'wuhan', lianjia: 'wh', nbsCode: '420100', baseAvg: 14950 },
  { code: 'xa', name: '西安', fang: 'xian', lianjia: 'xa', nbsCode: '610100', baseAvg: 15280 },
  { code: 'nj', name: '南京', fang: 'nanjing', lianjia: 'nj', nbsCode: '320100', baseAvg: 26300 },
]

export function getCity(code = 'cq') {
  return CITIES.find((c) => c.code === code) ?? CITIES[0]
}
