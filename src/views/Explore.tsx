import { useMemo, useState } from 'react'
import { deltaClass, formatPct, formatPrice } from '../charts'
import type { DistrictItem, OverviewResponse } from '../types'

interface ExploreProps {
  data: OverviewResponse
  isWatched: (kind: 'district' | 'community', id: string) => boolean
  isCompared: (kind: 'district' | 'community', id: string) => boolean
  onToggleWatch: (item: { kind: 'district' | 'community'; id: string; name: string; district?: string }) => void
  onToggleCompare: (item: { kind: 'district' | 'community'; id: string; name: string; district?: string }) => void
  onSelectDistrict: (d: DistrictItem) => void
}

type SortOption = 'avg-desc' | 'avg-asc' | 'mom-desc' | 'mom-asc'

export function Explore({
  data,
  isWatched,
  isCompared,
  onToggleWatch,
  onToggleCompare,
  onSelectDistrict,
}: ExploreProps) {
  const [districtFilter, setDistrictFilter] = useState<string>('all')
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<SortOption>('avg-desc')
  const [viewKind, setViewKind] = useState<'all' | 'districts' | 'communities'>('all')

  const unit = data.city.unit || data.source.unit
  const q = query.trim().toLowerCase()

  const filteredDistricts = useMemo(() => {
    if (viewKind === 'communities') return []
    const list = data.districts.filter((d) => {
      if (districtFilter !== 'all' && d.id !== districtFilter) return false
      if (!q) return true
      return (
        d.name.toLowerCase().includes(q) ||
        d.areas.some((a) => a.name.toLowerCase().includes(q))
      )
    })
    return [...list].sort((a, b) => {
      if (sort === 'avg-desc') return b.avg - a.avg
      if (sort === 'avg-asc') return a.avg - b.avg
      if (sort === 'mom-desc') return (b.mom ?? -999) - (a.mom ?? -999)
      return (a.mom ?? 999) - (b.mom ?? 999)
    })
  }, [data.districts, districtFilter, q, sort, viewKind])

  const filteredCommunities = useMemo(() => {
    if (viewKind === 'districts') return []
    const list = data.communities.filter((c) => {
      if (districtFilter !== 'all' && c.districtId !== districtFilter) return false
      if (!q) return true
      return (
        c.name.toLowerCase().includes(q) ||
        c.district.toLowerCase().includes(q) ||
        c.area.toLowerCase().includes(q)
      )
    })
    return [...list].sort((a, b) => {
      if (sort === 'avg-desc') return (b.avg ?? 0) - (a.avg ?? 0)
      if (sort === 'avg-asc') return (a.avg ?? 999999) - (b.avg ?? 999999)
      if (sort === 'mom-desc') return (b.mom ?? -999) - (a.mom ?? -999)
      return (a.mom ?? 999) - (b.mom ?? 999)
    })
  }, [data.communities, districtFilter, q, sort, viewKind])

  const hasAny = data.districts.length > 0 || data.communities.length > 0

  if (!hasAny) {
    return (
      <div className="card empty-state">
        <h2>当前数据源为城市宏观指数</h2>
        <p className="muted-text">
          「{data.source.name}」仅提供城市级月度指数。切换到「演示源」或「本地档案」即可浏览区县、商圈与小区行情明细。
        </p>
      </div>
    )
  }

  return (
    <div className="view-stack">
      <section className="card filter-panel">
        <div className="filter-row">
          <label className="filter-field">
            <span>区县范围</span>
            <select value={districtFilter} onChange={(e) => setDistrictFilter(e.target.value)}>
              <option value="all">全部区县 ({data.districts.length})</option>
              {data.districts.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </label>

          <label className="filter-field grow">
            <span>关键词搜索</span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="输入区县、商圈或小区名称快速过滤…"
            />
          </label>

          <label className="filter-field">
            <span>排序方式</span>
            <select value={sort} onChange={(e) => setSort(e.target.value as SortOption)}>
              <option value="avg-desc">均价从高到低</option>
              <option value="avg-asc">均价从低到高</option>
              <option value="mom-desc">涨幅从高到低</option>
              <option value="mom-asc">跌幅从大到小</option>
            </select>
          </label>

          <div className="seg-group">
            <button type="button" className={viewKind === 'all' ? 'active' : ''} onClick={() => setViewKind('all')}>全部</button>
            <button type="button" className={viewKind === 'districts' ? 'active' : ''} onClick={() => setViewKind('districts')}>区县</button>
            <button type="button" className={viewKind === 'communities' ? 'active' : ''} onClick={() => setViewKind('communities')}>小区</button>
          </div>
        </div>
      </section>

      {filteredDistricts.length > 0 && (
        <section className="view-section">
          <div className="section-title-row">
            <h2>区县行情 ({filteredDistricts.length})</h2>
            <span className="muted-text">点击卡片查看走势、商圈与小区详情</span>
          </div>
          <div className="entity-grid">
            {filteredDistricts.map((d) => {
              const w = isWatched('district', d.id)
              const c = isCompared('district', d.id)
              return (
                <article key={d.id} className="card entity-card clickable" onClick={() => onSelectDistrict(d)}>
                  <div className="entity-head">
                    <div>
                      <h3>{d.name}</h3>
                      <span className="muted-text">{d.areas.length > 0 ? `${d.areas.length} 个热门商圈` : '区县均价'}</span>
                    </div>
                    <div className="entity-actions" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        className={`mini-icon-btn ${w ? 'active-star' : ''}`}
                        onClick={() => onToggleWatch({ kind: 'district', id: d.id, name: d.name })}
                        title={w ? '取消自选' : '加入自选'}
                      >
                        {w ? '★' : '☆'}
                      </button>
                      <button
                        type="button"
                        className={`mini-icon-btn ${c ? 'active-cmp' : ''}`}
                        onClick={() => onToggleCompare({ kind: 'district', id: d.id, name: d.name })}
                        title={c ? '移出对比' : '加入对比'}
                      >
                        ⚖
                      </button>
                    </div>
                  </div>
                  <div className="entity-price">{formatPrice(d.avg, unit)}</div>
                  <div className="entity-metrics">
                    <span className={`delta-badge ${deltaClass(d.mom)}`}>环比 {formatPct(d.mom)}</span>
                    <span className="muted-text">同比 {formatPct(d.yoy)}</span>
                  </div>
                  {d.areas.length > 0 && (
                    <div className="mini-tags">
                      {d.areas.slice(0, 3).map((a) => (
                        <span key={a.id} className="tag-chip">{a.name}</span>
                      ))}
                    </div>
                  )}
                </article>
              )
            })}
          </div>
        </section>
      )}

      {filteredCommunities.length > 0 && (
        <section className="view-section">
          <div className="section-title-row">
            <h2>小区行情 ({filteredCommunities.length})</h2>
            <span className="muted-text">支持加入自选设置目标价提醒或横向对比</span>
          </div>
          <div className="entity-grid">
            {filteredCommunities.slice(0, 60).map((item) => {
              const w = isWatched('community', item.id)
              const c = isCompared('community', item.id)
              return (
                <article key={item.id} className="card entity-card">
                  <div className="entity-head">
                    <div>
                      <h3>{item.name}</h3>
                      <span className="muted-text">
                        {item.district}{item.area ? ` · ${item.area}` : ''}
                      </span>
                    </div>
                    <div className="entity-actions">
                      <button
                        type="button"
                        className={`mini-icon-btn ${w ? 'active-star' : ''}`}
                        onClick={() => onToggleWatch({ kind: 'community', id: item.id, name: item.name, district: item.district })}
                        title={w ? '取消自选' : '加入自选'}
                      >
                        {w ? '★' : '☆'}
                      </button>
                      <button
                        type="button"
                        className={`mini-icon-btn ${c ? 'active-cmp' : ''}`}
                        onClick={() => onToggleCompare({ kind: 'community', id: item.id, name: item.name, district: item.district })}
                        title={c ? '移出对比' : '加入对比'}
                      >
                        ⚖
                      </button>
                    </div>
                  </div>
                  <div className="entity-price">{formatPrice(item.avg, unit)}</div>
                  <div className="entity-metrics">
                    <span className={`delta-badge ${deltaClass(item.mom)}`}>环比 {formatPct(item.mom)}</span>
                    {item.saleCount != null && <span className="muted-text">在售 {item.saleCount} 套</span>}
                    {item.followers != null && <span className="muted-text">{item.followers} 关注</span>}
                  </div>
                </article>
              )
            })}
          </div>
        </section>
      )}

      {filteredDistricts.length === 0 && filteredCommunities.length === 0 && (
        <div className="card empty-state">
          <p className="muted-text">未找到匹配「{query}」的区县或小区，请调整搜索条件。</p>
        </div>
      )}
    </div>
  )
}
