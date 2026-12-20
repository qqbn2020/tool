import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const digitsOf = (text: string) => {
  const s = text.toLowerCase().replace(/^[+-]/, '')
  const [mantissa] = s.split('e')
  const digits = mantissa.replace('.', '').replace(/^0+/, '')
  return digits.replace(/0+$/, '').length || 1
}

export default function ScientificNotationTool() {
  const [value, setValue] = useState('0.0000456')
  const [sig, setSig] = useState('3')
  const toast = useToast()

  const result = useMemo(() => {
    const v = Number(value)
    const s = Math.max(1, Math.min(15, Math.round(Number(sig))))
    if (!Number.isFinite(v)) return { ok: false as const, error: '请输入有效数值' }
    if (v === 0) {
      return { ok: true as const, sci: '0', exp: 0, mantissa: 0, formatted: '0', eng: '0', sigUsed: s, sigCount: 1 }
    }
    const exp = Math.floor(Math.log10(Math.abs(v)))
    const mantissa = v / Math.pow(10, exp)
    const sci = `${mantissa.toFixed(s - 1)} × 10^${exp}`
    const formatted = v.toExponential(s - 1).replace('e', ' × 10^').replace('+', '')
    const engExp = Math.floor(exp / 3) * 3
    const engMant = v / Math.pow(10, engExp)
    const eng = `${engMant.toPrecision(s)} × 10^${engExp}`
    const sigCount = digitsOf(formatted.split(' ×')[0])
    return { ok: true as const, sci, exp, mantissa, formatted, eng, sigUsed: s, sigCount }
  }, [value, sig])

  const text = useMemo(() => {
    if (!result.ok) return result.error
    const lines: string[] = []
    lines.push(`原值：${value}`)
    lines.push(`科学计数法：${result.formatted}`)
    lines.push(`尾数 ${result.mantissa.toFixed(6)}，指数 ${result.exp}`)
    lines.push(`工程计数法（指数取 3 的倍数）：${result.eng}`)
    lines.push(`有效数字：${result.sigUsed} 位`)
    lines.push('')
    lines.push(`普通小数写法：${Number(value).toFixed(Math.max(0, result.sigUsed - 1 - result.exp))}`)
    return lines.join('\n')
  }, [result, value])

  return (
    <ToolLayout
      title="科学计数法与有效数字"
      description="把任意数值转成 a × 10^n 形式，控制有效数字位数，并给出工程计数法写法。"
    >
      <Panel title="输入">
        <div className="grid2">
          <Field label="数值">
            <Input value={value} onChange={setValue} type="number" step={0.000001} ariaLabel="数值" />
          </Field>
          <Field label="有效数字位数" hint="1–15，常用 3–4">
            <Input value={sig} onChange={setSig} type="number" min={1} max={15} step={1} ariaLabel="有效数字" />
          </Field>
        </div>
        {!result.ok && <div style={{ marginTop: 8, color: 'var(--danger)' }}>{result.error}</div>}
      </Panel>

      {result.ok && (
        <Panel title="结果">
          <div className="row" style={{ gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
            <span className="chip chip-ok mono">{result.formatted}</span>
            <span className="chip mono">指数 {result.exp}</span>
            <span className="chip mono">{result.sigUsed} 位有效数字</span>
          </div>
          <table className="data-table">
            <tbody>
              <tr><td>科学计数法</td><td className="mono">{result.formatted}</td></tr>
              <tr><td>尾数</td><td className="mono">{result.mantissa.toFixed(8)}</td></tr>
              <tr><td>指数</td><td className="mono">{result.exp}</td></tr>
              <tr><td>工程计数法</td><td className="mono">{result.eng}</td></tr>
              <tr><td>前缀写法</td><td className="mono">{prefixOf(result.exp, Number(value)).text}</td></tr>
            </tbody>
          </table>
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
        <ResultBox value={text} rows={10} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>科学计数法要求尾数 1 ≤ |a| &lt; 10；工程计数法的指数取 3 的倍数，便于对应 k、M、G 等单位前缀。</li>
          <li>有效数字不包含前导零：0.00450 是 3 位有效数字（4、5、0）而不是 6 位。</li>
          <li>乘除运算结果的有效数字位数由参与运算中位数最少者决定，加减则由小数位最少者决定。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}

const prefixOf = (exp: number, v: number) => {
  const map: Record<number, string> = {
    [-24]: 'y', [-21]: 'z', [-18]: 'a', [-15]: 'f', [-12]: 'p', [-9]: 'n', [-6]: 'µ', [-3]: 'm',
    0: '', 3: 'k', 6: 'M', 9: 'G', 12: 'T', 15: 'P', 18: 'E', 21: 'Z', 24: 'Y',
  }
  const base = Math.floor(exp / 3) * 3
  const p = map[base]
  if (p === undefined) return { text: '该数量级超出常用前缀范围' }
  return { text: `${(v / Math.pow(10, base)).toPrecision(4)} ${p || ''}`.trim() }
}
