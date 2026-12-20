import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

type Mode = 'time' | 'throughput'

export default function BaudTimeTool() {
  const [baud, setBaud] = useState('115200')
  const [bytes, setBytes] = useState('1024')
  const [dataBits, setDataBits] = useState('8')
  const [parity, setParity] = useState<'none' | 'even' | 'odd'>('none')
  const [stopBits, setStopBits] = useState('1')
  const [mode, setMode] = useState<Mode>('time')
  const [seconds, setSeconds] = useState('1')
  const toast = useToast()

  const result = useMemo(() => {
    const v = Number(baud)
    const bits = Number(dataBits)
    const stop = Number(stopBits)
    const parityBit = parity === 'none' ? 0 : 1
    if (!Number.isFinite(v) || v <= 0) return { ok: false as const, error: '波特率需大于 0' }
    if (![bits, stop].every(x => Number.isFinite(x) && x > 0)) return { ok: false as const, error: '数据位与停止位需为正数' }
    const frameBits = 1 + bits + parityBit + stop
    const byteTime = frameBits / v
    if (mode === 'time') {
      const n = Number(bytes)
      if (!Number.isFinite(n) || n <= 0) return { ok: false as const, error: '字节数需大于 0' }
      const total = n * byteTime
      return { ok: true as const, v, frameBits, byteTime, total, bytes: n, effective: v / frameBits }
    }
    const s = Number(seconds)
    if (!Number.isFinite(s) || s <= 0) return { ok: false as const, error: '时间需大于 0' }
    return { ok: true as const, v, frameBits, byteTime, total: s, bytes: s / byteTime, effective: v / frameBits }
  }, [baud, bytes, dataBits, parity, stopBits, mode, seconds])

  const fmtTime = (sec: number) => {
    if (sec >= 3600) return `${(sec / 3600).toFixed(2)} 小时`
    if (sec >= 60) return `${(sec / 60).toFixed(2)} 分钟`
    if (sec >= 1) return `${sec.toFixed(3)} 秒`
    if (sec >= 0.001) return `${(sec * 1000).toFixed(2)} 毫秒`
    return `${(sec * 1e6).toFixed(1)} 微秒`
  }

  const text = useMemo(() => {
    if (!result.ok) return result.error
    const lines: string[] = []
    lines.push(`波特率：${result.v} bps`)
    lines.push(`帧结构：1 起始位 + ${dataBits} 数据位 + ${parity === 'none' ? '无校验' : '1 校验位'} + ${stopBits} 停止位 = ${result.frameBits} bit/字节`)
    lines.push(`单字节耗时：${fmtTime(result.byteTime)}`)
    lines.push('')
    if (mode === 'time') {
      lines.push(`${result.bytes} 字节传输耗时：${fmtTime(result.total)}`)
      lines.push(`有效吞吐：${(result.effective / 1024).toFixed(2)} KB/s（${(result.effective * 8 / 1000).toFixed(1)} kbit/s 净荷）`)
    } else {
      lines.push(`${seconds} 秒可传输：${Math.floor(result.bytes)} 字节（${(result.bytes / 1024).toFixed(2)} KB）`)
      lines.push(`有效吞吐：${(result.effective / 1024).toFixed(2)} KB/s`)
    }
    lines.push('')
    lines.push(`每 bit 时长：${((1 / result.v) * 1e6).toFixed(2)} μs`)
    lines.push(`常用 115200 8N1 的理论吞吐约 11.52 KB/s`)
    return lines.join('\n')
  }, [result, mode, seconds, bytes, dataBits, parity, stopBits])

  return (
    <ToolLayout
      title="波特率传输时间"
      description="按波特率与帧格式（数据位/校验/停止位）算单字节耗时、总传输时间与实际吞吐。"
    >
      <Panel title="串口参数">
        <div className="grid2">
          <Field label="波特率（bps）">
            <Input value={baud} onChange={setBaud} type="number" step={1} ariaLabel="波特率" />
          </Field>
          <Field label="数据位">
            <Segmented
              value={dataBits}
              onChange={setDataBits}
              options={[
                { value: '7', label: '7' },
                { value: '8', label: '8' },
              ]}
            />
          </Field>
          <Field label="校验">
            <Segmented
              value={parity}
              onChange={value => setParity(value as 'none' | 'even' | 'odd')}
              options={[
                { value: 'none', label: '无' },
                { value: 'even', label: '偶' },
                { value: 'odd', label: '奇' },
              ]}
            />
          </Field>
          <Field label="停止位">
            <Segmented
              value={stopBits}
              onChange={setStopBits}
              options={[
                { value: '1', label: '1' },
                { value: '2', label: '2' },
              ]}
            />
          </Field>
        </div>
      </Panel>

      <Panel title="计算方式">
        <Segmented
          value={mode}
          onChange={value => setMode(value as Mode)}
          options={[
            { value: 'time', label: '算传输时间' },
            { value: 'throughput', label: '算吞吐量' },
          ]}
        />
        <div className="grid2" style={{ marginTop: 12 }}>
          {mode === 'time' ? (
            <Field label="数据量（字节）">
              <Input value={bytes} onChange={setBytes} type="number" min={1} step={1} ariaLabel="字节数" />
            </Field>
          ) : (
            <Field label="传输时间（秒）">
              <Input value={seconds} onChange={setSeconds} type="number" min={0.001} step={0.1} ariaLabel="传输时间" />
            </Field>
          )}
        </div>
        {!result.ok && <div style={{ marginTop: 8, color: 'var(--danger)' }}>{result.error}</div>}
      </Panel>

      {result.ok && (
        <Panel title="结果">
          <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
            <span className="chip chip-ok mono">{fmtTime(result.total)}</span>
            <span className="chip mono">{result.frameBits} bit/字节</span>
            <span className="chip mono">{(result.effective / 1024).toFixed(2)} KB/s</span>
          </div>
          <table className="data-table" style={{ marginTop: 12 }}>
            <tbody>
              <tr><td>每字节位数</td><td className="mono">{result.frameBits}</td></tr>
              <tr><td>每字节耗时</td><td className="mono">{fmtTime(result.byteTime)}</td></tr>
              <tr><td>每 bit 耗时</td><td className="mono">{((1 / result.v) * 1e6).toFixed(3)} μs</td></tr>
              <tr><td>数据量</td><td className="mono">{Math.floor(result.bytes)} 字节</td></tr>
              <tr><td>有效吞吐</td><td className="mono">{(result.effective / 1024).toFixed(2)} KB/s</td></tr>
            </tbody>
          </table>
        </Panel>
      )}

      <Panel
        title="文本报告"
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
        <ResultBox value={text} rows={11} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>异步串口每字节固定 1 个起始位，加上数据位、校验位与停止位，8N1 共 10 bit。</li>
          <li>波特率是每秒电平变化次数，串口里通常等于 bps；115200 8N1 的净吞吐约 11.5 KB/s。</li>
          <li>实际还要考虑接收方处理延迟、流控与协议开销（如 Modbus 的静默间隔）。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
