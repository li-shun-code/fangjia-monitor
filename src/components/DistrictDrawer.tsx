import { useEffect, useMemo, useState } from 'react'
import { fetchDistrictDetail } from '../api'
import { deltaClass, DOWN_COLOR, formatPct, formatPrice, getChartTheme, PALETTE, UP_COLOR } from '../charts'
import { useChart } from '../useChart'
import type { CommunityItem, DistrictItem, ThemeMode } from '../types'

interface DistrictDrawerProps {
  district: DistrictItem | null
  cityCode: string
  cityName: string
  sourceId: string
  unit: string
  theme: ThemeMode
  allCommunities: CommunityItem[]
  isWatched: (kind: 'district' | 'community', id: string) => boolean
  isCompared: (kind: 'district' | 'community', id: string) => boolean
  onToggleWatch: (item: { kind: 'district' | 'community'; id: string; name: string; district?: string }) => void
  onToggleCompare: (item: { kind: 'district' | 'community'; id: string; name: string; district?: string }) => void
  onSelectCommunity: (c: CommunityItem) => void
  onClose: () => void
}

export function DistrictDrawer({
  district,
  cityCode,
  cityName,
  sourceId,
  unit,
  theme,
  allCommunities,
  isWatched,
  isCompared,
  onToggleWatch,
  onToggleCompare,
  onSelectCommunity,
  onClose,
}: DistrictDrawerProps) {
  const [detail, setDetail] = useState<DistrictItem | null>(null)
  const [communities, setCommunities] = useState<CommunityItem[]>([])

  useEffect(() => {
    if (!district) return
    setDetail(district)
    const matched = allCommunities.filter((c) => c.districtId === district.id || c.district === district.name)
    setCommunities(matched)

    const ac = new AbortController()
    fetchDistrictDetail({
      sourceId,
      city: cityCode,
      districtId: district.id,
      signal: ac.signal,
    })
      .then((res) => {
        setDetail(res.district)
        if (res.communities.length > 0) setCommunities(res.communities)
      })
      .catch(() => {})

    return () => ac.abort()
  }, [district, sourceId, cityCode, allCommunities])

  const trend = detail?.trend ?? district?.trend ?? []
  const chartOpt = useMemo(() => {
    if (!detail || trend.length < 2) return null
    const ct = getChartTheme(theme)
    return {
      tooltip: {
        trigger: 'axis',
        backgroundColor: ct.tooltipBg,
        borderColor: ct.tooltipBorder,
        textStyle: { color: ct.strong },
      },
      grid: { left: 56, right: 18, top: 20, bottom: 28 },
      xAxis: {
        type: 'category',
        data: trend.map((p) => p.date),
        axisLine: { lineStyle: { color: ct.axisLine } },
        axisLabel: { color: ct.text, fontSize: 11 },
      },
      yAxis: {
        type: 'value',
        scale: true,
        splitLine: { lineStyle: { color: ct.splitLine } },
        axisLabel: { color: ct.text, fontSize: 11 },
      },
      series: [
        {
          name: `${detail.name}均价`,
          type: 'line',
          smooth: true,
          symbolSize: 6,
          data: trend.map((p) => p.avg),
          lineStyle: { color: PALETTE[0], width: 2.5 },
          itemStyle: { color: PALETTE[0] },
          areaStyle: { color: 'rgba(20, 184, 166, 0.14)' },
        },
      ],
    }
  }, [detail, trend, theme])

  const chartRef = useChart(chartOpt)

  if (!district) return null
  const active = detail ?? district
  const watched = isWatched('district', active.id)
  const compared = isCompared('district', active.id)

  // 有图/VR 的小区排前面
  const orderedCommunities = [...communities].sort(
    (a, b) => (b.coverImg ? 1 : 0) - (a.coverImg ? 1 : 0) || (b.albumCount ?? 0) - (a.albumCount ?? 0)
  )

  return (
    <div className="drawer-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label={`${active.name}详情`}>
      <aside className="drawer-panel" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-head">
          <div>
            <p className="muted-text">{cityName} · 区县行情详情</p>
            <h2>{active.name}</h2>
          </div>
          <div className="drawer-head-actions">
            <button
              type="button"
              className={`btn-chip ${watched ? 'active-star' : ''}`}
              onClick={() => onToggleWatch({ kind: 'district', id: active.id, name: active.name })}
            >
              {watched ? '★ 已自选' : '☆ 加自选'}
            </button>
            <button
              type="button"
              className={`btn-chip ${compared ? 'active-cmp' : ''}`}
              onClick={() => onToggleCompare({ kind: 'district', id: active.id, name: active.name })}
            >
              {compared ? '✓ 已对比' : '+ 对比'}
            </button>
            <button type="button" className="icon-btn" onClick={onClose} aria-label="关闭抽屉">
              ✕
            </button>
          </div>
        </div>

        <div className="drawer-body">
          <div className="kpi-mini-grid">
            <div className="mini-kpi">
              <span>当前均价</span>
              <strong>{formatPrice(active.avg, unit)}</strong>
            </div>
            <div className={`mini-kpi ${deltaClass(active.mom)}`}>
              <span>环比上月</span>
              <strong>{formatPct(active.mom)}</strong>
            </div>
            <div className={`mini-kpi ${deltaClass(active.yoy)}`}>
              <span>同比去年</span>
              <strong>{formatPct(active.yoy)}</strong>
            </div>
          </div>

          <section className="drawer-section">
            <h3>价格走势</h3>
            {trend.length >= 2 ? (
              <div ref={chartRef} className="chart-sm" />
            ) : (
              <p className="muted-text">当前数据源暂未提供该区县的多期历史曲线。</p>
            )}
          </section>

          {active.areas && active.areas.length > 0 && (
            <section className="drawer-section">
              <h3>热门商圈 ({active.areas.length})</h3>
              <div className="area-grid">
                {active.areas.map((a) => (
                  <div key={a.id} className="area-chip">
                    <span className="area-name">{a.name}</span>
                    <span className="area-price">{formatPrice(a.avg, unit)}</span>
                    <span className={`delta-badge ${deltaClass(a.mom)}`}>{formatPct(a.mom)}</span>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="drawer-section">
            <div className="section-row">
              <h3>重点小区 ({orderedCommunities.length})</h3>
              <span className="muted-text">点击小区查看实拍图与 3D VR</span>
            </div>
            {orderedCommunities.length === 0 ? (
              <p className="muted-text">暂无该区县的小区明细数据。</p>
            ) : (
              <div className="drawer-comm-list">
                {orderedCommunities.map((c) => {
                  const cw = isWatched('community', c.id)
                  const cc = isCompared('community', c.id)
                  return (
                    <div
                      key={c.id}
                      className="drawer-comm-row clickable"
                      onClick={() => onSelectCommunity(c)}
                    >
                      <div className="comm-thumb-wrap">
                        {c.coverImg ? (
                          <img src={c.coverImg} alt={c.name} className="comm-mini-thumb" loading="lazy" />
                        ) : (
                          <div className="comm-mini-placeholder">🏠</div>
                        )}
                      </div>
                      <div className="comm-info-col">
                        <div className="comm-title">
                          {c.name}
                          {c.hasVr && <span className="vr-inline-tag">3D VR</span>}
                          {(c.albumCount ?? 0) > 1 && <span className="tag-chip">{c.albumCount}图</span>}
                        </div>
                        <div className="muted-text">
                          {c.area || active.name}
                          {c.saleCount ? ` · 在售 ${c.saleCount} 套` : ''}
                          {c.followers ? ` · ${c.followers} 人关注` : ''}
                        </div>
                      </div>
                      <div className="comm-right">
                        <div className="comm-price">{formatPrice(c.avg, unit)}</div>
                        <div
                          className={`comm-mom ${deltaClass(c.mom)}`}
                          style={{
                            color: c.mom && c.mom > 0 ? UP_COLOR : c.mom && c.mom < 0 ? DOWN_COLOR : undefined,
                          }}
                        >
                          {formatPct(c.mom)}
                        </div>
                      </div>
                      <div className="comm-btns" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          className={`mini-icon-btn ${cw ? 'active-star' : ''}`}
                          title={cw ? '取消自选' : '加入自选'}
                          onClick={() =>
                            onToggleWatch({ kind: 'community', id: c.id, name: c.name, district: active.name })
                          }
                        >
                          {cw ? '★' : '☆'}
                        </button>
                        <button
                          type="button"
                          className={`mini-icon-btn ${cc ? 'active-cmp' : ''}`}
                          title={cc ? '移出对比' : '加入对比'}
                          onClick={() =>
                            onToggleCompare({ kind: 'community', id: c.id, name: c.name, district: active.name })
                          }
                        >
                          ⚖
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </section>
        </div>
      </aside>
    </div>
  )
}
