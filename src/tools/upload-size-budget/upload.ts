export type LimitKind = 'bytes' | 'seconds' | 'count'

export interface LayerInput {
  /** 层名称，如 nginx client_max_body_size */
  name: string
  /** 当前配置值，单位为 bytes / 秒 / 个 */
  value: number
  /** 该层的限制类型 */
  kind: LimitKind
  /** 值为 0 时是否表示不限制 */
  zeroMeansUnlimited: boolean
  /** 说明 */
  note: string
}

export interface LayerVerdict extends LayerInput {
  effective: boolean
  /** 以 MB 或秒展示 */
  display: string
  pass: boolean
  advice: string
}

export interface UploadInput {
  /** 期望支持的最大单文件体积（MB） */
  targetMB: number
  /** 平均上传带宽（Mbps） */
  bandwidthMbps: number
  /** 是否走分片上传 */
  chunked: boolean
  /** 分片大小（MB） */
  chunkMB: number
  /** 每秒小请求数（分片上传时的并发切面），0 表示不分片 */
  layers: LayerInput[]
}

export interface UploadResult {
  targetBytes: number
  /** 真正生效的上限（字节），Infinity 表示不限 */
  effectiveBytes: number
  bottleneck: string
  layers: LayerVerdict[]
  /** 按带宽估算的上传秒数 */
  uploadSeconds: number
  chunkCount: number
  verdict: string
  warnings: string[]
}

const MB = 1024 * 1024

export function formatLayerValue(kind: LimitKind, value: number): string {
  if (kind === 'bytes') {
    if (value <= 0) return '0'
    if (value < 1024) return value + ' B'
    if (value < MB) return (value / 1024).toFixed(1) + ' KB'
    return (value / MB).toFixed(2) + ' MB'
  }
  if (kind === 'seconds') return value + ' s'
  return value + ' 个'
}

export function checkUpload(input: UploadInput): UploadResult {
  const targetMB = Number(input.targetMB)
  if (!Number.isFinite(targetMB) || targetMB <= 0) throw new Error('目标文件体积必须大于 0')
  if (targetMB > 1024 * 1024) throw new Error('目标文件体积过大（上限 1 PB），请检查单位是否填错')
  const bandwidth = Number(input.bandwidthMbps)
  if (!Number.isFinite(bandwidth) || bandwidth <= 0) throw new Error('上传带宽必须大于 0')
  const chunkMB = Number(input.chunkMB)
  if (input.chunked && (!Number.isFinite(chunkMB) || chunkMB <= 0)) throw new Error('分片大小必须大于 0')

  const targetBytes = Math.round(targetMB * MB)

  const layers: LayerVerdict[] = input.layers.map((layer) => {
    const unlimited = layer.value === 0 && layer.zeroMeansUnlimited
    const effective = !unlimited
    const limitBytes = layer.kind === 'bytes' ? layer.value : Infinity
    const pass = layer.kind === 'bytes' ? unlimited || limitBytes >= targetBytes : true
    const advice =
      layer.kind !== 'bytes'
        ? '时间类限制：大文件靠加时间或改分片解决，不是体积问题'
        : unlimited
          ? '未设置上限，注意这层就没有保护了'
          : pass
            ? '可放行'
            : '会拦截：需 ≥ ' + formatLayerValue('bytes', targetBytes + 64 * 1024)
    return {
      ...layer,
      effective,
      display: unlimited ? '不限' : formatLayerValue(layer.kind, layer.value),
      pass,
      advice,
    }
  })

  const byteLayers = layers.filter((layer) => layer.kind === 'bytes' && layer.value > 0)
  const effectiveBytes = byteLayers.length > 0 ? Math.min(...byteLayers.map((layer) => layer.value)) : Infinity
  const bottleneckLayer = byteLayers.reduce<LayerVerdict | null>(
    (min, layer) => (min === null || layer.value < min.value ? layer : min),
    null,
  )
  const bottleneck = bottleneckLayer ? bottleneckLayer.name + '（' + bottleneckLayer.display + '）' : '无（各层都不限）'

  const uploadSeconds = (targetBytes * 8) / (bandwidth * 1e6)
  const chunkCount = input.chunked && chunkMB > 0 ? Math.ceil(targetMB / chunkMB) : 1

  const warnings: string[] = []
  if (effectiveBytes < targetBytes) {
    warnings.push('当前链路只放行 ' + formatLayerValue('bytes', effectiveBytes) + '，你要的 ' + targetMB + ' MB 会被拦在 ' + (bottleneckLayer?.name ?? '某一层') + '。')
  }
  if (!input.chunked && targetMB > 2048) warnings.push('单请求超过 2 GB 已超出多数网关与浏览器的整数/超时安全区，必须改分片上传。')
  if (input.chunked && chunkMB > 64) warnings.push('分片 ' + chunkMB + ' MB 偏大，失败重传成本高；常规 5~16 MB 更稳。')
  if (input.chunked && chunkMB < 1) warnings.push('分片小于 1 MB 会让请求数暴涨，元数据与鉴权开销超过传输本身。')
  if (uploadSeconds > 300) warnings.push('按 ' + bandwidth + ' Mbps 估需 ' + (uploadSeconds / 60).toFixed(1) + ' 分钟，务必调大 max_execution_time、网关 read timeout，并确认手机端不会切后台中断。')
  if (layers.some((layer) => layer.kind === 'seconds' && layer.value > 0 && layer.value < uploadSeconds)) {
    warnings.push('存在超时时间小于预估上传耗时，长传一定会被切断，先解决时间再解决体积。')
  }

  const verdict =
    '链路真实上限是 ' + (Number.isFinite(effectiveBytes) ? formatLayerValue('bytes', effectiveBytes) : '不限') +
    '，卡点在 ' + bottleneck + '；按 ' + bandwidth + ' Mbps 上传 ' + targetMB + ' MB 约需 ' +
    uploadSeconds.toFixed(1) + ' 秒（' + (uploadSeconds / 60).toFixed(1) + ' 分钟）' +
    (input.chunked ? '，分 ' + chunkCount + ' 片。' : '。')

  return { targetBytes, effectiveBytes, bottleneck, layers, uploadSeconds, chunkCount, verdict, warnings }
}
