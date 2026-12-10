import { useMemo, useState } from 'react'
import { deltaClass, formatPct, formatPrice, getChartTheme, PALETTE } from '../charts'
import { useChart } from '../useChart'
import type { CommunityItem, ListingItem, ThemeMode } from '../types'
import { Lightbox } from './Lightbox'

interface CommunityDrawerProps {
  community: CommunityItem | null
  cityName: string
  unit: string
  theme: ThemeMode
  isWatched: boolean
  isCompared: boolean
  onToggleWatch: () => void
  onToggleCompare: () => void
  onClose: () => void
}

const listingUrl = (h: ListingItem) => `https://m.fang.com/esf/cq/3_${h.houseid}.html`

export function CommunityDrawer({
  community,
  cityName,
  unit,
  theme,
  isWatched,
  isCompared,
  onToggleWatch,
  onToggleCompare,
  onClose,
}: CommunityDrawerProps) {
  const [lightboxState, setLightboxState] = useState<{ album: string[]; title: string } | null>(null)

  const trend = community?.trend ?? []
  const chartOpt = useMemo(() => {
    if (!community || trend.length < 2) return null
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
          name: `${community.name}均价`,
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
  }, [community, trend, theme])

  const chartRef = useChart(chartOpt)

  // 汇总该小区所有房源的不重复实拍相册
  const allPhotos = useMemo(() => {
    if (!community?.listings?.length) return []
    const seen = new Set<string>()
    for (const l of community.listings) {
      for (const u of l.album) {
        if (u) seen.add(u)
      }
      if (l.img) seen.add(l.img)
    }
    return [...seen]
  }, [community])

  if (!community) return null

  const listings = community.listings ?? []
  const vrListing = listings.find((l) => l.vr)
  const mapQuery = encodeURIComponent(`${cityName}${community.district ? community.district : ''}${community.name}`)
  const amapUrl = `https://ditu.amap.com/search?query=${mapQuery}`
  const baiduUrl = `https://map.baidu.com/search/${mapQuery}`

  return (
    <div
      className="drawer-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${community.name} 实景与行情详情`}
    >
      <aside className="drawer-panel wide-drawer" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-head">
          <div>
            <p className="muted-text">
              {cityName} · {community.district || '小区'}
              {community.area ? ` · ${community.area}` : ''}
            </p>
            <h2>{community.name}</h2>
          </div>
          <div className="drawer-head-actions">
            <button
              type="button"
              className={`btn-chip ${isWatched ? 'active-star' : ''}`}
              onClick={onToggleWatch}
            >
              {isWatched ? '★ 已自选' : '☆ 加自选'}
            </button>
            <button
              type="button"
              className={`btn-chip ${isCompared ? 'active-cmp' : ''}`}
              onClick={onToggleCompare}
            >
              {isCompared ? '✓ 已对比' : '+ 对比'}
            </button>
            <button type="button" className="icon-btn" onClick={onClose} aria-label="关闭抽屉">
              ✕
            </button>
          </div>
        </div>

        <div className="drawer-body">
          {/* 核心 KPI */}
          <div className="kpi-mini-grid">
            <div className="mini-kpi">
              <span>参考均价</span>
              <strong>{formatPrice(community.avg, unit)}</strong>
            </div>
            <div className={`mini-kpi ${deltaClass(community.mom)}`}>
              <span>环比涨跌</span>
              <strong>{formatPct(community.mom)}</strong>
            </div>
            <div className="mini-kpi">
              <span>在售 / 关注</span>
              <strong>
                {community.saleCount ?? listings.length} 套
                {community.followers ? ` · ${community.followers}人` : ''}
              </strong>
            </div>
          </div>

          {/* 3D / VR 与实景地图直达 */}
          <section className="vr-action-bar">
            {vrListing && (
              <a
                className="vr-btn primary-vr"
                href={listingUrl(vrListing)}
                target="_blank"
                rel="noreferrer"
              >
                🥽 进入 3D VR 看房
              </a>
            )}
            <a className="vr-btn" href={amapUrl} target="_blank" rel="noreferrer">
              🗺 高德 3D 地图
            </a>
            <a className="vr-btn" href={baiduUrl} target="_blank" rel="noreferrer">
              🏙 百度全景街景
            </a>
            {allPhotos.length > 0 && (
              <button
                type="button"
                className="vr-btn"
                onClick={() => setLightboxState({ album: allPhotos, title: community.name })}
              >
                🖼 浏览全部实拍 ({allPhotos.length}张)
              </button>
            )}
          </section>

          {/* 小区实拍图集预览 */}
          {allPhotos.length > 0 && (
            <section className="drawer-section">
              <div className="section-row">
                <h3>小区实拍图集 ({allPhotos.length} 张)</h3>
                <span className="muted-text">点击任意图片放大翻页</span>
              </div>
              <div className="photo-strip">
                {allPhotos.slice(0, 8).map((src, idx) => (
                  <button
                    key={src}
                    type="button"
                    className="photo-thumb"
                    onClick={() =>
                      setLightboxState({
                        album: [...allPhotos.slice(idx), ...allPhotos.slice(0, idx)],
                        title: community.name,
                      })
                    }
                  >
                    <img src={src} alt={`${community.name} 实拍 ${idx + 1}`} loading="lazy" />
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* 小区走势 */}
          {trend.length >= 2 && (
            <section className="drawer-section">
              <h3>小区价格走势</h3>
              <div ref={chartRef} className="chart-sm" />
            </section>
          )}

          {/* 在售实景房源与 VR 卡片 */}
          <section className="drawer-section">
            <div className="section-row">
              <h3>实景房源与 VR ({listings.length})</h3>
              {listings.length > 0 && <span className="muted-text">点击图片看相册，点击标题进 VR/原页</span>}
            </div>
            {listings.length === 0 ? (
              <p className="muted-text">
                该小区暂无在售房源实拍图，可通过上方「高德 3D 地图」或「百度全景街景」查看小区 3D 楼栋与周边实景。
              </p>
            ) : (
              <div className="listing-grid">
                {listings.map((h) => {
                  const mainImg = h.album[0] || h.img
                  return (
                    <article key={h.houseid} className="listing-card">
                      <button
                        type="button"
                        className="listing-img-btn"
                        onClick={() =>
                          h.album.length > 0 &&
                          setLightboxState({ album: h.album, title: h.title || community.name })
                        }
                      >
                        <img src={mainImg} alt={h.title} loading="lazy" />
                        <span className="listing-badges">
                          {h.vr && <span className="vr-pill">3D VR</span>}
                          {h.video && <span className="vid-pill">视频</span>}
                        </span>
                        {h.album.length > 1 && <span className="count-pill">{h.album.length}图</span>}
                      </button>
                      <div className="listing-body">
                        <a
                          className="listing-title"
                          href={listingUrl(h)}
                          target="_blank"
                          rel="noreferrer"
                        >
                          {h.title}
                        </a>
                        <p className="muted-text">
                          {[h.layout, h.areaSqm, h.facing].filter(Boolean).join(' · ')}
                        </p>
                        {h.tags.length > 0 && (
                          <div className="mini-tags">
                            {h.tags.slice(0, 3).map((t) => (
                              <span key={t} className="tag-chip">{t}</span>
                            ))}
                          </div>
                        )}
                        <div className="listing-price">
                          <strong className="up">{h.totalWan != null ? `${h.totalWan}万` : '—'}</strong>
                          <span className="muted-text">
                            {h.unit ? `${h.unit.toLocaleString('zh-CN')}元/㎡` : ''}
                          </span>
                        </div>
                      </div>
                    </article>
                  )
                })}
              </div>
            )}
          </section>
        </div>
      </aside>

      {lightboxState && (
        <Lightbox
          album={lightboxState.album}
          title={lightboxState.title}
          onClose={() => setLightboxState(null)}
        />
      )}
    </div>
  )
}
