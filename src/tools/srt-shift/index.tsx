import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const TIME_RE = /(\d{1,2}):(\d{2}):(\d{2})[,.](\d{1,3})/g

const toMs = (h: string, m: string, s: string, ms: string): number =>
  Number(h) * 3600000 + Number(m) * 60000 + Number(s) * 1000 + Number(ms.padEnd(3, '0'))

const fmt = (ms: number, comma: boolean): string => {
  const clamped = Math.max(0, Math.round(ms))
  const h = Math.floor(clamped / 3600000)
  const m = Math.floor((clamped % 3600000) / 60000)
  const s = Math.floor((clamped % 60000) / 1000)
  const rest = clamped % 1000
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}${comma ? ',' : '.'}${String(rest).padStart(3, '0')}`
}

export default function SrtShiftTool() {
  const [raw, setRaw] = useState(
    `1
00:00:01,000 --> 00:00:03,500
第一句字幕

2
00:00:04,200 --> 00:00:06,800
第二句字幕，稍微长一点`,
  )
  const [offset, setOffset] = useState('2500')
  const [scale, setScale] = useState('1')
  const toast = useToast()

  const out = useMemo(() => {
    if (!raw.trim()) return { value: '', cues: 0, comma: true, firstShift: '', error: '' }
    const comma = /\d,\d{3}/.test(raw)
    const delta = Number(offset) || 0
    const rate = Number(scale) || 1
    let cues = 0
    let firstShift = ''
    const value = raw.replace(TIME_RE, (_match, h, m, s, ms) => {
      const original = toMs(h, m, s, ms)
      const shifted = Math.max(0, original * rate + delta)
      if (!firstShift) firstShift = `${fmt(original, comma)} → ${fmt(shifted, comma)}`
      return fmt(shifted, comma)
    })
    cues = (raw.match(/-->/g) ?? []).length
    return { value, cues, comma, firstShift, error: '' }
  }, [raw, offset, scale])

  return (
    <ToolLayout title="字幕时间轴偏移" description="字幕早了 2.5 秒？填毫秒整体平移即可，序号与换行原样保留">
      <Panel title="输入字幕">
        <Field label="SRT / VTT 内容" hint="整份粘贴，时间行会自动识别 [,.] 毫秒分隔">
          <TextBox value={raw} onChange={setRaw} rows={10} placeholder="1&#10;00:00:01,000 --> 00:00:03,500&#10;字幕内容" />
        </Field>
        <div className="row" style={{ marginTop: 12, gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="偏移（毫秒）" inline hint="负数为提前">
            <Input value={offset} onChange={setOffset} type="number" step={100} ariaLabel="偏移" />
          </Field>
          <Field label="倍速" inline hint="0.95 / 1.05 修正帧率差异">
            <Input value={scale} onChange={setScale} type="number" step={0.01} ariaLabel="倍速" />
          </Field>
          <Button variant="ghost" onClick={() => { setOffset('-2500') }}>提前 2.5 秒</Button>
          <Button variant="ghost" onClick={() => { setOffset('2500') }}>延后 2.5 秒</Button>
        </div>
      </Panel>

      <Panel
        title={`结果 · ${out.cues} 条字幕`}
        action={
          <Button
            variant="ghost"
            disabled={!out.value}
            onClick={() => copyText(out.value).then((ok) => toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error'))}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={out.value} rows={12} />
        <table className="data-table" style={{ marginTop: 12 }}>
          <tbody>
            <tr>
              <td style={{ width: 150 }}>格式</td>
              <td className="mono">{out.comma ? 'SRT（逗号毫秒）' : 'VTT（点毫秒）'}</td>
            </tr>
            <tr>
              <td>第一条变化</td>
              <td className="mono">{out.firstShift || '—'}</td>
            </tr>
            <tr>
              <td>计算方式</td>
              <td className="mono">新时间 = 原时间 × 倍速 + 偏移</td>
            </tr>
          </tbody>
        </table>
        <p className="faint" style={{ marginTop: 10, lineHeight: 1.8 }}>
          负偏移后早于 0 的时间会被夹到 00:00:00,000；只处理纯文本时间行，
          不做编码转换（UTF-8 保存即可），也不处理 ASS / SSA 的特效标签。
        </p>
      </Panel>
    </ToolLayout>
  )
}
