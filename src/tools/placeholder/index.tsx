import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { useToast } from '../../shared/components/Toast'
import styles from './placeholder.module.css'
import { Segmented, Field, Button, Input } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'

const escapeXml = (value: string): string =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

export default function PlaceholderTool() {
  const [width, setWidth] = useState('600')
  const [height, setHeight] = useState('400')
  const [bg, setBg] = useState('#e2e8f0')
  const [fg, setFg] = useState('#475569')
  const [text, setText] = useState('')
  const [showSize, setShowSize] = useState<'on' | 'off'>('on')
  const toast = useToast()

  const { svg, dataUri, error } = useMemo(() => {
    const w = Math.round(Number(width))
    const h = Math.round(Number(height))
    if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) {
      return { svg: '', dataUri: '', error: '宽高需要是大于 0 的整数' }
    }
    if (w > 4000 || h > 4000) return { svg: '', dataUri: '', error: '宽高上限 4000px' }
    const label = text.trim() || (showSize === 'on' ? `${w} × ${h}` : '')
    const fontSize = Math.max(12, Math.round(Math.min(w, h) / 7))
    const content = label
      ? `<text x="50%" y="50%" fill="${fg}" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="${fontSize}" font-weight="600" text-anchor="middle" dominant-baseline="middle">${escapeXml(label)}</text>`
      : ''
    const markup = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="100%" height="100%" fill="${bg}"/>${content}</svg>`
    return { svg: markup, dataUri: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`, error: '' }
  }, [width, height, bg, fg, text, showSize])

  const download = () => {
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `placeholder-${width}x${height}.svg`
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return (
    <ToolLayout title="占位图生成器" description="填尺寸就拿一张 SVG 占位图，复制 data URI 直接塞进 img src">
      <Panel
        title="参数"
        action={
          <Segmented
            value={showSize}
            onChange={setShowSize}
            options={[
              { value: 'on', label: '显示尺寸文字' },
              { value: 'off', label: '仅纯色' },
            ]}
          />
        }
      >
        <div className={styles.fields}>
          <Field label="宽（px）">
            <Input value={width} onChange={setWidth} type="number" ariaLabel="宽度" />
          </Field>
          <Field label="高（px）">
            <Input value={height} onChange={setHeight} type="number" ariaLabel="高度" />
          </Field>
          <Field label="底色">
            <div className={styles.colorRow}>
              <input type="color" value={bg} onChange={(e) => setBg(e.target.value)} className={styles.swatch} aria-label="底色" />
              <Input value={bg} onChange={setBg} ariaLabel="底色十六进制" />
            </div>
          </Field>
          <Field label="文字色">
            <div className={styles.colorRow}>
              <input type="color" value={fg} onChange={(e) => setFg(e.target.value)} className={styles.swatch} aria-label="文字色" />
              <Input value={fg} onChange={setFg} ariaLabel="文字色十六进制" />
            </div>
          </Field>
          <Field label="自定义文字（留空显示尺寸）">
            <Input value={text} onChange={setText} placeholder="可选" ariaLabel="自定义文字" />
          </Field>
        </div>
      </Panel>

      <Panel
        title="预览与代码"
        action={
          <div className={styles.actions}>
            <Button
              variant="ghost"
              disabled={!dataUri}
              onClick={async () => {
                if (await copyText(dataUri)) toast('已复制 data URI', 'success')
                else toast('复制失败', 'error')
              }}
            >
              复制 data URI
            </Button>
            <Button
              variant="ghost"
              disabled={!svg}
              onClick={async () => {
                if (await copyText(svg)) toast('已复制 SVG', 'success')
                else toast('复制失败', 'error')
              }}
            >
              复制 SVG
            </Button>
            <Button disabled={!svg} onClick={download}>
              下载 .svg
            </Button>
          </div>
        }
      >
        {error ? (
          <div className={styles.error}>{error}</div>
        ) : (
          <>
            <div className={styles.preview}>
              <img src={dataUri} alt="占位图预览" />
            </div>
            <pre className={styles.code}>{`<img src="${dataUri.slice(0, 120)}..." alt="${escapeXml(text || `${width}×${height}`)}" />`}</pre>
          </>
        )}
      </Panel>
    </ToolLayout>
  )
}
