import type { CompareTarget, CustomSourceConfig, ThemeMode, WatchItem } from './types'

const KEYS = {
  prefs: 'fj_prefs_v2',
  watchlist: 'fj_watchlist_v2',
  compare: 'fj_compare_v2',
  customSource: 'fj_custom_source_v2',
}

export interface UserPrefs {
  city: string
  sourceId: string
  theme: ThemeMode
}

const VALID_SOURCES = new Set(['cq_real', 'cq_hot', 'china_10', 'custom'])

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function writeJson(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // 忽略隐私模式写入失败
  }
}

export function loadPrefs(): UserPrefs {
  const saved = readJson<UserPrefs>(KEYS.prefs, {
    city: 'cq',
    sourceId: 'cq_real',
    theme: 'dark',
  })
  // 自动迁移旧版已下线的代理源 ID 到默认的重庆实景全量源
  if (!VALID_SOURCES.has(saved.sourceId)) {
    saved.sourceId = saved.city === 'cq' ? 'cq_real' : 'china_10'
  }
  return saved
}

export function savePrefs(prefs: UserPrefs) {
  writeJson(KEYS.prefs, prefs)
}

export function loadWatchlist(): WatchItem[] {
  return readJson<WatchItem[]>(KEYS.watchlist, [])
}

export function saveWatchlist(items: WatchItem[]) {
  writeJson(KEYS.watchlist, items)
}

export function loadCompareTargets(): CompareTarget[] {
  return readJson<CompareTarget[]>(KEYS.compare, [])
}

export function saveCompareTargets(items: CompareTarget[]) {
  writeJson(KEYS.compare, items)
}

export function loadCustomSource(): CustomSourceConfig | null {
  return readJson<CustomSourceConfig | null>(KEYS.customSource, null)
}

export function saveCustomSource(cfg: CustomSourceConfig | null) {
  if (!cfg) {
    try {
      localStorage.removeItem(KEYS.customSource)
    } catch {
      /* ignore */
    }
    return
  }
  writeJson(KEYS.customSource, cfg)
}
