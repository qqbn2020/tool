/**
 * 浏览器宽带测速：多流并发 + 定时采样，逼近链路真实带宽。
 *
 * 原理：单条 TCP 受 BDP（带宽时延积）限制，往往只能跑出几百兆，
 * 所以下行/上行都用多条并发流同时拉，按「总字节数 ÷ 时长」算聚合吞吐。
 *
 * 数据源默认用 Cloudflare 的测速端点（已确认 Access-Control-Allow-Origin: *）：
 *   下行 GET https://speed.cloudflare.com/__down?bytes=N
 *   上行 POST https://speed.cloudflare.com/__up
 * 也可填自定义 URL（需允许跨域）。
 */

export interface SpeedtestOptions {
  /** 下行并发流数 */
  downStreams: number
  /** 上行并发流数 */
  upStreams: number
  /** 下行测试时长（ms） */
  durationMs: number
  /** 下行每次请求的字节数 */
  downChunkBytes: number
  /** 上行每块上传字节数 */
  upChunkBytes: number
  /** 下行地址模板，含 {bytes} 占位 */
  downUrl: string
  /** 上行地址 */
  upUrl: string
}

export interface SpeedSample {
  /** 相对测试开始的毫秒数 */
  ms: number
  /** 该采样窗口的瞬时速率（Mbps） */
  mbps: number
}

export interface LatencyStats {
  min: number
  avg: number
  jitter: number
  samples: number[]
}

export type Stage = 'idle' | 'latency' | 'down' | 'up' | 'done'

export interface SpeedProgress {
  stage: Stage
  bytes: number
  elapsedMs: number
  mbps: number
  samples: SpeedSample[]
}

export interface SpeedResult {
  latency: LatencyStats
  downMbps: number
  upMbps: number
  downBytes: number
  upBytes: number
  downSamples: SpeedSample[]
  upSamples: SpeedSample[]
  durationMs: number
  cancelled: boolean
  warnings: string[]
}

export const DEFAULT_DOWN_URL = 'https://speed.cloudflare.com/__down?bytes={bytes}'
export const DEFAULT_UP_URL = 'https://speed.cloudflare.com/__up'

const now = (): number => performance.now()
const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms))

/** 主动取消（用户点停止） */
export class CancelledError extends Error {
  constructor() {
    super('测速已取消')
    this.name = 'CancelledError'
  }
}

const buildDownUrl = (template: string, bytes: number): string => {
  const base = template.includes('{bytes}') ? template.replace('{bytes}', String(bytes)) : template
  return base + (base.includes('?') ? '&' : '?') + 'r=' + Math.random().toString(36).slice(2)
}

const validate = (options: SpeedtestOptions): void => {
  if (!Number.isFinite(options.downStreams) || options.downStreams < 1 || options.downStreams > 16) throw new Error('下行并发流数应在 1–16 之间')
  if (!Number.isFinite(options.upStreams) || options.upStreams < 1 || options.upStreams > 16) throw new Error('上行并发流数应在 1–16 之间')
  if (!Number.isFinite(options.durationMs) || options.durationMs < 3000 || options.durationMs > 60000) throw new Error('单阶段时长应在 3–60 秒之间')
  if (!Number.isFinite(options.downChunkBytes) || options.downChunkBytes < 100_000) throw new Error('下行单块至少 100KB')
  if (!Number.isFinite(options.upChunkBytes) || options.upChunkBytes < 100_000) throw new Error('上行单块至少 100KB')
  if (!/^https:\/\//i.test(options.downUrl)) throw new Error('下行地址必须是 https（HTTPS 页面不能请求 http）')
  if (!/^https:\/\//i.test(options.upUrl)) throw new Error('上行地址必须是 https')
}

/** 延迟：拉极小响应测往返，取 min/avg 与抖动（相邻差值平均） */
export async function measureLatency(downUrlTemplate: string, rounds: number, signal: AbortSignal): Promise<LatencyStats> {
  const samples: number[] = []
  // 第一次请求包含 DNS/TLS 建连，属于冷启动，不记录（否则平均值与抖动都会被拉偏）
  for (let i = 0; i <= rounds; i += 1) {
    if (signal.aborted) throw new CancelledError()
    const started = now()
    try {
      const res = await fetch(buildDownUrl(downUrlTemplate, 0), { cache: 'no-store', signal })
      await res.arrayBuffer()
      if (i > 0) samples.push(Math.round((now() - started) * 10) / 10)
    } catch (err) {
      if (signal.aborted) throw new CancelledError()
      throw new Error('延迟测试失败：' + (err instanceof Error ? err.message : String(err)) + '（可能是端点不可达或被跨域策略拦截）')
    }
    await sleep(60)
  }
  if (samples.length === 0) throw new Error('延迟测试没有拿到有效样本')
  const min = Math.min(...samples)
  const avg = samples.reduce((sum, item) => sum + item, 0) / samples.length
  let jitterSum = 0
  for (let i = 1; i < samples.length; i += 1) jitterSum += Math.abs((samples[i] as number) - (samples[i - 1] as number))
  return {
    min: Math.round(min * 10) / 10,
    avg: Math.round(avg * 10) / 10,
    jitter: samples.length > 1 ? Math.round((jitterSum / (samples.length - 1)) * 10) / 10 : 0,
    samples,
  }
}

/** 一条下行流：持续拉取直到时间到或用尽信号 */
async function downloadLoop(
  template: string,
  chunkBytes: number,
  deadline: number,
  signal: AbortSignal,
  onBytes: (count: number) => void,
): Promise<void> {
  while (now() < deadline) {
    if (signal.aborted) return
    let res: Response
    try {
      res = await fetch(buildDownUrl(template, chunkBytes), { cache: 'no-store', signal })
    } catch (err) {
      if (signal.aborted) return
      throw new Error('下行请求失败：' + (err instanceof Error ? err.message : String(err)))
    }
    if (!res.ok) throw new Error('下行地址返回 HTTP ' + res.status)
    if (!res.body) {
      const buffer = await res.arrayBuffer()
      onBytes(buffer.byteLength)
      continue
    }
    const reader = res.body.getReader()
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      if (value) onBytes(value.byteLength)
      if (now() >= deadline || signal.aborted) {
        try {
          await reader.cancel()
        } catch {
          // 取消失败无所谓，下面统一 abort
        }
        return
      }
    }
  }
}

/** 一条上行流：反复 POST 固定大小的块，按完成字节累计 */
async function uploadLoop(url: string, chunkBytes: number, deadline: number, signal: AbortSignal, payload: ArrayBuffer, onBytes: (count: number) => void): Promise<void> {
  while (now() < deadline) {
    if (signal.aborted) return
    let res: Response
    try {
      // 不加 Content-Type，避免触发预检
      res = await fetch(url, { method: 'POST', body: new Blob([payload]), cache: 'no-store', signal })    } catch (err) {
      if (signal.aborted) return
      throw new Error('上行请求失败：' + (err instanceof Error ? err.message : String(err)))
    }
    if (!res.ok) throw new Error('上行地址返回 HTTP ' + res.status + '（部分端点不接受跨域 POST）')
    try {
      await res.arrayBuffer()
    } catch {
      // 响应体无所谓
    }
    onBytes(chunkBytes)
  }
}

/** 跑一次完整测速：延迟 → 下行 → 上行 */
export async function runSpeedtest(
  options: SpeedtestOptions,
  hooks: { onProgress?: (progress: SpeedProgress) => void; signal: AbortSignal },
): Promise<SpeedResult> {
  validate(options)
  const { onProgress, signal } = hooks
  const warnings: string[] = []
  /** 前 1 秒属于 TCP 慢启动与并发流建立期，不计入最终速率（与 speedtest 的做法一致） */
  const WARMUP_MS = 1000

  const emit = (stage: Stage, bytes: number, elapsedMs: number, samples: SpeedSample[]) => {
    if (!onProgress) return
    const mbps = elapsedMs > 0 ? Math.round(((bytes * 8) / 1e6 / (elapsedMs / 1000)) * 10) / 10 : 0
    onProgress({ stage, bytes, elapsedMs, mbps, samples: [...samples] })
  }

  emit('latency', 0, 0, [])
  const latency = await measureLatency(options.downUrl, 6, signal)
  if (signal.aborted) throw new CancelledError()

  // —— 下行 ——
  const downStart = now()
  const downDeadline = downStart + options.durationMs
  let downBytes = 0
  let downWarmBytes = -1
  let downLastBytes = 0
  let downLastAt = downStart
  const downSamples: SpeedSample[] = []

  const sampler = setInterval(() => {
    const at = now()
    const deltaBytes = downBytes - downLastBytes
    const deltaMs = at - downLastAt
    if (downWarmBytes < 0 && at - downStart >= WARMUP_MS) downWarmBytes = downBytes
    if (deltaMs > 0) {
      downSamples.push({ ms: Math.round(at - downStart), mbps: Math.round(((deltaBytes * 8) / 1e6 / (deltaMs / 1000)) * 10) / 10 })
      downLastBytes = downBytes
      downLastAt = at
    }
    emit('down', downBytes, at - downStart, downSamples)
  }, 250)

  try {
    const streams = Array.from({ length: options.downStreams }, () =>
      downloadLoop(options.downUrl, options.downChunkBytes, downDeadline, signal, (count) => {
        downBytes += count
      }),
    )
    await Promise.all(streams)
  } catch (err) {
    clearInterval(sampler)
    throw err instanceof CancelledError ? err : err instanceof Error ? new Error(err.message) : new Error('下行测试失败')
  } finally {
    clearInterval(sampler)
  }

  const downElapsed = now() - downStart
  const warmBytes = downWarmBytes < 0 ? 0 : downWarmBytes
  const steadyMs = downElapsed - WARMUP_MS
  const downMbps = steadyMs > 0 ? Math.round((((downBytes - warmBytes) * 8) / 1e6) / (steadyMs / 1000) * 10) / 10 : 0
  emit('down', downBytes, downElapsed, downSamples)
  if (signal.aborted) {
    return { latency, downMbps, upMbps: 0, downBytes, upBytes: 0, downSamples, upSamples: [], durationMs: Math.round(downElapsed), cancelled: true, warnings }
  }

  // —— 上行 ——
  const upStart = now()
  const upDeadline = upStart + options.durationMs
  let upBytes = 0
  let upWarmBytes = -1
  let upLastBytes = 0
  let upLastAt = upStart
  const upSamples: SpeedSample[] = []
  const payloadBuffer = new ArrayBuffer(options.upChunkBytes)
  const payload = new Uint8Array(payloadBuffer)
  // 用随机内容，避免中间层压缩把结果做大
  const random = crypto.getRandomValues(new Uint8Array(4096))
  for (let offset = 0; offset < payload.length; offset += 4096) {
    payload.set(random.subarray(0, Math.min(4096, payload.length - offset)), offset)
  }

  const upSampler = setInterval(() => {
    const at = now()
    const deltaBytes = upBytes - upLastBytes
    const deltaMs = at - upLastAt
    if (upWarmBytes < 0 && at - upStart >= WARMUP_MS) upWarmBytes = upBytes
    if (deltaMs > 0) {
      upSamples.push({ ms: Math.round(at - upStart), mbps: Math.round(((deltaBytes * 8) / 1e6 / (deltaMs / 1000)) * 10) / 10 })
      upLastBytes = upBytes
      upLastAt = at
    }
    emit('up', upBytes, at - upStart, upSamples)
  }, 250)

  try {
    const streams = Array.from({ length: options.upStreams }, () =>
      uploadLoop(options.upUrl, options.upChunkBytes, upDeadline, signal, payloadBuffer, (count) => {
        upBytes += count
      }),
    )
    await Promise.all(streams)
  } catch (err) {
    clearInterval(upSampler)
    throw err instanceof CancelledError ? err : err instanceof Error ? new Error(err.message) : new Error('上行测试失败')
  } finally {
    clearInterval(upSampler)
  }

  const upElapsed = now() - upStart
  const upWarm = upWarmBytes < 0 ? 0 : upWarmBytes
  const upSteadyMs = upElapsed - WARMUP_MS
  const upMbps = upSteadyMs > 0 ? Math.round((((upBytes - upWarm) * 8) / 1e6) / (upSteadyMs / 1000) * 10) / 10 : 0
  emit('up', upBytes, upElapsed, upSamples)

  if (options.downStreams < 4) warnings.push('下行只开了 ' + options.downStreams + ' 条并发流，单流受 BDP 限制，很可能测不出真正的宽带上限')
  if (downMbps >= 900) warnings.push('下行已接近千兆，测速端点或本机网卡可能成为瓶颈，结果偏保守')
  if (downMbps < 20) warnings.push('下行不足 20Mbps，先排除 WiFi 信号、代理/VPN、端点距离与运营商限速')
  if (latency.jitter > 30) warnings.push('抖动 ' + latency.jitter + ' ms 偏大，多为无线链路或链路拥塞')
  if (upBytes === 0) warnings.push('上行没有拿到有效字节，端点可能拒绝跨域 POST，可换自定义上行地址')

  return {
    latency,
    downMbps,
    upMbps,
    downBytes,
    upBytes,
    downSamples,
    upSamples,
    durationMs: Math.round(downElapsed + upElapsed),
    cancelled: signal.aborted,
    warnings: [...new Set(warnings)],
  }
}
