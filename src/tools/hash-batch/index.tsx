import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, ResultBox, Segmented, Select, TextBox } from '../../shared/components/Controls'
import { md5 } from '../../shared/lib/crypto'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

type Algo = 'md5' | 'sha1' | 'sha256' | 'sha512'

const ALGOS: Array<{ value: Algo; label: string; webCrypto?: 'SHA-1' | 'SHA-256' | 'SHA-512' }> = [
  { value: 'md5', label: 'MD5' },
  { value: 'sha1', label: 'SHA-1', webCrypto: 'SHA-1' },
  { value: 'sha256', label: 'SHA-256', webCrypto: 'SHA-256' },
  { value: 'sha512', label: 'SHA-512', webCrypto: 'SHA-512' },
]

const toHex = (buffer: ArrayBuffer) =>
  [...new Uint8Array(buffer)].map(byte => byte.toString(16).padStart(2, '0')).join('')

const SAMPLE = `hello
world
123456`

export default function HashBatchTool() {
  const [text, setText] = useState(SAMPLE)
  const [algo, setAlgo] = useState<Algo>('sha256')
  const [upper, setUpper] = useState<'lower' | 'upper'>('lower')
  const [format, setFormat] = useState<'hash-first' | 'line-first' | 'csv'>('hash-first')
  const [result, setResult] = useState('')
  const [busy, setBusy] = useState(false)
  const toast = useToast()

  const lineCount = useMemo(() => text.split('\n').filter(line => line.length > 0).length, [text])

  const run = async () => {
    const lines = text.split('\n')
    setBusy(true)
    try {
      const caseFix = (value: string) => (upper === 'upper' ? value.toUpperCase() : value)
      const rows: Array<{ hash: string; line: string }> = []
      for (const line of lines) {
        if (!line) {
          rows.push({ hash: '', line: '' })
          continue
        }
        const setting = ALGOS.find(item => item.value === algo) ?? ALGOS[2]
        let hash = ''
        if (setting.value === 'md5') {
          hash = md5(line)
        } else {
          const data = new TextEncoder().encode(line)
          const buffer = await crypto.subtle.digest(setting.webCrypto ?? 'SHA-256', data.slice().buffer as ArrayBuffer)
          hash = toHex(buffer)
        }
        rows.push({ hash: caseFix(hash), line })
      }
      const body = rows
        .map(row => {
          if (!row.line) return ''
          if (format === 'hash-first') return `${row.hash}  ${row.line}`
          if (format === 'line-first') return `${row.line}\t${row.hash}`
          return `"${row.line.replace(/"/g, '""')}","${row.hash}"`
        })
        .join('\n')
      setResult(body)
      toast(`已计算 ${lineCount} 行`, 'success')
    } catch (error) {
      toast(error instanceof Error ? error.message : '计算失败', 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <ToolLayout description="把多行文本逐行算哈希，结果可与原文对照导出；MD5 为纯 JS 实现，SHA 系列走浏览器内置 WebCrypto。">
      <Panel title="输入">
        <TextBox value={text} onChange={setText} rows={8} />
        <div className="faint" style={{ marginTop: 8 }}>{lineCount} 个非空行，空行会原样保留为空位</div>
      </Panel>

      <Panel title="选项">
        <div className="grid2">
          <Field label="算法">
            <Select
              value={algo}
              onChange={value => setAlgo(value as Algo)}
              options={ALGOS.map(item => ({ value: item.value, label: item.label }))}
            />
          </Field>
          <Field label="十六进制大小写">
            <Segmented
              value={upper}
              onChange={value => setUpper(value as 'lower' | 'upper')}
              options={[
                { value: 'lower', label: '小写' },
                { value: 'upper', label: '大写' },
              ]}
            />
          </Field>
        </div>
        <Field label="输出格式">
          <Segmented
            value={format}
            onChange={value => setFormat(value as 'hash-first' | 'line-first' | 'csv')}
            options={[
              { value: 'hash-first', label: 'hash  原文' },
              { value: 'line-first', label: '原文 ⇥ hash' },
              { value: 'csv', label: 'CSV' },
            ]}
          />
        </Field>
      </Panel>

      <Panel
        title="结果"
        action={
          <div className="row" style={{ gap: 8 }}>
            <Button onClick={() => void run()} disabled={busy}>
              {busy ? '计算中…' : '开始计算'}
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                void copyText(result)
                toast('已复制', 'success')
              }}
            >
              复制
            </Button>
          </div>
        }
      >
        <ResultBox value={result} rows={10} placeholder="点「开始计算」生成结果" />
      </Panel>
    </ToolLayout>
  )
}
