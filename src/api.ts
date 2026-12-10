// 纯在线数据请求层（零后端代理依赖，GitHub Pages 与本地完全一致）
import {
  checkOnlineSourceHealth,
  loadOnlineCompareSources,
  loadOnlineDistrictDetail,
  loadOnlineOverview,
  ONLINE_CITIES,
  ONLINE_SOURCES,
} from './onlineSources'
import type {
  CityOption,
  CompareSourcesResponse,
  CustomSourceConfig,
  DistrictDetailResponse,
  HealthResult,
  OverviewResponse,
  SourceMeta,
} from './types'

export async function fetchMeta(): Promise<{ cities: CityOption[]; sources: SourceMeta[]; serverTime: string }> {
  return {
    cities: ONLINE_CITIES,
    sources: ONLINE_SOURCES,
    serverTime: new Date().toISOString(),
  }
}

export async function fetchOverview(params: {
  sourceId: string
  city: string
  refresh?: boolean
  customSource?: CustomSourceConfig | null
  signal?: AbortSignal
}): Promise<OverviewResponse> {
  return loadOnlineOverview(params)
}

export async function fetchDistrictDetail(params: {
  sourceId: string
  city: string
  districtId: string
  refresh?: boolean
  signal?: AbortSignal
}): Promise<DistrictDetailResponse> {
  return loadOnlineDistrictDetail(params)
}

export async function fetchCompareSources(params: {
  city: string
  sourceIds: string[]
  customSource?: CustomSourceConfig | null
  signal?: AbortSignal
}): Promise<CompareSourcesResponse> {
  return loadOnlineCompareSources(params)
}

export async function checkSourceHealth(params: {
  sourceId: string
  city: string
  customSource?: CustomSourceConfig | null
}): Promise<HealthResult> {
  return checkOnlineSourceHealth(params)
}
