import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

export default function SqrtNewtonTool() {
  const [value, setValue] = useState('2')
  const [guess, setGuess] = useState('')
  const [digits, setDigits] = useState('8')
  const [mode, setMode] = useState<'sqrt' | 'cbrt'>('sqrt')
  const toast = useToast()

  const target = Number(value)

  const result = useMemo(() => {
    if (!Number.isFinite(target) || target < 0) return null
    const n = Math.max(1, Math.min(16, Number(digits) || 8))
    const tolerance = Math.pow(10, -n)
    const root = mode === 'sqrt' ? Math.sqrt(target) : Math.cbrt(target)

    let x = guess.trim() ? Number(guess) : mode === 'sqrt' ? Math.max(1, target) : Math.max(1, target)
    if (!Number.isFinite(x) || x === 0) x = Math.max(1, target)
    const steps: Array<{ iteration: number; x: number; error: number }> = []
    for (let i = 1; i <= 40; i++) {
      const next = mode === 'sqrt' ? 0.5 * (x + target / x) : (2 * x + target / (x * x)) / 3
      steps.push({ iteration: i, x: next, error: Math.abs(next - root) })
      if (Math.abs(next - x) < tolerance || next === x) {
        x = next
        break
      }
      x = next
    }
    return { root, steps, final: steps[steps.length - 1]?.x ?? x }
  }, [target, guess, digits, mode])

  const text = useMemo(() => {
    if (!result) return '请输入非负数值'
    const lines: string[] = []
    lines.push(`${mode === 'sqrt' ? '平方根' : '立方根'} √${target} = ${result.root.toPrecision(12)}`)
    lines.push(`迭代公式：${mode === 'sqrt' ? 'x←(x + a/x)/2' : 'x←(2x + a/x²)/3'}`)
    lines.push('')
    lines.push('迭代   近似值                误差')
    for (const step of result.steps) {
      lines.push(`${String(step.iteration).padStart(4)}   ${step.x.toPrecision(12).padEnd(20)} ${step.error.toExponential(3)}`)
    }
    lines.push('')
    lines.push(`共 ${result.steps.length} 次迭代达到 1e-${digits} 精度`)
    return lines.join('\n')
  }, [result, target, digits, mode])

  return (
    <ToolLayout
      title="开方与牛顿迭代"
      description="手算平方根 / 立方根：给出牛顿迭代每一步的近似值与误差，看得出为什么它每次迭代有效数字翻倍。"
    >
      <Panel title="数值">
        <div className="grid2">
          <Field label="被开方数">
            <Input value={value} onChange={setValue} placeholder="2" ariaLabel="被开方数" />
          </Field>
          <Field label="初值（可空）" hint="留空则从被开方数本身开始">
            <Input value={guess} onChange={setGuess} placeholder="1" ariaLabel="初值" />
          </Field>
          <Field label="精度（小数位）">
            <Segmented
              value={digits}
              onChange={setDigits}
              options={[
                { value: '4', label: '1e-4' },
                { value: '8', label: '1e-8' },
                { value: '12', label: '1e-12' },
              ]}
            />
          </Field>
          <Field label="运算">
            <Segmented
              value={mode}
              onChange={value => setMode(value as 'sqrt' | 'cbrt')}
              options={[
                { value: 'sqrt', label: '平方根' },
                { value: 'cbrt', label: '立方根' },
              ]}
            />
          </Field>
        </div>
        {result && (
          <div className="row" style={{ marginTop: 12, gap: 10, flexWrap: 'wrap' }}>
            <span className="chip chip-ok mono">结果 {result.root.toPrecision(12)}</span>
            <span className="chip mono">{result.steps.length} 次迭代</span>
          </div>
        )}
      </Panel>

      {result && (
        <Panel title="迭代过程">
          <table className="data-table">
            <thead>
              <tr>
                <th>n</th>
                <th>近似值</th>
                <th>误差</th>
              </tr>
            </thead>
            <tbody>
              {result.steps.map(step => (
                <tr key={step.iteration}>
                  <td className="mono">{step.iteration}</td>
                  <td className="mono">{step.x.toPrecision(12)}</td>
                  <td className="mono">{step.error.toExponential(3)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      )}

      <Panel
        title="文本"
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
          <li>牛顿法求平方根就是令 f(x)=x²−a，迭代 x←x−f/f′ 化简后得到 (x + a/x)/2。</li>
          <li>收敛是二次的：误差从 1e-2 到 1e-4 再到 1e-8，每次迭代有效位数大约翻倍。</li>
          <li>初值取太远也能收敛，但迭代次数会增加；负数没有实数平方根，这里按输入拒绝。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
