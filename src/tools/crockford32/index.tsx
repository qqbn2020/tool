import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Segmented, TextBox, ResultBox, Input } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'

const normalize = (text: string): string =>
  text
    .toUpperCase()
    .replace(/[^0-9A-Z]/g, '')
    .replace(/[IL]/g, '1')
    .replace(/O/g, '0')

const encodeBytes = (bytes: Uint8Array): string => {
  let out = ''
  let buffer = 0
  let bits = 0
  for (const byte of bytes) {
    buffer = (buffer << 8) | byte
    bits += 8
    while (bits >= 5) {
      out += ALPHABET[(buffer >> (bits - 5)) & 31]
      bits -= 5
    }
  }
  if (bits > 0) out += ALPHABET[(buffer << (5 - bits)) & 31]
  return out
}

const decodeToBytes = (text: string): Uint8Array => {
  const clean = normalize(text)
  const bytes: number[] = []
  let buffer = 0
  let bits = 0
  for (const char of clean) {
    const value = ALPHABET.indexOf(char)
    if (value < 0) continue
    buffer = (buffer << 5) | value
    bits += 5
    if (bits >= 8) {
      bytes.push((buffer >> (bits - 8)) & 0xff)
      bits -= 8
    }
  }
  return new Uint8Array(bytes)
}

// Crockford 校验位：整个编码值 mod 37，10 个数字 + 22 个字母 + * ~ $ = &
const CHECK = '0123456789ABCDEFGHJKMNPQRSTVWXYZ*~$=U'

const checkSymbol = (text: string): string => {
  let sum = 0n
  for (const char of normalize(text)) {
    const value = ALPHABET.indexOf(char)
    if (value < 0) continue
    sum = sum * 32n + BigInt(value)
  }
  return CHECK[Number(sum % 37n)]
}

const toHex = (bytes: Uint8Array): string =>
  [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join(' ')

export default function Crockford32Tool() {
  const [text, setText] = useState('Hello, ToolHub!')
  const [mode, setMode] = useState<'encode' | 'decode'>('encode')
  const [check, setCheck] = useState<'off' | 'on'>('on')
  const [encodedInput, setEncodedInput] = useState('91JPRV3F41VPYWKCCGEV9')
  const toast = useToast()

  const encodeOut = useMemo(() => {
    if (!text) return ''
    const bytes = new TextEncoder().encode(text)
    const body = encodeBytes(bytes)
    return check === 'on' ? body + checkSymbol(body) : body
  }, [text, check])

  const decodeOut = useMemo(() => {
    if (!encodedInput.trim()) return { text: '', hex: '', valid: false, check: '' }
    const clean = normalize(encodedInput)
    const useCheck = check === 'on' && clean.length > 1
    const body = useCheck ? clean.slice(0, -1) : clean
    const provided = useCheck ? clean.slice(-1).toUpperCase() : ''
    const bytes = decodeToBytes(body)
    let decoded = ''
    try {
      decoded = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
    } catch {
      decoded = `（不是合法 UTF-8 字节）${toHex(bytes)}`
    }
    const expected = useCheck ? checkSymbol(body) : ''
    return {
      text: decoded,
      hex: toHex(bytes),
      valid: useCheck ? expected === provided : true,
      check: expected,
    }
  }, [encodedInput, check])

  return (
    <ToolLayout title="Crockford Base32" description="ULID、部分票号与条码用它做编码：不含 I/L/O/U，手抄不会认错字符">
      <Panel
        title="方向"
        action={
          <div className="row" style={{ gap: 12 }}>
            <Segmented
              value={mode}
              onChange={(value) => setMode(value as 'encode' | 'decode')}
              options={[
                { value: 'encode', label: '编码' },
                { value: 'decode', label: '解码' },
              ]}
            />
            <Segmented
              value={check}
              onChange={(value) => setCheck(value as 'off' | 'on')}
              options={[
                { value: 'off', label: '不带校验位' },
                { value: 'on', label: '带校验位' },
              ]}
            />
          </div>
        }
      >
        {mode === 'encode' ? (
          <>
            <Field label="原文">
              <TextBox value={text} onChange={setText} rows={3} placeholder="任意文本" />
            </Field>
            <div className="row" style={{ marginTop: 12, gap: 10 }}>
              <Button variant="ghost" onClick={() => copyText(encodeOut).then((ok) => toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error'))} disabled={!encodeOut}>复制结果</Button>
            </div>
            <div style={{ marginTop: 12 }}>
              <ResultBox value={encodeOut} rows={3} />
            </div>
            <table className="data-table" style={{ marginTop: 12 }}>
              <tbody>
                <tr>
                  <td style={{ width: 150 }}>字节数 / 字符数</td>
                  <td className="mono">{new TextEncoder().encode(text).length} / {encodeOut.length}</td>
                </tr>
                <tr>
                  <td>校验位</td>
                  <td className="mono">{check === 'on' ? encodeOut.slice(-1) : '—'}</td>
                </tr>
              </tbody>
            </table>
          </>
        ) : (
          <>
            <Field label="Base32 文本" hint="大小写无所谓，I/L 视作 1，O 视作 0">
              <TextBox value={encodedInput} onChange={setEncodedInput} rows={3} mono placeholder="91JPRV3F41VPYWKCCGEV9" />
            </Field>
            <div style={{ marginTop: 12 }}>
              <ResultBox value={decodeOut.text} rows={4} />
            </div>
            <table className="data-table" style={{ marginTop: 12 }}>
              <tbody>
                <tr>
                  <td style={{ width: 150 }}>字节（hex）</td>
                  <td className="mono" style={{ wordBreak: 'break-all' }}>{decodeOut.hex || '—'}</td>
                </tr>
                <tr>
                  <td>校验位</td>
                  <td className="mono" style={{ color: decodeOut.valid ? 'var(--success)' : 'var(--danger)' }}>
                    {check === 'on' ? (decodeOut.valid ? `通过（应为 ${decodeOut.check}）` : `不匹配，应为 ${decodeOut.check}`) : '未启用'}
                  </td>
                </tr>
              </tbody>
            </table>
          </>
        )}
      </Panel>

      <Panel title="字符表与规则">
        <ResultBox
          rows={7}
          value={`字母表：${ALPHABET}（去掉 I、L、O、U）
容错：小写等同大写；I、L → 1；O → 0；中间的 - 直接忽略
校验位：字母表（37 字符）索引，对整体数值取 mod 37
  10 个数字 + 22 个字母 + * ~ $ = & 共 37 个
ULLID：26 字符 = 10 位时间戳 + 16 位随机（不含校验位）`}
        />
        <Field label="校验位速算（把输入整串当作数据）">
          <Input value={encodedInput} onChange={setEncodedInput} ariaLabel="校验输入" />
        </Field>
        <p className="faint" style={{ marginTop: 8 }}>
          校验位：<span className="mono">{checkSymbol(encodedInput) || '—'}</span>（10 个数字 + 22 个字母 + * ~ $ = & 共 37 个符号）
        </p>
      </Panel>
    </ToolLayout>
  )
}
