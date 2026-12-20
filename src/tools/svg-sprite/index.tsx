import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, ResultBox, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const SAMPLE_A = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M12 2l3 7h7l-5.5 4.5L18 21l-6-4-6 4 1.5-7.5L2 9h7z"/></svg>`
const SAMPLE_B = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/></svg>`

interface Parsed {
  name: string
  viewBox: string
  inner: string
  error?: string
}

const parseSvg = (source: string, index: number): Parsed => {
  const text = source.trim()
  if (!text) return { name: `icon-${index + 1}`, viewBox: '0 0 24 24', inner: '', error: '空' }
  const doc = new DOMParser().parseFromString(text, 'image/svg+xml')
  if (doc.querySelector('parsererror')) return { name: `icon-${index + 1}`, viewBox: '0 0 24 24', inner: '', error: 'XML 解析失败' }
  const svg = doc.documentElement
  if (svg.tagName.toLowerCase() !== 'svg') return { name: `icon-${index + 1}`, viewBox: '0 0 24 24', inner: '', error: '根节点不是 <svg>' }
  const viewBox = svg.getAttribute('viewBox') ?? `0 0 ${parseFloat(svg.getAttribute('width') ?? '24')} ${parseFloat(svg.getAttribute('height') ?? '24')}`
  const id = svg.getAttribute('id')
  const name = (id || `icon-${index + 1}`).replace(/[^\w-]/g, '-')
  const inner = Array.from(svg.childNodes)
    .map((node) => new XMLSerializer().serializeToString(node))
    .join('')
    .replace(/xmlns="[^"]*"/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim()
  return { name, viewBox, inner }
}

export default function SvgSpriteTool() {
  const [raw, setRaw] = useState(`${SAMPLE_A}\n\n${SAMPLE_B}`)
  const toast = useToast()

  const blocks = useMemo(() => raw.split(/(?=<svg[\s>])/i).map((part) => part.trim()).filter(Boolean), [raw])
  const parsed = useMemo(() => blocks.map((block, index) => parseSvg(block, index)), [blocks])
  const valid = parsed.filter((item) => !item.error)

  const sprite = useMemo(() => {
    if (valid.length === 0) return ''
    const symbols = valid
      .map((item) => `  <symbol id="${item.name}" viewBox="${item.viewBox}">${item.inner}</symbol>`)
      .join('\n')
    return `<svg xmlns="http://www.w3.org/2000/svg" style="display:none">\n${symbols}\n</svg>`
  }, [valid])

  const usage = valid.map((item) => `<svg class="icon"><use href="#${item.name}"></use></svg>`).join('\n')

  return (
    <ToolLayout title="SVG 雪碧图合并" description="图标按 <svg> 分开粘贴，自动转成 symbol + use，页面里只加载一份">
      <Panel title={`识别到 ${blocks.length} 个 SVG，可用 ${valid.length} 个`}>
        <TextBox value={raw} onChange={setRaw} rows={12} placeholder="<svg viewBox=…>…</svg>" />
        <div className="row" style={{ marginTop: 12, gap: 8 }}>
          <Button variant="ghost" onClick={() => setRaw(`${SAMPLE_A}\n\n${SAMPLE_B}`)}>填入示例</Button>
          <Button variant="ghost" onClick={() => setRaw('')}>清空</Button>
        </div>
        {parsed.some((item) => item.error) && (
          <p className="faint" style={{ marginTop: 10, color: 'var(--warning)' }}>
            {parsed.filter((item) => item.error).map((item) => `${item.name}: ${item.error}`).join('；')}
          </p>
        )}
      </Panel>

      <Panel
        title="精灵图"
        action={<Button variant="ghost" disabled={!sprite} onClick={() => copyText(sprite).then((ok) => toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error'))}>复制</Button>}
      >
        <ResultBox value={sprite || '没有可用的 SVG'} rows={14} />
      </Panel>

      <Panel title="图标清单与引用">
        <table className="data-table">
          <thead>
            <tr>
              <th style={{ width: 180 }}>id</th>
              <th style={{ width: 150 }}>viewBox</th>
              <th>引用写法</th>
            </tr>
          </thead>
          <tbody>
            {valid.map((item) => (
              <tr key={item.name}>
                <td className="mono">{item.name}</td>
                <td className="mono" style={{ fontSize: 12 }}>{item.viewBox}</td>
                <td className="mono" style={{ fontSize: 12 }}>{`<svg><use href="#${item.name}"></use></svg>`}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {usage && <ResultBox value={usage} rows={Math.min(8, valid.length + 1)} />}
        <p className="faint" style={{ marginTop: 10, lineHeight: 1.8 }}>
          精灵图应内联在页面顶部（<code className="mono">display:none</code> 不影响 use 渲染）；外链引用需要同源，
          跨域 <code className="mono">&lt;use&gt;</code> 会被浏览器拦。想让图标继承文字颜色，路径请用 <code className="mono">fill="currentColor"</code>。
        </p>
      </Panel>
    </ToolLayout>
  )
}
