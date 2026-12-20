import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input } from '../../shared/components/Controls'

interface Factor {
  prime: number
  power: number
}

const factorize = (value: number): Factor[] => {
  const factors: Factor[] = []
  let rest = value
  for (let prime = 2; prime * prime <= rest; prime++) {
    if (rest % prime !== 0) continue
    let power = 0
    while (rest % prime === 0) {
      rest /= prime
      power += 1
    }
    factors.push({ prime, power })
  }
  if (rest > 1) factors.push({ prime: rest, power: 1 })
  return factors
}

const divisors = (factors: Factor[], limit = 400): number[] => {
  let list = [1]
  for (const { prime, power } of factors) {
    const next: number[] = []
    for (const base of list) {
      let value = base
      for (let step = 0; step <= power; step++) {
        next.push(value)
        value *= prime
      }
    }
    list = next
    if (list.length > limit * 8) return []
  }
  return list.sort((a, b) => a - b)
}

export default function FactorizeTool() {
  const [raw, setRaw] = useState('360')

  const out = useMemo(() => {
    const value = Number(raw)
    if (!Number.isInteger(value) || value < 1 || value > Number.MAX_SAFE_INTEGER) {
      return { error: '请输入 1 到 2^53−1 之间的整数', rows: [] as [string, string][], list: [] as number[], expr: '' }
    }
    if (value === 1) return { error: '', rows: [['1', '既不是质数也不是合数']] as [string, string][], list: [1], expr: '1' }
    const factors = factorize(value)
    const expr = factors.map(({ prime, power }) => (power === 1 ? `${prime}` : `${prime}^${power}`)).join(' × ')
    const count = factors.reduce((acc, { power }) => acc * (power + 1), 1)
    const sum = factors.reduce((acc, { prime, power }) => acc * ((prime ** (power + 1) - 1) / (prime - 1)), 1)
    const phi = factors.reduce((acc, { prime, power }) => acc * prime ** (power - 1) * (prime - 1), 1)
    const list = divisors(factors)
    const isPrime = factors.length === 1 && factors[0].power === 1
    const rows: [string, string][] = [
      ['分解结果', `${value} = ${expr}`],
      ['质因数个数（按重数）', String(factors.reduce((acc, { power }) => acc + power, 0))],
      ['不同质因数', factors.map(({ prime }) => prime).join(', ')],
      ['正约数个数 d(n)', String(count)],
      ['正约数之和 σ(n)', String(Number(sum.toFixed(6)))],
      ['欧拉函数 φ(n)', String(phi)],
      ['质数判定', value === 1 ? '1 既非质数也非合数' : isPrime ? '是质数' : '是合数'],
      ['是否为完全数', sum - value === value ? '是完全数（真约数之和等于自身）' : '不是完全数'],
      ['是否为平方数', Number.isInteger(Math.sqrt(value)) ? `是（${Math.sqrt(value)}²）` : '不是'],
      ['二进制 / 十六进制', `${value.toString(2)} / 0x${value.toString(16).toUpperCase()}`],
    ]
    return { error: '', rows, list, expr }
  }, [raw])

  return (
    <ToolLayout title="质因数分解" description="输入一个整数，给出分解式、约数个数与和、欧拉函数与完全数判定">
      <Panel title="输入">
        <Field label="正整数" hint="最大 2^53 − 1，试除到 √n，几十毫秒内完成">
          <Input value={raw} onChange={setRaw} type="number" min={1} ariaLabel="待分解整数" />
        </Field>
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
                    <td style={{ width: 220 }}>{label}</td>
                    <td className="mono" style={{ wordBreak: 'break-all' }}>{cell}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {out.list.length > 0 && (
              <p className="mono faint" style={{ marginTop: 12, fontSize: 12.5, lineHeight: 1.9 }}>
                约数：{out.list.length > 200 ? `${out.list.slice(0, 120).join(', ')} … 共 ${out.list.length} 个` : out.list.join(', ')}
              </p>
            )}
          </>
        )}
      </Panel>
    </ToolLayout>
  )
}
