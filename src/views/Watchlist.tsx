import { useMemo } from 'react'
import { deltaClass, formatPct, formatPrice } from '../charts'
import type { CommunityItem, DistrictItem, OverviewResponse, WatchItem } from '../types'

interface WatchlistProps {
  items: WatchItem[]
  data: OverviewResponse
  onUpdateAlert: (key: string, patch: { targetPrice?: number | null; dropAlertPct?: number | null }) => void
  onRemove: (key: string) => void
  onSwitchCity: (cityCode: string) => void
  onSelectDistrict: (d: DistrictItem) => void
  onSelectCommunity: (c: CommunityItem) => void
  onToggleCompare: (item: { kind: 'district' | 'community'; id: string; name: string; district?: string }) => void
}

export function evaluateAlert(
  item: WatchItem,
  avg: number | null,
  mom: number | null
): { triggered: boolean; reasons: string[] } {
  const reasons: string[] = []
  if (item.targetPrice != null && item.targetPrice > 0 && avg != null && avg <= item.targetPrice) {
    reasons.push(`已低于目标价 ${item.targetPrice.toLocaleString('zh-CN')}`)
  }
  if (item.dropAlertPct != null && item.dropAlertPct > 0 && mom != null && mom <= -item.dropAlertPct) {
    reasons.push(`环比跌幅超 ${item.dropAlertPct}%`)
  }
  return { triggered: reasons.length > 0, reasons }
}

export function Watchlist({
  items,
  data,
  onUpdateAlert,
  onRemove,
  onSwitchCity,
  onSelectDistrict,
  onSelectCommunity,
  onToggleCompare,
}: WatchlistProps) {
  const unit = data.city.unit || data.source.unit

  const enriched = useMemo(() => {
    return items.map((item) => {
      const sameCity = item.cityCode === data.city.code
      let avg: number | null = null
      let mom: number | null = null
      let yoy: number | null = null
      let districtObj: DistrictItem | null = null
      let communityObj: CommunityItem | null = null

      if (sameCity) {
        if (item.kind === 'district') {
          const found = data.districts.find((d) => d.id === item.id)
          if (found) {
            avg = found.avg
            mom = found.mom
            yoy = found.yoy
            districtObj = found
          }
        } else {
          const found = data.communities.find((c) => c.id === item.id)
          if (found) {
            avg = found.avg
            mom = found.mom
            yoy = found.yoy
            communityObj = found
          }
        }
      }

      const alert = evaluateAlert(item, avg, mom)
      return { item, sameCity, avg, mom, yoy, districtObj, communityObj, alert }
    })
  }, [items, data])

  if (items.length === 0) {
    return (
      <div className="card empty-state">
        <h2>还没有自选关注的区域或小区</h2>
        <p className="muted-text">
          在「行情总览」或「区域与小区」中点击星标 ☆ 即可将关注的区县或小区加入自选，支持设置目标单价与跌幅预警线。
        </p>
      </div>
    )
  }

  return (
    <div className="view-stack">
      <div className="section-title-row">
        <h2>我的自选盯盘 ({items.length})</h2>
        <span className="muted-text">设置目标低价或月跌幅阈值后，触达条件时卡片与顶部导航将自动高亮提醒</span>
      </div>

      <div className="watch-grid">
        {enriched.map(({ item, sameCity, avg, mom, yoy, districtObj, communityObj, alert }) => (
          <article key={item.key} className={`card watch-card ${alert.triggered ? 'alert-hit' : ''}`}>
            <div className="watch-head">
              <div>
                <div className="watch-title-row">
                  <h3>{item.name}</h3>
                  <span className="tag-chip">{item.cityName}</span>
                  <span className="tag-chip">{item.kind === 'district' ? '区县' : '小区'}</span>
                </div>
                {item.district && <p className="muted-text">{item.district}</p>}
              </div>
              <div className="entity-actions">
                {sameCity && (
                  <button
                    type="button"
                    className="mini-icon-btn"
                    title="加入对比"
                    onClick={() =>
                      onToggleCompare({ kind: item.kind, id: item.id, name: item.name, district: item.district })
                    }
                  >
                    ⚖
                  </button>
                )}
                <button
                  type="button"
                  className="mini-icon-btn"
                  title="移出自选"
                  onClick={() => onRemove(item.key)}
                >
                  ✕
                </button>
              </div>
            </div>

            {sameCity ? (
              <div className="watch-metrics">
                <div className="entity-price">{formatPrice(avg, unit)}</div>
                <div className="entity-metrics">
                  <span className={`delta-badge ${deltaClass(mom)}`}>环比 {formatPct(mom)}</span>
                  <span className="muted-text">同比 {formatPct(yoy)}</span>
                </div>
              </div>
            ) : (
              <div className="watch-other-city">
                <span className="muted-text">属于「{item.cityName}」，切换城市查看价格</span>
                <button type="button" className="btn-link" onClick={() => onSwitchCity(item.cityCode)}>
                  切到{item.cityName} →
                </button>
              </div>
            )}

            {alert.triggered && (
              <div className="alert-banner">
                🔔 触发预警：{alert.reasons.join('；')}
              </div>
            )}

            <div className="alert-inputs">
              <label>
                <span>目标低价 (元/㎡)</span>
                <input
                  type="number"
                  min={0}
                  step={100}
                  value={item.targetPrice ?? ''}
                  placeholder="例如 12000"
                  onChange={(e) => {
                    const v = e.target.value ? Number(e.target.value) : null
                    onUpdateAlert(item.key, { targetPrice: v })
                  }}
                />
              </label>
              <label>
                <span>月跌幅预警 (%)</span>
                <input
                  type="number"
                  min={0}
                  step={0.5}
                  value={item.dropAlertPct ?? ''}
                  placeholder="例如 1.5"
                  onChange={(e) => {
                    const v = e.target.value ? Number(e.target.value) : null
                    onUpdateAlert(item.key, { dropAlertPct: v })
                  }}
                />
              </label>
            </div>

            {districtObj && (
              <button
                type="button"
                className="btn-ghost full-btn"
                onClick={() => onSelectDistrict(districtObj)}
              >
                查看区县走势与商圈详情 →
              </button>
            )}
            {communityObj && (
              <button
                type="button"
                className="btn-ghost full-btn"
                onClick={() => onSelectCommunity(communityObj)}
              >
                查看小区实拍图与 3D VR →
              </button>
            )}
          </article>
        ))}
      </div>
    </div>
  )
}
