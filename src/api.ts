import {
  fallbackCompareSources,
  fallbackDistrictDetail,
  fallbackHealth,
  fallbackOverview,
  STATIC_CITIES,
  STATIC_SOURCES,
} from './staticFallback'
import type {
  CityOption,
  CompareSourcesResponse,
  CustomSourceConfig,
  DistrictDetailResponse,
  HealthResult,
  OverviewResponse,
  SourceMeta,
} from './types'

async function getJson<T>(url: string, signal?: AbortSignal): Promise<{ ok: true; data: T } | { ok: false; notApi: boolean; error: string }> {
  try {
    const res = await fetch(url, { signal, headers: { accept: 'application/json' } })
    const ct = res.headers.get('content-type') || ''
    if (!ct.includes('application/json')) {
      return { ok: false, notApi: true, error: `非 JSON 响应 (HTTP ${res.status})` }
    }
    const data = await res.json().catch(() => ({}))
    if (!res.ok) {
      return { ok: false, notApi: res.status === 404, error: data?.error || `请求失败 (HTTP ${res.status})` }
    }
    return { ok: true, data: data as T }
  } catch (err) {
    if (signal?.aborted) throw err
    return { ok: false, notApi: true, error: err instanceof Error ? err.message : '网络请求失败' }
  }
}

export async function fetchMeta(): Promise<{ cities: CityOption[]; sources: SourceMeta[]; serverTime: string }> {
  const res = await getJson<{ cities: CityOption[]; sources: SourceMeta[]; serverTime: string }>('/api/meta')
  if (res.ok) return res.data
  return { cities: STATIC_CITIES, sources: STATIC_SOURCES, serverTime: new Date().toISOString() }
}

export async function fetchOverview(params: {
  sourceId: string
  city: string
  refresh?: boolean
  customSource?: CustomSourceConfig | null
  signal?: AbortSignal
}): Promise<OverviewResponse> {
  const q = new URLSearchParams({
    source: params.sourceId,
    city: params.city,
  })
  if (params.refresh) q.set('refresh', '1')
  if (params.sourceId === 'custom' && params.customSource) {
    q.set('customUrl', params.customSource.url)
    q.set('customName', params.customSource.name)
  }
  const res = await getJson<OverviewResponse>(`/api/overview?${q.toString()}`, params.signal)
  if (res.ok) return res.data
  if (res.notApi) return fallbackOverview(params.sourceId, params.city, params.customSource)
  throw new Error(res.error)
}

export async function fetchDistrictDetail(params: {
  sourceId: string
  city: string
  districtId: string
  refresh?: boolean
  signal?: AbortSignal
}): Promise<DistrictDetailResponse> {
  const q = new URLSearchParams({
    source: params.sourceId,
    city: params.city,
    id: params.districtId,
  })
  if (params.refresh) q.set('refresh', '1')
  const res = await getJson<DistrictDetailResponse>(`/api/district?${q.toString()}`, params.signal)
  if (res.ok) return res.data
  if (res.notApi) return fallbackDistrictDetail(params.sourceId, params.city, params.districtId)
  throw new Error(res.error)
}

export async function fetchCompareSources(params: {
  city: string
  sourceIds: string[]
  customSource?: CustomSourceConfig | null
  signal?: AbortSignal
}): Promise<CompareSourcesResponse> {
  const q = new URLSearchParams({
    city: params.city,
    sources: params.sourceIds.join(','),
  })
  if (params.customSource?.url) {
    q.set('customUrl', params.customSource.url)
    q.set('customName', params.customSource.name)
  }
  const res = await getJson<CompareSourcesResponse>(`/api/compare-sources?${q.toString()}`, params.signal)
  if (res.ok) return res.data
  if (res.notApi) return fallbackCompareSources(params.city, params.sourceIds, params.customSource)
  throw new Error(res.error)
}

export async function checkSourceHealth(params: {
  sourceId: string
  city: string
  customSource?: CustomSourceConfig | null
}): Promise<HealthResult> {
  const q = new URLSearchParams({
    source: params.sourceId,
    city: params.city,
  })
  if (params.sourceId === 'custom' && params.customSource) {
    q.set('customUrl', params.customSource.url)
    q.set('customName', params.customSource.name)
  }
  const res = await getJson<HealthResult>(`/api/health?${q.toString()}`)
  if (res.ok) return res.data
  return fallbackHealth(params.sourceId, params.city, params.customSource)
}
