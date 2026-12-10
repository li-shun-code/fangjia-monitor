import type { CityOption, SourceMeta, TabId, ThemeMode } from '../types'

interface TopBarProps {
  cities: CityOption[]
  city: string
  onCityChange: (code: string) => void
  sources: SourceMeta[]
  sourceId: string
  onSourceChange: (id: string) => void
  onOpenSourceManager: () => void
  tab: TabId
  onTabChange: (tab: TabId) => void
  loading: boolean
  fetchedAt?: string
  fromCache?: boolean
  onRefresh: () => void
  theme: ThemeMode
  onToggleTheme: () => void
  watchCount: number
  alertCount: number
  compareCount: number
}

function formatTime(iso?: string) {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
}

export function TopBar({
  cities,
  city,
  onCityChange,
  sources,
  sourceId,
  onSourceChange,
  onOpenSourceManager,
  tab,
  onTabChange,
  loading,
  fetchedAt,
  fromCache,
  onRefresh,
  theme,
  onToggleTheme,
  watchCount,
  alertCount,
  compareCount,
}: TopBarProps) {
  return (
    <header className="topbar-wrap">
      <div className="topbar-main">
        <div className="brand-group">
          <div className="brand-logo" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path
                d="M3 17l5-6 4 4 7-9"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="19" cy="6" r="2.2" fill="currentColor" />
            </svg>
          </div>
          <div>
            <h1 className="brand-title">房价实时看板</h1>
            <p className="brand-sub">按需实时拉取 · 多数据源切换与走势追踪</p>
          </div>
        </div>

        <div className="controls-group">
          <label className="control-pill" aria-label="选择城市">
            <span className="pill-label">城市</span>
            <select
              value={city}
              onChange={(e) => onCityChange(e.target.value)}
              className="city-select"
            >
              {cities.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            className={`icon-btn ${loading ? 'spinning' : ''}`}
            onClick={onRefresh}
            disabled={loading}
            title="绕过缓存，强制实时拉取最新行情"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M21 12a9 9 0 1 1-2.64-6.36" strokeLinecap="round" />
              <path d="M21 3v6h-6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span>{loading ? '更新中' : '刷新'}</span>
          </button>

          <button
            type="button"
            className="icon-btn"
            onClick={onToggleTheme}
            title={theme === 'dark' ? '切换浅色主题' : '切换深色主题'}
            aria-label="切换主题"
          >
            {theme === 'dark' ? '☀️' : '🌙'}
          </button>
        </div>
      </div>

      {/* 第二行：数据源切换条 + 主导航 */}
      <div className="topbar-sub">
        <div className="source-bar" role="group" aria-label="数据源切换">
          <span className="source-bar-label">数据源</span>
          <div className="source-pills">
            {sources.map((s) => {
              const active = s.id === sourceId
              const unsupported = !s.supportsCities.includes(city)
              return (
                <button
                  key={s.id}
                  type="button"
                  className={`source-pill ${active ? 'active' : ''} ${unsupported ? 'muted-pill' : ''}`}
                  onClick={() => onSourceChange(s.id)}
                  title={`${s.name}：${s.description}`}
                >
                  <span className={`dot ${s.isLive ? 'live' : 'local'}`} />
                  <span>{s.shortName}</span>
                  <span className="source-badge">{s.badge}</span>
                </button>
              )
            })}
            <button
              type="button"
              className="source-pill manage-pill"
              onClick={onOpenSourceManager}
              title="检测各数据源状态或接入自定义 JSON 数据源"
            >
              ⚙ 管理/自定义源
            </button>
          </div>
          {fetchedAt && (
            <span className="sync-meta">
              {fromCache ? '缓存' : '实时'} · {formatTime(fetchedAt)}
            </span>
          )}
        </div>

        <nav className="nav-tabs" aria-label="功能导航">
          <button
            type="button"
            className={`nav-tab ${tab === 'overview' ? 'active' : ''}`}
            onClick={() => onTabChange('overview')}
          >
            行情总览
          </button>
          <button
            type="button"
            className={`nav-tab ${tab === 'explore' ? 'active' : ''}`}
            onClick={() => onTabChange('explore')}
          >
            区域与小区
          </button>
          <button
            type="button"
            className={`nav-tab ${tab === 'compare' ? 'active' : ''}`}
            onClick={() => onTabChange('compare')}
          >
            多维对比
            {compareCount > 0 && <span className="tab-count">{compareCount}</span>}
          </button>
          <button
            type="button"
            className={`nav-tab ${tab === 'watchlist' ? 'active' : ''}`}
            onClick={() => onTabChange('watchlist')}
          >
            我的自选
            {watchCount > 0 && <span className="tab-count">{watchCount}</span>}
            {alertCount > 0 && <span className="tab-alert" title={`${alertCount} 条触发预警`}>{alertCount}</span>}
          </button>
        </nav>
      </div>
    </header>
  )
}
