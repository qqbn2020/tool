/** 带超时的公开 API 请求辅助：统一 10 秒超时、中文错误提示、JSON 解析 */

export async function fetchJson<T = any>(url: string, options?: RequestInit, timeoutMs = 10000): Promise<T> {
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: { Accept: 'application/json', ...(options?.headers ?? {}) },
    })
    if (!response.ok) {
      throw new Error(`服务返回 ${response.status} ${response.statusText || ''}`.trim())
    }
    return await response.json() as T
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error('请求超时，请稍后重试')
    }
    if (err instanceof TypeError) {
      throw new Error('网络不可用或被浏览器拦截，请检查网络')
    }
    throw err
  } finally {
    window.clearTimeout(timer)
  }
}

/** 简单的内存缓存：同一 key 在 ttl 毫秒内复用结果 */
const cache = new Map<string, { at: number; value: unknown }>()

export function cached<T>(key: string, ttl: number, loader: () => Promise<T>): Promise<T> {
  const hit = cache.get(key)
  if (hit && Date.now() - hit.at < ttl) return Promise.resolve(hit.value as T)
  return loader().then((value) => {
    cache.set(key, { at: Date.now(), value })
    return value
  })
}
