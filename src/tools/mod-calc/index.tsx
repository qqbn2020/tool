import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, Segmented, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import styles from './mod-calc.module.css'

type Mode = 'pow' | 'inverse' | 'crt'

function powMod(base: bigint, exponent: bigint, mod: bigint): bigint {
  if (mod === 1n) return 0n
  let result = 1n
  let b = ((base % mod) + mod) % mod
  let e = exponent
  while (e > 0n) {
    if (e & 1n) result = (result * b) % mod
    b = (b * b) % mod
    e >>= 1n
  }
  return result
}

function egcd(a: bigint, b: bigint): { g: bigint; x: bigint; y: bigint } {
  if (b === 0n) return { g: a, x: 1n, y: 0n }
  const { g, x, y } = egcd(b, a % b)
  return { g, x: y, y: x - (a / b) * y }
}

function inverse(a: bigint, mod: bigint): bigint | null {
  const { g, x } = egcd(((a % mod) + mod) % mod, mod)
  if (g !== 1n) return null
  return ((x % mod) + mod) % mod
}

const SAMPLE_CRT = '2 3\n3 5\n2 7'

export default function ModCalcTool() {
  const [mode, setMode] = useState<Mode>('pow')
  const [base, setBase] = useState('2')
  const [exponent, setExponent] = useState('100')
  const [mod, setMod] = useState('1000000007')
  const [invA, setInvA] = useState('3')
  const [invM, setInvM] = useState('11')
  const [crtText, setCrtText] = useState(SAMPLE_CRT)
  const toast = useToast()

  const { output, detail, error } = useMemo(() => {
    const parseBig = (value: string, label: string): bigint => {
      const text = value.trim()
      if (!/^-?\d+$/.test(text)) throw new Error(`${label}必须是整数`)
      return BigInt(text)
    }
    try {
      if (mode === 'pow') {
        const b = parseBig(base, '底数')
        const e = parseBig(exponent, '指数')
        const m = parseBig(mod, '模数')
        if (m <= 0n) throw new Error('模数必须大于 0')
        if (e < 0n) throw new Error('指数请填非负整数')
        const value = powMod(b, e, m)
        return {
          output: `${value}`,
          detail: [`${b} ^ ${e} mod ${m} = ${value}`, `指数二进制长度 ${e.toString(2).length} 位`],
          error: '',
        }
      }
      if (mode === 'inverse') {
        const a = parseBig(invA, '被求逆的数')
        const m = parseBig(invM, '模数')
        if (m <= 1n) throw new Error('模数必须大于 1')
        const value = inverse(a, m)
        if (value === null) {
          return { output: '', detail: [], error: `${a} 在模 ${m} 下不存在逆元（两者不互质）` }
        }
        return {
          output: `${value}`,
          detail: [`${a} × ${value} ≡ 1 (mod ${m})`, `验证：(a×x) mod m = ${((a % m) * (value % m)) % m}`],
          error: '',
        }
      }
      const lines = crtText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
      if (lines.length === 0) throw new Error('请每行填一组「余数 模数」')
      const pairs: { r: bigint; m: bigint }[] = []
      for (const line of lines) {
        const parts = line.split(/[\s,，]+/).filter(Boolean)
        if (parts.length !== 2) throw new Error(`「${line}」格式应为「余数 模数」`)
        const r = parseBig(parts[0], '余数')
        const m = parseBig(parts[1], '模数')
        if (m <= 0n) throw new Error('模数必须大于 0')
        pairs.push({ r: ((r % m) + m) % m, m })
      }
      let result = pairs[0].r
      let modulus = pairs[0].m
      for (let index = 1; index < pairs.length; index++) {
        const { r, m } = pairs[index]
        const inv = inverse(modulus % m, m)
        if (inv === null) {
          return {
            output: '',
            detail: [],
            error: `第 ${index + 1} 组无法合并：模数 ${modulus} 与 ${m} 不互质，本实现只处理两两互质的模数`,
          }
        }
        const t = ((((r - result) % m) + m) % m) * inv % m
        result = result + modulus * t
        modulus = modulus * m
        result = ((result % modulus) + modulus) % modulus
      }
      return {
        output: `x ≡ ${result} (mod ${modulus})`,
        detail: [`最小非负解：${result}`, `通解：${result} + k × ${modulus}（k 为整数）`],
        error: '',
      }
    } catch (err) {
      return { output: '', detail: [], error: err instanceof Error ? err.message : '计算失败' }
    }
  }, [mode, base, exponent, mod, invA, invM, crtText])

  return (
    <ToolLayout
      title="模运算计算器"
      description="快速幂取模、求模逆元、解中国剩余定理，全部用 BigInt 精确计算"
    >
      <Panel
        title="计算类型"
        action={
          <Segmented
            value={mode}
            onChange={setMode}
            options={[
              { value: 'pow', label: '快速幂' },
              { value: 'inverse', label: '模逆元' },
              { value: 'crt', label: '中国剩余定理' },
            ]}
          />
        }
      >
        {mode === 'pow' && (
          <div className={styles.fields}>
            <Field label="底数 a">
              <Input value={base} onChange={setBase} ariaLabel="底数" />
            </Field>
            <Field label="指数 b">
              <Input value={exponent} onChange={setExponent} ariaLabel="指数" />
            </Field>
            <Field label="模数 m">
              <Input value={mod} onChange={setMod} ariaLabel="模数" />
            </Field>
          </div>
        )}
        {mode === 'inverse' && (
          <div className={styles.fields}>
            <Field label="数 a">
              <Input value={invA} onChange={setInvA} ariaLabel="被求逆的数" />
            </Field>
            <Field label="模数 m">
              <Input value={invM} onChange={setInvM} ariaLabel="模数" />
            </Field>
          </div>
        )}
        {mode === 'crt' && (
          <>
            <TextBox
              value={crtText}
              onChange={setCrtText}
              rows={6}
              placeholder={'每行一组：余数 模数\n2 3\n3 5\n2 7'}
            />
            <div className={styles.tips}>
              <span className="chip">x ≡ 2 (mod 3)、x ≡ 3 (mod 5)、x ≡ 2 (mod 7) → x ≡ 23 (mod 105)</span>
            </div>
          </>
        )}
      </Panel>

      <Panel
        title="结果"
        action={
          <Button
            disabled={!output}
            onClick={async () => {
              if (await copyText(output)) toast('已复制结果', 'success')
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
          <>
            <div className={styles.result}>{output}</div>
            {detail.length > 0 && (
              <div className={styles.detail}>
                {detail.map((item) => (
                  <div key={item}>{item}</div>
                ))}
              </div>
            )}
          </>
        )}
      </Panel>
    </ToolLayout>
  )
}
