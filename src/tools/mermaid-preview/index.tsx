import { useEffect, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Select, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'

const SAMPLES: Record<string, string> = {
  流程图: `flowchart TD
  A[用户打开工具] --> B{是否需要上传文件}
  B -->|是| C[浏览器本地处理]
  B -->|否| D[直接计算]
  C --> E[生成结果并下载]
  D --> E`,
  时序图: `sequenceDiagram
  participant 浏览器
  participant 引擎
  浏览器->>引擎: 写入输入文件
  引擎-->>浏览器: 处理完成
  浏览器->>引擎: 读取输出文件
  引擎-->>浏览器: 返回字节流`,
  甘特图: `gantt
  title 工具开发排期
  dateFormat  YYYY-MM-DD
  section PDF
  转图片 :a1, 2026-12-01, 3d
  加水印 :a2, after a1, 2d
  section 音视频
  提取音频 :b1, 2026-12-02, 2d`,
}

export default function MermaidPreviewTool() {
  const [code, setCode] = useState(SAMPLES['流程图'])
  const [theme, setTheme] = useState('default')
  const [svg, setSvg] = useState('')
  const [error, setError] = useState('')
  const containerRef = useRef<HTMLDivElement>(null)
  const toast = useToast()

  useEffect(() => {
    let cancelled = false
    const render = async () => {
      if (!code.trim()) { setSvg(''); setError(''); return }
      try {
        const mod: any = await import('mermaid')
        const mermaid = mod.default ?? mod
        mermaid.initialize({ startOnLoad: false, theme, securityLevel: 'loose' })
        const id = 'mmd-' + Math.random().toString(36).slice(2)
        const out = await mermaid.render(id, code)
        if (cancelled) return
        setSvg(out.svg)
        setError('')
      } catch (err) {
        if (cancelled) return
        setSvg('')
        setError(err instanceof Error ? err.message.split('\n')[0] : '语法错误')
      }
    }
    void render()
    return () => { cancelled = true }
  }, [code, theme])

  const downloadSvg = () => {
    if (!svg) return
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'chart.svg'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    toast('已下载 SVG', 'success')
  }

  const downloadPng = async () => {
    if (!svg) return
    const scale = 2
    const box = new DOMParser().parseFromString(svg, 'image/svg+xml').documentElement
    const w = Number(box.getAttribute('width')?.replace('px', '')) || 800
    const h = Number(box.getAttribute('height')?.replace('px', '')) || 600
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image()
      i.onload = () => resolve(i)
      i.onerror = () => reject(new Error('SVG 渲染失败'))
      i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
    }).catch(() => null)
    if (!img) { toast('PNG 导出失败，请改用 SVG', 'error'); return }
    const canvas = document.createElement('canvas')
    canvas.width = w * scale
    canvas.height = h * scale
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    canvas.toBlob((blob) => {
      if (!blob) return
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'chart.png'
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
      toast('已下载 PNG', 'success')
    }, 'image/png')
  }

  return (
    <ToolLayout description="输入 Mermaid 语法即时渲染流程图、时序图、甘特图，可导出 SVG 或 PNG 放进文档与 PPT">
      <Panel title="Mermaid 源码">
        <TextBox value={code} onChange={setCode} rows={12} placeholder="例如 flowchart TD" />
        <div className="grid2" style={{ marginTop: 12 }}>
          <Field label="主题">
            <Select
              value={theme}
              onChange={setTheme}
              options={[{ value: 'default', label: '默认' }, { value: 'neutral', label: '素色' }, { value: 'dark', label: '深色' }, { value: 'forest', label: '森林' }]}
              ariaLabel="主题"
            />
          </Field>
          <Field label="快速示例">
            <div className="row" style={{ gap: 8 }}>
              {Object.keys(SAMPLES).map((k) => (
                <Button key={k} variant="ghost" onClick={() => setCode(SAMPLES[k])}>{k}</Button>
              ))}
            </div>
          </Field>
        </div>
        {error && <p className="faint" style={{ color: 'var(--danger)', marginTop: 10 }}>{error}</p>}
      </Panel>

      <Panel title="预览" action={
        <div className="row" style={{ gap: 8 }}>
          <Button variant="ghost" disabled={!svg} onClick={downloadSvg}>下载 SVG</Button>
          <Button variant="ghost" disabled={!svg} onClick={() => void downloadPng()}>下载 PNG</Button>
        </div>
      }>
        <div
          ref={containerRef}
          style={{ padding: 12, background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', overflow: 'auto', textAlign: 'center' }}
          dangerouslySetInnerHTML={{ __html: svg || '<span class="faint">左侧语法正确后这里会显示图表</span>' }}
        />
        <p className="faint" style={{ marginTop: 10, lineHeight: 1.7 }}>
          渲染在本地完成，图表内容不会上传；支持 flowchart、sequence、gantt、class、state、pie 等 Mermaid 子语法。
        </p>
      </Panel>
    </ToolLayout>
  )
}
