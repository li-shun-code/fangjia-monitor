// 数据源统一注册表与调度层
import { DEMO_META, fetchDemoOverview, fetchDemoDistrictDetail } from './demo.mjs'
import { NBS_META, fetchNbsOverview } from './nbs.mjs'
import { NBS_NEW_META, fetchNbsNewOverview } from './nbs-new.mjs'
import { LOCAL_ARCHIVE_META, fetchLocalArchiveOverview, fetchLocalArchiveDistrictDetail } from './local-archive.mjs'
import { fetchCustomOverview } from './custom.mjs'

export const BUILTIN_SOURCES = [
  DEMO_META,
  NBS_META,
  NBS_NEW_META,
  LOCAL_ARCHIVE_META,
]

export async function loadOverview({ sourceId = 'demo', city = 'cq', customUrl = '', customName = '' }) {
  switch (sourceId) {
    case 'nbs':
      return fetchNbsOverview(city)
    case 'nbs_new':
      return fetchNbsNewOverview(city)
    case 'local_archive':
      return fetchLocalArchiveOverview(city)
    case 'custom':
      return fetchCustomOverview(city, customUrl, customName)
    case 'demo':
    default:
      return fetchDemoOverview(city)
  }
}

export async function loadDistrictDetail({ sourceId = 'demo', city = 'cq', districtId }) {
  switch (sourceId) {
    case 'local_archive':
      return fetchLocalArchiveDistrictDetail(city, districtId)
    case 'demo':
    default:
      return fetchDemoDistrictDetail(city, districtId)
  }
}
