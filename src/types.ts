export type ThemeMode = 'dark' | 'light'
export type TabId = 'overview' | 'explore' | 'compare' | 'watchlist'

export interface CityOption {
  code: string
  name: string
}

export interface SourceMeta {
  id: string
  name: string
  shortName: string
  badge: string
  description: string
  unit: string
  isLive: boolean
  supportsCities: string[]
  supportsDistrictDetail: boolean
}

export interface TrendPoint {
  date: string
  avg: number
  mom: number
}

export interface AreaItem {
  id: string
  name: string
  avg: number
  mom: number
}

export interface DistrictItem {
  id: string
  name: string
  avg: number
  prevAvg: number | null
  mom: number | null
  yoy: number | null
  areas: AreaItem[]
  trend?: TrendPoint[]
}

export interface ListingItem {
  houseid: number
  title: string
  areaSqm: string
  layout: string
  facing: string
  community: string
  totalWan: number | null
  unit: number | null
  img: string
  vr: boolean
  video: boolean
  tags: string[]
  album: string[]
}

export interface CommunityItem {
  id: string
  name: string
  district: string
  districtId: string
  area: string
  avg: number | null
  mom: number | null
  yoy: number | null
  saleCount?: number
  rentCount?: number
  followers?: number
  coverImg?: string
  hasVr?: boolean
  albumCount?: number
  listings?: ListingItem[]
  trend?: TrendPoint[]
}

export interface CitySummary {
  code: string
  name: string
  avg: number | null
  mom: number | null
  yoy: number | null
  month: string
  unit: string
}

export interface OverviewResponse {
  source: SourceMeta
  city: CitySummary
  trend: TrendPoint[]
  districts: DistrictItem[]
  communities: CommunityItem[]
  notice?: string
  fetchedAt: string
  fromCache?: boolean
  cachedAt?: string
}

export interface DistrictDetailResponse {
  source: SourceMeta
  district: DistrictItem
  communities: CommunityItem[]
  fetchedAt: string
  fromCache?: boolean
}

export interface CompareSourceItem {
  sourceId: string
  ok: boolean
  latencyMs: number
  source: SourceMeta
  city?: CitySummary
  districtCount?: number
  communityCount?: number
  trend?: TrendPoint[]
  fetchedAt?: string
  error?: string
}

export interface CompareSourcesResponse {
  city: string
  results: CompareSourceItem[]
  fetchedAt: string
}

export interface HealthResult {
  ok: boolean
  sourceId: string
  latencyMs: number
  avg?: number | null
  unit?: string
  month?: string
  error?: string
}

export interface WatchItem {
  key: string
  kind: 'district' | 'community'
  id: string
  name: string
  cityCode: string
  cityName: string
  district?: string
  addedAt: string
  targetPrice?: number | null
  dropAlertPct?: number | null
}

export interface CompareTarget {
  key: string
  kind: 'district' | 'community'
  id: string
  name: string
  cityCode: string
  district?: string
}

export interface CustomSourceConfig {
  name: string
  url: string
}
