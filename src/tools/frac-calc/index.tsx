import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, Segmented } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import styles from './frac-calc.module.css'

type Op = '+' | '-' | '×' | '÷'

function abs(value: bigint): bigint {
  return value < 0n ? -value : value
}

function gcd(a: bigint, b: bigint): bigint {
  let x = abs(a)
  let y = abs(b)
  while (y) {
    const rest = x % y
    x = y
    y = rest
  }
  return x || 1n
}

interface Fraction {
  num: bigint
  den: bigint
}

function normalize({ num, den }: Fraction): Fraction {
  if (den === 0n) throw new Error('分母不能为 0')
  let n = num
  let d = den
  if (d < 0n) {
    n = -n
    d = -d
  }
  const divisor = gcd(n, d)
  return { num: n / divisor, den: d / divisor }
}

function toMixed({ num, den }: Fraction): string {
  if (num === 0n) return '0'
  const sign = num < 0n ? '-' : ''
  const value = abs(num)
  const whole = value / den
  const rest = value % den
  if (whole === 0n) return `${sign}${rest}/${den}`
  if (rest === 0n) return `${sign}${whole}`
  return `${sign}${whole} ${rest}/${den}`
}

function toDecimal({ num, den }: Fraction): string {
  const value = Number(num) / Number(den)
  if (!Number.isFinite(value)) return '无法表示为小数'
  const precise = Number(value.toPrecision(12))
  return String(precise)
}

const SAMPLE = { an: '3', ad: '4', bn: '5', bd: '6' }

export default function FracCalcTool() {
  const [an, setAn] = useState(SAMPLE.an)
  const [ad, setAd] = useState(SAMPLE.ad)
  const [bn, setBn] = useState(SAMPLE.bn)
  const [bd, setBd] = useState(SAMPLE.bd)
  const [op, setOp] = useState<Op>('+')
  const toast = useToast()

  const { rows, error, plain } = useMemo(() => {
    const parse = (value: string, label: string): bigint => {
      const text = value.trim()
      if (!/^-?\d+$/.test(text)) throw new Error(`${label}必须是整数`)
      return BigInt(text)
    }
    try {
      const a = normalize({ num: parse(an, '第一个分子'), den: parse(ad, '第一个分母') })
      const b = normalize({ num: parse(bn, '第二个分子'), den: parse(bd, '第二个分母') })
      let raw: Fraction
      if (op === '+') raw = { num: a.num * b.den + b.num * a.den, den: a.den * b.den }
      else if (op === '-') raw = { num: a.num * b.den - b.num * a.den, den: a.den * b.den }
      else if (op === '×') raw = { num: a.num * b.num, den: a.den * b.den }
      else {
        if (b.num === 0n) throw new Error('除数不能为 0')
        raw = { num: a.num * b.den, den: a.den * b.num }
      }
      const result = normalize(raw)
      const list = [
        ['算式', `${a.num}/${a.den} ${op} ${b.num}/${b.den}`],
        ['未约分', `${raw.num}/${raw.den}`],
        ['最简分数', `${result.num}/${result.den}`],
        ['带分数', toMixed(result)],
        ['小数', toDecimal(result)],
      ]
      return {
        rows: list,
        error: '',
        plain: `${result.num}/${result.den}`,
      }
    } catch (err) {
      return { rows: [], error: err instanceof Error ? err.message : '无法计算', plain: '' }
    }
  }, [an, ad, bn, bd, op])

  return (
    <ToolLayout
      title="分数计算器"
      description="用整数精确计算分数，自动约分并给出带分数与小数，避免 0.1+0.2 这类浮点误差"
    >
      <Panel title="输入两个分数">
        <div className={styles.grid}>
          <div className={styles.frac}>
            <Input value={an} onChange={setAn} placeholder="分子" ariaLabel="第一个分子" />
            <span className={styles.bar} />
            <Input value={ad} onChange={setAd} placeholder="分母" ariaLabel="第一个分母" />
          </div>
          <Segmented
            value={op}
            onChange={setOp}
            options={[
              { value: '+', label: '+' },
              { value: '-', label: '−' },
              { value: '×', label: '×' },
              { value: '÷', label: '÷' },
            ]}
          />
          <div className={styles.frac}>
            <Input value={bn} onChange={setBn} placeholder="分子" ariaLabel="第二个分子" />
            <span className={styles.bar} />
            <Input value={bd} onChange={setBd} placeholder="分母" ariaLabel="第二个分母" />
          </div>
        </div>
        <div className={styles.presets}>
          {[
            ['3', '4', '5', '6'],
            ['1', '3', '1', '6'],
            ['7', '8', '2', '3'],
            ['-5', '12', '3', '4'],
          ].map(([a1, a2, b1, b2]) => (
            <button
              key={`${a1}/${a2}${b1}/${b2}`}
              type="button"
              className="chip"
              onClick={() => {
                setAn(a1)
                setAd(a2)
                setBn(b1)
                setBd(b2)
              }}
            >
              {a1}/{a2} 与 {b1}/{b2}
            </button>
          ))}
        </div>
        <Field label="提示" hint="分子分母都支持负数，负号放在分子或分母上都可以">
          <span className="faint">结果为最简分数，分母为负会自动规范到分子</span>
        </Field>
      </Panel>

      <Panel
        title="结果"
        action={
          <Button
            disabled={!plain}
            onClick={async () => {
              if (await copyText(plain)) toast('已复制最简分数', 'success')
              else toast('复制失败', 'error')
            }}
          >
            复制
          </Button>
        }
      >
        {error ? <div className={styles.error}>{error}</div> : (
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
    </ToolLayout>
  )
}
