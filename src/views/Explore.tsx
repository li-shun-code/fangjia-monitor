import { useMemo, useState } from 'react'
import { deltaClass, formatPct, formatPrice } from '../charts'
import type { CommunityItem, DistrictItem, OverviewResponse } from '../types'

interface ExploreProps {
  data: OverviewResponse
  isWatched: (kind: 'district' | 'community', id: string) => boolean
  isCompared: (kind: 'district' | 'community', id: string) => boolean
  onToggleWatch: (item: { kind: 'district' | 'community'; id: string; name: string; district?: string }) => void
  onToggleCompare: (item: { kind: 'district' | 'community'; id: string; name: string; district?: string }) => void
  onSelectDistrict: (d: DistrictItem) => void
  onSelectCommunity: (c: CommunityItem) => void
}

type SortOption = 'avg-desc' | 'avg-asc' | 'mom-desc' | 'mom-asc' | 'photo-first'

export function Explore({
  data,
  isWatched,
  isCompared,
  onToggleWatch,
  onToggleCompare,
  onSelectDistrict,
  onSelectCommunity,
}: ExploreProps) {
  const [districtFilter, setDistrictFilter] = useState<string>('all')
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<SortOption>('photo-first')
  const [viewKind, setViewKind] = useState<'all' | 'districts' | 'communities'>('all')
  const [onlyVisual, setOnlyVisual] = useState(false)

  const unit = data.city.unit || data.source.unit
  const q = query.trim().toLowerCase()

  const visualCount = useMemo(
    () => data.communities.filter((c) => Boolean(c.coverImg || c.hasVr)).length,
    [data.communities]
  )

  const filteredDistricts = useMemo(() => {
    if (viewKind === 'communities' || onlyVisual) return []
    const list = data.districts.filter((d) => {
      if (districtFilter !== 'all' && d.id !== districtFilter) return false
      if (!q) return true
      return (
        d.name.toLowerCase().includes(q) ||
        d.areas.some((a) => a.name.toLowerCase().includes(q))
      )
    })
    return [...list].sort((a, b) => {
      if (sort === 'avg-asc') return a.avg - b.avg
      if (sort === 'mom-desc') return (b.mom ?? -999) - (a.mom ?? -999)
      if (sort === 'mom-asc') return (a.mom ?? 999) - (b.mom ?? 999)
      return b.avg - a.avg
    })
  }, [data.districts, districtFilter, q, sort, viewKind, onlyVisual])

  const filteredCommunities = useMemo(() => {
    if (viewKind === 'districts') return []
    const list = data.communities.filter((c) => {
      if (onlyVisual && !c.coverImg && !c.hasVr) return false
      if (districtFilter !== 'all' && c.districtId !== districtFilter) return false
      if (!q) return true
      return (
        c.name.toLowerCase().includes(q) ||
        c.district.toLowerCase().includes(q) ||
        c.area.toLowerCase().includes(q)
      )
    })
    return [...list].sort((a, b) => {
      if (sort === 'photo-first') {
        const diff = (b.coverImg ? 1 : 0) - (a.coverImg ? 1 : 0)
        if (diff !== 0) return diff
        return (b.albumCount ?? 0) - (a.albumCount ?? 0) || (b.avg ?? 0) - (a.avg ?? 0)
      }
      if (sort === 'avg-desc') return (b.avg ?? 0) - (a.avg ?? 0)
      if (sort === 'avg-asc') return (a.avg ?? 999999) - (b.avg ?? 999999)
      if (sort === 'mom-desc') return (b.mom ?? -999) - (a.mom ?? -999)
      return (a.mom ?? 999) - (b.mom ?? 999)
    })
  }, [data.communities, districtFilter, q, sort, viewKind, onlyVisual])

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
              <option value="photo-first">实拍/VR 优先</option>
              <option value="avg-desc">均价从高到低</option>
              <option value="avg-asc">均价从低到高</option>
              <option value="mom-desc">涨幅从高到低</option>
              <option value="mom-asc">跌幅从大到小</option>
            </select>
          </label>

          <div className="seg-group">
            <button type="button" className={viewKind === 'all' ? 'active' : ''} onClick={() => setViewKind('all')}>全部</button>
            <button type="button" className={viewKind === 'districts' ? 'active' : ''} onClick={() => setViewKind('districts')}>区县 ({data.districts.length})</button>
            <button type="button" className={viewKind === 'communities' ? 'active' : ''} onClick={() => setViewKind('communities')}>小区 ({data.communities.length})</button>
          </div>

          {visualCount > 0 && (
            <button
              type="button"
              className={`btn-chip ${onlyVisual ? 'active-cmp' : ''}`}
              onClick={() => setOnlyVisual((v) => !v)}
            >
              🥽 仅看有图/VR ({visualCount})
            </button>
          )}
        </div>
      </section>

      {filteredDistricts.length > 0 && (
        <section className="view-section">
          <div className="section-title-row">
            <h2>区县行情 ({filteredDistricts.length})</h2>
            <span className="muted-text">点击区县查看走势、热门商圈与小区实拍</span>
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
            <h2>小区实景与行情 ({filteredCommunities.length})</h2>
            <span className="muted-text">点击小区卡片查看高清实拍相册、3D VR 看房与 3D 实景地图</span>
          </div>
          <div className="entity-grid">
            {filteredCommunities.slice(0, 80).map((item) => {
              const w = isWatched('community', item.id)
              const c = isCompared('community', item.id)
              return (
                <article
                  key={item.id}
                  className="card entity-card community-visual-card clickable"
                  onClick={() => onSelectCommunity(item)}
                >
                  {item.coverImg && (
                    <div className="comm-cover-box">
                      <img src={item.coverImg} alt={item.name} loading="lazy" />
                      <span className="listing-badges">
                        {item.hasVr && <span className="vr-pill">3D VR</span>}
                      </span>
                      {(item.albumCount ?? 0) > 1 && (
                        <span className="count-pill">{item.albumCount}图</span>
                      )}
                    </div>
                  )}
                  <div className="comm-card-body">
                    <div className="entity-head">
                      <div>
                        <h3>{item.name}</h3>
                        <span className="muted-text">
                          {item.district}{item.area ? ` · ${item.area}` : ''}
                        </span>
                      </div>
                      <div className="entity-actions" onClick={(e) => e.stopPropagation()}>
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
                      {!item.coverImg && <span className="tag-chip">3D地图</span>}
                    </div>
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
