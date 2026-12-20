import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, ResultBox } from '../../shared/components/Controls'
import { fmt } from '../../shared/lib/expr'

const toRate = (text: string): number => {
  const trimmed = text.trim().replace('%', '')
  const value = Number(trimmed)
  if (!Number.isFinite(value)) return Number.NaN
  // 大于 1 视为百分数（如 1 表示 1%，30 表示 30%）；带 % 一律按百分数
  if (text.includes('%')) return value / 100
  return value > 1 ? value / 100 : value
}

const percent = (value: number, digits = 3): string => `${(value * 100).toFixed(digits)}%`

export default function BayesTool() {
  const [priorText, setPriorText] = useState('1%')
  const [sensText, setSensText] = useState('90%')
  const [fprText, setFprText] = useState('5%')
  const [population, setPopulation] = useState('10000')

  const out = useMemo(() => {
    const prior = toRate(priorText)
    const sens = toRate(sensText)
    const fpr = toRate(fprText)
    if (![prior, sens, fpr].every((value) => Number.isFinite(value) && value >= 0 && value <= 1)) {
      return { error: '三个概率都需要在 0 到 1 之间（可写 0.9 或 90%）', rows: [] as [string, string][], people: '' }
    }
    const falseNegative = 1 - sens
    const specificity = 1 - fpr
    const pEvidence = sens * prior + fpr * (1 - prior)
    if (pEvidence <= 0) return { error: '该证据几乎不可能出现，无法计算', rows: [] as [string, string][], people: '' }
    const posterior = (sens * prior) / pEvidence
    const posteriorGivenNo = (falseNegative * prior) / (1 - pEvidence)
    const lrPositive = fpr > 0 ? sens / fpr : Number.POSITIVE_INFINITY
    const lrNegative = falseNegative > 0 ? (1 - sens) / specificity : 0
    const total = Number(population) > 0 ? Number(population) : 10000
    const sick = total * prior
    const healthy = total - sick
    const truePositive = sick * sens
    const falsePositive = healthy * fpr
    const rows: [string, string][] = [
      ['先验 P(患病)', percent(prior)],
      ['灵敏度 P(阳性 | 患病)', percent(sens)],
      ['特异度 P(阴性 | 健康)', percent(specificity, 4)],
      ['假阳性率 P(阳性 | 健康)', percent(fpr, 4)],
      ['漏检率 P(阴性 | 患病)', percent(falseNegative, 4)],
      ['阳性结果总概率 P(阳性)', percent(pEvidence, 4)],
      ['后验 P(患病 | 阳性)', `${percent(posterior, 4)}　（比先验放大 ${prior > 0 ? (posterior / prior).toFixed(2) : '—'} 倍）`],
      ['后验 P(患病 | 阴性)', percent(posteriorGivenNo, 4)],
      ['似然比 LR+ = 灵敏度 / 假阳性率', Number.isFinite(lrPositive) ? fmt(lrPositive, 5) : '∞'],
      ['似然比 LR− = 漏检率 / 特异度', fmt(lrNegative, 5)],
      ['检查后验优势（阳性）', posterior < 1 ? `${fmt(posterior / (1 - posterior), 4)} : 1` : '1 : 0'],
    ]
    const people = [
      `假设 ${total} 人来做这项检查：`,
      `真正有问题的人 ${fmt(sick, 2)} 人，健康的人 ${fmt(healthy, 2)} 人`,
      `阳性结果共 ${fmt(truePositive + falsePositive, 2)} 人，其中真阳性 ${fmt(truePositive, 2)} 人、假阳性 ${fmt(falsePositive, 2)} 人`,
      `所以拿到阳性报告时，真正有问题的比例约为 ${percent(posterior, 2)}`,
    ].join('\n')
    return { error: '', rows, people }
  }, [priorText, sensText, fprText, population])

  return (
    <ToolLayout title="贝叶斯计算器" description="低发病率场景下，阳性报告到底有多可信？用先验、灵敏度、假阳性率直接算后验">
      <Panel title="输入">
        <div className="row" style={{ gap: 14, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="先验概率 P(患病)" hint="人群基础发生率" inline>
            <Input value={priorText} onChange={setPriorText} ariaLabel="先验概率" />
          </Field>
          <Field label="灵敏度 P(阳性 | 患病)" hint="有病能查出的比例" inline>
            <Input value={sensText} onChange={setSensText} ariaLabel="灵敏度" />
          </Field>
          <Field label="假阳性率 P(阳性 | 健康)" hint="没病却报阳性的比例" inline>
            <Input value={fprText} onChange={setFprText} ariaLabel="假阳性率" />
          </Field>
          <Field label="换算人群规模" inline>
            <Input value={population} onChange={setPopulation} ariaLabel="人群规模" />
          </Field>
        </div>
        <p className="faint" style={{ marginTop: 10 }}>
          概率可写 0.9、90 或 90%；三个数相乘相加即得 P(阳性)，再反推后验。
        </p>
      </Panel>

      <Panel title="结果">
        {out.error ? (
          <p className="faint">{out.error}</p>
        ) : (
          <>
            <table className="data-table">
              <tbody>
                {out.rows.map(([label, cell]) => (
                  <tr key={label}>
                    <td style={{ width: 300 }}>{label}</td>
                    <td className="mono">{cell}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div style={{ marginTop: 14 }}>
              <ResultBox value={out.people} rows={5} />
            </div>
          </>
        )}
      </Panel>

      <Panel title="直觉">
        <p className="faint" style={{ margin: 0, lineHeight: 1.7 }}>
          默认示例就是经典「罕见病筛查」：发病率 1%、灵敏度 90%、假阳性 5%，阳性报告的真阳性率只有约 15%。原因是健康人基数大，5% 的假阳性数量远多于真病人数。这就是为什么要先看基础发生率，再谈检查结果。
        </p>
      </Panel>
    </ToolLayout>
  )
}
