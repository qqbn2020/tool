import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b))

export default function PythagoreanTriplesTool() {
  const [mode, setMode] = useState<'generate' | 'check'>('generate')
  const [maxC, setMaxC] = useState('50')
  const [primitive, setPrimitive] = useState<'on' | 'off'>('on')
  const [a, setA] = useState('3')
  const [b, setB] = useState('4')
  const [c, setC] = useState('5')
  const toast = useToast()

  const triples = useMemo(() => {
    if (mode !== 'generate') return []
    const limit = Math.max(5, Math.min(2000, Number(maxC) || 50))
    const list: Array<{ a: number; b: number; c: number; primitive: boolean }> = []
    for (let m = 2; m * m + 1 <= limit; m++) {
      for (let n = 1; n < m; n++) {
        if ((m - n) % 2 === 0) continue
        if (gcd(m, n) !== 1) continue
        const x = m * m - n * n
        const y = 2 * m * n
        const z = m * m + n * n
        if (z > limit) continue
        list.push({ a: Math.min(x, y), b: Math.max(x, y), c: z, primitive: true })
      }
    }
    const sorted = list.sort((p, q) => p.c - q.c || p.a - q.a)
    if (primitive === 'on') return sorted
    // 非互质：把每组原始勾股数按倍数展开
    const all: Array<{ a: number; b: number; c: number; primitive: boolean }> = []
    for (const item of sorted) {
      for (let k = 1; item.c * k <= limit; k++) {
        all.push({ a: item.a * k, b: item.b * k, c: item.c * k, primitive: k === 1 })
      }
    }
    return all.sort((p, q) => p.c - q.c || p.a - q.a)
  }, [mode, maxC, primitive])

  const check = useMemo(() => {
    if (mode !== 'check') return null
    const x = Number(a)
    const y = Number(b)
    const z = Number(c)
    if (![x, y, z].every(value => Number.isFinite(value) && value > 0)) return null
    const sortedSides = [x, y, z].sort((p, q) => p - q)
    const [small1, small2, hyp] = sortedSides
    const left = small1 * small1 + small2 * small2
    const right = hyp * hyp
    return {
      isRight: left === right,
      left,
      right,
      diff: left - right,
      primitive: left === right ? gcd(gcd(small1, small2), hyp) === 1 : false,
      angle: left === right ? 90 : (Math.acos((small1 * small1 + small2 * small2 - right) / (2 * small1 * small2)) * 180) / Math.PI,
    }
  }, [mode, a, b, c])

  const text = useMemo(() => {
    const lines: string[] = []
    if (mode === 'generate') {
      lines.push(`c ≤ ${maxC} 的${primitive === 'on' ? '互质' : '全部'}勾股数，共 ${triples.length} 组`)
      lines.push('')
      for (const item of triples) {
        lines.push(`(${item.a}, ${item.b}, ${item.c})  ${item.a}² + ${item.b}² = ${item.c}² = ${item.c * item.c}${item.primitive ? '' : '  [倍数]'}`)
      }
      if (triples.length === 0) lines.push('该范围内没有结果，试着放宽上限。')
    } else if (check) {
      lines.push(`三条边：${a}, ${b}, ${c}`)
      lines.push(`${check.isRight ? '构成' : '不构成'}直角三角形`)
      lines.push(`两条短边平方和 = ${check.left}，最长边平方 = ${check.right}，差 ${check.diff}`)
      if (check.isRight) lines.push(`互质勾股数：${check.primitive ? '是' : '否（是某组基本勾股数的倍数）'}`)
      else lines.push(`按余弦定理，最长边对角约 ${check.angle.toFixed(2)}°`)
    } else {
      lines.push('请输入三个正数')
    }
    return lines.join('\n')
  }, [mode, triples, check, maxC, primitive, a, b, c])

  return (
    <ToolLayout
      title="勾股数生成"
      description="用欧几里得公式 a=m²−n²、b=2mn、c=m²+n² 生成整数组，也可反过来验证三个数能不能拼成直角三角形。"
    >
      <Panel title="模式">
        <Segmented
          value={mode}
          onChange={value => setMode(value as 'generate' | 'check')}
          options={[
            { value: 'generate', label: '生成勾股数' },
            { value: 'check', label: '校验三边' },
          ]}
        />
        {mode === 'generate' ? (
          <div className="grid2" style={{ marginTop: 12 }}>
            <Field label="斜边上限 c ≤">
              <Input value={maxC} onChange={setMaxC} type="number" min={5} max={2000} ariaLabel="斜边上限" />
            </Field>
            <Field label="是否互质">
              <Segmented
                value={primitive}
                onChange={value => setPrimitive(value as 'on' | 'off')}
                options={[
                  { value: 'on', label: '只互质' },
                  { value: 'off', label: '含倍数' },
                ]}
              />
            </Field>
          </div>
        ) : (
          <div className="grid2" style={{ marginTop: 12 }}>
            <Field label="边 a">
              <Input value={a} onChange={setA} type="number" ariaLabel="边 a" />
            </Field>
            <Field label="边 b">
              <Input value={b} onChange={setB} type="number" ariaLabel="边 b" />
            </Field>
            <Field label="边 c">
              <Input value={c} onChange={setC} type="number" ariaLabel="边 c" />
            </Field>
          </div>
        )}
        {mode === 'generate' && (
          <div className="faint" style={{ marginTop: 10 }}>共 {triples.length} 组</div>
        )}
        {mode === 'check' && check && (
          <div className="row" style={{ marginTop: 12, gap: 10, flexWrap: 'wrap' }}>
            <span className={check.isRight ? 'chip chip-ok' : 'chip'}>{check.isRight ? '直角三角形' : '不是直角三角形'}</span>
            <span className="chip mono">短边平方和 {check.left}</span>
            <span className="chip mono">长边平方 {check.right}</span>
          </div>
        )}
      </Panel>

      {mode === 'generate' && triples.length > 0 && (
        <Panel title="结果表">
          <table className="data-table">
            <thead>
              <tr>
                <th>a</th>
                <th>b</th>
                <th>c</th>
                <th>c²</th>
                <th>类型</th>
              </tr>
            </thead>
            <tbody>
              {triples.slice(0, 80).map(item => (
                <tr key={`${item.a}-${item.b}-${item.c}`}>
                  <td className="mono">{item.a}</td>
                  <td className="mono">{item.b}</td>
                  <td className="mono">{item.c}</td>
                  <td className="mono">{item.c * item.c}</td>
                  <td className="faint">{item.primitive ? '互质' : '倍数'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {triples.length > 80 && <div className="faint" style={{ marginTop: 8 }}>表格只显示前 80 组，完整列表见下方文本。</div>}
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
        <ResultBox value={text} rows={12} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>欧几里得公式要求 m &gt; n，且 m、n 一奇一偶、互质，这样得到的才是互质勾股数。</li>
          <li>任一勾股数都是某组互质勾股数乘以正整数倍数，所以「含倍数」模式等于全部解。</li>
          <li>斜边 50 以内共 14 组互质勾股数，第一组是 (3, 4, 5)。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
