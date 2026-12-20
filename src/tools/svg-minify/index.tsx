import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const SAMPLE = `<?xml version="1.0" encoding="UTF-8"?>
<!-- Generator: Adobe Illustrator 27.0.0, SVG Export Plug-In -->
<svg xmlns="http://www.w3.org/2000/svg" width="24px" height="24px" viewBox="0 0 24 24" version="1.1">
  <metadata>some crazy long metadata here</metadata>
  <g id="artboard" stroke="none" stroke-width="1" fill="none" fill-rule="evenodd">
    <path d="M12.000000,2.500000 L21.500000,21.500000 L2.500000,21.500000 Z" fill="#2563eb"></path>
  </g>
</svg>`

const minify = (source: string, digits: number, dropSize: boolean): string => {
  let svg = source
    .replace(/<\?xml[\s\S]*?\?>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<!DOCTYPE[\s\S]*?>/gi, '')
    .replace(/<metadata[\s\S]*?<\/metadata>/gi, '')
    .replace(/<title[\s\S]*?<\/title>/gi, '')
    .replace(/>\s+</g, '><')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s*\/>/g, '/>')
    .trim()
  if (dropSize) {
    svg = svg.replace(/\s(width|height)="[^"]*"/g, '')
  }
  if (digits >= 0) {
    const factor = 10 ** digits
    svg = svg.replace(/-?\d+\.\d+/g, (match) => {
      const rounded = Math.round(Number(match) * factor) / factor
      return String(rounded)
    })
  }
  return svg
}

export default function SvgMinifyTool() {
  const [raw, setRaw] = useState(SAMPLE)
  const [digits, setDigits] = useState('2')
  const [dropSize, setDropSize] = useState<'keep' | 'drop'>('keep')
  const toast = useToast()

  const out = useMemo(() => {
    const trimmed = raw.trim()
    if (!trimmed) return { error: '粘贴 SVG 源码', value: '', before: 0, after: 0, saved: 0 }
    if (!/^<svg[\s>]/i.test(trimmed) && !/^<\?xml/i.test(trimmed)) return { error: '内容看起来不是 SVG（应以 <svg 或 <?xml 开头）', value: '', before: 0, after: 0, saved: 0 }
    const value = minify(trimmed, Number(digits) || 0, dropSize === 'drop')
    const before = new TextEncoder().encode(trimmed).length
    const after = new TextEncoder().encode(value).length
    return { error: '', value, before, after, saved: before > 0 ? ((1 - after / before) * 100) : 0 }
  }, [raw, digits, dropSize])

  return (
    <ToolLayout title="SVG 压缩" description="设计软件导出的 SVG 里一半是注释和元数据，压一遍往往能小 30% 以上">
      <Panel
        title="输入"
        action={
          <Segmented
            value={dropSize}
            onChange={(value) => setDropSize(value as 'keep' | 'drop')}
            options={[
              { value: 'keep', label: '保留宽高' },
              { value: 'drop', label: '移除宽高' },
            ]}
          />
        }
      >
        <Field label="SVG 源码">
          <TextBox value={raw} onChange={setRaw} rows={10} placeholder="<svg …>" />
        </Field>
        <div className="row" style={{ marginTop: 12, gap: 12, alignItems: 'flex-end' }}>
          <Field label="小数位" inline hint="0–4，负值不改动数字">
            <Input value={digits} onChange={setDigits} type="number" min={-1} max={4} ariaLabel="小数位" />
          </Field>
          <Button variant="ghost" onClick={() => setRaw(SAMPLE)}>填入示例</Button>
        </div>
      </Panel>

      <Panel
        title="结果"
        action={
          <Button
            variant="ghost"
            disabled={!out.value}
            onClick={() => copyText(out.value).then((ok) => toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error'))}
          >
            复制
          </Button>
        }
      >
        {out.error ? (
          <p className="faint" style={{ margin: 0, color: 'var(--danger)' }}>{out.error}</p>
        ) : (
          <>
            <ResultBox value={out.value} rows={8} />
            <table className="data-table" style={{ marginTop: 12 }}>
              <tbody>
                <tr>
                  <td style={{ width: 150 }}>压缩前</td>
                  <td className="mono">{out.before.toLocaleString('en-US')} 字节</td>
                </tr>
                <tr>
                  <td>压缩后</td>
                  <td className="mono">{out.after.toLocaleString('en-US')} 字节</td>
                </tr>
                <tr>
                  <td>减少</td>
                  <td className="mono" style={{ color: out.saved > 0 ? 'var(--success)' : 'var(--text-muted)' }}>{out.saved.toFixed(1)}%</td>
                </tr>
              </tbody>
            </table>
            <p className="faint" style={{ marginTop: 10, lineHeight: 1.8 }}>
              移除宽高后由 <code className="mono">viewBox</code> 决定比例，适合用 CSS 控制尺寸的图标。
              若路径里出现 <code className="mono">transform="translate(…)"</code>，压缩小数位可能带来极轻微的位移，
              需要像素级精确时把小数位设为 2 以上。
            </p>
          </>
        )}
      </Panel>
    </ToolLayout>
  )
}
