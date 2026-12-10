import { useEffect, useRef } from 'react'
import type { EChartsCoreOption } from 'echarts/core'
import { echarts } from './charts'

export function useChart(option: EChartsCoreOption | null, onClick?: (params: any) => void) {
  const ref = useRef<HTMLDivElement>(null)
  const clickRef = useRef(onClick)
  clickRef.current = onClick

  useEffect(() => {
    const el = ref.current
    if (!el || !option) return
    const chart = echarts.getInstanceByDom(el) ?? echarts.init(el)
    chart.setOption(option, true)
    chart.off('click')
    if (clickRef.current) {
      chart.on('click', (p) => clickRef.current?.(p))
    }
    const ro = new ResizeObserver(() => chart.resize())
    ro.observe(el)
    return () => {
      ro.disconnect()
    }
  }, [option])

  useEffect(() => {
    const el = ref.current
    return () => {
      if (el) echarts.getInstanceByDom(el)?.dispose()
    }
  }, [])

  return ref
}
