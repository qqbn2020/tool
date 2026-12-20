import { useEffect, useMemo, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Select, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const ALGOS = [
  { value: 'SHA-256', label: 'SHA-256' },
  { value: 'SHA-384', label: 'SHA-384（SRI 最常用）' },
  { value: 'SHA-512', label: 'SHA-512' },
]

const toBase64 = (buffer: ArrayBuffer) => {
  let binary = ''
  for (const byte of new Uint8Array(buffer)) binary += String.fromCharCode(byte)
  return btoa(binary)
}

export default function SriHashTool() {
  const toast = useToast()
  const [algo, setAlgo] = useState('SHA-384')
  const [text, setText] = useState('')
  const [url, setUrl] = useState('https://cdn.example.com/lib.js')
  const [fileName, setFileName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [hashText, setHashText] = useState('')
  const [hashFile, setHashFile] = useState('')
  const stale = useRef(0)

  useEffect(() => {
    if (!text) {
      setHashText('')
      return
    }
    const token = ++stale.current
    void (async () => {
      const buffer = await crypto.subtle.digest(algo, new TextEncoder().encode(text))
      if (token !== stale.current) return
      setHashText(toBase64(buffer))
    })()
  }, [text, algo])

  const pickFile = async (file: File | undefined) => {
    if (!file) return
    setBusy(true)
    setError('')
    try {
      const buffer = await file.arrayBuffer()
      const digest = await crypto.subtle.digest(algo, buffer)
      setHashFile(toBase64(digest))
      setFileName(file.name)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason))
    } finally {
      setBusy(false)
    }
  }

  const label = algo === 'SHA-256' ? 'sha256' : algo === 'SHA-384' ? 'sha384' : 'sha512'
  const integrity = hashText ? `${label}-${hashText}` : ''

  const tag = useMemo(() => {
    if (!integrity) return ''
    const isScript = /\.m?js(\?|$)/.test(url)
    return isScript
      ? `<script src="${url}" integrity="${integrity}" crossorigin="anonymous"></script>`
      : `<link rel="stylesheet" href="${url}" integrity="${integrity}" crossorigin="anonymous">`
  }, [integrity, url])

  const fileIntegrity = hashFile ? `${label}-${hashFile}` : ''

  return (
    <ToolLayout
      title="SRI 完整性哈希"
      description="给 CDN 资源算 integrity 属性，浏览器会拒绝被篡改的脚本与样式"
    >
      <Panel title="参数">
        <Field label="哈希算法" hint="SRI 规范推荐 sha384">
          <Select value={algo} onChange={setAlgo} options={ALGOS} grow />
        </Field>
      </Panel>

      <Panel title="从文件计算" action={busy ? <span className="chip">计算中…</span> : undefined}>
        <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
          <label
            className="chip"
            style={{ cursor: 'pointer', padding: '7px 14px', background: 'var(--accent)', color: '#fff', border: 'none' }}
          >
            选择脚本或样式文件
            <input
              type="file"
              accept=".js,.mjs,.css,.woff2,.woff"
              onChange={event => {
                void pickFile(event.target.files?.[0])
                event.target.value = ''
              }}
              style={{ display: 'none' }}
            />
          </label>
          {fileName && <span className="chip">{fileName}</span>}
        </div>
        {error && <div style={{ color: 'var(--danger)', fontSize: 13, marginTop: 8 }}>{error}</div>}
        {fileIntegrity && (
          <>
            <Field label="文件 integrity">
              <ResultBox value={fileIntegrity} rows={2} />
            </Field>
            <div className="row" style={{ marginTop: 6 }}>
              <Button
                onClick={async () => {
                  const ok = await copyText(fileIntegrity)
                  toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error')
                }}
              >
                复制
              </Button>
            </div>
          </>
        )}
      </Panel>

      <Panel title="从文本计算" action={<span className="chip">{label}</span>}>
        <Field label="粘贴脚本内容" hint="适合校验一小段内联脚本；大文件请用上面的文件入口">
          <TextBox value={text} onChange={setText} rows={4} placeholder="console.log('hello')" />
        </Field>
        <Field label="资源地址">
          <Input value={url} onChange={setUrl} placeholder="https://cdn.example.com/lib.js" />
        </Field>
        {tag && (
          <Field label="生成的标签">
            <ResultBox value={tag} rows={3} />
          </Field>
        )}
        {tag && (
          <div className="row" style={{ marginTop: 6 }}>
            <Button
              onClick={async () => {
                const ok = await copyText(tag)
                toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error')
              }}
            >
              复制标签
            </Button>
          </div>
        )}
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>integrity 的值是「算法-base64 摘要」，多个哈希用空格并列，浏览器取最强且支持的那个校验。</li>
          <li>带 integrity 的跨域资源必须同时写 `crossorigin="anonymous"`，否则浏览器会因 CORS 拿不到内容而拒绝加载。</li>
          <li>SRI 只能防篡改，不能防源站被替换后重新发布的资源；升级依赖时必须同步更新哈希，否则页面会白屏。</li>
          <li>摘要按字节计算，文件换行符（LF/CRLF）或压缩版本不同都会得到完全不同的哈希。</li>
          <li>Webpack / Vite 的 `subresource-integrity` 插件可在构建时自动注入，不必手工维护。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
