import { useState } from 'react'
import { checkSourceHealth } from '../api'
import { formatPrice } from '../charts'
import type { CustomSourceConfig, HealthResult, SourceMeta } from '../types'

interface SourceManagerModalProps {
  open: boolean
  onClose: () => void
  sources: SourceMeta[]
  activeSourceId: string
  city: string
  customSource: CustomSourceConfig | null
  onSelectSource: (id: string) => void
  onSaveCustomSource: (cfg: CustomSourceConfig | null) => void
}

export function SourceManagerModal({
  open,
  onClose,
  sources,
  activeSourceId,
  city,
  customSource,
  onSelectSource,
  onSaveCustomSource,
}: SourceManagerModalProps) {
  const [name, setName] = useState(customSource?.name ?? '自定义行情源')
  const [url, setUrl] = useState(customSource?.url ?? '')
  const [healthMap, setHealthMap] = useState<Record<string, HealthResult | 'testing'>>({})
  const [formMsg, setFormMsg] = useState<string | null>(null)

  if (!open) return null

  const testOne = async (sourceId: string, overrideCustom?: CustomSourceConfig | null) => {
    setHealthMap((prev) => ({ ...prev, [sourceId]: 'testing' }))
    try {
      const res = await checkSourceHealth({
        sourceId,
        city,
        customSource: overrideCustom ?? customSource,
      })
      setHealthMap((prev) => ({ ...prev, [sourceId]: res }))
    } catch (e) {
      setHealthMap((prev) => ({
        ...prev,
        [sourceId]: {
          ok: false,
          sourceId,
          latencyMs: 0,
          error: e instanceof Error ? e.message : '测速失败',
        },
      }))
    }
  }

  const testAll = async () => {
    await Promise.all(sources.map((s) => testOne(s.id)))
  }

  const handleSaveCustom = () => {
    const trimmed = url.trim()
    if (!trimmed) {
      onSaveCustomSource(null)
      setFormMsg('已清除自定义数据源')
      return
    }
    try {
      const parsed = new URL(trimmed)
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        setFormMsg('仅支持标准 HTTP / HTTPS 接口地址')
        return
      }
    } catch {
      setFormMsg('请输入格式正确的接口 URL')
      return
    }
    const cfg: CustomSourceConfig = { name: name.trim() || '自定义源', url: trimmed }
    onSaveCustomSource(cfg)
    setFormMsg('已保存自定义数据源，可直接切换使用')
  }

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="数据源管理">
      <div className="modal-panel card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div>
            <h2>数据源管理与连通性检测</h2>
            <p className="muted-text">支持一键切换内置实时源、官方统计指数，或接入自定义 JSON 行情接口</p>
          </div>
          <div className="modal-head-actions">
            <button type="button" className="btn-secondary" onClick={testAll}>
              一键测速
            </button>
            <button type="button" className="icon-btn" onClick={onClose} aria-label="关闭">
              ✕
            </button>
          </div>
        </div>

        <div className="source-list">
          {sources.map((s) => {
            const status = healthMap[s.id]
            const isActive = s.id === activeSourceId
            return (
              <div key={s.id} className={`source-item ${isActive ? 'is-active' : ''}`}>
                <div className="source-item-main">
                  <div className="source-item-title">
                    <span className={`dot ${s.isLive ? 'live' : 'local'}`} />
                    <strong>{s.name}</strong>
                    <span className="tag-chip">{s.badge}</span>
                    <span className="tag-chip">单位：{s.unit}</span>
                  </div>
                  <p className="source-item-desc">{s.description}</p>
                  {status && status !== 'testing' && (
                    <p className={`health-line ${status.ok ? 'ok' : 'err'}`}>
                      {status.ok
                        ? `✓ 正常 · ${status.latencyMs}ms · 最新值 ${formatPrice(status.avg, status.unit)} (${status.month || '最新'})`
                        : `✕ 不可用 · ${status.error}`}
                    </p>
                  )}
                </div>
                <div className="source-item-actions">
                  <button
                    type="button"
                    className="btn-ghost"
                    disabled={status === 'testing'}
                    onClick={() => testOne(s.id)}
                  >
                    {status === 'testing' ? '检测中…' : '测速'}
                  </button>
                  <button
                    type="button"
                    className={isActive ? 'btn-primary' : 'btn-secondary'}
                    onClick={() => {
                      onSelectSource(s.id)
                      onClose()
                    }}
                  >
                    {isActive ? '当前使用' : '切换'}
                  </button>
                </div>
              </div>
            )
          })}
        </div>

        <div className="custom-source-box">
          <h3>接入自定义 JSON 数据源</h3>
          <p className="muted-text">
            输入任意返回标准 JSON 的行情接口地址（支持 <code>{'{city}'}</code> 占位符自动替换当前城市代码，如 <code>cq</code>、<code>cd</code>）。
          </p>
          <div className="custom-form">
            <label>
              <span>数据源名称</span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="例如：我的行情接口"
              />
            </label>
            <label className="grow">
              <span>JSON 接口地址</span>
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="输入你的 JSON 接口地址"
              />
            </label>
          </div>
          <div className="custom-actions">
            <button type="button" className="btn-primary" onClick={handleSaveCustom}>
              保存自定义源
            </button>
            {url.trim() && (
              <button
                type="button"
                className="btn-secondary"
                onClick={() => testOne('custom', { name: name.trim() || '自定义源', url: url.trim() })}
              >
                测试此接口
              </button>
            )}
            {customSource && (
              <button
                type="button"
                className="btn-ghost"
                onClick={() => {
                  setUrl('')
                  onSaveCustomSource(null)
                  setFormMsg('已移除自定义数据源')
                }}
              >
                移除
              </button>
            )}
            {formMsg && <span className="form-msg">{formMsg}</span>}
          </div>
          <details className="schema-hint">
            <summary>查看支持的 JSON 字段格式</summary>
            <pre>{`{
  "city": { "name": "重庆", "avg": 11850, "mom": -0.35, "yoy": -2.1, "month": "2026-12" },
  "trend": [{ "date": "2026-11", "avg": 11890, "mom": -0.2 }],
  "districts": [{ "id": "1", "name": "渝北区", "avg": 14680, "mom": 0.42, "yoy": -1.2 }],
  "communities": [{ "id": "c1", "name": "照母山·御府", "district": "渝北区", "avg": 16200, "mom": 0.65 }]
}`}</pre>
          </details>
        </div>
      </div>
    </div>
  )
}
