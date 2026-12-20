import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, Segmented, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'

const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b))

function modInverse(a: number, m: number): number | null {
  const value = ((a % m) + m) % m
  for (let x = 1; x < m; x++) if ((value * x) % m === 1) return x
  return null
}

const transform = (text: string, a: number, b: number, encrypt: boolean, inverse: number): string => {
  return text.replace(/[a-zA-Z]/g, (char) => {
    const base = char === char.toUpperCase() ? 65 : 97
    const index = char.charCodeAt(0) - base
    const next = encrypt ? (a * index + b) % 26 : (inverse * (index - b + 26 * 26)) % 26
    return String.fromCharCode(base + ((next + 26) % 26))
  })
}

export default function AffineTool() {
  const [text, setText] = useState('Affine cipher demo 2026')
  const [a, setA] = useState('5')
  const [b, setB] = useState('8')
  const [direction, setDirection] = useState<'enc' | 'dec'>('enc')
  const toast = useToast()

  const { output, error, inverse, validA } = useMemo(() => {
    const av = Number(a)
    const bv = Number(b)
    if (!Number.isInteger(av) || !Number.isInteger(bv)) {
      return { output: '', error: 'a 与 b 需为整数', inverse: null as number | null, validA: [] as number[] }
    }
    const validA = Array.from({ length: 26 }, (_, i) => i).filter((i) => gcd(i, 26) === 1)
    const av26 = ((av % 26) + 26) % 26
    if (gcd(av26, 26) !== 1) {
      return {
        output: '',
        error: `a = ${av26} 与 26 不互质，无法解密。可用的 a：${validA.join(', ')}`,
        inverse: null,
        validA,
      }
    }
    const inv = modInverse(av26, 26) as number
    return {
      output: transform(text, av26, ((bv % 26) + 26) % 26, direction === 'enc', inv),
      error: '',
      inverse: inv,
      validA,
    }
  }, [text, a, b, direction])

  return (
    <ToolLayout title="仿射密码" description="E(x) = (a·x + b) mod 26，a 需与 26 互质；附 ROT13 与 Atbash 快捷预设">
      <Panel
        title="参数"
        action={
          <Segmented
            value={direction}
            onChange={setDirection}
            options={[
              { value: 'enc', label: '加密' },
              { value: 'dec', label: '解密' },
            ]}
          />
        }
      >
        <div className="row" style={{ gap: 14, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="a（与 26 互质）" inline>
            <Input value={a} onChange={setA} type="number" ariaLabel="参数 a" />
          </Field>
          <Field label="b（位移）" inline>
            <Input value={b} onChange={setB} type="number" ariaLabel="参数 b" />
          </Field>
          <Button variant="ghost" onClick={() => { setA('1'); setB('13') }}>
            ROT13（a=1, b=13）
          </Button>
          <Button variant="ghost" onClick={() => { setA('25'); setB('25') }}>
            Atbash（a=25, b=25）
          </Button>
        </div>
        <p className="faint" style={{ marginTop: 10 }}>
          可用 a：{validA.length ? validA.join(', ') : '—'}
          {inverse !== null && ` ｜ 当前 a 的模逆元：${inverse}`}
        </p>
      </Panel>

      <Panel
        title="文本"
        action={
          <Button
            variant="ghost"
            disabled={!output}
            onClick={async () => {
              if (await copyText(output)) toast('已复制', 'success')
              else toast('复制失败', 'error')
            }}
          >
            复制结果
          </Button>
        }
      >
        <TextBox value={text} onChange={setText} rows={5} mono placeholder="输入文本，非字母保持不变" />
        {error ? (
          <p className="faint" style={{ marginTop: 10 }}>{error}</p>
        ) : (
          <div className="mono" style={{ marginTop: 12, padding: '14px 16px', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', background: 'var(--surface-2)', fontSize: 14, lineHeight: 1.9, wordBreak: 'break-all' }}>
            {output || '—'}
          </div>
        )}
      </Panel>
    </ToolLayout>
  )
}
