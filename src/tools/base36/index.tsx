import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const ALPHABET = '0123456789abcdefghijklmnopqrstuvwxyz'

const encode = (n: number) => {
  if (n === 0) return '0'
  let x = n
  let out = ''
  while (x > 0) {
    out = ALPHABET[x % 36] + out
    x = Math.floor(x / 36)
  }
  return out
}

const decode = (s: string) => {
  let acc = 0
  const lower = s.toLowerCase()
  for (const ch of lower) {
    const idx = ALPHABET.indexOf(ch)
    if (idx < 0) return NaN
    acc = acc * 36 + idx
  }
  return acc
}

export default function Base36Tool() {
  const [mode, setMode] = useState<'encode' | 'decode'>('encode')
  const [number, setNumber] = useState('123456789')
  const [code, setCode] = useState('21i3v9')
  const toast = useToast()

  const result = useMemo(() => {
    if (mode === 'encode') {
      const n = Math.floor(Number(number))
      if (!Number.isFinite(n) || n < 0) return { ok: false as const, error: '请输入非负整数（建议小于 2^53）' }
      const text = encode(n)
      return { ok: true as const, out: text, digits: text.length, back: decode(text) }
    }
    const v = decode(code.trim())
    if (Number.isNaN(v)) return { ok: false as const, error: '只能包含 0-9 与 a-z' }
    return { ok: true as const, out: String(v), digits: code.trim().length, back: v }
  }, [mode, number, code])

  const table = useMemo(() => {
    const samples = [1, 10, 35, 36, 100, 1296, 13331, 1000000, 68719476735]
    return samples.map(n => ({ dec: n, b36: encode(n), b10: String(n), hex: n.toString(16).toUpperCase() }))
  }, [])

  const text = useMemo(() => {
    if (!result.ok) return result.error
    const lines: string[] = []
    if (mode === 'encode') {
      lines.push(`${number} → Base36: ${result.out}`)
      lines.push(`长度 ${result.digits} 位`)
      lines.push(`校验反解：${result.back}`)
    } else {
      lines.push(`Base36 ${code.trim()} → ${result.out}`)
      lines.push(`长度 ${result.digits} 位`)
    }
    lines.push('')
    lines.push('十进制 / Base36 / 十六进制 对照：')
    for (const r of table) lines.push(`  ${r.dec}\t${r.b36}\t0x${r.hex}`)
    return lines.join('\n')
  }, [result, number, code, mode, table])

  return (
    <ToolLayout
      title="Base36 编解码"
      description="非负整数与 0-9a-z 的 36 进制字符串互转，短链、邀请码、订单号常用。"
    >
      <Panel title="模式">
        <Segmented
          value={mode}
          onChange={value => setMode(value as 'encode' | 'decode')}
          options={[
            { value: 'encode', label: '数字 → Base36' },
            { value: 'decode', label: 'Base36 → 数字' },
          ]}
        />
      </Panel>

      <Panel title="输入">
        {mode === 'encode' ? (
          <Field label="非负整数" hint="安全整数上限 9007199254740991">
            <Input value={number} onChange={setNumber} type="number" min={0} step={1} ariaLabel="数字" />
          </Field>
        ) : (
          <Field label="Base36 字符串" hint="大小写均可">
            <Input value={code} onChange={setCode} ariaLabel="Base36" />
          </Field>
        )}
        {!result.ok && <div style={{ marginTop: 8, color: 'var(--danger)' }}>{result.error}</div>}
      </Panel>

      {result.ok && (
        <Panel title="结果">
          <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
            <span className="chip chip-ok mono">{result.out}</span>
            <span className="chip mono">{result.digits} 位</span>
          </div>
        </Panel>
      )}

      <Panel title="对照表">
        <table className="data-table">
          <thead><tr><th>十进制</th><th>Base36</th><th>十六进制</th></tr></thead>
          <tbody>
            {table.map(r => (
              <tr key={r.dec}>
                <td className="mono">{r.dec}</td>
                <td className="mono">{r.b36}</td>
                <td className="mono">0x{r.hex}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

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
        <ResultBox value={text} rows={13} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>Base36 用 0-9 与 a-z 共 36 个字符，比十进制短约 40%，比十六进制短约 20%。</li>
          <li>实现为纯整数幂运算，超过 2^53 会丢精度，超大数请改用 BigInt 或高精度写法。</li>
          <li>短链一般用 Base62（含大小写）或 Base58（去掉易混字符），Base36 的优势是不区分大小写、适合口头传达。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
