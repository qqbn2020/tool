import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const BASE = 36
const T_MIN = 1
const T_MAX = 26
const SKEW = 38
const DAMP = 700
const INITIAL_BIAS = 72
const INITIAL_N = 128

const adapt = (delta: number, points: number, first: boolean): number => {
  let value = first ? Math.floor(delta / DAMP) : delta >> 1
  value += Math.floor(value / points)
  let k = 0
  while (value > ((BASE - T_MIN) * T_MAX) / 2) {
    value = Math.floor(value / (BASE - T_MIN))
    k += BASE
  }
  return k + Math.floor(((BASE - T_MIN + 1) * value) / (value + SKEW))
}

const digitToChar = (digit: number): string => String.fromCharCode(digit < 26 ? digit + 97 : digit + 22)
const charToDigit = (char: string): number => {
  const code = char.charCodeAt(0)
  if (code >= 97 && code <= 122) return code - 97
  if (code >= 65 && code <= 90) return code - 65
  if (code >= 48 && code <= 57) return code - 22
  return -1
}

const punycodeEncode = (input: string): string => {
  const chars = [...input]
  const codePoints = chars.map((char) => char.codePointAt(0) as number)
  let output = codePoints.filter((cp) => cp < 0x80).map((cp) => String.fromCharCode(cp)).join('')
  const basicLength = output.length
  let handled = basicLength
  if (basicLength > 0) output += '-'
  let n = INITIAL_N
  let delta = 0
  let bias = INITIAL_BIAS
  while (handled < codePoints.length) {
    let next = Infinity
    for (const cp of codePoints) if (cp >= n && cp < next) next = cp
    delta += (next - n) * (handled + 1)
    n = next
    for (const cp of codePoints) {
      if (cp < n) delta += 1
      if (cp !== n) continue
      let q = delta
      for (let k = BASE; ; k += BASE) {
        const t = k <= bias ? T_MIN : k >= bias + T_MAX ? T_MAX : k - bias
        if (q < t) break
        output += digitToChar(t + ((q - t) % (BASE - t)))
        q = Math.floor((q - t) / (BASE - t))
      }
      output += digitToChar(q)
      bias = adapt(delta, handled + 1, handled === basicLength)
      delta = 0
      handled += 1
    }
    delta += 1
    n += 1
  }
  return output
}

const punycodeDecode = (input: string): string => {
  const delimiter = input.lastIndexOf('-')
  let output: number[] = []
  let index = 0
  if (delimiter > 0) {
    for (let position = 0; position < delimiter; position++) output.push(input.charCodeAt(position))
    index = delimiter + 1
  }
  let n = INITIAL_N
  let i = 0
  let bias = INITIAL_BIAS
  while (index < input.length) {
    const oldI = i
    let weight = 1
    for (let k = BASE; ; k += BASE) {
      if (index >= input.length) throw new Error('编码串不完整')
      const digit = charToDigit(input[index])
      index += 1
      if (digit < 0) throw new Error('编码串含非法字符')
      i += digit * weight
      const t = k <= bias ? T_MIN : k >= bias + T_MAX ? T_MAX : k - bias
      if (digit < t) break
      weight *= BASE - t
    }
    const length = output.length + 1
    bias = adapt(i - oldI, length, oldI === 0)
    n += Math.floor(i / length)
    i %= length
    output.splice(i, 0, n)
    i += 1
  }
  return String.fromCodePoint(...output)
}

const mapLabel = (label: string, toAscii: boolean): string => {
  const lower = label.toLowerCase()
  if (toAscii) {
    if (/^[\x00-\x7F]+$/.test(lower)) return lower
    return `xn--${punycodeEncode(lower)}`
  }
  if (!lower.startsWith('xn--')) return lower
  return punycodeDecode(lower.slice(4))
}

export default function PunycodeTool() {
  const [mode, setMode] = useState<'encode' | 'decode'>('encode')
  const [raw, setRaw] = useState('中文.中国')
  const toast = useToast()

  const out = useMemo(() => {
    const clean = raw.trim().replace(/^https?:\/\//i, '').replace(/\/.*$/, '')
    if (!clean) return { error: '请输入域名', ascii: '', labels: [] as [string, string][], unicode: '' }
    try {
      const labels = clean.split('.').filter(Boolean)
      if (mode === 'encode') {
        const converted = labels.map((label) => mapLabel(label, true))
        const ascii = converted.join('.')
        return { error: '', ascii, labels: labels.map((label, index) => [label, converted[index]] as [string, string]), unicode: clean }
      }
      const converted = labels.map((label) => mapLabel(label, false))
      return { error: '', ascii: clean, labels: labels.map((label, index) => [label, converted[index]] as [string, string]), unicode: converted.join('.') }
    } catch (err) {
      return { error: err instanceof Error ? err.message : '转换失败', ascii: '', labels: [] as [string, string][], unicode: '' }
    }
  }, [raw, mode])

  const result = mode === 'encode' ? out.ascii : out.unicode

  return (
    <ToolLayout title="Punycode 域名转换" description="中文域名在 DNS 里其实是 xn-- 开头的 ASCII，这里做双向转换">
      <Panel
        title="输入"
        action={
          <Segmented
            value={mode}
            onChange={setMode}
            options={[
              { value: 'encode', label: '中文域名 → xn--' },
              { value: 'decode', label: 'xn-- → 中文' },
            ]}
          />
        }
      >
        <Field label="域名" hint="不需要写 http:// 与路径">
          <Input value={raw} onChange={setRaw} placeholder="中文.中国" ariaLabel="域名" />
        </Field>
        {out.error && <p className="faint" style={{ marginTop: 10 }}>{out.error}</p>}
      </Panel>

      {!out.error && (
        <>
          <Panel
            title="结果"
            action={
              <Button variant="ghost" onClick={() => copyText(result).then((ok) => toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error'))}>
                复制结果
              </Button>
            }
          >
            <ResultBox value={result} rows={2} />
            <table className="data-table" style={{ marginTop: 12 }}>
              <thead>
                <tr>
                  <th style={{ width: 200 }}>原标签</th>
                  <th>转换后</th>
                </tr>
              </thead>
              <tbody>
                {out.labels.map(([from, to], index) => (
                  <tr key={index}>
                    <td className="mono">{from}</td>
                    <td className="mono">{to}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>

          <Panel title="为什么会遇到它">
            <p className="faint" style={{ margin: 0, lineHeight: 1.8 }}>
              DNS 只认 ASCII，所以国际化域名要先按 RFC 3492 转成 <code className="mono">xn--</code> 形式。副作用是钓鱼：
              <code className="mono">xn--</code> 里能塞进外形相近的西里尔字母，浏览器地址栏显示成中文/拉丁混排时极易看错。
              判断依据只有一条——看 <code className="mono">xn--</code> 后那串的真实解码结果。
            </p>
          </Panel>
        </>
      )}
    </ToolLayout>
  )
}
