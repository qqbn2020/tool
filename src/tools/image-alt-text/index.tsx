import { useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import FilePicker from '../../shared/components/FilePicker'
import { Button, Field, ResultBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { formatFileSize } from '../../shared/lib/file-size'
import { downloadBlob } from '../../shared/lib/file-crypto'
import { copyText } from '../../shared/lib/clipboard'
import { analyzeImage, describe, type GeneratedText, type ImageAnalysis } from './analyze'

export default function ImageAltTextTool() {
  const [file, setFile] = useState<File | null>(null)
  const [meta, setMeta] = useState('')
  const [preview, setPreview] = useState('')
  const [analysis, setAnalysis] = useState<ImageAnalysis | null>(null)
  const [text, setText] = useState<GeneratedText | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const toast = useToast()
  const sourceRef = useRef<{ data: Uint8ClampedArray; width: number; height: number } | null>(null)

  const build = (name: string) => {
    const source = sourceRef.current
    if (!source) return
    const result = analyzeImage(source.data, source.width, source.height)
    setAnalysis(result)
    setText(describe(result, name))
  }

  const load = async (files: File[]) => {
    const picked = files[0]
    if (!picked) return
    setBusy(true)
    setError('')
    setAnalysis(null)
    setText(null)
    try {
      if (!picked.type.startsWith('image/')) throw new Error('请选择图片文件')
      const bitmap = await createImageBitmap(picked)
      const scale = Math.min(1, 1400 / Math.max(bitmap.width, bitmap.height))
      const width = Math.max(1, Math.round(bitmap.width * scale))
      const height = Math.max(1, Math.round(bitmap.height * scale))
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('当前浏览器不支持 Canvas')
      ctx.drawImage(bitmap, 0, 0, width, height)
      bitmap.close?.()
      const data = ctx.getImageData(0, 0, width, height)
      sourceRef.current = { data: data.data, width, height }
      setFile(picked)
      setMeta(`${bitmap.width}×${bitmap.height} · ${formatFileSize(picked.size)}`)
      setPreview(canvas.toDataURL('image/jpeg', 0.85))
      build(picked.name)
      toast('分析完成', 'success')
    } catch (err) {
      sourceRef.current = null
      setError(err instanceof Error ? err.message : '图片分析失败')
    } finally {
      setBusy(false)
    }
  }

  const copy = async (value: string, label: string) => {
    const ok = await copyText(value)
    toast(ok ? `${label}已复制` : '复制失败，请手动选择文本', ok ? 'success' : 'error')
  }

  const download = () => {
    if (!text) return
    const content = [
      `文件名建议：${text.slug}`,
      `alt 文本：${text.alt}`,
      `短描述：${text.short}`,
      '长描述：',
      text.long,
      `标签：${text.tags.join(' / ')}`,
    ].join('\n\n')
    downloadBlob(new Blob([content], { type: 'text/plain;charset=utf-8' }), `${text.slug}-描述.txt`)
    toast('描述已导出', 'success')
  }

  return (
    <ToolLayout title="图片描述 / Alt 文案生成" description="不上传图片、不调云端模型：按尺寸、主色、明暗、景别、构图算出可读的中文描述与 alt 文案">
      <Panel title="选择图片">
        <FilePicker
          accept="image/*"
          iconName="image"
          label="选择要描述的图片"
          fileName={file?.name}
          fileMeta={meta || undefined}
          busy={busy}
          onFiles={(files) => void load(files)}
        />
        <div className="row" style={{ marginTop: 10 }}>
          <Button variant="ghost" onClick={() => file && build(file.name)} disabled={!sourceRef.current || busy}>重新分析</Button>
          <Button variant="ghost" onClick={download} disabled={!text}>导出描述 txt</Button>
        </div>
        {error && <div style={{ marginTop: 10, fontSize: 12, color: 'var(--danger)' }}>{error}</div>}
      </Panel>

      {preview && (
        <Panel title="图片" action={analysis ? <span className="chip">{analysis.orientation} · {analysis.tempLabel}</span> : undefined}>
          <img src={preview} alt="预览" style={{ width: '100%', maxWidth: 520, borderRadius: 10, border: '1px solid var(--border)', display: 'block' }} />
        </Panel>
      )}

      {analysis && (
        <Panel title="分析结果">
          <div className="grid2">
            <Field label="尺寸 / 比例">
              <div className="mono" style={{ fontSize: 13 }}>{analysis.width}×{analysis.height} · {analysis.aspect.toFixed(2)}</div>
            </Field>
            <Field label="明暗">
              <div className="mono" style={{ fontSize: 13 }}>亮度 {analysis.brightness.toFixed(0)} · 对比 {analysis.contrast.toFixed(0)} · {analysis.toneLabel}</div>
            </Field>
            <Field label="色彩">
              <div className="mono" style={{ fontSize: 13 }}>{analysis.tempLabel} · 饱和 {(analysis.saturation * 100).toFixed(0)}%</div>
            </Field>
            <Field label="构图">
              <div className="mono" style={{ fontSize: 13 }}>{analysis.composition}</div>
            </Field>
            <Field label="人物线索" hint="依据肤色像素占比估算">
              <div className="mono" style={{ fontSize: 13 }}>肤色占比 {(analysis.skinRatio * 100).toFixed(1)}%</div>
            </Field>
            <Field label="细节密度">
              <div className="mono" style={{ fontSize: 13 }}>边缘强度 {analysis.edgeDensity.toFixed(1)}</div>
            </Field>
          </div>
          <div className="row" style={{ marginTop: 10, flexWrap: 'wrap' }}>
            {analysis.swatches.map((swatch) => (
              <span
                key={swatch.hex}
                title={`${swatch.name} ${(swatch.ratio * 100).toFixed(1)}%`}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12 }}
              >
                <span style={{ width: 18, height: 18, borderRadius: 5, background: swatch.hex, border: '1px solid rgba(0,0,0,0.12)' }} />
                {swatch.name} {(swatch.ratio * 100).toFixed(0)}%
              </span>
            ))}
          </div>
        </Panel>
      )}

      {text && (
        <>
          <Panel title="alt 文本" action={<Button variant="ghost" onClick={() => void copy(text.alt, 'alt 文本')}>复制</Button>}>
            <ResultBox value={text.alt} rows={3} />
            <div className="faint" style={{ fontSize: 12, marginTop: 8 }}>建议控制在 120 字内，供屏幕阅读器和搜索引擎使用</div>
          </Panel>

          <Panel title="短描述" action={<Button variant="ghost" onClick={() => void copy(text.short, '短描述')}>复制</Button>}>
            <ResultBox value={text.short} rows={3} />
          </Panel>

          <Panel title="详细描述" action={<Button variant="ghost" onClick={() => void copy(text.long, '详细描述')}>复制</Button>}>
            <ResultBox value={text.long} rows={9} />
          </Panel>

          <Panel title="文件名与标签" action={<Button variant="ghost" onClick={() => void copy(text.slug, '文件名')}>复制文件名</Button>}>
            <ResultBox value={`文件名建议：${text.slug}\n标签：${text.tags.join(' / ')}`} rows={3} />
          </Panel>
        </>
      )}

      <Panel title="说明与边界">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>这是基于像素统计的「观感描述」，能说清尺寸、色调、明暗、构图和是否有人的线索，但不会认出「这是一只猫」。</li>
          <li>真正的语义识别需要视觉模型（几十 MB 权重），本工具为了纯前端零联网没有内置。</li>
          <li>需要具体内容识别时，可以先用「图片转 SVG 描摹」或截图 OCR 工具拿到文字线索再组合文案。</li>
          <li>alt 文本是给无障碍和 SEO 用的，机器生成的草稿请人工过一遍，补上业务信息更稳妥。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
