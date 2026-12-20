import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Select } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const rateUnits: Array<{ key: string; label: string; toBps: number }> = [
  { key: 'bps', label: 'bps（位/秒）', toBps: 1 },
  { key: 'Kbps', label: 'Kbps（10³）', toBps: 1e3 },
  { key: 'Mbps', label: 'Mbps（10⁶）', toBps: 1e6 },
  { key: 'Gbps', label: 'Gbps（10⁹）', toBps: 1e9 },
  { key: 'Bps', label: 'B/s（字节/秒）', toBps: 8 },
  { key: 'KBps', label: 'KB/s', toBps: 8e3 },
  { key: 'MBps', label: 'MB/s', toBps: 8e6 },
  { key: 'GBps', label: 'GB/s', toBps: 8e9 },
  { key: 'KiBps', label: 'KiB/s（1024）', toBps: 8 * 1024 },
  { key: 'MiBps', label: 'MiB/s（1024²）', toBps: 8 * 1024 * 1024 },
]

export default function DataRateConvertTool() {
  const [value, setValue] = useState('100')
  const [unit, setUnit] = useState('Mbps')
  const [fileSize, setFileSize] = useState('1000')
  const [sizeUnit, setSizeUnit] = useState<'MB' | 'GB' | 'MiB' | 'GiB'>('MB')
  const toast = useToast()

  const result = useMemo(() => {
    const v = Number(value)
    const u = rateUnits.find(x => x.key === unit) ?? rateUnits[0]
    const size = Number(fileSize)
    if (!Number.isFinite(v) || v <= 0) return { ok: false as const, error: '速率需大于 0' }
    const bps = v * u.toBps
    const rows = rateUnits.map(x => ({ label: x.label, value: bps / x.toBps }))
    const bytesPerSec = bps / 8
    const sizeBytes = size * (
      sizeUnit === 'MB' ? 1e6 : sizeUnit === 'GB' ? 1e9 : sizeUnit === 'MiB' ? 1024 * 1024 : 1024 * 1024 * 1024
    )
    const seconds = Number.isFinite(size) && size > 0 ? sizeBytes / bytesPerSec : 0
    const minutes = seconds / 60
    return { ok: true as const, bps, rows, mbps: bps / 1e6, mbPerSec: bps / 8e6, seconds, minutes, unitLabel: u.label, size: Number.isFinite(size) ? size : 0 }
  }, [value, unit, fileSize, sizeUnit])

  const fmtDur = (s: number) => {
    if (!Number.isFinite(s) || s <= 0) return '—'
    if (s < 60) return `${s.toFixed(1)} 秒`
    if (s < 3600) return `${Math.floor(s / 60)} 分 ${Math.round(s % 60)} 秒`
    return `${(s / 3600).toFixed(2)} 小时`
  }

  const text = useMemo(() => {
    if (!result.ok) return result.error
    const lines: string[] = [`${value} ${result.unitLabel} = ${result.bps.toExponential(4)} bps`, '']
    for (const r of result.rows) lines.push(`${r.label}\t${r.value.toPrecision(6)}`)
    lines.push('')
    lines.push(`下载 ${result.size} ${sizeUnit} 约需 ${fmtDur(result.seconds)}（理想满速）`)
    return lines.join('\n')
  }, [result, value, sizeUnit])
  return (
    <ToolLayout
      title="带宽速率换算"
      description="bps 与 Byte/s 互转，宽带到实际下载速度差 8 倍的口径换算，并估下载耗时。"
    >
      <Panel title="速率">
        <div className="grid2">
          <Field label="数值">
            <Input value={value} onChange={setValue} type="number" step={1} ariaLabel="速率数值" />
          </Field>
          <Field label="单位">
            <Select value={unit} onChange={setUnit} options={rateUnits.map(u => ({ value: u.key, label: u.label }))} ariaLabel="速率单位" />
          </Field>
        </div>
        {!result.ok && <div style={{ marginTop: 8, color: 'var(--danger)' }}>{result.error}</div>}
      </Panel>

      {result.ok && (
        <Panel title="换算结果">
          <div className="row" style={{ gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
            <span className="chip chip-ok mono">{result.mbPerSec.toFixed(2)} MB/s</span>
            <span className="chip mono">{result.mbps.toFixed(2)} Mbps</span>
          </div>
          <table className="data-table">
            <thead><tr><th>单位</th><th>数值</th></tr></thead>
            <tbody>
              {result.rows.map(r => (
                <tr key={r.label}>
                  <td>{r.label}</td>
                  <td className="mono">{r.value.toPrecision(6)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      )}

      <Panel title="下载耗时估算">
        <div className="grid2">
          <Field label="文件大小">
            <Input value={fileSize} onChange={setFileSize} type="number" step={1} ariaLabel="文件大小" />
          </Field>
          <Field label="大小单位">
            <Select
              value={sizeUnit}
              onChange={value => setSizeUnit(value as 'MB' | 'GB' | 'MiB' | 'GiB')}
              options={[
                { value: 'MB', label: 'MB（10⁶ 字节）' },
                { value: 'GB', label: 'GB（10⁹ 字节）' },
                { value: 'MiB', label: 'MiB（1024² 字节）' },
                { value: 'GiB', label: 'GiB（1024³ 字节）' },
              ]}
              ariaLabel="大小单位"
            />
          </Field>
        </div>
        {result.ok && (
          <div className="row" style={{ gap: 10, marginTop: 12, flexWrap: 'wrap' }}>
            <span className="chip mono">理想耗时 {fmtDur(result.seconds)}</span>
            <span className="chip mono">实际约 {fmtDur(result.seconds * 1.25)}（按 80% 效率）</span>
          </div>
        )}
      </Panel>

      <Panel
        title="文本结果"
        action={
          <Button
            onClick={() => {
              void copyText(text)
              toast('已复制', 'success')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={text} rows={14} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>运营商说的 1000M 宽带是 1000 Mbps ≈ 125 MB/s，浏览器显示的是 MB/s，所以看起来「缩水 8 倍」。</li>
          <li>硬盘厂商的 GB 按 10⁹ 计，系统显示的 GiB 按 1024³ 计，1 TB 硬盘在系统里约 931 GiB。</li>
          <li>WiFi 协商速率是物理层速率，实际吞吐通常只有 40–60%，还要扣除协议开销。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
