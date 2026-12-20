import { useEffect, useMemo, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const enc = new TextEncoder()

const toHex = (buffer: ArrayBuffer) =>
  [...new Uint8Array(buffer)].map(byte => byte.toString(16).padStart(2, '0')).join('')

function parseKey(source: string): Uint8Array {
  const text = source.trim()
  if (/^(?:[0-9a-fA-F]{2})+$/.test(text)) {
    const bytes: number[] = []
    for (let i = 0; i < text.length; i += 2) bytes.push(parseInt(text.slice(i, i + 2), 16))
    return new Uint8Array(bytes)
  }
  return enc.encode(text)
}

const asBuffer = (bytes: Uint8Array): ArrayBuffer => {
  const buffer = new ArrayBuffer(bytes.length)
  new Uint8Array(buffer).set(bytes)
  return buffer
}

export default function HkdfTool() {
  const toast = useToast()
  const [ikm, setIkm] = useState('主密钥或口令 material')
  const [salt, setSalt] = useState('')
  const [info, setInfo] = useState('encryption:v1')
  const [length, setLength] = useState('32')
  const [output, setOutput] = useState('')
  const [error, setError] = useState('')
  const stale = useRef(0)

  const len = useMemo(() => Math.max(8, Math.min(128, Number(length) || 32)), [length])

  useEffect(() => {
    const token = ++stale.current
    const timer = setTimeout(async () => {
      try {
        const key = await crypto.subtle.importKey('raw', asBuffer(parseKey(ikm)), 'HKDF', false, ['deriveBits'])
        const bits = await crypto.subtle.deriveBits(
          {
            name: 'HKDF',
            hash: 'SHA-256',
            salt: salt ? asBuffer(parseKey(salt)) : new ArrayBuffer(0),
            info: asBuffer(enc.encode(info)),
          },
          key,
          len * 8
        )
        if (token !== stale.current) return
        setOutput(toHex(bits))
        setError('')
      } catch (reason) {
        if (token !== stale.current) return
        setError(reason instanceof Error ? reason.message : String(reason))
        setOutput('')
      }
    }, 250)
    return () => clearTimeout(timer)
  }, [ikm, salt, info, len])

  const list = useMemo(() => {
    if (!output) return ''
    return output
      .match(/.{1,2}/g)
      ?.reduce<string[]>((lines, piece, index) => {
        const lineIndex = Math.floor(index / 16)
        lines[lineIndex] = (lines[lineIndex] ?? '') + piece
        return lines
      }, [])
      .join('\n')
  }, [output])

  const multi = useMemo(
    () =>
      [
        '同一主密钥 + 不同 info 的典型用法：',
        '  info = "encryption:v1"      → 数据加密的子密钥',
        '  info = "authentication:v1"  → HMAC / 会话令牌签名',
        '  info = "ratchet:v1"         → 会话轮换密钥',
        '把 info 改成上面的串重新派生，即得到互相独立的子密钥；泄露一把不影响其他用途。',
      ].join('\n'),
    []
  )

  return (
    <ToolLayout
      title="HKDF 密钥派生"
      description="主密钥加信息标签派生出用途专属子密钥，用一个根密钥分发出加密、认证等多把钥匙"
    >
      <Panel title="输入">
        <Field label="输入密钥材料 IKM" hint="UTF-8 文本，或成对的十六进制字节">
          <TextBox value={ikm} onChange={setIkm} rows={3} />
        </Field>
        <div className="grid2">
          <Field label="盐（可空）" hint="可空；能增强不同部署间的隔离">
            <Input value={salt} onChange={setSalt} placeholder="可留空" />
          </Field>
          <Field label="上下文 info" hint="区分用途的标签，不保密">
            <Input value={info} onChange={setInfo} placeholder="encryption:v1" />
          </Field>
        </div>
        <Field label="输出长度（字节）" hint="1–128，SHA-256 上限 8160 字节">
          <Input value={length} onChange={setLength} type="number" min={8} max={128} step={8} />
        </Field>
      </Panel>

      <Panel title="派生结果">
        {error ? (
          <div style={{ color: 'var(--danger)', fontSize: 13 }}>{error}</div>
        ) : (
          <>
            <ResultBox value={list || output} rows={6} />
            <div className="row" style={{ marginTop: 8 }}>
              <Button
                onClick={async () => {
                  const ok = await copyText(output)
                  toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error')
                }}
              >
                复制十六进制
              </Button>
            </div>
          </>
        )}
      </Panel>

      <Panel title="一次派生多用">
        <ResultBox value={multi} rows={5} />
        <div className="faint" style={{ fontSize: 12, marginTop: 6 }}>
          派生结果只与 IKM、盐、info、长度有关，改 info 就能拿到另一把互不相关的钥匙。
        </div>
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>HKDF = Extract（用盐把输入压成定长伪随机密钥）+ Expand（按 info 扩展出所需长度）。</li>
          <li>它不慢，也不该慢：用于把已有高熵密钥分发给多个用途，不是把弱口令变强。</li>
          <li>口令派生密钥请用 PBKDF2 / Argon2id；HKDF 的前提是输入本身已经是密钥或高熵随机值。</li>
          <li>info 要写清版本，例如 `aes-gcm:v1`，将来换算法时新旧密钥自然分离。</li>
          <li>结果确定性：同 IKM、盐、info、长度必然一致，可用来验证别人的实现是否正确。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
