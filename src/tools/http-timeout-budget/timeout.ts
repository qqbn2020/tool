/**
 * 全链路超时预算：从用户能忍的上限倒推每层超时，并检查「下游比上游还长」这类常见错位。
 * 只做数值一致性检查，不探测真实延迟。
 */

export interface TimeoutOptions {
  /** 用户侧能接受的总等待（ms） */
  clientBudgetMs: number
  /** 客户端留白 */
  clientMarginPercent: number
  /** 网关超时 */
  gatewayMs: number
  /** 应用超时 */
  appMs: number
  /** DB 单次超时 */
  dbMs: number
  /** DB 重试次数（含首次，1 表示不重试） */
  dbAttempts: number
  /** 缓存/Redis 超时 */
  cacheMs: number
  /** 第三方上游单次超时 */
  upstreamMs: number
  /** 上游重试次数 */
  upstreamAttempts: number
  /** 每次重试前的退避（ms） */
  backoffMs: number
  /** 网关转发固定开销 */
  gatewayOverheadMs: number
  /** 应用内序列化/模板等固定开销 */
  appOverheadMs: number
}

export interface TimeoutLayer {
  name: string
  worstMs: number
  share: number
  note: string
}

export interface TimeoutResult {
  usableMs: number
  dbWorstMs: number
  upstreamWorstMs: number
  downstreamWorstMs: number
  appWorstMs: number
  gatewayWorstMs: number
  totalWorstMs: number
  fits: boolean
  slackMs: number
  layers: TimeoutLayer[]
  violations: string[]
  suggestions: { label: string; code: string }[]
  warnings: string[]
}

const round = (value: number, digits = 0): number => {
  const factor = Math.pow(10, digits)
  return Math.round(value * factor) / factor
}

export function planTimeouts(options: TimeoutOptions): TimeoutResult {
  const {
    clientBudgetMs,
    clientMarginPercent,
    gatewayMs,
    appMs,
    dbMs,
    dbAttempts,
    cacheMs,
    upstreamMs,
    upstreamAttempts,
    backoffMs,
    gatewayOverheadMs,
    appOverheadMs,
  } = options

  if (!Number.isFinite(clientBudgetMs) || clientBudgetMs <= 0) throw new Error('用户侧预算必须大于 0')
  if (!Number.isFinite(gatewayMs) || gatewayMs <= 0) throw new Error('网关超时必须大于 0')
  if (!Number.isFinite(appMs) || appMs <= 0) throw new Error('应用超时必须大于 0')
  if (!Number.isFinite(dbAttempts) || dbAttempts < 1) throw new Error('DB 重试次数至少为 1（含首次）')
  if (!Number.isFinite(upstreamAttempts) || upstreamAttempts < 1) throw new Error('上游重试次数至少为 1')
  if (!Number.isFinite(backoffMs) || backoffMs < 0) throw new Error('退避时间不能为负')
  if (!Number.isFinite(clientMarginPercent) || clientMarginPercent < 0 || clientMarginPercent >= 100) throw new Error('留白比例应在 0–100 之间')

  const margin = clientBudgetMs * (clientMarginPercent / 100)
  const usableMs = clientBudgetMs - margin

  // 重试放大：每次尝试都要耗满超时，再加退避
  const dbWorstMs = dbAttempts * dbMs + (dbAttempts - 1) * backoffMs
  const upstreamWorstMs = upstreamAttempts * upstreamMs + (upstreamAttempts - 1) * backoffMs
  // 最坏情况：三个下游串行全部耗尽
  const downstreamWorstMs = dbWorstMs + upstreamWorstMs + cacheMs
  const appWorstMs = downstreamWorstMs + appOverheadMs
  const gatewayWorstMs = appWorstMs + gatewayOverheadMs
  const totalWorstMs = gatewayWorstMs
  const slackMs = round(usableMs - totalWorstMs)
  const fits = slackMs >= 0

  const layers: TimeoutLayer[] = [
    { name: '用户侧预算', worstMs: clientBudgetMs, share: 100, note: '浏览器 / App 的 fetch 超时' },
    { name: '可用预算', worstMs: usableMs, share: (usableMs / clientBudgetMs) * 100, note: '去掉 ' + clientMarginPercent + '% 留白' },
    { name: '网关（最坏）', worstMs: gatewayWorstMs, share: (gatewayWorstMs / clientBudgetMs) * 100, note: '配置 ' + gatewayMs + ' ms，含转发开销 ' + gatewayOverheadMs + ' ms' },
    { name: '应用（最坏）', worstMs: appWorstMs, share: (appWorstMs / clientBudgetMs) * 100, note: '配置 ' + appMs + ' ms，含开销 ' + appOverheadMs + ' ms' },
    { name: 'DB（重试后）', worstMs: dbWorstMs, share: (dbWorstMs / clientBudgetMs) * 100, note: dbAttempts + ' 次 × ' + dbMs + ' ms' },
    { name: '上游（重试后）', worstMs: upstreamWorstMs, share: (upstreamWorstMs / clientBudgetMs) * 100, note: upstreamAttempts + ' 次 × ' + upstreamMs + ' ms' },
    { name: '缓存', worstMs: cacheMs, share: (cacheMs / clientBudgetMs) * 100, note: 'Redis 应 fail fast' },
  ]

  const violations: string[] = []
  if (appMs >= gatewayMs) violations.push('应用超时 ' + appMs + ' ms ≥ 网关超时 ' + gatewayMs + ' ms：网关会先断开，应用里的错误处理白做')
  if (dbMs >= appMs) violations.push('DB 超时 ' + dbMs + ' ms ≥ 应用超时 ' + appMs + ' ms：DB 还没超时应用就先被掐断，慢查询会越积越多')
  if (upstreamMs >= appMs) violations.push('上游超时 ' + upstreamMs + ' ms ≥ 应用超时 ' + appMs + ' ms：第三方慢时应用被自己的超时打断，等于没设')
  if (cacheMs >= dbMs) violations.push('缓存超时 ' + cacheMs + ' ms ≥ DB 超时 ' + dbMs + ' ms：缓存本该是快的，超时应当更短（建议 50–100ms）')
  if (dbAttempts > 1 && dbWorstMs > appMs * 0.7) violations.push('DB 重试 ' + dbAttempts + ' 次最多耗 ' + dbWorstMs + ' ms，占满了应用时间片；重试只适合幂等且快速的查询')
  if (upstreamAttempts > 3) violations.push('上游重试 ' + upstreamAttempts + ' 次过多，被调方故障时会把流量放大 ' + upstreamAttempts + ' 倍')
  if (!fits) violations.push('最坏情况 ' + totalWorstMs + ' ms 超出可用预算 ' + round(usableMs) + ' ms，用户会先看到失败，日志里却是"正常完成"')

  // 从预算倒推一套自洽配置
  const suggestedGateway = round(usableMs)
  const suggestedApp = round(usableMs - gatewayOverheadMs)
  const downstreamBudget = Math.max(50, suggestedApp - appOverheadMs)
  const suggestedCache = Math.min(100, Math.round(downstreamBudget * 0.1))
  const suggestedDb = round((downstreamBudget - suggestedCache) * 0.55)
  const suggestedUpstream = round(downstreamBudget - suggestedCache - suggestedDb)

  const suggestions = [
    {
      label: 'Nginx（网关层）',
      code: [
        'proxy_connect_timeout 2s;',
        'proxy_send_timeout ' + (suggestedGateway / 1000).toFixed(1) + 's;',
        'proxy_read_timeout ' + (suggestedGateway / 1000).toFixed(1) + 's;',
        'send_timeout ' + (suggestedGateway / 1000).toFixed(1) + 's;',
      ].join('\n'),
    },
    {
      label: 'PHP / cURL（调用上游）',
      code: [
        'curl_setopt_array($ch, [',
        '    CURLOPT_CONNECTTIMEOUT_MS => ' + Math.min(2000, Math.round(suggestedUpstream / 2)) + ',',
        '    CURLOPT_TIMEOUT_MS        => ' + suggestedUpstream + ',',
        ']);',
        '// 总耗时务必小于应用超时，否则重试没意义',
      ].join('\n'),
    },
    {
      label: 'PDO / MySQL',
      code: [
        '// 连接与语句超时（秒）',
        '$pdo = new PDO($dsn, $user, $pass, [',
        '    PDO::ATTR_TIMEOUT => ' + Math.max(1, Math.round(suggestedDb / 1000)) + ',',
        ']);',
        '// 会话级：SELECT /*+ MAX_EXECUTION_TIME(' + Math.max(100, suggestedDb) + ') */ ...',
        '// 或用 mysqli_options($db, MYSQLI_OPT_READ_TIMEOUT, ' + Math.max(1, Math.round(suggestedDb / 1000)) + ');',
      ].join('\n'),
    },
    {
      label: 'Redis',
      code: [
        '// phpredis：连接与读写超时（秒，可为小数）',
        '$redis->connect($host, 6379, ' + (suggestedCache / 1000).toFixed(2) + ');',
        '$redis->setOption(Redis::OPT_READ_TIMEOUT, ' + (suggestedCache / 1000).toFixed(2) + ');',
      ].join('\n'),
    },
  ]

  const warnings: string[] = []
  if (suggestedDb < 100) warnings.push('倒推出来的 DB 超时只有 ' + suggestedDb + ' ms，偏紧；要么放宽用户预算，要么先优化慢查询')
  if (clientBudgetMs > 30000) warnings.push('用户侧预算 ' + clientBudgetMs + ' ms 超过 30 秒，前端多半也早就超时了，确认是否真的需要这么久')
  if (clientMarginPercent === 0) warnings.push('没留客户端留白，网络抖动时用户会先看到失败而服务端还在跑')

  return {
    usableMs: round(usableMs),
    dbWorstMs,
    upstreamWorstMs,
    downstreamWorstMs,
    appWorstMs,
    gatewayWorstMs,
    totalWorstMs,
    fits,
    slackMs,
    layers,
    violations,
    suggestions,
    warnings: [...new Set(warnings)],
  }
}
