/**
 * 日志产量估算：行数 × 平均行长 → 日增体积 → 压缩后 → 保留期总占用。
 */

export interface LogOptions {
  /** 请求速率 */
  rps: number
  /** 每请求产生的日志行数（访问日志 + 应用日志） */
  linesPerRequest: number
  /** 平均每行字节数 */
  lineBytes: number
  /** 错误日志额外倍数（占正常日志的百分比） */
  errorPercent: number
  /** gzip 压缩比（文本日志通常 5–10） */
  compressionRatio: number
  /** 保留天数 */
  retainDays: number
  /** 实例数 */
  hosts: number
  /** 可用磁盘（GB） */
  diskGb: number
}

export interface LogResult {
  linesPerDay: number
  rawGbPerDay: number
  compressedGbPerDay: number
  totalGb: number
  perHostGb: number
  diskUsagePercent: number
  dailyRotateMb: number
  yearGb: number
  verdict: '空间充足' | '偏紧' | '不够'
  conf: string
  warnings: string[]
}

const GB = 1024 * 1024 * 1024

const round = (value: number, digits = 2): number => {
  const factor = Math.pow(10, digits)
  return Math.round(value * factor) / factor
}

export function estimateLogs(options: LogOptions): LogResult {
  const { rps, linesPerRequest, lineBytes, errorPercent, compressionRatio, retainDays, hosts, diskGb } = options

  if (!Number.isFinite(rps) || rps <= 0) throw new Error('请求速率必须大于 0')
  if (!Number.isFinite(linesPerRequest) || linesPerRequest <= 0) throw new Error('每请求日志行数必须大于 0')
  if (!Number.isFinite(lineBytes) || lineBytes <= 0) throw new Error('平均行长必须大于 0')
  if (!Number.isFinite(errorPercent) || errorPercent < 0) throw new Error('错误日志比例不能为负')
  if (!Number.isFinite(compressionRatio) || compressionRatio < 1) throw new Error('压缩比不能小于 1')
  if (!Number.isFinite(retainDays) || retainDays <= 0) throw new Error('保留天数必须大于 0')
  if (!Number.isFinite(hosts) || hosts <= 0) throw new Error('实例数必须大于 0')
  if (!Number.isFinite(diskGb) || diskGb <= 0) throw new Error('可用磁盘必须大于 0')

  const linesPerDay = Math.round(rps * 86400 * linesPerRequest * (1 + errorPercent / 100))
  const rawBytesPerDay = linesPerDay * lineBytes
  const rawGbPerDay = round(rawBytesPerDay / GB, 2)
  const compressedGbPerDay = round(rawGbPerDay / compressionRatio, 2)
  const totalGb = round(compressedGbPerDay * retainDays, 2)
  const perHostGb = round(totalGb / hosts, 2)
  const diskUsagePercent = round((perHostGb / diskGb) * 100, 1)
  const dailyRotateMb = round((rawGbPerDay * 1024) / hosts, 0)
  const yearGb = round(compressedGbPerDay * 365, 1)

  const verdict: LogResult['verdict'] = diskUsagePercent <= 30 ? '空间充足' : diskUsagePercent <= 60 ? '偏紧' : '不够'

  const warnings: string[] = []
  if (diskUsagePercent > 60) warnings.push('日志将占用单机磁盘 ' + diskUsagePercent + '%，再留出数据与备份空间就危险了')
  if (rawGbPerDay > 50) warnings.push('单日原始日志 ' + rawGbPerDay + ' GB，采集与落盘都会成为负担，考虑采样、只记慢请求或改走结构化上报')
  if (linesPerRequest > 10) warnings.push('每请求 ' + linesPerRequest + ' 行日志偏多，先看是不是在循环里打日志（N+1 日志是常见坑）')
  if (compressionRatio > 12) warnings.push('压缩比按 ' + compressionRatio + ' 估算偏乐观，gzip 文本日志通常在 5–10 之间')
  if (errorPercent > 5) warnings.push('错误日志占 ' + errorPercent + '%，说明线上错误率不低，先修问题比扩磁盘划算')

  const conf = [
    '# /etc/logrotate.d/app',
    '/var/log/app/*.log {',
    '    daily',
    '    rotate ' + Math.round(retainDays),
    '    maxage ' + Math.round(retainDays),
    '    compress',
    '    delaycompress',
    '    missingok',
    '    notifempty',
    '    copytruncate',
    '    dateext',
    '    dateformat -%Y%m%d',
    '    su www-data www-data',
    '}',
    '',
    ';; 单机每日原始日志约 ' + dailyRotateMb + ' MB，压缩后约 ' + round(dailyRotateMb / compressionRatio, 0) + ' MB',
    ';; 保留 ' + Math.round(retainDays) + ' 天后单机约占 ' + perHostGb + ' GB',
    '',
    ';; Nginx 侧也可以直接限速/裁剪',
    ';; access_log /var/log/nginx/access.log main buffer=64k flush=5s;',
    ';; 或只在慢请求时记：map $request_time $log_slow { default 0; ~^[1-9] 1; }',
  ].join('\n')

  return {
    linesPerDay,
    rawGbPerDay,
    compressedGbPerDay,
    totalGb,
    perHostGb,
    diskUsagePercent,
    dailyRotateMb,
    yearGb,
    verdict,
    conf,
    warnings: [...new Set(warnings)],
  }
}
