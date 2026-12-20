import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const gcd = (a: bigint, b: bigint): bigint => (b === 0n ? (a < 0n ? -a : a) : gcd(b, a % b))

interface Step {
  q: bigint
  r: bigint
  s: bigint
  t: bigint
}

export default function ModularInverseTool() {
  const [a, setA] = useState('17')
  const [m, setM] = useState('3120')
  const toast = useToast()

  const result = useMemo(() => {
    const rawA = a.trim()
    const rawM = m.trim()
    if (!/^-?\d+$/.test(rawA) || !/^-?\d+$/.test(rawM)) {
      return { ok: false as const, error: '请输入整数' }
    }
    let A = BigInt(rawA)
    const M = BigInt(rawM)
    if (M <= 1n) return { ok: false as const, error: '模数 m 必须是大于 1 的整数' }

    A = ((A % M) + M) % M
    const g = gcd(A, M)
    if (g !== 1n) {
      return { ok: false as const, error: `gcd(${A}, ${M}) = ${g}，两者不互质，逆元不存在` }
    }

    // 扩展欧几里得：迭代记录 r, s, t 使 r = s*A + t*M
    const steps: Step[] = []
    let r0 = A
    let r1 = M
    let s0 = 1n
    let s1 = 0n
    let t0 = 0n
    let t1 = 1n
    while (r1 !== 0n) {
      const q = r0 / r1
      steps.push({ q, r: r1, s: s1, t: t1 })
      const [nr, ns, nt] = [r0 - q * r1, s0 - q * s1, t0 - q * t1]
      r0 = r1
      r1 = nr
      s0 = s1
      s1 = ns
      t0 = t1
      t1 = nt
    }

    const inverse = ((s0 % M) + M) % M
    return { ok: true as const, A, M, g, inverse, steps, bezoutS: s0, bezoutT: t0, remainder: r0 }
  }, [a, m])

  const report = useMemo(() => {
    if (!result.ok) return result.error
    const lines: string[] = []
    lines.push(`a = ${result.A}`)
    lines.push(`m = ${result.M}`)
    lines.push(`gcd(a, m) = ${result.g}`)
    lines.push('')
    lines.push(`a⁻¹ mod m = ${result.inverse}`)
    lines.push(`校验：${result.A} × ${result.inverse} mod ${result.M} = ${(result.A * result.inverse) % result.M}`)
    lines.push('')
    lines.push('贝祖等式：')
    lines.push(`${result.bezoutS} × ${result.A} + ${result.bezoutT} × ${result.M} = ${result.remainder}`)
    lines.push('')
    lines.push('扩展欧几里得过程：')
    lines.push('q       r        s        t')
    for (const step of result.steps) {
      lines.push(
        `${step.q.toString().padEnd(7)} ${step.r.toString().padEnd(8)} ${step.s.toString().padEnd(8)} ${step.t}`,
      )
    }
    return lines.join('\n')
  }, [result])

  return (
    <ToolLayout
      title="模逆与扩展欧几里得"
      description="求 a 关于模 m 的乘法逆元 a⁻¹（满足 a·a⁻¹ ≡ 1 mod m），并输出扩展欧几里得的每一步与贝祖系数。RSA、椭圆曲线、模运算题都用得上。"
    >
      <Panel title="输入">
        <div className="grid2">
          <Field label="a">
            <Input value={a} onChange={setA} placeholder="17" ariaLabel="a" />
          </Field>
          <Field label="模数 m">
            <Input value={m} onChange={setM} placeholder="3120" ariaLabel="m" />
          </Field>
        </div>
        {!result.ok && (
          <div style={{ marginTop: 8, color: 'var(--danger)' }}>{result.error}</div>
        )}
        {result.ok && (
          <div className="row" style={{ marginTop: 12, gap: 12, flexWrap: 'wrap' }}>
            <span className="chip chip-ok mono">a⁻¹ = {result.inverse.toString()}</span>
            <span className="chip mono">gcd = {result.g.toString()}</span>
            <span className="chip mono">校验 = {((result.A * result.inverse) % result.M).toString()}</span>
          </div>
        )}
      </Panel>

      <Panel
        title="过程"
        action={
          <Button
            onClick={() => {
              void copyText(report)
              toast('已复制', 'success')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={report} rows={16} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>逆元存在的充要条件是 gcd(a, m) = 1；不互质时无解，不要强行求。</li>
          <li>扩展欧几里得同时给出 s、t 使 s·a + t·m = gcd，其中 s mod m 就是逆元。</li>
          <li>模数 m 需要是素数且 a 不被 m 整除时，也可以直接用费马小定理 a^(m−2) mod m。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
