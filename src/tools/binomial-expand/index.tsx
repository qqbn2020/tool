import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

// 只用 BigInt 算组合数，指数可以很大而不丢精度
const combination = (n: number, k: number) => {
  if (k < 0 || k > n) return 0n
  let result = 1n
  const count = Math.min(k, n - k)
  for (let i = 1; i <= count; i++) {
    result = (result * BigInt(n - count + i)) / BigInt(i)
  }
  return result
}

const power = (base: string, exponent: number) => {
  if (exponent === 0) return ''
  if (exponent === 1) return base
  return `${base}^${exponent}`
}

export default function BinomialExpandTool() {
  const [n, setN] = useState('5')
  const [a, setA] = useState('a')
  const [b, setB] = useState('b')
  const toast = useToast()

  const exponent = Math.max(0, Math.min(60, Math.round(Number(n) || 0)))

  const result = useMemo(() => {
    const terms: Array<{ coef: bigint; text: string }> = []
    for (let k = 0; k <= exponent; k++) {
      const coef = combination(exponent, k)
      const left = power(a || 'a', exponent - k)
      const right = power(b || 'b', k)
      terms.push({ coef, text: `${left}${right}` })
    }
    const text = terms
      .map((term, index) => {
        const coefText = term.coef === 1n && term.text ? '' : String(term.coef)
        const body = term.text ? coefText + term.text : coefText || '1'
        if (index === 0) return body
        return `+ ${body}`
      })
      .join(' ')
    return { terms, text }
  }, [exponent, a, b])

  const pascal = useMemo(() => {
    const rows: string[] = []
    for (let i = 0; i <= Math.min(exponent, 20); i++) {
      const row: string[] = []
      for (let k = 0; k <= i; k++) row.push(String(combination(i, k)))
      rows.push(`${String(i).padStart(2, ' ')}: ${row.join(' ')}`)
    }
    return rows.join('\n')
  }, [exponent])

  const numeric = useMemo(() => {
    const sum = result.terms.reduce((acc, term) => acc + term.coef, 0n)
    return `项数 ${result.terms.length}，系数和 = ${String(sum)}（等于 2^${exponent}）`
  }, [exponent, result])

  return (
    <ToolLayout title="二项式展开" description="展开 (a+b)^n，系数取自巴斯卡三角（用 BigInt 计算，指数 60 以内不丢精度），并列出对应的三角行。">
      <Panel title="参数">
        <div className="grid2">
          <Field label="指数 n" hint="0–60">
            <Input value={n} onChange={setN} type="number" min={0} max={60} step={1} />
          </Field>
          <Field label="两项符号" hint="默认 a 与 b，可改成 x 与 y 之类">
            <div className="row" style={{ gap: 8 }}>
              <Input value={a} onChange={setA} placeholder="a" />
              <Input value={b} onChange={setB} placeholder="b" />
            </div>
          </Field>
        </div>
      </Panel>

      <Panel
        title="展开式"
        action={
          <Button
            onClick={() => {
              void copyText(result.text)
              toast('已复制', 'success')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={result.text} rows={5} />
        <div className="faint" style={{ marginTop: 8 }}>{numeric}</div>
      </Panel>

      <Panel title="各项系数">
        <table className="data-table">
          <thead>
            <tr>
              <th>k</th>
              <th>C(n, k)</th>
              <th>项</th>
            </tr>
          </thead>
          <tbody>
            {result.terms.map((term, index) => (
              <tr key={index}>
                <td className="mono">{index}</td>
                <td className="mono">{String(term.coef)}</td>
                <td className="mono">
                  {String(term.coef) === '1' && index > 0 ? '' : String(term.coef)}
                  {term.text}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      <Panel title={`巴斯卡三角（0 – ${Math.min(exponent, 20)} 行）`}>
        <ResultBox value={pascal} rows={12} />
      </Panel>
    </ToolLayout>
  )
}
