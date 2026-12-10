import { useEffect, useMemo, useState } from 'react'
import { fetchCompareSources } from '../api'
import { deltaClass, formatPct, formatPrice, getChartTheme, PALETTE } from '../charts'
import { useChart } from '../useChart'
import type {
  CompareSourceItem,
  CompareTarget,
  CustomSourceConfig,
  OverviewResponse,
  SourceMeta,
  ThemeMode,
} from '../types'

interface CompareProps {
  data: OverviewResponse
  sources: SourceMeta[]
  customSource: CustomSourceConfig | null
  targets: CompareTarget[]
  theme: ThemeMode
  initialMode?: 'sources' | 'entities'
  onRemoveTarget: (key: string) => void
  onClearTargets: () => void
  onQuickSeedTargets: () => void
  onSelectSource: (id: string) => void
}

export function Compare({
  data,
  sources,
  customSource,
  targets,
  theme,
  initialMode = 'sources',
  onRemoveTarget,
  onClearTargets,
  onQuickSeedTargets,
  onSelectSource,
}: CompareProps) {
  const [mode, setMode] = useState<'sources' | 'entities'>(initialMode)
  const [normalize, setNormalize] = useState(false)
  const [sourceResults, setSourceResults] = useState<CompareSourceItem[]>([])
  const [loadingSources, setLoadingSources] = useState(false)

  useEffect(() => {
    setMode(initialMode)
  }, [initialMode])

  const loadMultiSources = () => {
    const ac = new AbortController()
    setLoadingSources(true)
    fetchCompareSources({
      city: data.city.code,
      sourceIds: sources.map((s) => s.id),
      customSource,
      signal: ac.signal,
    })
      .then((res) => setSourceResults(res.results))
      .catch(() => {})
      .finally(() => setLoadingSources(false))
    return () => ac.abort()
  }

  useEffect(() => {
    if (mode !== 'sources') return
    return loadMultiSources()
  }, [mode, data.city.code, sources.length, customSource?.url])

  // 多数据源月度环比曲线对比图
  const sourceChartOpt = useMemo(() => {
    const valid = sourceResults.filter((r) => r.ok && r.trend && r.trend.length >= 2)
    if (valid.length === 0) return null
    const ct = getChartTheme(theme)
    const dateSet = new Set<string>()
    valid.forEach((r) => r.trend?.forEach((p) => dateSet.add(p.date)))
    const dates = [...dateSet].sort()

    return {
      tooltip: {
        trigger: 'axis',
        backgroundColor: ct.tooltipBg,
        borderColor: ct.tooltipBorder,
        textStyle: { color: ct.strong },
      },
      legend: { top: 0, textStyle: { color: ct.text } },
      grid: { left: 50, right: 20, top: 38, bottom: 28 },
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
      series: valid.map((r, idx) => {
        const map = new Map(r.trend!.map((p) => [p.date, p.mom]))
        return {
          name: r.source.shortName,
          type: 'line',
          smooth: true,
          connectNulls: true,
          symbolSize: 6,
          data: dates.map((d) => map.get(d) ?? null),
          lineStyle: { color: PALETTE[idx % PALETTE.length], width: 2.5 },
          itemStyle: { color: PALETTE[idx % PALETTE.length] },
        }
      }),
    }
  }, [sourceResults, theme])

  const sourceChartRef = useChart(sourceChartOpt)

  // 解析当前对比目标的实时数据
  const resolvedTargets = useMemo(() => {
    return targets
      .filter((t) => t.cityCode === data.city.code)
      .map((t) => {
        if (t.kind === 'district') {
          const found = data.districts.find((d) => d.id === t.id)
          return {
            target: t,
            avg: found?.avg ?? null,
            mom: found?.mom ?? null,
            yoy: found?.yoy ?? null,
            trend: found?.trend ?? [],
          }
        }
        const found = data.communities.find((c) => c.id === t.id)
        return {
          target: t,
          avg: found?.avg ?? null,
          mom: found?.mom ?? null,
          yoy: found?.yoy ?? null,
          trend: found?.trend ?? [],
        }
      })
  }, [targets, data])

  // 区域/小区叠加走势图
  const entityChartOpt = useMemo(() => {
    const withTrend = resolvedTargets.filter((item) => item.trend.length >= 2)
    if (withTrend.length === 0) return null
    const ct = getChartTheme(theme)
    const dateSet = new Set<string>()
    withTrend.forEach((item) => item.trend.forEach((p) => dateSet.add(p.date)))
    const dates = [...dateSet].sort()

    return {
      tooltip: {
        trigger: 'axis',
        backgroundColor: ct.tooltipBg,
        borderColor: ct.tooltipBorder,
        textStyle: { color: ct.strong },
      },
      legend: { top: 0, textStyle: { color: ct.text } },
      grid: { left: 60, right: 20, top: 38, bottom: 28 },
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
        axisLabel: {
          color: ct.text,
          formatter: normalize ? '{value}%' : '{value}',
        },
      },
      series: withTrend.map((item, idx) => {
        const base = item.trend[0]?.avg || 1
        const map = new Map(
          item.trend.map((p) => [
            p.date,
            normalize ? Number((((p.avg - base) / base) * 100).toFixed(2)) : p.avg,
          ])
        )
        return {
          name: item.target.name,
          type: 'line',
          smooth: true,
          connectNulls: true,
          symbolSize: 6,
          data: dates.map((d) => map.get(d) ?? null),
          lineStyle: { color: PALETTE[idx % PALETTE.length], width: 2.5 },
          itemStyle: { color: PALETTE[idx % PALETTE.length] },
        }
      }),
    }
  }, [resolvedTargets, normalize, theme])

  const entityChartRef = useChart(entityChartOpt)
  const unit = data.city.unit || data.source.unit

  return (
    <div className="view-stack">
      <div className="card panel-bar">
        <div className="seg-group">
          <button type="button" className={mode === 'sources' ? 'active' : ''} onClick={() => setMode('sources')}>
            多数据源同屏对比
          </button>
          <button type="button" className={mode === 'entities' ? 'active' : ''} onClick={() => setMode('entities')}>
            区域/小区横向对比 ({resolvedTargets.length})
          </button>
        </div>

        {mode === 'sources' ? (
          <button type="button" className="btn-secondary" disabled={loadingSources} onClick={loadMultiSources}>
            {loadingSources ? '拉取对比中…' : '重新并发拉取'}
          </button>
        ) : (
          <div className="panel-tools">
            <div className="seg-group">
              <button type="button" className={!normalize ? 'active' : ''} onClick={() => setNormalize(false)}>
                绝对均价
              </button>
              <button type="button" className={normalize ? 'active' : ''} onClick={() => setNormalize(true)}>
                累计涨跌幅(%)
              </button>
            </div>
            {resolvedTargets.length > 0 && (
              <button type="button" className="btn-ghost" onClick={onClearTargets}>
                清空对比
              </button>
            )}
          </div>
        )}
      </div>

      {mode === 'sources' ? (
        <>
          <section className="card panel">
            <div className="panel-head">
              <div>
                <h2>{data.city.name} · 各数据源最新口径对比</h2>
                <p className="muted-text">并发请求所有已启用数据源，一眼看清不同口径的涨跌与响应速度</p>
              </div>
            </div>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>数据源</th>
                    <th>状态 / 延迟</th>
                    <th className="num">最新值</th>
                    <th className="num">环比</th>
                    <th className="num">同比</th>
                    <th className="num">统计期</th>
                    <th className="num">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {sourceResults.map((r) => (
                    <tr key={r.sourceId}>
                      <td>
                        <div className="source-cell">
                          <strong>{r.source.name}</strong>
                          <span className="tag-chip">{r.source.badge}</span>
                        </div>
                      </td>
                      <td>
                        {r.ok ? (
                          <span className="status-ok">● 正常 ({r.latencyMs}ms)</span>
                        ) : (
                          <span className="status-err" title={r.error}>● {r.error}</span>
                        )}
                      </td>
                      <td className="num">
                        {r.ok && r.city ? formatPrice(r.city.avg, r.city.unit) : '—'}
                      </td>
                      <td className={`num ${deltaClass(r.city?.mom)}`}>
                        {r.ok ? formatPct(r.city?.mom) : '—'}
                      </td>
                      <td className={`num ${deltaClass(r.city?.yoy)}`}>
                        {r.ok ? formatPct(r.city?.yoy) : '—'}
                      </td>
                      <td className="num">{r.city?.month || '—'}</td>
                      <td className="num">
                        <button
                          type="button"
                          className={data.source.id === r.sourceId ? 'btn-primary sm' : 'btn-secondary sm'}
                          disabled={!r.ok}
                          onClick={() => onSelectSource(r.sourceId)}
                        >
                          {data.source.id === r.sourceId ? '当前' : '切换'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="card panel">
            <div className="panel-head">
              <div>
                <h2>多数据源月度环比走势叠加 (%)</h2>
                <p className="muted-text">将「元/㎡」与「官方指数」统一换算为月度环比涨跌幅，实现跨口径同图对比</p>
              </div>
            </div>
            {sourceChartOpt ? (
              <div ref={sourceChartRef} className="chart-lg" />
            ) : (
              <div className="empty-box">{loadingSources ? '正在并发加载各数据源趋势…' : '暂无足够的多期趋势数据用于叠加。'}</div>
            )}
          </section>
        </>
      ) : (
        <>
          {resolvedTargets.length === 0 ? (
            <div className="card empty-state">
              <h2>尚未添加对比标的</h2>
              <p className="muted-text">
                在「行情总览」或「区域与小区」中点击任意卡片上的 ⚖ 图标即可加入对比（最多 4 个）。
              </p>
              {data.districts.length >= 2 && (
                <button type="button" className="btn-primary" onClick={onQuickSeedTargets}>
                  一键载入 {data.city.name} 前 3 个区县体验对比
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="compare-chips">
                {resolvedTargets.map((item, idx) => (
                  <div key={item.target.key} className="card compare-chip">
                    <span className="color-dot" style={{ background: PALETTE[idx % PALETTE.length] }} />
                    <div>
                      <strong>{item.target.name}</strong>
                      <div className="muted-text">
                        {formatPrice(item.avg, unit)} · 环比 {formatPct(item.mom)}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="mini-icon-btn"
                      onClick={() => onRemoveTarget(item.target.key)}
                      title="移出对比"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>

              <section className="card panel">
                <div className="panel-head">
                  <div>
                    <h2>{normalize ? '累计涨跌幅走势对比 (%)' : '历史均价走势对比'}</h2>
                    <p className="muted-text">
                      {normalize
                        ? '以起始月为 0% 基准，公平对比不同价格梯队区域的相对涨跌强弱'
                        : '同图展示各标的绝对单价曲线'}
                    </p>
                  </div>
                </div>
                {entityChartOpt ? (
                  <div ref={entityChartRef} className="chart-lg" />
                ) : (
                  <div className="empty-box">当前数据源暂未包含所选标的的多期历史曲线，可切换「演示源」查看完整对比走势。</div>
                )}
              </section>

              <section className="card panel">
                <div className="panel-head">
                  <h2>核心指标对照表</h2>
                </div>
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>标的</th>
                        <th>类型</th>
                        <th className="num">当前均价</th>
                        <th className="num">环比</th>
                        <th className="num">同比</th>
                      </tr>
                    </thead>
                    <tbody>
                      {resolvedTargets.map((item) => (
                        <tr key={item.target.key}>
                          <td><strong>{item.target.name}</strong></td>
                          <td>{item.target.kind === 'district' ? '区县' : `小区 · ${item.target.district || ''}`}</td>
                          <td className="num">{formatPrice(item.avg, unit)}</td>
                          <td className={`num ${deltaClass(item.mom)}`}>{formatPct(item.mom)}</td>
                          <td className={`num ${deltaClass(item.yoy)}`}>{formatPct(item.yoy)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )}
        </>
      )}
    </div>
  )
}
