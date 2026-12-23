/**
 * Redis 批量读取收益：单条往返 vs MGET vs pipeline。
 * 模型：每次网络往返一个 RTT，每个命令在服务端有固定执行成本。
 */

export interface PipelineOptions {
  /** 要读的 key 数量 */
  keys: number
  /** 网络往返 RTT（ms，同机房通常 0.1–0.5） */
  rttMs: number
  /** 服务端单个命令执行耗时（µs） */
  execUs: number
  /** 每次 pipeline 打包多少个命令 */
  batchSize: number
}

export interface PipelinePlan {
  label: string
  roundTrips: number
  totalMs: number
  note: string
}

export interface PipelineResult {
  sequentialMs: number
  pipelineMs: number
  speedup: number
  plans: PipelinePlan[]
  code: string
  warnings: string[]
}

const round = (value: number, digits = 2): number => {
  const factor = Math.pow(10, digits)
  return Math.round(value * factor) / factor
}

export function analyzePipeline(options: PipelineOptions): PipelineResult {
  const { keys, rttMs, execUs, batchSize } = options

  if (!Number.isFinite(keys) || keys <= 0) throw new Error('key 数量必须大于 0')
  if (!Number.isFinite(rttMs) || rttMs <= 0) throw new Error('RTT 必须大于 0')
  if (!Number.isFinite(execUs) || execUs < 0) throw new Error('执行耗时不能为负')
  if (!Number.isFinite(batchSize) || batchSize < 1) throw new Error('pipeline 批量必须至少为 1')

  const execMs = execUs / 1000
  const sequentialMs = round(keys * (rttMs + execMs), 2)
  const pipelineBatches = Math.ceil(keys / batchSize)
  const pipelineMs = round(pipelineBatches * (rttMs + batchSize * execMs), 2)
  const mgetMs = round(rttMs + keys * execMs, 2)

  const plans: PipelinePlan[] = [
    { label: '循环单条 GET', roundTrips: keys, totalMs: sequentialMs, note: '每个 key 一次往返，RTT 乘以 key 数' },
    { label: 'MGET 一次取回', roundTrips: 1, totalMs: mgetMs, note: '同类型 key 的最优解，只受单命令长度限制' },
    { label: 'pipeline 分批', roundTrips: pipelineBatches, totalMs: pipelineMs, note: '每批 ' + batchSize + ' 个命令共用一个 RTT' },
  ]

  const speedup = pipelineMs > 0 ? round(sequentialMs / pipelineMs, 1) : 1

  const code = [
    '// phpredis：pipeline 批读',
    '$pipe = $redis->multi(Redis::PIPELINE);',
    'foreach ($keys as $key) {',
    '    $pipe->get($key);',
    '}',
    '$values = $pipe->exec();   // 返回顺序与 $keys 一致',
    '',
    '// 同类型 key 优先用 MGET（一条命令，更省）',
    '$values = $redis->mget($keys);',
    '',
    '// 混合命令（GET + HGETALL）才需要 pipeline',
    '$pipe = $redis->multi(Redis::PIPELINE);',
    '$pipe->get("user:1");',
    '$pipe->hGetAll("cfg:site");',
    '[$user, $cfg] = $pipe->exec();',
    '',
    '// Laravel',
    '// $values = Redis::pipeline(function ($pipe) use ($keys) {',
    '//     foreach ($keys as $key) { $pipe->get($key); }',
    '// });',
  ].join('\n')

  const warnings: string[] = []
  if (batchSize > 1000) warnings.push('单批 ' + batchSize + ' 个命令，服务端要一次性缓存整个响应，内存与阻塞风险都上升；建议 100–500')
  if (keys > 5000) warnings.push('一次取 ' + keys + ' 个 key 说明存在 N+1 查询，先考虑用 Hash 聚合或一次性把数据读进内存')
  if (rttMs > 2) warnings.push('RTT ' + rttMs + ' ms 偏高（跨机房或公网），批量化收益被放大，但更应该做的是同机房部署或加本地缓存')
  if (rttMs <= 0.2 && keys <= 20) warnings.push('RTT 很低且 key 不多，pipeline 的收益有限，代码复杂度可能不划算')
  warnings.push('pipeline 不是事务：中间某条命令失败，其他命令仍会执行；需要原子性请用 MULTI/EXEC 或 Lua')

  return { sequentialMs, pipelineMs, speedup, plans, code, warnings }
}
