// 轻量内存 TTL 缓存（按需实时拉取后短期缓存，避免频繁请求源站）
const DEFAULT_TTL_MS = 10 * 60 * 1000 // 10 分钟

class MemoryCache {
  constructor(ttlMs = DEFAULT_TTL_MS) {
    this.ttlMs = ttlMs
    this.store = new Map()
  }

  get(key) {
    const entry = this.store.get(key)
    if (!entry) return null
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key)
      return null
    }
    return entry
  }

  set(key, value, ttlMs = this.ttlMs) {
    const now = Date.now()
    const entry = {
      value,
      cachedAt: new Date(now).toISOString(),
      expiresAt: now + ttlMs,
    }
    this.store.set(key, entry)
    return entry
  }

  deletePrefix(prefix) {
    for (const k of this.store.keys()) {
      if (k.startsWith(prefix)) this.store.delete(k)
    }
  }

  clear() {
    this.store.clear()
  }
}

export const cache = new MemoryCache()
