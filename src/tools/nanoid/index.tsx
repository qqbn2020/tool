import { useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const PRESETS: { name: string; alphabet: string; note: string }[] = [
  { name: 'URL 安全（默认）', alphabet: 'useandom-26T198340PX75pxJACKVERYMINDBUSHWOLF_GQZbfghjklqvwyzrict', note: '64 字符，NanoID 官方默认表' },
  { name: '小写 + 数字', alphabet: 'abcdefghijklmnopqrstuvwxyz0123456789', note: '36 字符，读起来不含歧义字符' },
  { name: '无歧义字母数字', alphabet: '23456789abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ', note: '57 字符，去掉 0O1lI' },
  { name: '纯数字', alphabet: '0123456789', note: '10 字符，适合验证码 / 订单尾号' },
]

const generate = (alphabet: string, length: number): string => {
  const bytes = new Uint32Array(length)
  crypto.getRandomValues(bytes)
  let out = ''
  for (let index = 0; index < length; index++) {
    out += alphabet[bytes[index] % alphabet.length]
  }
  return out
}

export default function NanoIdTool() {
  const [alphabet, setAlphabet] = useState(PRESETS[0].alphabet)
  const [length, setLength] = useState('21')
  const [count, setCount] = useState('5')
  const [list, setList] = useState<string[]>(() => Array.from({ length: 5 }, () => generate(PRESETS[0].alphabet, 21)))
  const toast = useToast()

  const build = () => {
    const unique = [...new Set(alphabet.replace(/\s/g, ''))]
    if (unique.length < 2) {
      toast('字符表至少需要 2 个不同字符', 'error')
      return
    }
    const size = Math.max(1, Math.min(100, Number(length) || 21))
    const total = Math.max(1, Math.min(200, Number(count) || 1))
    setList(Array.from({ length: total }, () => generate(unique.join(''), size)))
  }

  const unique = [...new Set(alphabet.replace(/\s/g, ''))]
  const bits = unique.length > 1 ? (Math.max(1, Number(length) || 21) * Math.log2(unique.length)).toFixed(1) : '0'

  return (
    <ToolLayout title="NanoID 生成" description="比 UUID 短得多、依然随机：21 位默认长度约有 126 bit 熵，做短链和短主键刚好">
      <Panel
        title="参数"
        action={
          <Button variant="ghost" onClick={() => copyText(list.join('\n')).then((ok) => toast(ok ? `已复制 ${list.length} 个` : '复制失败', ok ? 'success' : 'error'))}>
            复制全部
          </Button>
        }
      >
        <Field label="字符表" hint="空格会被忽略，重复字符自动去重">
          <Input value={alphabet} onChange={setAlphabet} placeholder="abcdefghijklmnopqrstuvwxyz0123456789" ariaLabel="字符表" />
        </Field>
        <div className="row" style={{ marginTop: 10, gap: 8, flexWrap: 'wrap' }}>
          {PRESETS.map((preset) => (
            <Button key={preset.name} variant="ghost" onClick={() => setAlphabet(preset.alphabet)}>
              {preset.name}
            </Button>
          ))}
        </div>
        <div className="row" style={{ marginTop: 12, gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="长度" inline hint="1–100">
            <Input value={length} onChange={setLength} type="number" min={1} max={100} ariaLabel="长度" />
          </Field>
          <Field label="数量" inline hint="1–200">
            <Input value={count} onChange={setCount} type="number" min={1} max={200} ariaLabel="数量" />
          </Field>
          <Button onClick={build}>生成</Button>
        </div>
      </Panel>

      <Panel title="结果">
        <div className="mono" style={{ fontSize: 13, lineHeight: 2, wordBreak: 'break-all' }}>{list.join('\n')}</div>
        <p className="mono faint" style={{ marginTop: 10 }}>
          字符表 {unique.length} 个字符 × 长度 {length} ≈ {bits} bit 熵
        </p>
        <p className="faint" style={{ marginTop: 8, lineHeight: 1.8 }}>
          默认 64 个字符、21 位长度，全空间约 4×10³³，按每秒生成 10 亿个算也要两千亿年才有一半概率撞上。
          长度降到 8 位就只有 48 bit，适合做展示用短码，不建议当安全令牌。
        </p>
      </Panel>
    </ToolLayout>
  )
}
