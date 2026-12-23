import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, Select } from '../../shared/components/Controls'
import { checkUpload, type LayerInput } from './upload'

interface LayerState {
  enabled: boolean
  value: string
}

const DEFAULT_LAYERS: { key: string; name: string; kind: 'bytes' | 'seconds'; zeroUnlimited: boolean; note: string; value: string }[] = [
  { key: 'nginx', name: 'nginx client_max_body_size', kind: 'bytes', zeroUnlimited: true, note: '反向代理层，默认 1 MB，最容易踩到 413', value: '100' },
  { key: 'gateway', name: '网关 / 负载均衡', kind: 'bytes', zeroUnlimited: false, note: 'SLB、API 网关、CDN 回源也各有上限', value: '100' },
  { key: 'post', name: 'PHP post_max_size', kind: 'bytes', zeroUnlimited: false, note: '整个 POST 体上限，含 multipart 边界与其它字段', value: '100' },
  { key: 'upload', name: 'PHP upload_max_filesize', kind: 'bytes', zeroUnlimited: false, note: '单个文件上限，必须小于 post_max_size', value: '100' },
  { key: 'memory', name: 'PHP memory_limit', kind: 'bytes', zeroUnlimited: false, note: '整文件读进内存时至少要 ≥ 文件体积 × 1.2', value: '256' },
  { key: 'exec', name: 'max_execution_time', kind: 'seconds', zeroUnlimited: true, note: 'PHP 脚本执行上限，长传容易被切断', value: '300' },
  { key: 'proxyTimeout', name: 'nginx proxy_read_timeout', kind: 'seconds', zeroUnlimited: false, note: '默认 60 s，大文件慢速上传常在这里超时', value: '300' },
]

const mb = (value: string): number => {
  const num = Number(value)
  return Number.isFinite(num) && num >= 0 ? Math.round(num * 1024 * 1024) : 0
}

export default function UploadSizeBudgetTool() {
  const [targetMB, setTargetMB] = useState('500')
  const [bandwidthMbps, setBandwidthMbps] = useState('50')
  const [chunked, setChunked] = useState('1')
  const [chunkMB, setChunkMB] = useState('8')
  const [states, setStates] = useState<Record<string, LayerState>>(() => {
    const init: Record<string, LayerState> = {}
    for (const layer of DEFAULT_LAYERS) init[layer.key] = { enabled: true, value: layer.value }
    return init
  })

  const setLayer = (key: string, patch: Partial<LayerState>) => {
    setStates((current) => ({ ...current, [key]: { ...current[key], ...patch } }))
  }

  const result = useMemo(() => {
    try {
      const layers: LayerInput[] = DEFAULT_LAYERS.filter((layer) => states[layer.key]?.enabled).map((layer) => ({
        name: layer.name,
        kind: layer.kind,
        zeroMeansUnlimited: layer.zeroUnlimited,
        note: layer.note,
        value: layer.kind === 'bytes' ? mb(states[layer.key]?.value ?? '0') : Number(states[layer.key]?.value ?? '0'),
      }))
      return {
        ok: true as const,
        data: checkUpload({
          targetMB: Number(targetMB),
          bandwidthMbps: Number(bandwidthMbps),
          chunked: chunked === '1',
          chunkMB: Number(chunkMB),
          layers,
        }),
      }
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : '计算失败' }
    }
  }, [targetMB, bandwidthMbps, chunked, chunkMB, states])

  return (
    <ToolLayout title="上传体积预算体检" description="一次看清 nginx、PHP、网关各层限制，找出真正拦你的那一层">
      <Panel title="目标">
        <div className="grid2">
          <Field label="要支持的最大单文件（MB）">
            <Input value={targetMB} onChange={setTargetMB} ariaLabel="目标文件体积" />
          </Field>
          <Field label="平均上传带宽（Mbps）" hint="家庭宽带上行通常只有 20~100 Mbps">
            <Input value={bandwidthMbps} onChange={setBandwidthMbps} ariaLabel="上传带宽" />
          </Field>
          <Field label="是否分片上传">
            <Select
              value={chunked}
              onChange={setChunked}
              ariaLabel="是否分片"
              options={[
                { value: '1', label: '是（分片 + 合并）' },
                { value: '0', label: '否（整文件单请求）' },
              ]}
            />
          </Field>
          <Field label="分片大小（MB）">
            <Input value={chunkMB} onChange={setChunkMB} ariaLabel="分片大小" />
          </Field>
        </div>
      </Panel>

      <Panel title="各层限制">
        <div style={{ display: 'grid', gap: 10 }}>
          {DEFAULT_LAYERS.map((layer) => {
            const state = states[layer.key] ?? { enabled: false, value: '0' }
            return (
              <div key={layer.key} className="row" style={{ gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                <label className="row" style={{ gap: 6, minWidth: 260, fontSize: 13 }}>
                  <input
                    type="checkbox"
                    checked={state.enabled}
                    onChange={(event) => setLayer(layer.key, { enabled: event.target.checked })}
                  />
                  {layer.name}
                </label>
                <Input
                  value={state.value}
                  onChange={(value) => setLayer(layer.key, { value })}
                  ariaLabel={layer.name}
                  style={{ maxWidth: 110 }}
                />
                <span className="faint" style={{ fontSize: 12 }}>
                  {layer.kind === 'bytes' ? 'MB（填 0 = 不限）' : '秒（填 0 = 不限）'}
                </span>
                <span className="faint" style={{ fontSize: 12, flexBasis: '100%' }}>
                  {layer.note}
                </span>
              </div>
            )
          })}
        </div>
      </Panel>

      {result.ok ? (
        <>
          <Panel title="体检结论">
            <div className="row" style={{ flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
              <span className="chip" style={{ color: '#fff', background: '#c2410c', border: 'none' }}>
                真实上限 {Number.isFinite(result.data.effectiveBytes) ? (result.data.effectiveBytes / 1024 / 1024).toFixed(1) + ' MB' : '不限'}
              </span>
              <span className="chip">卡点 {result.data.bottleneck}</span>
              <span className="chip chip-warn">预计耗时 {(result.data.uploadSeconds / 60).toFixed(1)} 分钟</span>
              {chunked === '1' && <span className="chip">{result.data.chunkCount} 片</span>}
            </div>
            <div style={{ fontSize: 13, lineHeight: 1.9 }}>{result.data.verdict}</div>
            <div style={{ overflowX: 'auto', marginTop: 10 }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr className="faint">
                    <th style={{ textAlign: 'left', padding: '6px 8px' }}>层</th>
                    <th style={{ textAlign: 'right', padding: '6px 8px' }}>当前值</th>
                    <th style={{ textAlign: 'center', padding: '6px 8px' }}>判定</th>
                    <th style={{ textAlign: 'left', padding: '6px 8px' }}>处理建议</th>
                  </tr>
                </thead>
                <tbody>
                  {result.data.layers.map((layer) => (
                    <tr key={layer.name} style={{ borderTop: '1px solid var(--line)' }}>
                      <td style={{ padding: '6px 8px' }}>{layer.name}</td>
                      <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{layer.display}</td>
                      <td style={{ padding: '6px 8px', textAlign: 'center' }}>
                        <span className={layer.pass ? 'chip chip-ok' : 'chip chip-warn'}>{layer.pass ? '通过' : '拦截'}</span>
                      </td>
                      <td className="faint" style={{ padding: '6px 8px' }}>{layer.advice}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {result.data.warnings.length > 0 && (
              <ul className="faint" style={{ margin: '10px 0 0', paddingLeft: 18, fontSize: 13, lineHeight: 1.9 }}>
                {result.data.warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="建议配置（上下限一致，留 1 MB 余量）">
            <pre className="mono" style={{ margin: 0, fontSize: 12.5, lineHeight: 1.8, whiteSpace: 'pre-wrap' }}>{(() => {
              const needMB = Math.ceil(Number(targetMB) * 1.05) + 1
              const needSec = Math.ceil(result.data.uploadSeconds * 2) + 60
              return [
                '# nginx',
                'client_max_body_size ' + needMB + 'm;',
                'proxy_read_timeout ' + needSec + 's;',
                'proxy_send_timeout ' + needSec + 's;',
                '',
                '; php.ini',
                'post_max_size = ' + needMB + 'M',
                'upload_max_filesize = ' + Math.ceil(Number(targetMB)) + 'M',
                'memory_limit = ' + Math.max(256, Math.ceil(Number(targetMB) * 1.3)) + 'M',
                'max_execution_time = ' + needSec,
                'max_input_time = ' + needSec,
              ].join('\n')
            })()}</pre>
            <div className="faint" style={{ fontSize: 12, marginTop: 8 }}>
              记忆口诀：post_max_size &gt; upload_max_filesize，nginx 与网关 ≥ post_max_size，memory_limit ≥ 文件体积 × 1.3。
            </div>
          </Panel>
        </>
      ) : (
        <Panel title="计算失败">
          <div style={{ color: 'var(--danger)', fontSize: 13 }}>{result.error}</div>
        </Panel>
      )}

      <Panel title="说明与边界">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>链路真实上限取所有「体积类」限制的最小值，任何一层不够都会 413 或 500，且报错位置常常具有欺骗性。</li>
          <li>PHP 的 post_max_size 一旦超限，$_POST 与 $_FILES 会双双变空，脚本里看起来像「什么都没提交」，排查时先看这层。</li>
          <li>整文件上传若在 PHP 里读进内存（file_get_contents / base64），内存需求是体积的 1.3 倍以上；流式处理（fopen + stream_copy_to_stream）可绕开。</li>
          <li>耗时按理论带宽线性估算，不含 TCP 慢启动、丢包重传、TLS、服务器落盘；移动网络实际常是理论值的一半。</li>
          <li>不建模 CDN 分片上传、对象存储直传（预签名 URL）的额外约束；直传模式下 PHP 层限制可整体绕过。</li>
          <li>分片上传必须同时提供「秒传 / 断点续传 / 过期分片清理」，否则分片残留会吃满存储。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
