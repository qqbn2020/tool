import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const toMinutes = (s: string) => {
  const m = /^(\d{1,2}):(\d{1,2})$/.exec(s.trim())
  if (!m) return NaN
  return Number(m[1]) * 60 + Number(m[2])
}

type Round_ = 'none' | '6' | '15' | '30' | '60' | 'up15' | 'up30'

const ROUND_LABEL: Record<Round_, string> = {
  none: '不取整',
  '6': '按 6 分钟（0.1 小时）',
  '15': '就近 15 分钟',
  '30': '就近 30 分钟',
  '60': '就近 60 分钟（1 小时）',
  up15: '向上 15 分钟',
  up30: '向上 30 分钟',
}

const applyRound = (mins: number, mode: Round_) => {
  switch (mode) {
    case '6':
      return Math.round(mins / 6) * 6
    case '15':
      return Math.round(mins / 15) * 15
    case '30':
      return Math.round(mins / 30) * 30
    case '60':
      return Math.round(mins / 60) * 60
    case 'up15':
      return Math.ceil(mins / 15) * 15
    case 'up30':
      return Math.ceil(mins / 30) * 30
    case 'none':
    default:
      return mins
  }
}

const fmtH = (mins: number) => (mins / 60).toFixed(2)
const fmtHM = (mins: number) => `${Math.floor(mins / 60)} 小时 ${mins % 60} 分`

export default function BillableHoursTool() {
  const [start, setStart] = useState('09:10')
  const [end, setEnd] = useState('17:45')
  const [breaks, setBreaks] = useState('60')
  const [mode, setMode] = useState<Round_>('up15')
  const [minUnit, setMinUnit] = useState('15')
  const [rate, setRate] = useState('300')
  const toast = useToast()

  const result = useMemo(() => {
    const s = toMinutes(start)
    const e = toMinutes(end)
    if (!Number.isFinite(s) || !Number.isFinite(e)) return { ok: false as const, error: '时间请填 HH:MM' }
    if (e <= s) return { ok: false as const, error: '结束时间必须晚于开始时间' }
    const raw = e - s
    const brk = Math.max(0, Number(breaks) || 0)
    const net = Math.max(0, raw - brk)
    const rounded = applyRound(net, mode)
    const minBlock = Math.max(1, Number(minUnit) || 15)
    const blocks = Math.round(rounded / minBlock)
    const billable = blocks * minBlock
    const billedHours = billable / 60
    const money = billedHours * (Number(rate) || 0)
    return {
      ok: true as const,
      raw, brk, net, rounded, billable, blocks, minBlock, billedHours, money,
      diff: billable - net,
    }
  }, [start, end, breaks, mode, minUnit, rate])

  const text = useMemo(() => {
    if (!result.ok) return result.error
    const lines: string[] = []
    lines.push(`起止：${start} – ${end}`)
    lines.push(`总时长：${fmtHM(result.raw)}（${fmtH(result.raw)} 小时）`)
    lines.push(`扣除休息：${result.brk} 分`)
    lines.push(`净工时：${fmtHM(result.net)}（${fmtH(result.net)} 小时）`)
    lines.push(`取整规则：${ROUND_LABEL[mode]} → ${fmtHM(result.rounded)}`)
    lines.push(`最小计费单位：${result.minBlock} 分 / ${result.blocks} 个单位`)
    lines.push('')
    lines.push(`可计费时长：${fmtHM(result.billable)}（${result.billedHours.toFixed(2)} 小时）`)
    lines.push(`与净工时差额：${result.diff >= 0 ? '+' : ''}${result.diff} 分`)
    lines.push(`按 ${rate} 元/小时：${result.money.toFixed(2)} 元`)
    lines.push('')
    lines.push('常见做法：律师按 6 分钟（0.1 小时）计费单位；外包与咨询多按 15 或 30 分钟向上取整。')
    return lines.join('\n')
  }, [result, start, end, mode, rate])

  return (
    <ToolLayout title="计费工时表" description="按起止时间、休息时长与取整规则算可计费时长和金额。">
      <Panel title="时间">
        <div className="grid2">
          <Field label="开始时间"><Input value={start} onChange={setStart} placeholder="09:00" ariaLabel="开始" /></Field>
          <Field label="结束时间"><Input value={end} onChange={setEnd} placeholder="18:00" ariaLabel="结束" /></Field>
          <Field label="休息（分钟）"><Input value={breaks} onChange={setBreaks} type="number" min={0} ariaLabel="休息" /></Field>
          <Field label="单价（元/小时）"><Input value={rate} onChange={setRate} type="number" min={0} ariaLabel="单价" /></Field>
        </div>
        {!result.ok && <div style={{ marginTop: 8, color: 'var(--danger)' }}>{result.error}</div>}
      </Panel>

      <Panel title="取整规则">
        <Segmented
          value={mode}
          onChange={v => setMode(v as Round_)}
          options={(Object.keys(ROUND_LABEL) as Round_[]).map(k => ({ value: k, label: ROUND_LABEL[k] }))}
        />
        <Field label="最小计费单位（分钟）">
          <Input value={minUnit} onChange={setMinUnit} type="number" min={1} ariaLabel="最小计费单位" />
        </Field>
      </Panel>

      {result.ok && (
        <Panel title="结果">
          <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
            <span className="chip mono">总 {fmtH(result.raw)} h</span>
            <span className="chip mono">净 {fmtH(result.net)} h</span>
            <span className="chip chip-ok mono">计费 {result.billedHours.toFixed(2)} h</span>
            <span className="chip mono">{result.money.toFixed(2)} 元</span>
          </div>
        </Panel>
      )}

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
          <li>取整作用在「扣除休息后的净工时」上，更贴近实际计费习惯。</li>
          <li>「向上取整」对客户不利、对服务方有利，签合同前务必在条款里写明取整规则。</li>
          <li>律师业常用的 0.1 小时 = 6 分钟，正好对应「按 6 分钟就近」这一档。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
