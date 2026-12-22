import { useEffect, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Range, Segmented, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import 'katex/dist/katex.min.css'

type Mode = 'inline' | 'display'

const SAMPLES = [
  'E = mc^2',
  '\\int_{-\\infty}^{\\infty} e^{-x^2}\\,dx = \\sqrt{\\pi}',
  '\\frac{\\partial^2 u}{\\partial t^2} = c^2 \\nabla^2 u',
  '\\sum_{n=1}^{\\infty} \\frac{1}{n^2} = \\frac{\\pi^2}{6}',
]

export default function LatexRenderTool() {
  const [tex, setTex] = useState('\\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}')
  const [mode, setMode] = useState<Mode>('display')
  const [size, setSize] = useState(28)
  const [html, setHtml] = useState('')
  const [mathml, setMathml] = useState('')
  const [error, setError] = useState('')
  const previewRef = useRef<HTMLDivElement>(null)
  const toast = useToast()

  useEffect(() => {
    let cancelled = false
    const render = async () => {
      if (!tex.trim()) { setHtml(''); setMathml(''); setError(''); return }
      try {
        const mod: any = await import('katex')
        const katex = mod.default ?? mod
        const out = katex.renderToString(tex, {
          displayMode: mode === 'display',
          throwOnError: true,
          output: 'htmlAndMathml',
          strict: 'ignore',
        })
        if (cancelled) return
        setHtml(out)
        const m = out.match(/<math[\s\S]*?<\/math>/)
        setMathml(m ? m[0] : '')
        setError('')
      } catch (err) {
        if (cancelled) return
        const msg = err instanceof Error ? err.message : String(err)
        setError(msg.replace(/^KaTeX parse error:\s*/, '语法错误：').slice(0, 200))
      }
    }
    void render()
    return () => { cancelled = true }
  }, [tex, mode])

  const downloadSvg = () => {
    if (!mathml) { toast('先输入公式', 'error'); return }
    const fs = size * 1.6
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">
  <foreignObject width="100%" height="100%">
    <div xmlns="http://www.w3.org/1999/xhtml" style="font-family:'Cambria Math','Latin Modern Math',serif;font-size:${fs}px;padding:8px;color:#111;background:#fff">${mathml}</div>
  </foreignObject>
</svg>`
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'formula.svg'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    toast('已下载 SVG（部分浏览器预览可能需要字体支持）', 'success')
  }

  return (
    <ToolLayout description="输入 LaTeX 公式即可实时渲染，支持行内与独立公式，语法错误会给出具体位置">
      <Panel title="公式输入">
        <TextBox value={tex} onChange={setTex} rows={6} placeholder="例如 \frac{a}{b} 或 \sum_{i=1}^{n} x_i" />
        <div className="grid2" style={{ marginTop: 12 }}>
          <Field label="显示模式">
            <Segmented value={mode} onChange={(v) => setMode(v)} options={[{ value: 'inline', label: '行内公式' }, { value: 'display', label: '独立公式' }]} />
          </Field>
          <Field label="预览字号">
            <div className="row" style={{ gap: 10, alignItems: 'center' }}>
              <Range value={size} onChange={setSize} min={14} max={56} ariaLabel="字号" />
              <span className="mono faint" style={{ minWidth: 32 }}>{size}px</span>
            </div>
          </Field>
        </div>
        <div className="row" style={{ gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
          {SAMPLES.map((s) => (
            <Button key={s} variant="ghost" onClick={() => setTex(s)}>示例 {SAMPLES.indexOf(s) + 1}</Button>
          ))}
        </div>
        {error && <p className="faint" style={{ color: 'var(--danger)', marginTop: 10 }}>{error}</p>}
      </Panel>

      <Panel title="渲染结果" action={
        <div className="row" style={{ gap: 8 }}>
          <Button variant="ghost" disabled={!html} onClick={() => { void navigator.clipboard.writeText(html); toast('HTML 已复制', 'success') }}>复制 HTML</Button>
          <Button variant="ghost" disabled={!mathml} onClick={downloadSvg}>下载 SVG</Button>
        </div>
      }>
        <div
          ref={previewRef}
          style={{ padding: 20, background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', overflowX: 'auto' }}
          dangerouslySetInnerHTML={{ __html: html || '<span class="faint">输入公式后这里会显示渲染结果</span>' }}
        />
        <style>{`main .katex { font-size: ${size}px; }`}</style>
        <p className="faint" style={{ marginTop: 10, lineHeight: 1.7 }}>
          渲染使用 KaTeX 0.19，字体随包本地加载；导出的 SVG 内置 MathML 结构，可直接插入文档或设计稿。
        </p>
      </Panel>
    </ToolLayout>
  )
}
