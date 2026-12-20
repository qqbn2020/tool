import { useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Segmented, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'

const toBase64 = (bytes: Uint8Array): string => {
  let binary = ''
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte)
  })
  return btoa(binary)
}

const fromBase64 = (value: string): Uint8Array<ArrayBuffer> => {
  const binary = atob(value.replace(/\s/g, ''))
  const bytes = new Uint8Array(new ArrayBuffer(binary.length))
  for (let index = 0; index < binary.length; index++) bytes[index] = binary.charCodeAt(index)
  return bytes
}

async function compress(text: string, algorithm: 'gzip' | 'deflate'): Promise<Uint8Array> {
  const stream = new Blob([new TextEncoder().encode(text)]).stream().pipeThrough(new CompressionStream(algorithm))
  return new Uint8Array(await new Response(stream).arrayBuffer())
}

async function decompress(bytes: Uint8Array<ArrayBuffer>, algorithm: 'gzip' | 'deflate'): Promise<string> {
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream(algorithm))
  return new Response(stream).text()
}

export default function GzipTool() {
  const [mode, setMode] = useState<'zip' | 'unzip'>('zip')
  const [algorithm, setAlgorithm] = useState<'gzip' | 'deflate'>('gzip')
  const [input, setInput] = useState('ToolHub 在线工具箱，把这段文字压缩成 gzip 再 Base64 编码。')
  const [output, setOutput] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const toast = useToast()

  const run = async () => {
    setBusy(true)
    setError('')
    try {
      if (mode === 'zip') {
        const bytes = await compress(input, algorithm)
        const encoded = toBase64(bytes)
        setOutput(encoded)
        const original = new TextEncoder().encode(input).length
        toast(`压缩完成：${original} → ${bytes.length} 字节`, 'success')
      } else {
        setOutput(await decompress(fromBase64(input), algorithm))
        toast('解压完成', 'success')
      }
    } catch (err) {
      setOutput('')
      setError(`处理失败：${(err as Error).message}（请确认输入是 ${algorithm} 的 Base64 数据）`)
    } finally {
      setBusy(false)
    }
  }

  return (
    <ToolLayout title="文本 gzip 压缩" description="浏览器原生 CompressionStream，全程本地，不上传">
      <Panel
        title="模式"
        action={
          <Segmented
            value={algorithm}
            onChange={setAlgorithm}
            options={[
              { value: 'gzip', label: 'gzip' },
              { value: 'deflate', label: 'deflate' },
            ]}
          />
        }
      >
        <Segmented
          value={mode}
          onChange={setMode}
          options={[
            { value: 'zip', label: '压缩 → Base64' },
            { value: 'unzip', label: 'Base64 → 解压' },
          ]}
        />
        <p className="faint" style={{ marginTop: 10 }}>
          {mode === 'zip'
            ? '输出为压缩后字节的 Base64，可直接存进 JSON 或 URL 参数。'
            : '粘贴压缩字节的 Base64，解压还原为文本。'}
        </p>
      </Panel>

      <Panel
        title={mode === 'zip' ? '原文' : 'Base64 密文'}
        action={
          <div className="row" style={{ gap: 8 }}>
            <Button disabled={busy} onClick={run}>
              {busy ? '处理中…' : mode === 'zip' ? '压缩' : '解压'}
            </Button>
            <Button
              variant="ghost"
              disabled={!output}
              onClick={async () => {
                if (await copyText(output)) toast('已复制', 'success')
                else toast('复制失败', 'error')
              }}
            >
              复制输出
            </Button>
          </div>
        }
      >
        <TextBox value={input} onChange={setInput} rows={6} mono placeholder={mode === 'zip' ? '输入要压缩的文本' : '粘贴 Base64'} />
        {error && <p className="faint" style={{ marginTop: 10 }}>{error}</p>}
        <TextBox value={output} onChange={setOutput} rows={6} mono placeholder="输出结果" />
      </Panel>
    </ToolLayout>
  )
}
