import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'

const randomBytes = (length: number): Uint8Array => {
  const bytes = new Uint8Array(length)
  crypto.getRandomValues(bytes)
  return bytes
}

const toBase32 = (value: bigint, length: number): string => {
  let rest = value
  let out = ''
  for (let index = 0; index < length; index++) {
    out = ALPHABET[Number(rest & 31n)] + out
    rest >>= 5n
  }
  return out
}

const generate = (time: number): string => {
  const random = randomBytes(10)
  let randomValue = 0n
  for (const byte of random) randomValue = (randomValue << 8n) | BigInt(byte)
  return toBase32((BigInt(time) << 80n) | randomValue, 26)
}

interface Parsed {
  ok: boolean
  time?: Date
  random?: string
  error?: string
}

const parse = (raw: string): Parsed => {
  const clean = raw.trim().toUpperCase()
  if (!clean) return { ok: false, error: '还没有输入内容' }
  if (clean.length !== 26) return { ok: false, error: '长度必须是 26 位' }
  const invalid = [...clean].find((char) => !ALPHABET.includes(char))
  if (invalid) return { ok: false, error: `含非法字符「${invalid}」（Crockford Base32 不用 I L O U）` }
  if (ALPHABET.indexOf(clean[0]) > 7) return { ok: false, error: '第一位大于 7，时间戳会溢出（不是合法 ULID）' }
  let timePart = 0n
  for (const char of clean.slice(0, 10)) timePart = (timePart << 5n) | BigInt(ALPHABET.indexOf(char))
  const millis = Number(timePart >> 2n)
  return { ok: true, time: new Date(millis), random: clean.slice(10) }
}

export default function UlidTool() {
  const [count, setCount] = useState('5')
  const [candidate, setCandidate] = useState('01ARZ3NDEKTSV4RRFFQ69G5FAV')
  const [list, setList] = useState<string[]>(() => Array.from({ length: 5 }, () => generate(Date.now())))
  const toast = useToast()

  const parsed = useMemo(() => parse(candidate), [candidate])

  const build = () => {
    const size = Math.max(1, Math.min(200, Number(count) || 1))
    const now = Date.now()
    setList(Array.from({ length: size }, (_, index) => generate(now + index)))
  }

  return (
    <ToolLayout title="ULID 生成与解析" description="前半段是时间、后半段是随机数：按字符串排序就等于按时间排序，天然适合做数据库主键">
      <Panel
        title="生成"
        action={
          <Button variant="ghost" onClick={() => copyText(list.join('\n')).then((ok) => toast(ok ? `已复制 ${list.length} 个` : '复制失败', ok ? 'success' : 'error'))}>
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
        <div className="mono" style={{ marginTop: 12, fontSize: 13, lineHeight: 2, wordBreak: 'break-all' }}>{list.join('\n')}</div>
      </Panel>

      <Panel title="解析">
        <Field label="粘贴一个 ULID" hint="26 位，忽略大小写">
          <TextBox value={candidate} onChange={setCandidate} rows={2} placeholder="01ARZ3NDEKTSV4RRFFQ69G5FAV" />
        </Field>
        <table className="data-table" style={{ marginTop: 12 }}>
          <tbody>
            <tr>
              <td style={{ width: 160 }}>是否合法</td>
              <td className="mono" style={{ color: parsed.ok ? 'var(--success)' : 'var(--danger)' }}>{parsed.ok ? '合法' : parsed.error}</td>
            </tr>
            {parsed.ok && parsed.time && (
              <>
                <tr>
                  <td>时间部分</td>
                  <td className="mono">{parsed.time.toLocaleString('zh-CN', { hour12: false })}</td>
                </tr>
                <tr>
                  <td>毫秒时间戳</td>
                  <td className="mono">{parsed.time.getTime()}</td>
                </tr>
                <tr>
                  <td>随机部分</td>
                  <td className="mono" style={{ wordBreak: 'break-all' }}>{parsed.random}（80 位随机，约 1.2×10²⁴ 种）</td>
                </tr>
              </>
            )}
          </tbody>
        </table>
      </Panel>

      <Panel title="和 UUID 的区别">
        <p className="faint" style={{ margin: 0, lineHeight: 1.8 }}>
          UUID v4 全随机，做主键时插入位置乱跳，B+ 树容易分裂；ULID 前 10 位是时间，新数据总在后面，写入更友好。
          代价是可被推断出创建时间——需要隐藏时间就改用随机主键。另外 ULID 用 Crockford Base32，人工念读时不会把 I/L 和 1、O 和 0 搞混。
        </p>
      </Panel>
    </ToolLayout>
  )
}
