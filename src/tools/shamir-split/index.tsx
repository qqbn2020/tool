import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const EXP = new Uint8Array(512)
const LOG = new Uint8Array(256)

;(() => {
  // 以 0x03 为生成元（0x02 在本约简多项式下阶只有 51），
  // 乘 3 等价于 (x << 1) ^ 0x1b，保证遍历全部 255 个非零元
  let x = 1
  for (let i = 0; i < 255; i++) {
    EXP[i] = x
    LOG[x] = i
    let doubled = x << 1
    if (doubled & 0x100) doubled ^= 0x11b
    x = doubled ^ x
  }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255]
})()

const mul = (a: number, b: number) => (a === 0 || b === 0 ? 0 : EXP[LOG[a] + LOG[b]])
const div = (a: number, b: number) => (a === 0 ? 0 : EXP[(LOG[a] + 255 - LOG[b]) % 255])

const toHex = (bytes: Uint8Array) => [...bytes].map(byte => byte.toString(16).padStart(2, '0')).join('')

const fromHex = (text: string) => {
  const clean = text.replace(/[^0-9a-fA-F]/g, '')
  const bytes = new Uint8Array(Math.floor(clean.length / 2))
  for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16)
  return bytes
}

function split(secret: Uint8Array, threshold: number, shares: number) {
  const result: Uint8Array[] = Array.from({ length: shares }, () => new Uint8Array(secret.length))
  for (let index = 0; index < secret.length; index++) {
    const coeffs = new Uint8Array(threshold)
    coeffs[0] = secret[index]
    const random = crypto.getRandomValues(new Uint8Array(threshold - 1))
    for (let c = 1; c < threshold; c++) coeffs[c] = random[c - 1]
    for (let x = 1; x <= shares; x++) {
      let value = 0
      for (let c = threshold - 1; c >= 0; c--) value = mul(value, x) ^ coeffs[c]
      result[x - 1][index] = value
    }
  }
  return result
}

function combine(parts: Array<{ x: number; y: Uint8Array }>) {
  const length = parts[0].y.length
  const out = new Uint8Array(length)
  for (let index = 0; index < length; index++) {
    let secret = 0
    for (let i = 0; i < parts.length; i++) {
      let basis = 1
      for (let j = 0; j < parts.length; j++) {
        if (i === j) continue
        basis = mul(basis, div(parts[j].x, parts[i].x ^ parts[j].x))
      }
      secret ^= mul(parts[i].y[index], basis)
    }
    out[index] = secret
  }
  return out
}

export default function ShamirSplitTool() {
  const toast = useToast()
  const [mode, setMode] = useState<'split' | 'combine'>('split')
  const [secret, setSecret] = useState('my-strong-passphrase-2026')
  const [threshold, setThreshold] = useState('3')
  const [count, setCount] = useState('5')
  const [sharesText, setSharesText] = useState('1-a1b2c3\n2-d4e5f6\n3-071829')
  const [output, setOutput] = useState('')
  const [error, setError] = useState('')

  const runSplit = () => {
    try {
      const k = Math.max(2, Math.min(255, Number(threshold) || 3))
      const n = Math.max(k, Math.min(255, Number(count) || 5))
      if (!secret) throw new Error('请先输入要拆分的秘密')
      const bytes = new TextEncoder().encode(secret)
      const parts = split(bytes, k, n)
      setOutput(
        [
          `# Shamir ${k}-of-${n}，每行「序号-十六进制」，任意 ${k} 行即可还原`,
          ...parts.map((part, index) => `${index + 1}-${toHex(part)}`),
        ].join('\n')
      )
      setError('')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason))
      setOutput('')
    }
  }

  const runCombine = () => {
    try {
      const parts = sharesText
        .split('\n')
        .map(line => line.trim())
        .filter(Boolean)
        .map(line => {
          const match = line.match(/^(\d+)\s*[-:\s]\s*([0-9a-fA-F\s]+)$/)
          if (!match) throw new Error(`无法识别的分片：${line}`)
          return { x: Number(match[1]), y: fromHex(match[2]) }
        })
      if (parts.length < 2) throw new Error('至少需要两份分片才能还原')
      const length = parts[0].y.length
      if (parts.some(part => part.y.length !== length)) throw new Error('分片长度不一致，可能来自不同秘密')
      const bytes = combine(parts)
      let text = ''
      try {
        text = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
      } catch {
        text = ''
      }
      setOutput(
        text
          ? `还原结果（UTF-8 文本）：\n${text}\n\n十六进制：\n${toHex(bytes)}`
          : `还原结果（不是合法 UTF-8，以十六进制显示）：\n${toHex(bytes)}`
      )
      setError('')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason))
      setOutput('')
    }
  }

  const hint = useMemo(
    () => `每份分片约 ${Math.ceil(new TextEncoder().encode(secret).length * 2 + 3)} 个字符，与秘密等长（十六进制表示翻倍）`,
    [secret]
  )

  return (
    <ToolLayout
      title="Shamir 秘密分享"
      description="把口令拆成 n 份交给不同人保管，凑齐 k 份才能还原，少一份都解不出任何信息"
    >
      <Panel title="模式">
        <Segmented
          value={mode}
          onChange={setMode}
          options={[
            { value: 'split', label: '拆分秘密' },
            { value: 'combine', label: '还原秘密' },
          ]}
        />
      </Panel>

      {mode === 'split' ? (
        <Panel title="拆分">
          <Field label="秘密内容" hint="口令、助记词、私钥都可以">
            <TextBox value={secret} onChange={setSecret} rows={3} />
          </Field>
          <div className="grid2">
            <Field label="门限 k" hint="至少需要几份才能还原">
              <Input value={threshold} onChange={setThreshold} type="number" min={2} max={255} />
            </Field>
            <Field label="分片数 n" hint="一共生成几份">
              <Input value={count} onChange={setCount} type="number" min={2} max={255} />
            </Field>
          </div>
          <div className="faint" style={{ fontSize: 12 }}>{hint}</div>
          <div className="row" style={{ marginTop: 8 }}>
            <Button onClick={runSplit}>生成分片</Button>
          </div>
        </Panel>
      ) : (
        <Panel title="还原">
          <Field label="分片" hint="每行一份，格式「序号-十六进制」，序号从 1 开始">
            <TextBox value={sharesText} onChange={setSharesText} rows={6} />
          </Field>
          <div className="row" style={{ marginTop: 8 }}>
            <Button onClick={runCombine}>还原秘密</Button>
          </div>
        </Panel>
      )}

      {error && (
        <Panel title="出错">
          <div style={{ color: 'var(--danger)', fontSize: 13 }}>{error}</div>
        </Panel>
      )}

      {output && (
        <Panel
          title="结果"
          action={
            <Button
              variant="ghost"
              onClick={async () => {
                const ok = await copyText(output)
                toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error')
              }}
            >
              复制
            </Button>
          }
        >
          <ResultBox value={output} rows={12} />
        </Panel>
      )}

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>原理：把每个字节当作常数项构造 k−1 次多项式，分片是多项式在不同 x 上的取值，少于 k 个点无法唯一确定曲线。</li>
          <li>运算在 GF(256) 上进行（模多项式 0x11b），与 AES 用的是同一个有限域，因此分片与秘密等长，没有膨胀。</li>
          <li>k − 1 份分片在信息论意义上不泄露任何关于秘密的信息，这正是它比「把口令切成两半」强的地方。</li>
          <li>分片要分开存放（不同人、不同设备、不同物理位置），存在一起就失去了意义。</li>
          <li>随机数来自 crypto.getRandomValues；本页面不联网，但正式使用请自行审计代码或改用经过审计的实现。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
