/**
 * OPcache 容量估算：opcode 常驻内存 ≈ 源码体积的 2~3 倍 + 每脚本固定开销。
 * 结果用于选 opcache.memory_consumption 与 max_accelerated_files，不是精确测量。
 */

export interface OpcacheOptions {
  /** PHP 文件数（含 vendor） */
  phpFiles: number
  /** 平均单文件体积（KB） */
  avgFileKb: number
  /** 请求速率 */
  rps: number
  /** PHP-FPM 工作进程数 */
  workers: number
  /** 观察到的缓存命中率（%） */
  hitRate: number
}

export interface OpcacheResult {
  neededMb: number
  recommendedMb: number
  perFileBytes: number
  totalFilesBytes: number
  maxAcceleratedFiles: number
  recompilesPerSecond: number
  recompileCostMs: number
  verdict: '合理' | '偏紧' | '不够'
  ini: string
  warnings: string[]
}

/** opcache.max_accelerated_files 实际生效的档位 */
const FILE_SLOTS = [200, 1000, 2000, 4000, 8000, 16000, 32000, 64000, 128000, 256000]

/** 已编译 opcode 相对源码的膨胀系数 */
const OPCODE_RATIO = 2.6
/** 每个脚本的固定开销（哈希槽、脚本元信息） */
const PER_FILE_OVERHEAD = 2 * 1024
/** 单次重编译（读盘 + 解析 + 编译）的粗略耗时 */
const RECOMPILE_MS = 1.2

const round = (value: number, digits = 1): number => {
  const factor = Math.pow(10, digits)
  return Math.round(value * factor) / factor
}

export function estimateOpcache(options: OpcacheOptions): OpcacheResult {
  const { phpFiles, avgFileKb, rps, workers, hitRate } = options

  if (!Number.isFinite(phpFiles) || phpFiles <= 0) throw new Error('PHP 文件数必须大于 0')
  if (!Number.isFinite(avgFileKb) || avgFileKb <= 0) throw new Error('平均文件体积必须大于 0')
  if (!Number.isFinite(rps) || rps < 0) throw new Error('请求速率不能为负')
  if (!Number.isFinite(workers) || workers <= 0) throw new Error('工作进程数必须大于 0')
  if (!Number.isFinite(hitRate) || hitRate < 0 || hitRate > 100) throw new Error('命中率应在 0–100 之间')

  const perFileBytes = Math.round(avgFileKb * 1024 * OPCODE_RATIO + PER_FILE_OVERHEAD)
  const totalFilesBytes = perFileBytes * phpFiles
  // 留 15% 余量给新版本文件、strlen 对齐与瓦片碎片
  const neededMb = round((totalFilesBytes * 1.15) / (1024 * 1024), 1)

  // 向上取到 64MB 的整数倍，最小 64
  const recommendedMb = Math.max(64, Math.ceil(neededMb / 64) * 64)
  const maxAcceleratedFiles = FILE_SLOTS.find((slot) => slot >= phpFiles * 1.1) ?? FILE_SLOTS[FILE_SLOTS.length - 1] as number

  const missRate = 1 - hitRate / 100
  const recompilesPerSecond = round(rps * missRate, 2)
  const recompileCostMs = round(recompilesPerSecond * RECOMPILE_MS, 1)

  const verdict: OpcacheResult['verdict'] = hitRate >= 99 ? '合理' : hitRate >= 95 ? '偏紧' : '不够'

  const warnings: string[] = []
  if (neededMb > 512) warnings.push('需要 ' + neededMb + ' MB，超过常见默认 128MB；如果只是偶尔跑 composer，考虑 opcache.validate_timestamps=0 + 部署后 reload')
  if (neededMb > recommendedMb * 0.9) warnings.push('估算内存已接近所选 ' + recommendedMb + 'MB，没有余量时 OPcache 会整体清空重来（cache full 日志会刷屏）')
  if (hitRate < 99) warnings.push('命中率 ' + hitRate + '% 意味着每秒有 ' + recompilesPerSecond + ' 次重编译，累计约 ' + recompileCostMs + ' ms CPU/秒；多半是 memory 或 max_accelerated_files 不够')
  if (phpFiles > 64000) warnings.push('文件数超过 6.4 万，OPcache 哈希槽本身要占几十 MB，考虑精简 vendor 或只在生产启用 opcache.preload')
  if (workers * 2 < rps / 10) warnings.push('工作进程数与请求量不匹配，先确认 FPM 排队而不是 OPcache 的问题')

  const ini = [
    '[opcache]',
    'zend_extension=opcache',
    'opcache.enable=1',
    'opcache.enable_cli=0',
    'opcache.memory_consumption=' + recommendedMb,
    'opcache.interned_strings_buffer=' + (recommendedMb >= 256 ? 32 : 16),
    'opcache.max_accelerated_files=' + maxAcceleratedFiles,
    'opcache.validate_timestamps=1',
    'opcache.revalidate_freq=2',
    'opcache.save_comments=1',
    'opcache.fast_shutdown=1',
    '; 生产环境可改 validate_timestamps=0，但发布流程必须 reload php-fpm',
    '',
    ';; 上线后查真实占用：',
    ";; php -r \"print_r(opcache_get_status(false)['memory_usage']);\"",
    ";; php -r \"print_r(opcache_get_status(false)['opcache_statistics']);\"",
  ].join('\n')

  return {
    neededMb,
    recommendedMb,
    perFileBytes,
    totalFilesBytes,
    maxAcceleratedFiles,
    recompilesPerSecond,
    recompileCostMs,
    verdict,
    ini,
    warnings: [...new Set(warnings)],
  }
}
