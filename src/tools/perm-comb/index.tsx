import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import styles from './perm-comb.module.css'

function factorial(n: number): bigint {
  let out = 1n
  for (let index = 2n; index <= BigInt(n); index++) out *= index
  return out
}

function permutation(n: number, k: number): bigint {
  let out = 1n
  for (let index = 0; index < k; index++) out *= BigInt(n - index)
  return out
}

function combination(n: number, k: number): bigint {
  const kk = Math.min(k, n - k)
  let out = 1n
  for (let index = 0; index < kk; index++) {
    out = (out * BigInt(n - index)) / BigInt(index + 1)
  }
  return out
}

export default function PermCombTool() {
  const [n, setN] = useState('10')
  const [k, setK] = useState('3')
  const [repeatText, setRepeatText] = useState('AAB')
  const toast = useToast()

  const { rows, error, plain } = useMemo(() => {
    const total = Number(n.trim())
    const pick = Number(k.trim())
    if (!Number.isInteger(total) || total < 0 || total > 1000) {
      return { rows: [], error: 'n 需要是 0 - 1000 之间的整数', plain: '' }
    }
    if (!Number.isInteger(pick) || pick < 0 || pick > total) {
      return { rows: [], error: 'k 需要是 0 ≤ k ≤ n 的整数', plain: '' }
    }
    const list: [string, string][] = [
      ['n! 阶乘', `${factorial(total).toString()}  (${factorial(total).toString().length} 位)`],
      ['P(n,k) 排列', permutation(total, pick).toString()],
      ['C(n,k) 组合', combination(total, pick).toString()],
    ]
    if (total > 0 && pick > 0) {
      list.push(['C(n,k) 占 n! 比例', `${((Number(combination(total, pick)) / Number(factorial(total))) * 100).toExponential(4)}%`])
    }
    return {
      rows: list,
      error: '',
      plain: `P(${total},${pick}) = ${permutation(total, pick)}\nC(${total},${pick}) = ${combination(total, pick)}\n${total}! = ${factorial(total)}`,
    }
  }, [n, k])

  const repeat = useMemo(() => {
    const text = repeatText.trim()
    if (!text) return { value: '', detail: '' }
    const counts = new Map<string, number>()
    for (const char of Array.from(text)) counts.set(char, (counts.get(char) ?? 0) + 1)
    const length = Array.from(text).length
    let total = factorial(length)
    const detailParts: string[] = [`${length}!`]
    for (const [, count] of counts) {
      total /= factorial(count)
      if (count > 1) detailParts.push(`${count}!`)
    }
    return {
      value: total.toString(),
      detail: `${detailParts.join(' / ')} = ${total.toString()}（${counts.size} 种不同字符）`,
    }
  }, [repeatText])

  return (
    <ToolLayout
      title="排列组合与阶乘"
      description="算 C(n,k)、P(n,k)、n! 的精确大数结果，还能算含重复字符的排列数"
    >
      <Panel title="无重复选择">
        <div className={styles.fields}>
          <Field label="元素总数 n" hint="0 - 1000">
            <Input value={n} onChange={setN} type="number" ariaLabel="元素总数" />
          </Field>
          <Field label="取出个数 k" hint="0 ≤ k ≤ n">
            <Input value={k} onChange={setK} type="number" ariaLabel="取出个数" />
          </Field>
        </div>
      </Panel>

      <Panel
        title="结果"
        action={
          <Button
            disabled={!plain}
            onClick={async () => {
              if (await copyText(plain)) toast('已复制结果', 'success')
              else toast('复制失败', 'error')
            }}
          >
            复制
          </Button>
        }
      >
        {error ? (
          <div className={styles.error}>{error}</div>
        ) : (
          <div className={styles.rows}>
            {rows.map(([label, value]) => (
              <div key={label} className={styles.row}>
                <span className={styles.label}>{label}</span>
                <span className={styles.value}>{value}</span>
              </div>
            ))}
          </div>
        )}
      </Panel>

      <Panel title="含重复字符的排列">
        <Input value={repeatText} onChange={setRepeatText} placeholder="例如 AAB 或 香蕉" ariaLabel="重复字符序列" />
        <div className={styles.detail}>
          {repeat.value ? (
            <>
              <div className={styles.row}>
                <span className={styles.label}>不同排列数</span>
                <span className={styles.value}>{repeat.value}</span>
              </div>
              <div className={styles.formula}>{repeat.detail}</div>
            </>
          ) : (
            <span className="faint">输入带重复字符的序列，按 n! / (n1! n2! …) 计算</span>
          )}
        </div>
      </Panel>
    </ToolLayout>
  )
}
