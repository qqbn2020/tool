import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const toHex = (bytes: Uint8Array) => [...bytes].map(byte => byte.toString(16).padStart(2, '0')).join('')

const USES: Record<number, string> = {
  128: 'AES-128 密钥',
  192: 'AES-192 密钥',
  256: 'AES-256 密钥 / HMAC 密钥',
  512: 'HMAC-SHA512 密钥',
}

export default function RandomHexKeyTool() {
  const [bits, setBits] = useState('256')
  const [count, setCount] = useState('4')
  const [upper, setUpper] = useState<'off' | 'on'>('off')
  const [keys, setKeys] = useState<string[]>([])
  const toast = useToast()

  const byteLength = Math.max(8, Math.min(128, Number(bits) / 8 || 32))
  const total = Math.max(1, Math.min(50, Number(count) || 1))

  const generate = () => {
    const list: string[] = []
    for (let i = 0; i < total; i++) {
      const bytes = new Uint8Array(byteLength)
      crypto.getRandomValues(bytes)
      const hex = toHex(bytes)
      list.push(upper === 'on' ? hex.toUpperCase() : hex)
    }
    setKeys(list)
    toast(`已生成 ${list.length} 条`, 'success')
  }

  const text = useMemo(() => keys.map((key, index) => `${index + 1}. ${key}`).join('\n'), [keys])

  return (
    <ToolLayout
      title="随机密钥生成"
      description="用 crypto.getRandomValues 生成指定长度的十六进制密钥，适合做 AES 密钥、HMAC secret、IV 与盐。同一个页面刷新不会重复，也不经过网络。"
    >
      <Panel title="参数">
        <div className="grid2">
          <Field label="长度">
            <Segmented
              value={bits}
              onChange={setBits}
              options={[
                { value: '128', label: '128 位' },
                { value: '192', label: '192 位' },
                { value: '256', label: '256 位' },
                { value: '512', label: '512 位' },
              ]}
            />
          </Field>
          <Field label="条数">
            <Input value={count} onChange={setCount} type="number" min={1} max={50} ariaLabel="条数" />
          </Field>
          <Field label="大小写">
            <Segmented
              value={upper}
              onChange={value => setUpper(value as 'off' | 'on')}
              options={[
                { value: 'off', label: '小写' },
                { value: 'on', label: '大写' },
              ]}
            />
          </Field>
          <Field label="长度说明">
            <div className="faint" style={{ paddingTop: 8 }}>
              {byteLength} 字节 / {byteLength * 8} 位 · {USES[byteLength * 8] ?? '自定义长度'}
            </div>
          </Field>
        </div>
        <div style={{ marginTop: 12 }}>
          <Button onClick={generate}>生成</Button>
        </div>
      </Panel>

      <Panel
        title={`结果（${keys.length}）`}
        action={
          <Button
            variant="ghost"
            disabled={keys.length === 0}
            onClick={() => {
              void copyText(text)
              toast('已复制', 'success')
            }}
          >
            复制全部
          </Button>
        }
      >
        <ResultBox value={text} placeholder="点击生成后显示密钥" rows={10} />
      </Panel>

      <Panel title="用法对照">
        <table className="data-table">
          <thead>
            <tr>
              <th>用途</th>
              <th>长度</th>
              <th>说明</th>
            </tr>
          </thead>
          <tbody>
            <tr><td>AES-256-GCM 密钥</td><td className="mono">32 字节</td><td>每套数据独立密钥，别复用</td></tr>
            <tr><td>GCM IV / nonce</td><td className="mono">12 字节</td><td>同密钥下必须唯一，随机生成即可</td></tr>
            <tr><td>密码盐</td><td className="mono">16 字节</td><td>与 PBKDF2 / bcrypt 配合，每用户一份</td></tr>
            <tr><td>HMAC secret</td><td className="mono">32 字节以上</td><td>签 JWT 或 webhook，泄露需立即轮换</td></tr>
          </tbody>
        </table>
        <div className="faint" style={{ marginTop: 10 }}>
          这里的长度是 8 的倍数；IV 这类需要 12 字节的场景请用 96 位（需自行改长度）或截取前 24 个十六进制字符。
        </div>
      </Panel>
    </ToolLayout>
  )
}
