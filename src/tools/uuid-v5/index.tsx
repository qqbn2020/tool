import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const NAMESPACES = {
  dns: '6ba7b810-9dad-11d1-80b4-00c04fd430c8',
  url: '6ba7b811-9dad-11d1-80b4-00c04fd430c8',
  oid: '6ba7b812-9dad-11d1-80b4-00c04fd430c8',
  x500: '6ba7b814-9dad-11d1-80b4-00c04fd430c8',
} as const

type Space = keyof typeof NAMESPACES | 'custom'

const parseUuid = (text: string): Uint8Array | null => {
  const hex = text.replace(/[^0-9a-fA-F]/g, '')
  if (hex.length !== 32) return null
  const bytes = new Uint8Array(16)
  for (let i = 0; i < 16; i += 1) bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16)
  return bytes
}

const formatUuid = (bytes: Uint8Array): string => {
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

const uuidV5 = async (namespace: Uint8Array, name: string): Promise<string> => {
  const payload = new Uint8Array(16 + new TextEncoder().encode(name).length)
  payload.set(namespace, 0)
  payload.set(new TextEncoder().encode(name), 16)
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-1', payload))
  const out = digest.slice(0, 16)
  out[6] = (out[6] & 0x0f) | 0x50
  out[8] = (out[8] & 0x3f) | 0x80
  return formatUuid(out)
}

export default function UuidV5Tool() {
  const [space, setSpace] = useState<Space>('dns')
  const [custom, setCustom] = useState('6ba7b810-9dad-11d1-80b4-00c04fd430c8')
  const [names, setNames] = useState('www.example.com\nexample.com\nuser:1001')
  const [state, setState] = useState<{ rows: Array<{ name: string; uuid: string }>; error: string }>({ rows: [], error: '' })
  const toast = useToast()

  const nsValue = space === 'custom' ? custom : NAMESPACES[space]

  const run = async () => {
    const ns = parseUuid(nsValue)
    if (!ns) {
      setState({ rows: [], error: '命名空间 UUID 必须是 32 位十六进制' })
      return
    }
    const list = names.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
    if (list.length === 0) {
      setState({ rows: [], error: '请输入至少一个名称' })
      return
    }
    const rows: Array<{ name: string; uuid: string }> = []
    for (const name of list.slice(0, 200)) rows.push({ name, uuid: await uuidV5(ns, name) })
    setState({ rows, error: '' })
  }

  const text = useMemo(() => state.rows.map((row) => `${row.uuid}  ${row.name}`).join('\n'), [state.rows])

  return (
    <ToolLayout title="UUID v5（命名空间）" description="不存映射表也能拿到稳定 ID：同一命名空间 + 同一名字，结果永远一致">
      <Panel
        title="命名空间"
        action={
          <Segmented
            value={space}
            onChange={(value) => setSpace(value as Space)}
            options={[
              { value: 'dns', label: 'DNS' },
              { value: 'url', label: 'URL' },
              { value: 'oid', label: 'OID' },
              { value: 'x500', label: 'X500' },
              { value: 'custom', label: '自定义' },
            ]}
          />
        }
      >
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="当前命名空间" inline>
            <Input value={nsValue} onChange={setCustom} ariaLabel="命名空间" />
          </Field>
          {space !== 'custom' && <span className="faint" style={{ fontSize: 12.5 }}>内置常量，可复制后改用自定义</span>}
        </div>
        <Field label="名称列表" hint="一行一个，最多取前 200 个">
          <TextBox value={names} onChange={setNames} rows={6} placeholder="www.example.com" />
        </Field>
        <div style={{ marginTop: 12 }}>
          <Button onClick={() => void run()}>生成 v5</Button>
        </div>
      </Panel>

      <Panel
        title="结果"
        action={
          <Button variant="ghost" disabled={!text} onClick={() => copyText(text).then((ok) => toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error'))}>
            复制
          </Button>
        }
      >
        {state.error ? (
          <p className="faint" style={{ margin: 0, color: 'var(--danger)' }}>{state.error}</p>
        ) : state.rows.length ? (
          <>
            <ResultBox value={text} rows={Math.min(12, state.rows.length + 2)} />
            <table className="data-table" style={{ marginTop: 12 }}>
              <thead>
                <tr>
                  <th style={{ width: 320 }}>UUID</th>
                  <th>名称</th>
                </tr>
              </thead>
              <tbody>
                {state.rows.map((row) => (
                  <tr key={row.uuid}>
                    <td className="mono" style={{ fontSize: 12.5 }}>{row.uuid}</td>
                    <td style={{ wordBreak: 'break-all' }}>{row.name}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        ) : (
          <p className="faint" style={{ margin: 0 }}>点「生成 v5」后显示</p>
        )}
      </Panel>

      <Panel title="说明">
        <p className="faint" style={{ margin: 0, lineHeight: 1.85 }}>
          v5 = SHA-1(命名空间字节 + 名称 UTF-8) 取前 16 字节，并把版本号置为 5、变体置为 RFC 4122。
          因为不可逆也不带时间，适合给「用户名 → 稳定 ID」「URL → 缓存键」这类场景；
          需要防碰撞强度更高的场景用 v3（MD5 已被弱化，故本工具只做 v5）。
        </p>
      </Panel>
    </ToolLayout>
  )
}
