import { useCallback, useEffect, useMemo, useState } from 'react'
import { fetchMeta, fetchOverview } from './api'
import { DistrictDrawer } from './components/DistrictDrawer'
import { SourceManagerModal } from './components/SourceManagerModal'
import { TopBar } from './components/TopBar'
import {
  loadCompareTargets,
  loadCustomSource,
  loadPrefs,
  loadWatchlist,
  saveCompareTargets,
  saveCustomSource,
  savePrefs,
  saveWatchlist,
} from './storage'
import type {
  CityOption,
  CompareTarget,
  CustomSourceConfig,
  DistrictItem,
  OverviewResponse,
  SourceMeta,
  TabId,
  ThemeMode,
  WatchItem,
} from './types'
import { Compare } from './views/Compare'
import { Explore } from './views/Explore'
import { Overview } from './views/Overview'
import { evaluateAlert, Watchlist } from './views/Watchlist'

const FALLBACK_CITIES: CityOption[] = [
  { code: 'cq', name: '重庆' },
  { code: 'cd', name: '成都' },
  { code: 'bj', name: '北京' },
  { code: 'sh', name: '上海' },
  { code: 'gz', name: '广州' },
  { code: 'sz', name: '深圳' },
  { code: 'hz', name: '杭州' },
  { code: 'wh', name: '武汉' },
  { code: 'xa', name: '西安' },
  { code: 'nj', name: '南京' },
]

export function App() {
  const initPrefs = useMemo(() => loadPrefs(), [])
  const [cities, setCities] = useState<CityOption[]>(FALLBACK_CITIES)
  const [builtinSources, setBuiltinSources] = useState<SourceMeta[]>([])
  const [city, setCity] = useState(initPrefs.city)
  const [sourceId, setSourceId] = useState(initPrefs.sourceId)
  const [theme, setTheme] = useState<ThemeMode>(initPrefs.theme)
  const [tab, setTab] = useState<TabId>('overview')
  const [compareMode, setCompareMode] = useState<'sources' | 'entities'>('sources')

  const [customSource, setCustomSource] = useState<CustomSourceConfig | null>(() => loadCustomSource())
  const [watchlist, setWatchlist] = useState<WatchItem[]>(() => loadWatchlist())
  const [compareTargets, setCompareTargets] = useState<CompareTarget[]>(() => loadCompareTargets())

  const [data, setData] = useState<OverviewResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [refreshTick, setRefreshTick] = useState(0)
  const [forceRefresh, setForceRefresh] = useState(false)

  const [sourceModalOpen, setSourceModalOpen] = useState(false)
  const [selectedDistrict, setSelectedDistrict] = useState<DistrictItem | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const showToast = useCallback((msg: string) => {
    setToast(msg)
    window.setTimeout(() => {
      setToast((cur) => (cur === msg ? null : cur))
    }, 2400)
  }, [])

  // 应用亮暗主题到 document
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    savePrefs({ city, sourceId, theme })
  }, [city, sourceId, theme])

  // 加载元信息
  useEffect(() => {
    fetchMeta()
      .then((meta) => {
        if (meta.cities?.length) setCities(meta.cities)
        if (meta.sources?.length) setBuiltinSources(meta.sources)
      })
      .catch(() => {})
  }, [])

  // 合并内置源与自定义源
  const allSources = useMemo<SourceMeta[]>(() => {
    if (!customSource?.url) return builtinSources
    return [
      ...builtinSources,
      {
        id: 'custom',
        name: customSource.name || '自定义源',
        shortName: customSource.name || '自定义源',
        badge: '自定义API',
        description: `用户配置的实时接口：${customSource.url}`,
        unit: '元/㎡',
        isLive: true,
        supportsCities: cities.map((c) => c.code),
        supportsDistrictDetail: false,
      },
    ]
  }, [builtinSources, customSource, cities])

  // 实时加载城市行情
  useEffect(() => {
    const ac = new AbortController()
    setLoading(true)
    setError(null)
    fetchOverview({
      sourceId,
      city,
      refresh: forceRefresh,
      customSource,
      signal: ac.signal,
    })
      .then((res) => {
        setData(res)
        setForceRefresh(false)
      })
      .catch((err) => {
        if (ac.signal.aborted) return
        setError(err instanceof Error ? err.message : '数据加载失败')
        setForceRefresh(false)
      })
      .finally(() => {
        if (!ac.signal.aborted) setLoading(false)
      })
    return () => ac.abort()
  }, [sourceId, city, customSource, refreshTick, forceRefresh])

  const cityName = useMemo(() => cities.find((c) => c.code === city)?.name ?? '重庆', [cities, city])

  // 自选管理
  const makeKey = (kind: 'district' | 'community', id: string) => `${city}:${kind}:${id}`
  const isWatched = useCallback(
    (kind: 'district' | 'community', id: string) => watchlist.some((w) => w.key === makeKey(kind, id)),
    [watchlist, city]
  )
  const isCompared = useCallback(
    (kind: 'district' | 'community', id: string) => compareTargets.some((c) => c.key === makeKey(kind, id)),
    [compareTargets, city]
  )

  const handleToggleWatch = (item: { kind: 'district' | 'community'; id: string; name: string; district?: string }) => {
    const key = makeKey(item.kind, item.id)
    setWatchlist((prev) => {
      const exists = prev.some((w) => w.key === key)
      const next = exists
        ? prev.filter((w) => w.key !== key)
        : [
            {
              key,
              kind: item.kind,
              id: item.id,
              name: item.name,
              cityCode: city,
              cityName,
              district: item.district,
              addedAt: new Date().toISOString(),
            },
            ...prev,
          ]
      saveWatchlist(next)
      showToast(exists ? `已取消自选「${item.name}」` : `已加入自选「${item.name}」`)
      return next
    })
  }

  const handleUpdateAlert = (key: string, patch: { targetPrice?: number | null; dropAlertPct?: number | null }) => {
    setWatchlist((prev) => {
      const next = prev.map((w) => (w.key === key ? { ...w, ...patch } : w))
      saveWatchlist(next)
      return next
    })
  }

  const handleRemoveWatch = (key: string) => {
    setWatchlist((prev) => {
      const next = prev.filter((w) => w.key !== key)
      saveWatchlist(next)
      return next
    })
  }

  const handleToggleCompare = (item: { kind: 'district' | 'community'; id: string; name: string; district?: string }) => {
    const key = makeKey(item.kind, item.id)
    setCompareTargets((prev) => {
      const exists = prev.some((c) => c.key === key)
      if (exists) {
        const next = prev.filter((c) => c.key !== key)
        saveCompareTargets(next)
        showToast(`已移出对比「${item.name}」`)
        return next
      }
      const sameCityCount = prev.filter((c) => c.cityCode === city).length
      if (sameCityCount >= 4) {
        showToast('单城最多同时对比 4 个标的，请先移除一个')
        return prev
      }
      const next: CompareTarget[] = [
        ...prev,
        { key, kind: item.kind, id: item.id, name: item.name, cityCode: city, district: item.district },
      ]
      saveCompareTargets(next)
      showToast(`已加入对比「${item.name}」`)
      return next
    })
  }

  const handleQuickSeedTargets = () => {
    if (!data || data.districts.length === 0) return
    const seeded: CompareTarget[] = data.districts.slice(0, 3).map((d) => ({
      key: makeKey('district', d.id),
      kind: 'district',
      id: d.id,
      name: d.name,
      cityCode: city,
    }))
    setCompareTargets((prev) => {
      const others = prev.filter((p) => p.cityCode !== city)
      const next = [...others, ...seeded]
      saveCompareTargets(next)
      return next
    })
    showToast(`已载入 ${cityName} 前 3 个区县进行对比`)
  }

  // 计算当前触发预警条数
  const alertCount = useMemo(() => {
    if (!data) return 0
    return watchlist.filter((w) => {
      if (w.cityCode !== data.city.code) return false
      const avg =
        w.kind === 'district'
          ? data.districts.find((d) => d.id === w.id)?.avg ?? null
          : data.communities.find((c) => c.id === w.id)?.avg ?? null
      const mom =
        w.kind === 'district'
          ? data.districts.find((d) => d.id === w.id)?.mom ?? null
          : data.communities.find((c) => c.id === w.id)?.mom ?? null
      return evaluateAlert(w, avg, mom).triggered
    }).length
  }, [watchlist, data])

  const cityCompareCount = useMemo(
    () => compareTargets.filter((c) => c.cityCode === city).length,
    [compareTargets, city]
  )

  return (
    <div className="app-shell">
      <TopBar
        cities={cities}
        city={city}
        onCityChange={(code) => {
          setCity(code)
          setSelectedDistrict(null)
        }}
        sources={allSources}
        sourceId={sourceId}
        onSourceChange={(id) => {
          setSourceId(id)
          setSelectedDistrict(null)
        }}
        onOpenSourceManager={() => setSourceModalOpen(true)}
        tab={tab}
        onTabChange={setTab}
        loading={loading}
        fetchedAt={data?.fetchedAt}
        fromCache={data?.fromCache}
        onRefresh={() => {
          setForceRefresh(true)
          setRefreshTick((t) => t + 1)
          showToast('正在实时拉取最新行情…')
        }}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        watchCount={watchlist.length}
        alertCount={alertCount}
        compareCount={cityCompareCount}
      />

      <main className="main-content">
        {error ? (
          <div className="card error-state">
            <h2>当前数据源拉取失败</h2>
            <p className="muted-text">{error}</p>
            <div className="error-actions">
              <button
                type="button"
                className="btn-primary"
                onClick={() => {
                  setForceRefresh(true)
                  setRefreshTick((t) => t + 1)
                }}
              >
                重试当前数据源
              </button>
              {sourceId !== 'demo' && (
                <button type="button" className="btn-secondary" onClick={() => setSourceId('demo')}>
                  切换到「基准演示源」
                </button>
              )}
              <button type="button" className="btn-ghost" onClick={() => setSourceModalOpen(true)}>
                打开数据源管理
              </button>
            </div>
          </div>
        ) : !data ? (
          <div className="card loading-state" aria-live="polite">
            <div className="spinner" />
            <p>正在实时获取 {cityName} 房价行情…</p>
          </div>
        ) : (
          <>
            {tab === 'overview' && (
              <Overview
                data={data}
                theme={theme}
                isWatched={isWatched}
                isCompared={isCompared}
                onToggleWatch={handleToggleWatch}
                onToggleCompare={handleToggleCompare}
                onSelectDistrict={setSelectedDistrict}
                onGoCompareSources={() => {
                  setCompareMode('sources')
                  setTab('compare')
                }}
              />
            )}
            {tab === 'explore' && (
              <Explore
                data={data}
                isWatched={isWatched}
                isCompared={isCompared}
                onToggleWatch={handleToggleWatch}
                onToggleCompare={handleToggleCompare}
                onSelectDistrict={setSelectedDistrict}
              />
            )}
            {tab === 'compare' && (
              <Compare
                data={data}
                sources={allSources}
                customSource={customSource}
                targets={compareTargets}
                theme={theme}
                initialMode={compareMode}
                onRemoveTarget={(key) => {
                  setCompareTargets((prev) => {
                    const next = prev.filter((c) => c.key !== key)
                    saveCompareTargets(next)
                    return next
                  })
                }}
                onClearTargets={() => {
                  setCompareTargets((prev) => {
                    const next = prev.filter((c) => c.cityCode !== city)
                    saveCompareTargets(next)
                    return next
                  })
                }}
                onQuickSeedTargets={handleQuickSeedTargets}
                onSelectSource={(id) => {
                  setSourceId(id)
                  setTab('overview')
                }}
              />
            )}
            {tab === 'watchlist' && (
              <Watchlist
                items={watchlist}
                data={data}
                onUpdateAlert={handleUpdateAlert}
                onRemove={handleRemoveWatch}
                onSwitchCity={(c) => setCity(c)}
                onSelectDistrict={setSelectedDistrict}
                onToggleCompare={handleToggleCompare}
              />
            )}
          </>
        )}
      </main>

      <footer className="app-footer">
        房价实时监控看板 · 零离线采集 · 支持多数据源实时切换与对比 · 数据仅供参考
      </footer>

      <DistrictDrawer
        district={selectedDistrict}
        cityCode={city}
        cityName={cityName}
        sourceId={sourceId}
        unit={data?.city.unit || data?.source.unit || '元/㎡'}
        theme={theme}
        allCommunities={data?.communities ?? []}
        isWatched={isWatched}
        isCompared={isCompared}
        onToggleWatch={handleToggleWatch}
        onToggleCompare={handleToggleCompare}
        onClose={() => setSelectedDistrict(null)}
      />

      <SourceManagerModal
        open={sourceModalOpen}
        onClose={() => setSourceModalOpen(false)}
        sources={allSources}
        activeSourceId={sourceId}
        city={city}
        customSource={customSource}
        onSelectSource={(id) => {
          setSourceId(id)
          showToast('已切换数据源')
        }}
        onSaveCustomSource={(cfg) => {
          setCustomSource(cfg)
          saveCustomSource(cfg)
          if (!cfg && sourceId === 'custom') setSourceId('demo')
        }}
      />

      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  )
}
