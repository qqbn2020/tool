import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import { estimateLogs } from './logs'

const VERDICT_COLOR: Record<string, string> = { 空间充足: '#15803d', 偏紧: '#b45309', 不够: '#dc2626' }

export default function LogVolumeEstimateTool() {
  const [rps, setRps] = useState('500')
  const [linesPerRequest, setLinesPerRequest] = useState('2')
  const [lineBytes, setLineBytes] = useState('220')
  const [errorPercent, setErrorPercent] = useState('2')
  const [compressionRatio, setCompressionRatio] = useState('6')
  const [retainDays, setRetainDays] = useState('30')
  const [hosts, setHosts] = useState('2')
  const [diskGb, setDiskGb] = useState('100')
  const toast = useToast()

  const result = useMemo(() => {
    try {
      return {
        ok: true as const,
        data: estimateLogs({
          rps: Number(rps),
          linesPerRequest: Number(linesPerRequest),
          lineBytes: Number(lineBytes),
          errorPercent: Number(errorPercent),
          compressionRatio: Number(compressionRatio),
          retainDays: Number(retainDays),
          hosts: Number(hosts),
          diskGb: Number(diskGb),
        }),
      }
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : '估算失败' }
    }
  }, [rps, linesPerRequest, lineBytes, errorPercent, compressionRatio, retainDays, hosts, diskGb])

  const copyConf = async () => {
    if (!result.ok) return
    const ok = await copyText(result.data.conf)
    toast(ok ? '已复制配置' : '复制失败', ok ? 'success' : 'error')
  }

  return (
    <ToolLayout title="日志产量与磁盘估算" description="每秒几百请求的日志一年能吃掉多少盘？保留几天才不炸">
      <Panel title="参数">
        <div className="grid2">
          <Field label="请求速率（QPS）">
            <Input value={rps} onChange={setRps} ariaLabel="请求速率" />
          </Field>
          <Field label="每请求日志行数" hint="访问日志 + 应用日志">
            <Input value={linesPerRequest} onChange={setLinesPerRequest} ariaLabel="日志行数" />
          </Field>
          <Field label="平均每行字节数">
            <Input value={lineBytes} onChange={setLineBytes} ariaLabel="每行字节" />
          </Field>
          <Field label="错误日志额外占比（%）">
            <Input value={errorPercent} onChange={setErrorPercent} ariaLabel="错误日志占比" />
          </Field>
          <Field label="压缩比" hint="gzip 文本通常 5–10">
            <Input value={compressionRatio} onChange={setCompressionRatio} ariaLabel="压缩比" />
          </Field>
          <Field label="保留天数">
            <Input value={retainDays} onChange={setRetainDays} ariaLabel="保留天数" />
          </Field>
          <Field label="实例数">
            <Input value={hosts} onChange={setHosts} ariaLabel="实例数" />
          </Field>
          <Field label="单机可用磁盘（GB）">
            <Input value={diskGb} onChange={setDiskGb} ariaLabel="可用磁盘" />
          </Field>
        </div>
      </Panel>

      {result.ok ? (
        <>
          <Panel title="容量结论">
            <div className="row" style={{ flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
              <span className="chip" style={{ color: '#fff', background: VERDICT_COLOR[result.data.verdict], border: 'none' }}>
                {result.data.verdict}
              </span>
              <span className="chip">每天 {result.data.linesPerDay.toLocaleString()} 行</span>
              <span className="chip chip-warn">原始 {result.data.rawGbPerDay} GB/天</span>
              <span className="chip chip-ok">压缩后 {result.data.compressedGbPerDay} GB/天</span>
              <span className="chip">保留期合计 {result.data.totalGb} GB</span>
              <span className="chip">单机占 {result.data.diskUsagePercent}%</span>
            </div>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <tbody>
                <tr style={{ borderTop: '1px solid var(--line)' }}>
                  <td className="faint" style={{ padding: '6px 8px' }}>单机每日轮转文件</td>
                  <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{result.data.dailyRotateMb} MB</td>
                  <td className="faint" style={{ padding: '6px 8px' }}>压缩后约 {Math.round(result.data.dailyRotateMb / Math.max(1, Number(compressionRatio)))} MB</td>
                </tr>
                <tr style={{ borderTop: '1px solid var(--line)' }}>
                  <td className="faint" style={{ padding: '6px 8px' }}>单机保留期占用</td>
                  <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{result.data.perHostGb} GB</td>
                  <td className="faint" style={{ padding: '6px 8px' }}>保留 {retainDays} 天</td>
                </tr>
                <tr style={{ borderTop: '1px solid var(--line)' }}>
                  <td className="faint" style={{ padding: '6px 8px' }}>一年累计（压缩后）</td>
                  <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{result.data.yearGb} GB</td>
                  <td className="faint" style={{ padding: '6px 8px' }}>不清理的话</td>
                </tr>
              </tbody>
            </table>
          </Panel>

          <Panel title="logrotate" action={<Button variant="ghost" onClick={() => void copyConf()}>复制配置</Button>}>
            <ResultBox value={result.data.conf} rows={16} />
          </Panel>

          {result.data.warnings.length > 0 && (
            <Panel title="风险提示">
              <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, lineHeight: 1.9, color: 'var(--danger)' }}>
                {result.data.warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            </Panel>
          )}
        </>
      ) : (
        <Panel title="估算失败">
          <div style={{ color: 'var(--danger)', fontSize: 13 }}>{result.error}</div>
        </Panel>
      )}

      <Panel title="说明与边界">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>只算磁盘体积，不含 ELK / Loki 等日志平台的索引膨胀（倒排索引通常再放大 1–2 倍）。</li>
          <li>压缩比按所选值线性折算，实际会随日志重复度变化；<span className="mono">delaycompress</span> 会让最近一天留不压缩，临时占用略高。</li>
          <li>错误日志按占比额外叠加行数，真实错误往往带有堆栈，单行体积远大于普通行。</li>
          <li>建议保留期与磁盘留出 30% 余量；容器环境更要注意 stdout 日志被 Docker 无限累积（需配 max-size）。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
