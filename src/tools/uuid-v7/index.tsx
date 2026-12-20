import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const hex = (value: number, length = 2): string => value.toString(16).padStart(length, '0')

const generate = (time: number): string => {
  const bytes = new Uint8Array(16)
  crypto.getRandomValues(bytes)
  const ms = BigInt(time)
  for (let index = 0; index < 6; index++) {
    bytes[index] = Number((ms >> BigInt(8 * (5 - index))) & 0xffn)
  }
  bytes[6] = 0x70 | (bytes[6] & 0x0f)
  bytes[8] = 0x80 | (bytes[8] & 0x3f)
  const text = [...bytes].map((byte) => hex(byte)).join('')
  return `${text.slice(0, 8)}-${text.slice(8, 12)}-${text.slice(12, 16)}-${text.slice(16, 20)}-${text.slice(20)}`
}

const parse = (raw: string) => {
  const text = raw.trim().toLowerCase()
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(text)) {
    return { ok: false as const, error: '格式不对：需要 8-4-4-4-12 的十六进制 UUID' }
  }
  const flat = text.replace(/-/g, '')
  const version = Number(flat[12])
  const variantByte = Number.parseInt(flat.slice(16, 18), 16)
  const variant = variantByte & 0xc0
  const variantName = variant === 0x80 ? 'RFC 4122（10xx）' : variant === 0xc0 ? 'Microsoft 保留' : variant === 0x00 ? 'NCS 保留' : '未来定义'
  if (version !== 7) return { ok: false as const, error: `这是 v${version}，只有 v7 的前 48 位是时间戳，无法还原生成时间` }
  const millis = Number.parseInt(flat.slice(0, 12), 16)
  return { ok: true as const, millis, date: new Date(millis), version, variantName, random: flat.slice(13, 16) + flat.slice(18) }
}

export default function UuidV7Tool() {
  const [count, setCount] = useState('5')
  const [candidate, setCandidate] = useState('')
  const [list, setList] = useState<string[]>(() => Array.from({ length: 5 }, (_, index) => generate(Date.now() + index)))
  const toast = useToast()

  const parsed = useMemo(() => (candidate.trim() ? parse(candidate) : null), [candidate])

  const build = () => {
    const size = Math.max(1, Math.min(200, Number(count) || 1))
    const now = Date.now()
    setList(Array.from({ length: size }, (_, index) => generate(now + index)))
  }

  return (
    <ToolLayout title="UUID v7 生成与解析" description="前 48 位是毫秒时间戳，按字符串排序就等于按时间排序；比 UUID v4 更适合当主键">
      <Panel
        title="生成"
        action={
          <Button
            variant="ghost"
            onClick={() => copyText(list.join('\n')).then((ok) => toast(ok ? `已复制 ${list.length} 个` : '复制失败', ok ? 'success' : 'error'))}
          >
            复制全部
          </Button>
        }
      >
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="数量" inline hint="最多 200">
            <Input value={count} onChange={setCount} type="number" min={1} max={200} ariaLabel="生成数量" />
          </Field>
          <Button onClick={build}>重新生成</Button>
        </div>
        <div className="mono" style={{ marginTop: 12, fontSize: 13, lineHeight: 2, wordBreak: 'break-all', whiteSpace: 'pre-wrap' }}>{list.join('\n')}</div>
      </Panel>

      <Panel title="解析">
        <Field label="粘贴一个 UUID" hint="支持 v1–v8，但只有 v7 能还原时间">
          <TextBox value={candidate} onChange={setCandidate} rows={2} placeholder="0193c2a1-7d3e-7c1a-8f52-2b1c0a9d4e77" />
        </Field>
        <table className="data-table" style={{ marginTop: 12 }}>
          <tbody>
            <tr>
              <td style={{ width: 160 }}>结果</td>
              <td className="mono">
                {!parsed ? (
                  <span className="faint">（尚未输入）</span>
                ) : parsed.ok ? (
                  <span style={{ color: 'var(--success)' }}>v7，时间可还原</span>
                ) : (
                  <span style={{ color: 'var(--danger)' }}>{parsed.error}</span>
                )}
              </td>
            </tr>
            {parsed?.ok && (
              <>
                <tr>
                  <td>生成时间</td>
                  <td className="mono">{parsed.date.toLocaleString('zh-CN', { hour12: false })}</td>
                </tr>
                <tr>
                  <td>毫秒时间戳</td>
                  <td className="mono">{parsed.millis}</td>
                </tr>
                <tr>
                  <td>变体</td>
                  <td className="mono">{parsed.variantName}</td>
                </tr>
                <tr>
                  <td>随机部分</td>
                  <td className="mono faint" style={{ wordBreak: 'break-all' }}>{parsed.random}（约 74 位有效随机）</td>
                </tr>
              </>
            )}
          </tbody>
        </table>
      </Panel>

      <Panel title="v7 / v4 / ULID 怎么选">
        <p className="faint" style={{ margin: 0, lineHeight: 1.8 }}>
          v4 全随机，写入时索引乱跳；v7 前 48 位是时间、后 74 位随机，插入基本落在索引尾部，随时间自然有序。
          ULID 同样是时间前缀，但用 26 位 Base32（更短、可读性差一点，且大小写不敏感）。数据库主键优先 v7 或 ULID，
          需要隐藏创建时间就返回前端再换一层短码。
        </p>
      </Panel>
    </ToolLayout>
  )
}
