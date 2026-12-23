/**
 * 密码哈希成本参数估算：bcrypt / Argon2id 的耗时模型 + 能承受的登录 QPS。
 * 耗时为经验模型（现代 x86 单核），只用于选参数量级，不等于你机器上的实测值。
 */

export type HashAlgo = 'bcrypt' | 'argon2id'

export interface HashOptions {
  algorithm: HashAlgo
  /** bcrypt 的 cost（4-31） */
  cost: number
  /** Argon2id 内存（MB） */
  memoryMb: number
  /** Argon2id 迭代次数 */
  iterations: number
  /** Argon2id 并行度 */
  parallelism: number
  /** 每秒登录请求数 */
  loginQps: number
  /** 可用 CPU 核数 */
  cpuCores: number
  /** 单次请求允许占用的 CPU 时间（ms） */
  budgetMs: number
}

export interface HashResult {
  estimatedMs: number
  perCorePerSecond: number
  maxQps: number
  cpuUsagePercent: number
  memoryGb: number
  fitsBudget: boolean
  fitsLoad: boolean
  suggestion: string
  code: string
  warnings: string[]
}

const round = (value: number, digits = 2): number => {
  const factor = Math.pow(10, digits)
  return Math.round(value * factor) / factor
}

/** bcrypt cost=10 在当代 x86 单核约 65ms，每加 1 翻倍 */
const BCRYPT_BASE_MS = 65
const BCRYPT_BASE_COST = 10

export function estimateHash(options: HashOptions): HashResult {
  const { cost, memoryMb, iterations, parallelism, loginQps, cpuCores, budgetMs } = options

  if (!Number.isFinite(cpuCores) || cpuCores <= 0) throw new Error('CPU 核数必须大于 0')
  if (!Number.isFinite(loginQps) || loginQps < 0) throw new Error('登录 QPS 不能为负')
  if (!Number.isFinite(budgetMs) || budgetMs <= 0) throw new Error('允许耗时必须大于 0')

  let estimatedMs: number
  let memoryGb: number
  if (options.algorithm === 'bcrypt') {
    if (!Number.isFinite(cost) || cost < 4 || cost > 31) throw new Error('bcrypt 的 cost 应在 4–31 之间')
    estimatedMs = BCRYPT_BASE_MS * Math.pow(2, cost - BCRYPT_BASE_COST)
    // bcrypt 固定约 4KB 工作内存
    memoryGb = round(((4 * 1024) / (1024 * 1024)) / 1024, 4)
    if (cost < 10) {
      // 允许但提示
    }
  } else {
    if (!Number.isFinite(memoryMb) || memoryMb < 8) throw new Error('Argon2id 内存至少 8MB')
    if (!Number.isFinite(iterations) || iterations < 1) throw new Error('迭代次数至少为 1')
    if (!Number.isFinite(parallelism) || parallelism < 1) throw new Error('并行度至少为 1')
    // Argon2 主要受内存带宽限制：约 0.15 ms/MB（迭代 1 次、并行度 1），迭代与并行近似线性/次线性
    estimatedMs = memoryMb * 0.15 * iterations * (1 + (parallelism - 1) * 0.25)
    memoryGb = round((memoryMb * parallelism) / 1024, 3)
  }

  const perCorePerSecond = 1000 / estimatedMs
  const maxQps = Math.floor(perCorePerSecond * cpuCores)
  const cpuUsagePercent = loginQps > 0 ? round(((loginQps * estimatedMs) / (cpuCores * 1000)) * 100, 1) : 0

  const fitsBudget = estimatedMs <= budgetMs
  const fitsLoad = loginQps <= maxQps

  const warnings: string[] = []
  if (options.algorithm === 'bcrypt' && cost < 10) warnings.push('bcrypt cost=' + cost + ' 低于 10，现代硬件下太容易被离线爆破')
  if (options.algorithm === 'bcrypt' && cost > 14) warnings.push('bcrypt cost=' + cost + ' 单次超过 1 秒，登录会明显卡顿，也会被刷接口放大成 DoS')
  if (options.algorithm === 'argon2id' && memoryMb < 19) warnings.push('Argon2id 内存低于 19MB，达不到 OWASP 推荐下限（19MB, 2 次迭代, 1 并行）')
  if (options.algorithm === 'argon2id' && memoryGb * cpuCores > 8) warnings.push('Argon2id 峰值内存 ' + memoryGb + ' GB × ' + cpuCores + ' 核，注意容器内存限制')
  if (cpuUsagePercent > 50) warnings.push('登录哈希会长期占用 ' + cpuUsagePercent + '% 的 CPU，高峰会挤占业务逻辑')
  if (!fitsLoad) warnings.push('按当前参数单机最多 ' + maxQps + ' QPS，低于目标 ' + loginQps + '，需要扩容或降参数')
  if (!fitsBudget) warnings.push('单次耗时 ' + round(estimatedMs, 1) + ' ms 超过预算 ' + budgetMs + ' ms，用户会感觉到等待')

  const suggestion = fitsBudget && fitsLoad
    ? '当前参数在预算与负载内，' + (options.algorithm === 'bcrypt' ? 'cost=' + cost : 'memory=' + memoryMb + 'MB/iter=' + iterations) + ' 可以接受'
    : '建议下调强度或增加核数：' +
      (options.algorithm === 'bcrypt' ? 'cost 降 1 档（耗时减半）' : '内存或迭代各降一档') +
      '，或把登录限流做好避免被刷'

  const code =
    options.algorithm === 'bcrypt'
      ? [
          '// PHP 8：bcrypt，cost 自动跟随机器性能（推荐做法）',
          "$hash = password_hash($password, PASSWORD_BCRYPT, ['cost' => " + cost + ']);',
          '',
          '// 校验',
          'if (!password_verify($input, $hash)) {',
          "    throw new RuntimeException('密码错误');",
          '}',
          '',
          '// 参数升级后按需重算（登录成功时顺手升级）',
          "if (password_needs_rehash($hash, PASSWORD_BCRYPT, ['cost' => " + cost + '])) {',
          '    $newHash = password_hash($input, PASSWORD_BCRYPT, [' + "'cost' => " + cost + ']);',
          '    // 更新到数据库',
          '}',
        ].join('\n')
      : [
          '// PHP 7.4+：Argon2id',
          "$hash = password_hash($password, PASSWORD_ARGON2ID, [",
          "    'memory_cost' => " + memoryMb * 1024 + ', // KB',
          "    'time_cost'   => " + iterations + ',',
          "    'threads'     => " + parallelism + ',',
          ']);',
          '',
          '// 校验与升级',
          'if (!password_verify($input, $hash)) {',
          "    throw new RuntimeException('密码错误');",
          '}',
          'if (password_needs_rehash($hash, PASSWORD_ARGON2ID, [',
          "    'memory_cost' => " + memoryMb * 1024 + ',',
          "    'time_cost'   => " + iterations + ',',
          "    'threads'     => " + parallelism + ',',
          '])) {',
          '    // 重新哈希并保存',
          '}',
        ].join('\n')

  return {
    estimatedMs: round(estimatedMs, 2),
    perCorePerSecond: round(perCorePerSecond, 2),
    maxQps,
    cpuUsagePercent,
    memoryGb,
    fitsBudget,
    fitsLoad,
    suggestion,
    code,
    warnings: [...new Set(warnings)],
  }
}
