import { useEffect, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import FilePicker from '../../shared/components/FilePicker'
import { Button, Field, Input, Range, ResultBox, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { formatFileSize } from '../../shared/lib/file-size'

const SAMPLE = `ToolHub 字体预览
The quick brown fox jumps over the lazy dog.
0123456789 ！？，。、《》—— 永东黑宋楷隶`

export default function FontPreviewTool() {
  const [family, setFamily] = useState('')
  const [fontName, setFontName] = useState('')
  const [meta, setMeta] = useState('')
  const [sample, setSample] = useState(SAMPLE)
  const [size, setSize] = useState(28)
  const [weight, setWeight] = useState('400')
  const [lineHeight, setLineHeight] = useState(1.6)
  const [letterSpacing, setLetterSpacing] = useState(0)
  const [error, setError] = useState('')
  const toast = useToast()

  useEffect(() => {
    return () => {
      // 卸载时清掉临时字体，避免占用内存
      for (const f of (document as any).fonts?.__toolhub ?? []) {
        try { document.fonts.delete(f) } catch { /* 忽略 */ }
      }
    }
  }, [])

  const load = async (files: File[]) => {
    const f = files[0]
    if (!f) return
    setError('')
    try {
      const buf = await f.arrayBuffer()
      const name = 'PreviewFont-' + Math.random().toString(36).slice(2, 8)
      const face = new FontFace(name, buf)
      await face.load()
      document.fonts.add(face)
      setFamily(name)
      setFontName(f.name.replace(/\.[^.]+$/, ''))
      setMeta(formatFileSize(f.size))
      toast('字体已加载', 'success')
    } catch (err) {
      setError('字体加载失败：' + (err instanceof Error ? err.message : String(err)) + '（WOFF2 需要浏览器支持对应编码）')
    }
  }

  const css = family
    ? `@font-face {\n  font-family: '${fontName}';\n  src: url('./${fontName}.woff2') format('woff2');\n}\n\n.title {\n  font-family: '${fontName}', sans-serif;\n  font-size: ${size}px;\n  font-weight: ${weight};\n  line-height: ${lineHeight};\n  letter-spacing: ${letterSpacing}px;\n}`
    : ''

  return (
    <ToolLayout description="上传 TTF / OTF / WOFF / WOFF2 字体，直接在浏览器里预览效果。字体只在内存中加载，不会上传">
      <Panel title="选择字体">
        <FilePicker
          accept=".ttf,.otf,.woff,.woff2,font/*"
          iconName="font"
          label="选择字体文件"
          hint="支持 TTF / OTF / WOFF / WOFF2"
          fileName={fontName ? `${fontName}` : undefined}
          fileMeta={meta}
          onFiles={(files) => { void load(files) }}
        />
        {error && <p className="faint" style={{ color: 'var(--danger)', marginTop: 10 }}>{error}</p>}
      </Panel>

      <Panel title="示例文字">
        <TextBox value={sample} onChange={setSample} rows={5} mono={false} />
        <div className="grid2" style={{ marginTop: 12 }}>
          <Field label="字号">
            <div className="row" style={{ gap: 10, alignItems: 'center' }}>
              <Range value={size} onChange={setSize} min={10} max={96} ariaLabel="字号" />
              <span className="mono faint" style={{ minWidth: 40 }}>{size}px</span>
            </div>
          </Field>
          <Field label="字重">
            <Input type="number" value={weight} onChange={setWeight} min={100} max={900} step={100} />
          </Field>
          <Field label="行高">
            <div className="row" style={{ gap: 10, alignItems: 'center' }}>
              <Range value={lineHeight} onChange={setLineHeight} min={1} max={2.4} step={0.1} ariaLabel="行高" />
              <span className="mono faint" style={{ minWidth: 32 }}>{lineHeight}</span>
            </div>
          </Field>
          <Field label="字间距">
            <div className="row" style={{ gap: 10, alignItems: 'center' }}>
              <Range value={letterSpacing} onChange={setLetterSpacing} min={-2} max={8} step={0.5} ariaLabel="字间距" />
              <span className="mono faint" style={{ minWidth: 32 }}>{letterSpacing}px</span>
            </div>
          </Field>
        </div>
      </Panel>

      <Panel title="预览">
        <div style={{
          padding: 20, background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)',
          fontFamily: family ? `'${family}', sans-serif` : undefined,
          fontSize: size, fontWeight: Number(weight), lineHeight, letterSpacing: `${letterSpacing}px`,
          whiteSpace: 'pre-wrap', wordBreak: 'break-word',
        }}>
          {sample || '在上方输入示例文字'}
        </div>
        {!family && <p className="faint" style={{ marginTop: 10 }}>当前显示的是系统默认字体，选择字体文件后会立刻切换。</p>}
      </Panel>

      {css && (
        <Panel title="对应 CSS" action={<Button variant="ghost" onClick={() => { void navigator.clipboard.writeText(css); toast('CSS 已复制', 'success') }}>复制</Button>}>
          <ResultBox value={css} rows={12} />
          <p className="faint" style={{ marginTop: 10, lineHeight: 1.7 }}>
            上面是示例文件名，实际使用时把字体转成 woff2（体积可减少一半以上）并放到项目静态目录，再按需改路径。
          </p>
        </Panel>
      )}
    </ToolLayout>
  )
}
