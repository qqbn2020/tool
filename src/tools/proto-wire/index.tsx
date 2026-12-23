import { useMemo, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Select, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import { base64ToBytes, decodeProto, hexToBytes, renderTree, type WireField } from './wire'

const SAMPLE_HEX =
  '0a 07 6a 6f 68 6e 64 6f 65 10 2a 1a 0c 0a 04 73 6b 75 31 12 04 0a 02 61 62 25 00 00 c0 3f'

export default function ProtoWireTool() {
  const [input, setInput] = useState(SAMPLE_HEX)
  const [format, setFormat] = useState<'hex' | 'base64'>('hex')
  const [maxDepth, setMaxDepth] = useState('6')
  const [error, setError] = useState('')
  const [result, setResult] = useState<ReturnType<typeof decodeProto> | null>(null)
  const [treeText, setTreeText] = useState('')
  const fileRef = useRef<HTMLInputElement | null>(null)
  const toast = useToast()

  const preview = useMemo(() => {
    try {
      const bytes = format === 'hex' ? hexToBytes(input) : base64ToBytes(input)
      return bytes.length + ' 字节'
    } catch {
      return ''
    }
  }, [input, format])

  const run = () => {
    setError('')
    try {
      const bytes = format === 'hex' ? hexToBytes(input) : base64ToBytes(input)
      const depth = Number(maxDepth)
      const decoded = decodeProto(bytes, { maxDepth: Number.isFinite(depth) ? depth : 6, byteLimit: 65536 })
      setResult(decoded)
      setTreeText(renderTree(decoded.fields))
      toast('已解出 ' + decoded.fields.length + ' 个顶层字段', 'success')
    } catch (err) {
      setResult(null)
      setTreeText('')
      setError(err instanceof Error ? err.message : '解码失败')
    }
  }

  const copyTree = async () => {
    if (!treeText) return
    const ok = await copyText(treeText)
    toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error')
  }

  const pickFile = async (file: File | null | undefined) => {
    if (!file) return
    if (file.size > 2 * 1024 * 1024) {
      setError('文件超过 2MB，只适合粘贴小段二进制做排查')
      return
    }
    const buffer = new Uint8Array(await file.arrayBuffer())
    const hex = Array.from(buffer)
      .map((byte) => byte.toString(16).padStart(2, '0'))
      .join(' ')
    setFormat('hex')
    setInput(hex)
    setError('')
  }

  const renderFields = (fields: WireField[], depth = 0) => (
    <div style={{ marginLeft: depth ? 16 : 0 }}>
      {fields.map((field) => (
        <div key={field.field + '-' + field.offset} style={{ borderTop: depth === 0 ? '1px solid var(--line)' : 'none', padding: '6px 0' }}>
          <div className="row" style={{ flexWrap: 'wrap', gap: 8, alignItems: 'baseline' }}>
            <span className="mono">#{field.field}</span>
            <span className="chip">{field.wireLabel}</span>
            <span className="mono" style={{ wordBreak: 'break-all' }}>{field.value}</span>
          </div>
          {field.alt && <div className="faint" style={{ fontSize: 12, marginTop: 2 }}>{field.alt}</div>}
          {field.children && renderFields(field.children, depth + 1)}
        </div>
      ))}
    </div>
  )

  return (
    <ToolLayout title="Protobuf 二进制解码" description="没有 .proto 也能看：贴 hex 或 base64，按 wire format 拆字段，尝试识别嵌套消息与 UTF-8 字符串">
      <Panel title="字节输入">
        <input
          ref={fileRef}
          type="file"
          style={{ display: 'none' }}
          onChange={(event) => {
            void pickFile(event.target.files?.[0])
            event.target.value = ''
          }}
        />
        <div className="grid2">
          <Field label="输入格式">
            <Select
              value={format}
              onChange={(value) => setFormat(value as 'hex' | 'base64')}
              options={[
                { value: 'hex', label: 'Hex（可带空格 / 0x）' },
                { value: 'base64', label: 'Base64' },
              ]}
            />
          </Field>
          <Field label="嵌套解析深度" hint="1–20，越深越容易把随机字节误判成消息">
            <Input value={maxDepth} onChange={setMaxDepth} placeholder="6" ariaLabel="嵌套深度" />
          </Field>
        </div>
        <div style={{ marginTop: 12 }}>
          <TextBox value={input} onChange={setInput} rows={6} mono placeholder="0a 07 6a 6f 68 6e 64 6f 65" />
        </div>
        <div className="row" style={{ marginTop: 12, flexWrap: 'wrap' }}>
          <Button onClick={run}>解码</Button>
          <Button variant="ghost" onClick={() => fileRef.current?.click()}>
            选择二进制文件
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              setFormat('hex')
              setInput(SAMPLE_HEX)
              setResult(null)
              setTreeText('')
            }}
          >
            填入示例
          </Button>
          {preview && <span className="faint" style={{ fontSize: 12 }}>当前输入 {preview}</span>}
        </div>
        {error && <div style={{ marginTop: 10, fontSize: 13, color: 'var(--danger)' }}>{error}</div>}
      </Panel>

      {result && (
        <Panel
          title="解码结果"
          action={
            <Button variant="ghost" onClick={() => void copyTree()}>
              复制文本树
            </Button>
          }
        >
          <div className="row" style={{ flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
            <span className="chip">{result.fields.length} 个顶层字段</span>
            <span className="chip">{result.bytes} 字节</span>
            {result.truncated && <span className="chip chip-warn">已截断</span>}
          </div>
          {renderFields(result.fields)}
          {result.warnings.length > 0 && (
            <ul className="faint" style={{ margin: '12px 0 0', paddingLeft: 18, fontSize: 13, lineHeight: 1.8 }}>
              {result.warnings.map((warning) => (
                <li key={warning}>{warning}</li>
              ))}
            </ul>
          )}
          <div style={{ marginTop: 12 }}>
            <Field label="纯文本树">
              <ResultBox value={treeText} rows={10} />
            </Field>
          </div>
        </Panel>
      )}

      <Panel title="说明与边界">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>只按 protobuf wire format 拆：tag（字段号 + wire type）、varint、fixed32、fixed64、length-delimited。</li>
          <li>没有 .proto 就<b>无法知道</b>字段语义：同一个 varint 可能是 int32、int64、enum、bool 或 sint（zigzag），所以每个 varint 都同时给出「有符号」「sint」「bool」三种解释。</li>
          <li>length-delimited 先尝试按 UTF-8 解码，可打印比例高就当字符串；否则尝试递归解析成嵌套消息（必须完全消费且字段合法），都不行就按 hex 展示。</li>
          <li>递归识别是启发式的：短小的随机字节也可能被误判成嵌套消息，可把嵌套深度调到 1 只看顶层。</li>
          <li>不支持：packed repeated 的特殊展示（会显示成 bytes）、Any 类型展开、gRPC 帧头（5 字节前缀需自己去掉）。</li>
          <li>单次最多解析 65536 字节，超出会截断并提示；最大文件 2MB。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
