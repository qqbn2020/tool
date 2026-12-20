import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input } from '../../shared/components/Controls'

const MAX = 25

const catalan = (n: number): bigint => {
  // C_n = C(2n, n) / (n + 1)，用递推避免大数组合
  let value = 1n
  for (let k = 2; k <= n; k++) {
    value = (value * BigInt(4 * k - 2)) / BigInt(k + 1)
  }
  return value
}

/** 无符号第一类斯特林数 c(n,k)：n 个元素排成 k 个循环的排列数 */
const stirlingFirst = (n: number, k: number): bigint => {
  const table: bigint[][] = Array.from({ length: n + 1 }, () => Array.from({ length: n + 1 }, () => 0n))
  table[0][0] = 1n
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= i; j++) {
      table[i][j] = table[i - 1][j - 1] + BigInt(i - 1) * table[i - 1][j]
    }
  }
  return table[n][k] ?? 0n
}

/** 第二类斯特林数 S(n,k)：n 个元素划分成 k 个非空子集 */
const stirlingSecond = (n: number, k: number): bigint => {
  const table: bigint[][] = Array.from({ length: n + 1 }, () => Array.from({ length: n + 1 }, () => 0n))
  table[0][0] = 1n
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= i; j++) {
      table[i][j] = table[i - 1][j - 1] + BigInt(j) * table[i - 1][j]
    }
  }
  return table[n][k] ?? 0n
}

const bell = (n: number): bigint => {
  let total = 0n
  for (let k = 1; k <= n; k++) total += stirlingSecond(n, k)
  return n === 0 ? 1n : total
}

const partitions = (n: number): number => {
  const dp = new Array<number>(n + 1).fill(0)
  dp[0] = 1
  for (let part = 1; part <= n; part++) {
    for (let total = part; total <= n; total++) dp[total] += dp[total - part]
  }
  return dp[n]
}

export default function CombinatoricsTool() {
  const [nText, setNText] = useState('8')
  const [kText, setKText] = useState('3')

  const out = useMemo(() => {
    const n = Number(nText)
    const k = Number(kText)
    if (!Number.isInteger(n) || n < 0 || n > MAX) return { error: `n 需为 0–${MAX} 的整数`, rows: [] as [string, string][] }
    if (!Number.isInteger(k) || k < 0 || k > n) return { error: 'k 需为 0–n 的整数', rows: [] as [string, string][] }
    const rows: [string, string][] = [
      [`卡特兰数 C_${n}`, catalan(n).toString()],
      [`第一类斯特林数 c(${n}, ${k})`, stirlingFirst(n, k).toString()],
      [`第二类斯特林数 S(${n}, ${k})`, stirlingSecond(n, k).toString()],
      [`贝尔数 B_${n}`, bell(n).toString()],
      [`整数 ${n} 的划分数 p(${n})`, String(partitions(Math.min(n, 400)))],
    ]
    return { error: '', rows }
  }, [nText, kText])

  return (
    <ToolLayout title="组合数学进阶" description="卡特兰数、两类斯特林数、贝尔数与整数划分数，一次算全">
      <Panel title="参数">
        <div className="row" style={{ gap: 14, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label={`n（0–${MAX}）`} inline>
            <Input value={nText} onChange={setNText} type="number" ariaLabel="n" />
          </Field>
          <Field label="k（0–n）" inline>
            <Input value={kText} onChange={setKText} type="number" ariaLabel="k" />
          </Field>
        </div>
      </Panel>

      <Panel title="结果">
        {out.error ? (
          <p className="faint">{out.error}</p>
        ) : (
          <table className="data-table">
            <tbody>
              {out.rows.map(([label, cell]) => (
                <tr key={label}>
                  <td style={{ width: 260 }}>{label}</td>
                  <td className="mono" style={{ wordBreak: 'break-all' }}>{cell}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>

      <Panel title="各自是什么意思">
        <table className="data-table">
          <tbody>
            <tr>
              <td style={{ width: 200 }}>卡特兰数 Cₙ</td>
              <td className="faint">n 对括号的合法配对数、n 个节点的二叉树形态数、不越过对角线的格路数。递推 Cₙ₊₁ = 2(2n+1)/(n+2)·Cₙ</td>
            </tr>
            <tr>
              <td>第一类斯特林数 c(n,k)</td>
              <td className="faint">把 n 个元素排成 k 个循环的排列数，递推 c(n,k) = c(n−1,k−1) + (n−1)·c(n−1,k)</td>
            </tr>
            <tr>
              <td>第二类斯特林数 S(n,k)</td>
              <td className="faint">把 n 个不同元素划分成 k 个非空子集的方式数，递推 S(n,k) = S(n−1,k−1) + k·S(n−1,k)</td>
            </tr>
            <tr>
              <td>贝尔数 Bₙ</td>
              <td className="faint">n 个元素的全部划分方式数（子集个数不限），等于 Σ S(n,k)</td>
            </tr>
            <tr>
              <td>整数划分数 p(n)</td>
              <td className="faint">把 n 写成若干正整数之和的方式数（顺序不计），如 p(5) = 7</td>
            </tr>
          </tbody>
        </table>
      </Panel>
    </ToolLayout>
  )
}
