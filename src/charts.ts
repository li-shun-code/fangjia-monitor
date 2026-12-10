import * as echarts from 'echarts/core'
import { BarChart, LineChart } from 'echarts/charts'
import { GridComponent, LegendComponent, MarkLineComponent, TooltipComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import type { ThemeMode } from './types'

echarts.use([LineChart, BarChart, GridComponent, TooltipComponent, LegendComponent, MarkLineComponent, CanvasRenderer])

export { echarts }

export const UP_COLOR = '#f43f5e' // 涨红
export const DOWN_COLOR = '#10b981' // 跌绿
export const PALETTE = ['#14b8a6', '#38bdf8', '#f59e0b', '#a78bfa', '#f43f5e']

export function getChartTheme(theme: ThemeMode) {
  const isDark = theme === 'dark'
  return {
    text: isDark ? '#94a3b8' : '#475569',
    strong: isDark ? '#f1f5f9' : '#0f172a',
    splitLine: isDark ? 'rgba(148, 163, 184, 0.12)' : 'rgba(15, 23, 42, 0.08)',
    axisLine: isDark ? 'rgba(148, 163, 184, 0.2)' : 'rgba(15, 23, 42, 0.15)',
    tooltipBg: isDark ? 'rgba(15, 23, 42, 0.94)' : 'rgba(255, 255, 255, 0.96)',
    tooltipBorder: isDark ? 'rgba(148, 163, 184, 0.22)' : 'rgba(15, 23, 42, 0.12)',
  }
}

export function formatPrice(val: number | null | undefined, unit = '元/㎡'): string {
  if (val == null || Number.isNaN(val)) return '—'
  if (unit.includes('指数')) return val.toFixed(1)
  return `${Math.round(val).toLocaleString('zh-CN')} ${unit}`
}

export function formatPct(val: number | null | undefined): string {
  if (val == null || Number.isNaN(val)) return '—'
  const sign = val > 0 ? '+' : ''
  return `${sign}${val.toFixed(2)}%`
}

export function deltaClass(val: number | null | undefined): string {
  if (val == null || val === 0) return 'flat'
  return val > 0 ? 'up' : 'down'
}
