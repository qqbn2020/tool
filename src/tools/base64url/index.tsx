import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'

const toUrlSafe = (base64: string) => base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')

function utf8ToBase64(text: string) {
  const bytes = new TextEncoder().encode(text)
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary)
}

function base64ToUtf8(base64: string) {
  const normalized = base64.replace(/-/g, '+').replace(/_/g, '/')
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4)
  const binary = atob(padded)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return new TextDecoder().decode(bytes)
}

const wrap = (text: string, size = 76) => {
  const lines: string[] = []
  for (let i = 0; i < text.length; i += size) lines.push(text.slice(i, i + size))
  return lines.join('\n')
}

export default function Base64VariantTool() {
  const [mode, setMode] = useState<'text' | 'base64'>('text')
  const [input, setInput] = useState('ToolHub 工具箱')
  const [mime, setMime] = useState('text/plain;charset=utf-8')

  const result = useMemo(() => {
    let base64 = ''
    let decoded = ''
    try {
      if (mode === 'text') {
        base64 = utf8ToBase64(input)
        decoded = input
      } else {
        base64 = normalize(input)
        decoded = base64ToUtf8(base64)
      }
    } catch {
      return { error: 'Base64 解析失败：请检查输入是否含非法字符' as string | null, standard: '', urlSafe: '', mime: '', dataUri: '', decoded: '', bytes: 0 }
    }
    const standard = base64
    const urlSafe = toUrlSafe(standard)
    return {
      error: null as string | null,
      standard,
      urlSafe,
      mime: wrap(standard),
      dataUri: `data:${mime || 'text/plain;charset=utf-8'};base64,${standard}`,
      decoded,
      bytes: standard.replace(/=+$/, '').length * 0.75,
    }
  }, [mode, input, mime])

  return (
    <ToolLayout
      title="Base64 变体转换"
      description="一份内容同时给出标准、URL 安全、去填充、MIME 换行与 Data URI 五种写法，附解码回显"
    >
      <Panel title="输入">
        <Segmented
          value={mode}
          onChange={setMode}
          options={[
            { value: 'text', label: '文本 → Base64' },
            { value: 'base64', label: 'Base64 → 文本' },
          ]}
        />
        <div style={{ marginTop: 10 }}>
          <Field label={mode === 'text' ? '原始文本' : 'Base64 字符串'}>
            <TextBox value={input} onChange={setInput} rows={5} />
          </Field>
        </div>
        {mode === 'text' && (
          <Field label="Data URI 的 MIME 类型">
            <Input value={mime} onChange={setMime} placeholder="text/plain;charset=utf-8" />
          </Field>
        )}
      </Panel>

      {result.error ? (
        <Panel title="错误">
          <div style={{ color: 'var(--danger)', fontSize: 14 }}>{result.error}</div>
        </Panel>
      ) : (
        <>
          <Panel title="标准 Base64（带填充）">
            <ResultBox value={result.standard} rows={3} />
          </Panel>
          <Panel title="URL 安全（+ → -、/ → _、无填充）">
            <ResultBox value={result.urlSafe} rows={3} />
          </Panel>
          <Panel title="MIME 换行（每 76 字符）">
            <ResultBox value={result.mime} rows={4} />
          </Panel>
          <Panel title="Data URI">
            <ResultBox value={result.dataUri} rows={3} />
          </Panel>
          <Panel title="解码回文本" action={<span className="chip">约 {result.bytes.toFixed(0)} 字节</span>}>
            <ResultBox value={result.decoded} rows={4} />
          </Panel>
        </>
      )}

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>URL 安全变体把 `+` 换成 `-`、`/` 换成 `_`，并去掉末尾的 `=`，这样可以直接放进 URL 与 JWT。</li>
          <li>JWT 的三段内容都是「URL 安全 + 无填充」的 Base64，看到末尾少 `=` 不必奇怪。</li>
          <li>MIME 格式每 76 字符换行，是邮件正文里约定俗成的写法；程序解析时换行符通常会被忽略。</li>
          <li>Base64 只是编码不是加密，任何人拿到都能解码，密码与密钥不能靠它保护。</li>
          <li>Data URI 内联图片会让 HTML 体积膨胀 33%，小图标才适合内联。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}

function normalize(value: string) {
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/').replace(/\s+/g, '')
  return normalized + '='.repeat((4 - (normalized.length % 4)) % 4)
}
