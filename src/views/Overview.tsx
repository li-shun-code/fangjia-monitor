import { useMemo, useState } from 'react'
import { deltaClass, DOWN_COLOR, formatPct, formatPrice, getChartTheme, PALETTE, UP_COLOR } from '../charts'
import { useChart } from '../useChart'
import type { DistrictItem, OverviewResponse, ThemeMode } from '../types'

interface OverviewProps {
  data: OverviewResponse
  theme: ThemeMode
  isWatched: (kind: 'district' | 'community', id: string) => boolean
  isCompared: (kind: 'district' | 'community', id: string) => boolean
  onToggleWatch: (item: { kind: 'district' | 'community'; id: string; name: string; district?: string }) => void
  onToggleCompare: (item: { kind: 'district' | 'community'; id: string; name: string; district?: string }) => void
  onSelectDistrict: (d: DistrictItem) => void
  onGoCompareSources: () => void
}

type RangeKey = '3m' | '6m' | '12m' | 'all'
type ChartMode = 'price' | 'mom'
type SortKey = 'avg' | 'mom' | 'yoy'
type FilterDir = 'all' | 'up' | 'down'

export function Overview({
  data,
  theme,
  isWatched,
  isCompared,
  onToggleWatch,
  onToggleCompare,
  onSelectDistrict,
  onGoCompareSources,
}: OverviewProps) {
  const [range, setRange] = useState<RangeKey>('12m')
  const [chartMode, setChartMode] = useState<ChartMode>('price')
  const [sortBy, setSortBy] = useState<SortKey>('avg')
  const [filterDir, setFilterDir] = useState<FilterDir>('all')

  const { city, source, districts, communities } = data
  const unit = city.unit || source.unit

  // 市场情绪统计（上涨 vs 下跌区县分布）
  const sentiment = useMemo(() => {
    let up = 0
    let down = 0
    let flat = 0
    for (const d of districts) {
      if (d.mom == null || d.mom === 0) flat++
      else if (d.mom > 0) up++
      else down++
    }
    const total = districts.length
    return { up, down, flat, total, upPct: total ? Math.round((up / total) * 100) : 0 }
  }, [districts])

  // 趋势切片
  const slicedTrend = useMemo(() => {
    const t = data.trend ?? []
    if (range === '3m') return t.slice(-3)
    if (range === '6m') return t.slice(-6)
    if (range === '12m') return t.slice(-12)
    return t
  }, [data.trend, range])

  // 主趋势图（均价折线 / 月度环比柱图）
  const trendOpt = useMemo(() => {
    if (slicedTrend.length < 2) return null
    const ct = getChartTheme(theme)
    const dates = slicedTrend.map((p) => p.date)
    const isIndex = unit.includes('指数')

    if (chartMode === 'mom') {
      return {
        tooltip: {
          trigger: 'axis',
          backgroundColor: ct.tooltipBg,
          borderColor: ct.tooltipBorder,
          textStyle: { color: ct.strong },
          valueFormatter: (v: number) => `${v > 0 ? '+' : ''}${v}%`,
        },
        grid: { left: 50, right: 20, top: 24, bottom: 30 },
        xAxis: {
          type: 'category',
          data: dates,
          axisLine: { lineStyle: { color: ct.axisLine } },
          axisLabel: { color: ct.text },
        },
        yAxis: {
          type: 'value',
          splitLine: { lineStyle: { color: ct.splitLine } },
          axisLabel: { color: ct.text, formatter: '{value}%' },
        },
        series: [
          {
            name: '环比涨跌',
            type: 'bar',
            barMaxWidth: 32,
            data: slicedTrend.map((p) => ({
              value: p.mom,
              itemStyle: {
                color: p.mom >= 0 ? UP_COLOR : DOWN_COLOR,
                borderRadius: p.mom >= 0 ? [5, 5, 0, 0] : [0, 0, 5, 5],
              },
            })),
          },
        ],
      }
    }

    const avgAll = Number(
      (slicedTrend.reduce((s, p) => s + p.avg, 0) / slicedTrend.length).toFixed(isIndex ? 1 : 0)
    )
    return {
      tooltip: {
        trigger: 'axis',
        backgroundColor: ct.tooltipBg,
        borderColor: ct.tooltipBorder,
        textStyle: { color: ct.strong },
        formatter: (params: any[]) => {
          const item = params[0]
          const pt = slicedTrend[item.dataIndex]
          return `<div style="font-weight:600;margin-bottom:4px">${pt.date}</div>
            <div>${isIndex ? '价格指数' : '参考均价'}：<b>${formatPrice(pt.avg, unit)}</b></div>
            <div>月度环比：<b style="color:${pt.mom >= 0 ? UP_COLOR : DOWN_COLOR}">${formatPct(pt.mom)}</b></div>`
        },
      },
      grid: { left: 64, right: 24, top: 26, bottom: 30 },
      xAxis: {
        type: 'category',
        data: dates,
        axisLine: { lineStyle: { color: ct.axisLine } },
        axisLabel: { color: ct.text },
      },
      yAxis: {
        type: 'value',
        scale: true,
        splitLine: { lineStyle: { color: ct.splitLine } },
        axisLabel: { color: ct.text },
      },
      series: [
        {
          name: isIndex ? '价格指数' : '城市均价',
          type: 'line',
          smooth: true,
          symbolSize: 7,
          data: slicedTrend.map((p) => p.avg),
          lineStyle: { color: PALETTE[0], width: 3 },
          itemStyle: { color: PALETTE[0] },
          areaStyle: {
            color: {
              type: 'linear',
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                { offset: 0, color: 'rgba(20, 184, 166, 0.28)' },
                { offset: 1, color: 'rgba(20, 184, 166, 0.01)' },
              ],
            },
          },
          markLine: {
            silent: true,
            symbol: 'none',
            lineStyle: { type: 'dashed', color: ct.text, opacity: 0.45 },
            label: { color: ct.text, formatter: isIndex ? '荣枯线 100' : `区间均值 ${avgAll}` },
            data: [{ yAxis: isIndex ? 100 : avgAll }],
          },
        },
      ],
    }
  }, [slicedTrend, chartMode, theme, unit])

  const trendRef = useChart(trendOpt)

  // 排序和过滤后的区县列表
  const sortedDistricts = useMemo(() => {
    const list = districts.filter((d) => {
      if (filterDir === 'up') return (d.mom ?? 0) > 0
      if (filterDir === 'down') return (d.mom ?? 0) < 0
      return true
    })
    return [...list].sort((a, b) => {
      const av = (sortBy === 'avg' ? a.avg : sortBy === 'mom' ? a.mom : a.yoy) ?? -999999
      const bv = (sortBy === 'avg' ? b.avg : sortBy === 'mom' ? b.mom : b.yoy) ?? -999999
      return bv - av
    })
  }, [districts, sortBy, filterDir])

  // 区县柱状图（前 15 个）
  const distBarOpt = useMemo(() => {
    const top = sortedDistricts.slice(0, 14)
    if (top.length === 0) return null
    const ct = getChartTheme(theme)
    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        backgroundColor: ct.tooltipBg,
        borderColor: ct.tooltipBorder,
        textStyle: { color: ct.strong },
        formatter: (params: any[]) => {
          const d = top[params[0].dataIndex]
          return `<div style="font-weight:600;margin-bottom:4px">${d.name}</div>
            <div>均价：<b>${formatPrice(d.avg, unit)}</b></div>
            <div>环比：<b style="color:${(d.mom ?? 0) >= 0 ? UP_COLOR : DOWN_COLOR}">${formatPct(d.mom)}</b></div>
            <div>同比：<b>${formatPct(d.yoy)}</b></div>`
        },
      },
      grid: { left: 78, right: 56, top: 12, bottom: 18 },
      xAxis: {
        type: 'value',
        splitLine: { lineStyle: { color: ct.splitLine } },
        axisLabel: { color: ct.text },
      },
      yAxis: {
        type: 'category',
        inverse: true,
        data: top.map((d) => d.name),
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: ct.strong, fontSize: 12 },
      },
      series: [
        {
          type: 'bar',
          barMaxWidth: 16,
          data: top.map((d) => ({
            value: d.avg,
            itemStyle: {
              color: (d.mom ?? 0) >= 0 ? UP_COLOR : DOWN_COLOR,
              borderRadius: [0, 5, 5, 0],
            },
          })),
          label: {
            show: true,
            position: 'right',
            color: ct.text,
            fontSize: 11,
            formatter: (p: any) => formatPct(top[p.dataIndex]?.mom),
          },
        },
      ],
    }
  }, [sortedDistricts, theme, unit])

  const distBarRef = useChart(distBarOpt, (p) => {
    const d = sortedDistricts[p.dataIndex]
    if (d) onSelectDistrict(d)
  })

  // 热门小区涨跌双榜
  const upCommunities = useMemo(
    () =>
      [...communities]
        .filter((c) => c.mom != null && c.mom > 0)
        .sort((a, b) => (b.mom ?? 0) - (a.mom ?? 0))
        .slice(0, 8),
    [communities]
  )
  const downCommunities = useMemo(
    () =>
      [...communities]
        .filter((c) => c.mom != null && c.mom < 0)
        .sort((a, b) => (a.mom ?? 0) - (b.mom ?? 0))
        .slice(0, 8),
    [communities]
  )

  return (
    <div className="view-stack">
      {data.notice && (
        <div className="notice-banner">
          <span>ℹ {data.notice}</span>
          <button type="button" className="btn-link" onClick={onGoCompareSources}>
            去多源同屏对比 →
          </button>
        </div>
      )}

      {/* 核心 KPI 指标卡 */}
      <section className="kpi-grid">
        <div className="card kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">{city.name} · {unit.includes('指数') ? '最新价格指数' : '参考均价'}</span>
            <span className="tag-chip">{city.month || '最新'}</span>
          </div>
          <div className="kpi-main">{formatPrice(city.avg, unit)}</div>
          <div className="kpi-sub">数据源：{source.name}</div>
        </div>

        <div className={`card kpi-card ${deltaClass(city.mom)}`}>
          <div className="kpi-top">
            <span className="kpi-label">环比上月</span>
            <span className="kpi-arrow">{city.mom != null ? (city.mom > 0 ? '▲' : city.mom < 0 ? '▼' : '—') : ''}</span>
          </div>
          <div className="kpi-main delta-text">{formatPct(city.mom)}</div>
          <div className="kpi-sub">{city.mom != null ? (city.mom > 0 ? '较上月小幅回升' : city.mom < 0 ? '较上月有所回落' : '与上月持平') : '暂无环比'}</div>
        </div>

        <div className={`card kpi-card ${deltaClass(city.yoy)}`}>
          <div className="kpi-top">
            <span className="kpi-label">同比去年</span>
            <span className="kpi-arrow">{city.yoy != null ? (city.yoy > 0 ? '▲' : city.yoy < 0 ? '▼' : '—') : ''}</span>
          </div>
          <div className="kpi-main delta-text">{formatPct(city.yoy)}</div>
          <div className="kpi-sub">年度变化参考</div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">区域涨跌分布</span>
            <span className="muted-text">{sentiment.total > 0 ? `${sentiment.total} 个区县` : '城市级'}</span>
          </div>
          {sentiment.total > 0 ? (
            <>
              <div className="sentiment-nums">
                <span className="up">涨 {sentiment.up}</span>
                <span className="muted-text">平 {sentiment.flat}</span>
                <span className="down">跌 {sentiment.down}</span>
              </div>
              <div className="sentiment-bar" aria-label="涨跌比例条">
                <div className="seg-up" style={{ width: `${sentiment.upPct}%` }} />
                <div className="seg-down" style={{ width: `${100 - sentiment.upPct}%` }} />
              </div>
            </>
          ) : (
            <div className="kpi-sub" style={{ marginTop: 10 }}>
              当前数据源为城市宏观指数，切换「演示源」或「本地档案」可看区县明细。
            </div>
          )}
        </div>
      </section>

      {/* 城市价格走势图 */}
      <section className="card panel">
        <div className="panel-head">
          <div>
            <h2>{city.name} 价格变化走势</h2>
            <p className="muted-text">支持切换周期与「均价曲线 / 环比涨跌」视角</p>
          </div>
          <div className="panel-tools">
            <div className="seg-group">
              <button type="button" className={chartMode === 'price' ? 'active' : ''} onClick={() => setChartMode('price')}>
                {unit.includes('指数') ? '指数走势' : '均价走势'}
              </button>
              <button type="button" className={chartMode === 'mom' ? 'active' : ''} onClick={() => setChartMode('mom')}>
                月度环比
              </button>
            </div>
            <div className="seg-group">
              {(['3m', '6m', '12m', 'all'] as RangeKey[]).map((k) => (
                <button key={k} type="button" className={range === k ? 'active' : ''} onClick={() => setRange(k)}>
                  {k === '3m' ? '近3月' : k === '6m' ? '近6月' : k === '12m' ? '近1年' : '全部'}
                </button>
              ))}
            </div>
          </div>
        </div>
        {slicedTrend.length >= 2 ? (
          <div ref={trendRef} className="chart-lg" />
        ) : (
          <div className="empty-box">当前数据源暂未返回多期历史曲线（仅含最新一期数据）。</div>
        )}
      </section>

      {/* 区县排行与交互表 */}
      {districts.length > 0 && (
        <section className="two-col-grid">
          <div className="card panel">
            <div className="panel-head">
              <div>
                <h2>区县均价排行（点击柱条看详情）</h2>
                <p className="muted-text">红涨绿跌 · 展示前 14 个区县</p>
              </div>
            </div>
            <div ref={distBarRef} className="chart-tall" />
          </div>

          <div className="card panel">
            <div className="panel-head">
              <h2>区县涨跌明细 ({sortedDistricts.length})</h2>
              <div className="panel-tools">
                <div className="seg-group">
                  <button type="button" className={filterDir === 'all' ? 'active' : ''} onClick={() => setFilterDir('all')}>全部</button>
                  <button type="button" className={filterDir === 'up' ? 'active' : ''} onClick={() => setFilterDir('up')}>上涨</button>
                  <button type="button" className={filterDir === 'down' ? 'active' : ''} onClick={() => setFilterDir('down')}>下跌</button>
                </div>
                <select className="mini-select" value={sortBy} onChange={(e) => setSortBy(e.target.value as SortKey)} aria-label="排序方式">
                  <option value="avg">按均价排序</option>
                  <option value="mom">按环比排序</option>
                  <option value="yoy">按同比排序</option>
                </select>
              </div>
            </div>

            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>区县</th>
                    <th className="num">均价</th>
                    <th className="num">环比</th>
                    <th className="num">同比</th>
                    <th className="num">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedDistricts.map((d) => {
                    const w = isWatched('district', d.id)
                    const c = isCompared('district', d.id)
                    return (
                      <tr key={d.id} className="clickable-row" onClick={() => onSelectDistrict(d)}>
                        <td><strong>{d.name}</strong></td>
                        <td className="num">{formatPrice(d.avg, unit)}</td>
                        <td className={`num ${deltaClass(d.mom)}`}>{formatPct(d.mom)}</td>
                        <td className={`num ${deltaClass(d.yoy)}`}>{formatPct(d.yoy)}</td>
                        <td className="num" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            className={`mini-icon-btn ${w ? 'active-star' : ''}`}
                            title={w ? '取消自选' : '加入自选'}
                            onClick={() => onToggleWatch({ kind: 'district', id: d.id, name: d.name })}
                          >
                            {w ? '★' : '☆'}
                          </button>
                          <button
                            type="button"
                            className={`mini-icon-btn ${c ? 'active-cmp' : ''}`}
                            title={c ? '移出对比' : '加入对比'}
                            onClick={() => onToggleCompare({ kind: 'district', id: d.id, name: d.name })}
                          >
                            ⚖
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* 小区涨跌双榜 */}
      {(upCommunities.length > 0 || downCommunities.length > 0) && (
        <section className="two-col-grid">
          <div className="card panel">
            <div className="panel-head">
              <h2>小区涨幅榜 TOP {upCommunities.length}</h2>
              <span className="up-tag">环比领涨</span>
            </div>
            <div className="rank-list">
              {upCommunities.map((c, idx) => {
                const w = isWatched('community', c.id)
                return (
                  <div key={c.id} className="rank-row">
                    <span className="rank-no">{idx + 1}</span>
                    <div className="rank-info">
                      <strong>{c.name}</strong>
                      <span className="muted-text">{c.district}{c.area ? ` · ${c.area}` : ''}</span>
                    </div>
                    <span className="num">{formatPrice(c.avg, unit)}</span>
                    <span className="num up">{formatPct(c.mom)}</span>
                    <button
                      type="button"
                      className={`mini-icon-btn ${w ? 'active-star' : ''}`}
                      onClick={() => onToggleWatch({ kind: 'community', id: c.id, name: c.name, district: c.district })}
                      title={w ? '取消自选' : '加入自选'}
                    >
                      {w ? '★' : '☆'}
                    </button>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="card panel">
            <div className="panel-head">
              <h2>小区跌幅榜 TOP {downCommunities.length}</h2>
              <span className="down-tag">环比领跌</span>
            </div>
            <div className="rank-list">
              {downCommunities.map((c, idx) => {
                const w = isWatched('community', c.id)
                return (
                  <div key={c.id} className="rank-row">
                    <span className="rank-no">{idx + 1}</span>
                    <div className="rank-info">
                      <strong>{c.name}</strong>
                      <span className="muted-text">{c.district}{c.area ? ` · ${c.area}` : ''}</span>
                    </div>
                    <span className="num">{formatPrice(c.avg, unit)}</span>
                    <span className="num down">{formatPct(c.mom)}</span>
                    <button
                      type="button"
                      className={`mini-icon-btn ${w ? 'active-star' : ''}`}
                      onClick={() => onToggleWatch({ kind: 'community', id: c.id, name: c.name, district: c.district })}
                      title={w ? '取消自选' : '加入自选'}
                    >
                      {w ? '★' : '☆'}
                    </button>
                  </div>
                )
              })}
            </div>
          </div>
        </section>
      )}
    </div>
  )
}
