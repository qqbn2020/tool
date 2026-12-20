import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

export default function RentRatioTool() {
  const [income, setIncome] = useState('12000')
  const [rent, setRent] = useState('3500')
  const [utilities, setUtilities] = useState('300')
  const [other, setOther] = useState('2500')
  const [basis, setBasis] = useState<'gross' | 'net'>('gross')
  const toast = useToast()

  const result = useMemo(() => {
    const gross = Math.max(0, Number(income) || 0)
    const rentValue = Math.max(0, Number(rent) || 0)
    const utilityValue = Math.max(0, Number(utilities) || 0)
    const otherValue = Math.max(0, Number(other) || 0)
    const housing = rentValue + utilityValue
    const ratio = gross > 0 ? (housing / gross) * 100 : 0
    const disposable = gross - housing - otherValue
    const verdict = ratio <= 25 ? '很轻' : ratio <= 30 ? '适中' : ratio <= 40 ? '偏重' : ratio <= 50 ? '很重' : '不可持续'
    return { gross, housing, other: otherValue, ratio, disposable, verdict, rentOnly: gross > 0 ? (rentValue / gross) * 100 : 0 }
  }, [income, rent, utilities, other])

  const advice = useMemo(() => {
    const lines: string[] = []
    lines.push(`月收入 ${result.gross} 元，住房支出 ${result.housing} 元（占 ${result.ratio.toFixed(1)}%）`)
    lines.push(`其他固定支出 ${result.other} 元，可支配 ${result.disposable} 元`)
    lines.push('')
    lines.push(`负担判断：${result.verdict}`)
    if (result.ratio > 30) {
      lines.push(`若压到 30% 以内，住房预算应不超过 ${Math.round(result.gross * 0.3)} 元/月，需减少 ${Math.max(0, Math.round(result.housing - result.gross * 0.3))} 元。`)
    }
    if (result.disposable < 0) lines.push('警告：固定支出已超过收入，必须调整，不要靠信用卡周转。')
    lines.push('')
    lines.push('参考线：房租不超过税前 30% 是常见经验值；一线城市通勤成本高，25% 以内更稳妥。')
    return lines.join('\n')
  }, [result])

  return (
    <ToolLayout
      title="房租收入比"
      description="算住房支出（房租 + 水电）占收入的比例，对照 25% / 30% / 40% 三档判断负担，并给出压到 30% 以内需要的预算。"
    >
      <Panel title="收支">
        <div className="grid2">
          <Field label="月收入（税前）">
            <Input value={income} onChange={setIncome} type="number" min={0} ariaLabel="月收入" />
          </Field>
          <Field label="房租">
            <Input value={rent} onChange={setRent} type="number" min={0} ariaLabel="房租" />
          </Field>
          <Field label="水电燃气网费">
            <Input value={utilities} onChange={setUtilities} type="number" min={0} ariaLabel="水电费" />
          </Field>
          <Field label="其他固定支出" hint="餐饮、交通、还款等">
            <Input value={other} onChange={setOther} type="number" min={0} ariaLabel="其他支出" />
          </Field>
        </div>
        <Field label="收入口径">
          <Segmented
            value={basis}
            onChange={value => setBasis(value as 'gross' | 'net')}
            options={[
              { value: 'gross', label: '税前' },
              { value: 'net', label: '到手' },
            ]}
          />
        </Field>
      </Panel>

      <Panel title="结果">
        <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
          <span className="chip chip-ok mono">住房占比 {result.ratio.toFixed(1)}%</span>
          <span className="chip mono">纯房租 {result.rentOnly.toFixed(1)}%</span>
          <span className="chip mono">可支配 {Math.round(result.disposable)} 元</span>
          <span className={result.ratio <= 30 ? 'chip chip-ok' : 'chip'} style={result.ratio <= 30 ? undefined : { color: 'var(--warning)' }}>
            {result.verdict}
          </span>
        </div>
        <div style={{ marginTop: 14 }}>
          <div style={{ position: 'relative', height: 12, background: 'var(--surface-3)', borderRadius: 999, overflow: 'hidden' }}>
            <div
              style={{
                width: `${Math.min(100, result.ratio)}%`,
                height: '100%',
                background: result.ratio <= 30 ? 'var(--success)' : result.ratio <= 40 ? 'var(--warning)' : 'var(--danger)',
              }}
            />
          </div>
          <div className="faint" style={{ marginTop: 6 }}>
            {`0% ——— 25% 轻 · 30% 适中 · 40% 偏重 · 50%+ 不可持续（${basis === 'gross' ? '税前口径' : '到手口径'}）`}
          </div>
        </div>
      </Panel>

      <Panel
        title="分析与建议"
        action={
          <Button
            onClick={() => {
              void copyText(advice)
              toast('已复制', 'success')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={advice} rows={12} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>用税前还是到手口径结果差很多，同一套房按税前算 30%、按到手算可能已经 40%。</li>
          <li>押一付三、中介费属于一次性成本，折算到首年月份里会更接近真实负担。</li>
          <li>别忘了通勤与水电：便宜 500 元但通勤每月多 300 元，实际没省多少。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
