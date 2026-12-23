/**
 * PHP-FPM 容量估算：用利特尔法则算并发，用内存上限反推 max_children，两者取小。
 */

export interface FpmOptions {
  /** 分配给 PHP 的可用内存（MB） */
  memoryMb: number
  /** 单个 FPM 进程常驻内存（MB） */
  processMb: number
  /** 预留内存（系统 + 其他服务，MB） */
  reserveMb: number
  /** 请求速率 */
  rps: number
  /** 平均请求处理时间（ms） */
  avgRequestMs: number
  /** 安全系数（1.2–2） */
  padding: number
}

export interface FpmResult {
  concurrency: number
  neededChildren: number
  maxByMemory: number
  maxChildren: number
  startServers: number
  minSpare: number
  maxSpare: number
  utilization: number
  peakMemoryMb: number
  spareMemoryMb: number
  verdict: '内存充裕' | '刚好够用' | '内存不足'
  ini: string
  warnings: string[]
}

const round = (value: number, digits = 1): number => {
  const factor = Math.pow(10, digits)
  return Math.round(value * factor) / factor
}

export function sizeFpm(options: FpmOptions): FpmResult {
  const { memoryMb, processMb, reserveMb, rps, avgRequestMs, padding } = options

  if (!Number.isFinite(memoryMb) || memoryMb <= 0) throw new Error('可用内存必须大于 0')
  if (!Number.isFinite(processMb) || processMb <= 0) throw new Error('单进程内存必须大于 0')
  if (!Number.isFinite(rps) || rps < 0) throw new Error('请求速率不能为负')
  if (!Number.isFinite(avgRequestMs) || avgRequestMs <= 0) throw new Error('平均处理时间必须大于 0')
  if (!Number.isFinite(padding) || padding < 1) throw new Error('安全系数不能小于 1')
  if (reserveMb >= memoryMb) throw new Error('预留内存不能大于等于可用内存')

  // 利特尔法则：并发 = 到达率 × 停留时间
  const concurrency = round((rps * avgRequestMs) / 1000, 2)
  const neededChildren = Math.max(2, Math.ceil(concurrency * padding))
  const usableMb = memoryMb - reserveMb
  const maxByMemory = Math.max(1, Math.floor(usableMb / processMb))

  const maxChildren = Math.min(neededChildren, maxByMemory)
  const startServers = Math.max(2, Math.min(maxChildren, Math.ceil(maxChildren * 0.25)))
  const minSpare = Math.max(1, Math.min(maxChildren, Math.ceil(maxChildren * 0.5)))
  const maxSpare = Math.max(minSpare, Math.min(maxChildren, Math.ceil(maxChildren * 0.75)))

  const utilization = maxChildren > 0 ? round((concurrency / maxChildren) * 100, 1) : 100
  const peakMemoryMb = round(maxChildren * processMb + reserveMb, 0)
  const spareMemoryMb = round(memoryMb - peakMemoryMb, 0)

  const verdict: FpmResult['verdict'] =
    neededChildren <= maxByMemory * 0.7 ? '内存充裕' : neededChildren <= maxByMemory ? '刚好够用' : '内存不足'

  const warnings: string[] = []
  if (neededChildren > maxByMemory) {
    warnings.push('按并发需要 ' + neededChildren + ' 个进程，内存只够 ' + maxByMemory + ' 个，多出来的请求会在 listen backlog 里排队甚至超时')
    warnings.push('解法：降单进程内存（关掉没用的扩展、限制 opcache 之外的大对象）、加机器，或把慢接口拆成异步任务')
  }
  if (maxChildren > 200) warnings.push('进程数超过 200，进程切换与内存带宽会成为瓶颈，考虑多机水平扩展而不是单机堆进程')
  if (utilization > 85) warnings.push('并发已占 max_children 的 ' + utilization + '%，几乎没有突发余量')
  if (processMb > 128) warnings.push('单进程 ' + processMb + 'MB 偏大，通常意味着业务代码里有大数组/全量查询，先查内存泄漏')
  if (reserveMb <= 0) warnings.push('没有预留内存，MySQL / Redis 与系统缓存会和 PHP 抢内存，容易触发 OOM Killer')

  const ini = [
    '[www]',
    'pm = dynamic',
    'pm.max_children = ' + maxChildren,
    'pm.start_servers = ' + startServers,
    'pm.min_spare_servers = ' + minSpare,
    'pm.max_spare_servers = ' + maxSpare,
    'pm.max_requests = 500',
    'pm.status_path = /fpm-status',
    'request_terminate_timeout = 30s',
    '; 慢日志（排查卡在哪个函数）',
    'request_slowlog_timeout = 5s',
    'slowlog = /var/log/php-fpm/slow.log',
    '',
    ';; 峰值满载内存约 ' + peakMemoryMb + ' MB（含预留 ' + reserveMb + ' MB），剩余 ' + spareMemoryMb + ' MB',
  ].join('\n')

  return {
    concurrency,
    neededChildren,
    maxByMemory,
    maxChildren,
    startServers,
    minSpare,
    maxSpare,
    utilization,
    peakMemoryMb,
    spareMemoryMb,
    verdict,
    ini,
    warnings: [...new Set(warnings)],
  }
}
