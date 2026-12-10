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
  return readJson<UserPrefs>(KEYS.prefs, {
    city: 'cq',
    sourceId: 'demo',
    theme: 'dark',
  })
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
