import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const SAMPLE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24">
  <path fill="#0f766e" d="M12 2 2 7l10 5 10-5-10-5Zm0 20 10-5V9l-10 5-10-5v8l10 5Z"/>
</svg>`

const minify = (svg: string): string =>
  svg
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/>\s+</g, '><')
    .replace(/\s{2,}/g, ' ')
    .trim()

const toBase64 = (text: string): string => {
  const bytes = new TextEncoder().encode(text)
  let binary = ''
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte)
  })
  return btoa(binary)
}

export default function SvgDataUrlTool() {
  const [svg, setSvg] = useState(SAMPLE)
  const [encoding, setEncoding] = useState<'uri' | 'base64'>('uri')
  const [doMinify, setDoMinify] = useState<'on' | 'off'>('on')
  const toast = useToast()

  const out = useMemo(() => {
    const source = svg.trim()
    if (!source) return { dataUri: '', css: '', raw: 0, minified: 0, preview: '' }
    const cleaned = doMinify === 'on' ? minify(source) : source
    const payload = encoding === 'uri' ? `data:image/svg+xml,${encodeURIComponent(cleaned)}` : `data:image/svg+xml;base64,${toBase64(cleaned)}`
    return {
      dataUri: payload,
      css: `.icon {
  background-image: url("${payload}");
  background-repeat: no-repeat;
  background-position: center;
  background-size: contain;
}`,
      raw: new TextEncoder().encode(source).length,
      minified: cleaned.length,
      preview: payload,
    }
  }, [svg, encoding, doMinify])

  const copy = (value: string, label: string) => copyText(value).then((ok) => toast(ok ? `${label} 已复制` : '复制失败', ok ? 'success' : 'error'))

  return (
    <ToolLayout title="SVG 转 Data URI" description="小图标内联进 CSS 可以少一次请求，注意 URL 编码要处理 # 与引号">
      <Panel title="SVG 源码">
        <TextBox value={svg} onChange={setSvg} rows={9} placeholder="<svg …>…</svg>" />
        <div className="row" style={{ marginTop: 12, gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Segmented
            value={encoding}
            onChange={(value) => setEncoding(value as 'uri' | 'base64')}
            options={[
              { value: 'uri', label: 'URL 编码（更小）' },
              { value: 'base64', label: 'base64' },
            ]}
          />
          <Segmented
            value={doMinify}
            onChange={(value) => setDoMinify(value as 'on' | 'off')}
            options={[
              { value: 'on', label: '压缩空白' },
              { value: 'off', label: '保持原文' },
            ]}
          />
        </div>
      </Panel>

      <Panel title="预览">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: 120,
            background: 'var(--surface-2)',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--border)',
            padding: 16,
            backgroundImage: out.preview ? `url("${out.preview}")` : undefined,
            backgroundRepeat: 'no-repeat',
            backgroundPosition: 'center',
            backgroundSize: '64px 64px',
          }}
        >
          {!out.preview && <span className="faint">输入 SVG 后显示</span>}
        </div>
      </Panel>

      <Panel
        title="Data URI"
        action={<Button variant="ghost" disabled={!out.dataUri} onClick={() => copy(out.dataUri, 'Data URI')}>复制</Button>}
      >
        <ResultBox value={out.dataUri} rows={6} />
        <table className="data-table" style={{ marginTop: 12 }}>
          <tbody>
            <tr>
              <td style={{ width: 160 }}>原始 / 处理后</td>
              <td className="mono">{out.raw} → {out.minified} 字节</td>
            </tr>
            <tr>
              <td>Data URI 长度</td>
              <td className="mono">{out.dataUri.length} 字符（{encoding === 'uri' ? 'URL 编码' : 'base64'}）</td>
            </tr>
          </tbody>
        </table>
      </Panel>

      <Panel
        title="CSS 用法"
        action={<Button variant="ghost" disabled={!out.css} onClick={() => copy(out.css, 'CSS')}>复制</Button>}
      >
        <ResultBox value={out.css} rows={8} />
        <p className="faint" style={{ marginTop: 10, lineHeight: 1.8 }}>
          URL 编码版通常比 base64 小 20%+，但必须编码 <code className="mono">#</code>（否则被当作 URL 锚点）与 <code className="mono">"</code>。
          超过 2–3KB 的 SVG 不建议内联，每次引用都会重复这段字符串，反而拖慢首屏。
        </p>
        <Field label="也可以直接写进 img 标签">
          <ResultBox value={out.dataUri ? `<img src=${JSON.stringify(out.dataUri)} alt="" width="24" height="24" />` : ''} rows={3} />
        </Field>
      </Panel>
    </ToolLayout>
  )
}
