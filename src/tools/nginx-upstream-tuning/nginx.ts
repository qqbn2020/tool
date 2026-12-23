/**
 * Nginx 连接容量与 upstream 长连接估算：
 * 客户端并发 + 与 upstream 之间的在途连接 = 需要同时持有的连接数。
 */

export interface NginxOptions {
  /** worker_processes */
  workerProcesses: number
  /** worker_connections */
  workerConnections: number
  /** 入口请求速率 */
  clientRps: number
  /** 后端平均响应时间（ms，含后端处理） */
  avgResponseMs: number
  /** upstream keepalive 池大小，0 表示不开长连接 */
  keepalivePool: number
  /** upstream 个数（多台后端） */
  upstreamCount: number
  /** 单个请求打到 upstream 的次数（页面含多个接口则 >1） */
  upstreamCallsPerRequest: number
  /** 上游平均耗时（ms） */
  upstreamMs: number
}

export interface NginxResult {
  maxConnections: number
  concurrentClients: number
  concurrentUpstream: number
  totalConcurrent: number
  utilization: number
  timeWaitPerSecond: number
  maxRpsWithoutKeepalive: number
  recommendedKeepalive: number
  verdict: '余量充足' | '偏紧' | '不够'
  conf: string
  warnings: string[]
}

const round = (value: number, digits = 1): number => {
  const factor = Math.pow(10, digits)
  return Math.round(value * factor) / factor
}

/** 默认临时端口范围 32768–60999 ≈ 28232 个 */
const EPHEMERAL_PORTS = 28232
/** TIME_WAIT 默认 60 秒 */
const TIME_WAIT_SECONDS = 60

export function tuneNginx(options: NginxOptions): NginxResult {
  const { workerProcesses, workerConnections, clientRps, avgResponseMs, keepalivePool, upstreamCount, upstreamCallsPerRequest, upstreamMs } = options

  if (!Number.isFinite(workerProcesses) || workerProcesses <= 0) throw new Error('worker_processes 必须大于 0')
  if (!Number.isFinite(workerConnections) || workerConnections <= 0) throw new Error('worker_connections 必须大于 0')
  if (!Number.isFinite(clientRps) || clientRps <= 0) throw new Error('请求速率必须大于 0')
  if (!Number.isFinite(avgResponseMs) || avgResponseMs <= 0) throw new Error('平均响应时间必须大于 0')
  if (!Number.isFinite(keepalivePool) || keepalivePool < 0) throw new Error('keepalive 池大小不能为负')
  if (!Number.isFinite(upstreamCount) || upstreamCount < 1) throw new Error('upstream 数量至少为 1')
  if (!Number.isFinite(upstreamCallsPerRequest) || upstreamCallsPerRequest < 1) throw new Error('每请求 upstream 调用次数至少为 1')
  if (!Number.isFinite(upstreamMs) || upstreamMs <= 0) throw new Error('上游耗时必须大于 0')

  const maxConnections = workerProcesses * workerConnections
  const concurrentClients = round((clientRps * avgResponseMs) / 1000, 0)
  const concurrentUpstream = round((clientRps * upstreamCallsPerRequest * upstreamMs) / 1000 / upstreamCount, 0)
  const totalConcurrent = concurrentClients + concurrentUpstream
  const utilization = round((totalConcurrent / maxConnections) * 100, 1)

  // 不开 upstream 长连接时，每个请求都会新建一条到后端的连接并留下 TIME_WAIT
  const timeWaitPerSecond = keepalivePool > 0 ? 0 : Math.round(clientRps * upstreamCallsPerRequest)
  const maxRpsWithoutKeepalive = Math.floor(EPHEMERAL_PORTS / TIME_WAIT_SECONDS)

  const recommendedKeepalive = keepalivePool > 0 ? Math.max(keepalivePool, Math.ceil(concurrentUpstream * 1.2)) : Math.max(16, Math.ceil(concurrentUpstream * 1.2))

  const verdict: NginxResult['verdict'] = utilization <= 50 ? '余量充足' : utilization <= 80 ? '偏紧' : '不够'

  const warnings: string[] = []
  if (utilization > 80) warnings.push('并发连接已占 worker_connections 总量的 ' + utilization + '%，超限时 Nginx 会直接静默丢弃连接，日志里出现 "worker_connections are not enough"')
  if (keepalivePool === 0 && clientRps * upstreamCallsPerRequest > maxRpsWithoutKeepalive) {
    warnings.push('不开 upstream keepalive 时每秒产生 ' + timeWaitPerSecond + ' 条 TIME_WAIT，超过端口可持续回收上限约 ' + maxRpsWithoutKeepalive + '/s，会出现 connect() failed (Cannot assign requested address)')
  }
  if (keepalivePool > 0 && keepalivePool < concurrentUpstream) warnings.push('keepalive 池 ' + keepalivePool + ' 小于在途连接 ' + concurrentUpstream + '，长连接复用率上不去，建议至少 ' + Math.ceil(concurrentUpstream * 1.2))
  if (workerConnections > 20000) warnings.push('worker_connections ' + workerConnections + ' 偏大，单进程内存与 fd 压力都高，先确认 ulimit -n 和系统内存')
  if (upstreamMs > avgResponseMs) warnings.push('上游耗时大于整体响应时间，说明数据来自缓存或 Nginx 直接返回，确认参数是否填反')

  const conf = [
    '# 主配置',
    'worker_processes ' + workerProcesses + ';',
    'events {',
    '    worker_connections ' + workerConnections + ';',
    '    multi_accept on;',
    '    use epoll;',
    '}',
    '',
    'http {',
    '    keepalive_timeout 65s;',
    '    keepalive_requests 1000;',
    '',
    '    upstream backend {',
    '        server 127.0.0.1:9000 max_fails=3 fail_timeout=10s;',
    '        # server 127.0.0.1:9001;',
    '        keepalive ' + recommendedKeepalive + ';          # 保持在途连接 × 1.2',
    '        keepalive_requests 1000;',
    '        keepalive_timeout 60s;',
    '    }',
    '',
    '    server {',
    '        location / {',
    '            proxy_pass http://backend;',
    '            proxy_http_version 1.1;               # keepalive 必须 1.1',
    '            proxy_set_header Connection "";       # 清掉 close，否则长连接失效',
    '            proxy_set_header Host $host;',
    '            proxy_connect_timeout 2s;',
    '            proxy_read_timeout 30s;',
    '            proxy_next_upstream error timeout http_502 http_504;',
    '        }',
    '    }',
    '}',
  ].join('\n')

  return {
    maxConnections,
    concurrentClients,
    concurrentUpstream,
    totalConcurrent,
    utilization,
    timeWaitPerSecond,
    maxRpsWithoutKeepalive,
    recommendedKeepalive,
    verdict,
    conf,
    warnings: [...new Set(warnings)],
  }
}
