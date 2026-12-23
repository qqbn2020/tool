import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, Select, TextBox } from '../../shared/components/Controls'
import { downloadSvgFile, downloadSvgPng, escapeXml } from '../../shared/lib/svg-export'

interface Category {
  name: string
  causes: string[]
}

const SAMPLE = [
  '人: 新人培训不足 / 值班交接不清 / 责任边界模糊',
  '机: 监控覆盖不全 / 机器容量不足 / 备份未校验',
  '料: 配置项写错 / 依赖版本漂移 / 测试数据失真',
  '法: 发布流程缺失 / 缺少审批 / 回滚预案未演练',
  '环: 高峰期流量突增 / 第三方接口抖动',
].join('\n')

const splitCauses = (text: string) =>
  text
    .split(/[/、;；]+/)
    .map((item) => item.trim())
    .filter(Boolean)

/** 按字符宽度折行，中文按 1 个字宽、英文按 0.6 个字宽估算 */
const wrapChars = (text: string, perLine: number, maxLines: number) => {
  const lines: string[] = []
  let line = ''
  let width = 0
  Array.from(text).forEach((char) => {
    const w = /[\u4e00-\u9fa5，。、：；！？]/.test(char) ? 1 : 0.6
    if (width + w > perLine && line) {
      lines.push(line)
      line = char
      width = w
    } else {
      line += char
      width += w
    }
  })
  if (line) lines.push(line)
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines)
    kept[maxLines - 1] = `${kept[maxLines - 1].slice(0, Math.max(1, Math.floor(perLine) - 1))}…`
    return kept
  }
  return lines
}

export default function FishboneChartTool() {
  const [problem, setProblem] = useState('线上订单接口偶发超时')
  const [text, setText] = useState(SAMPLE)
  const [accent, setAccent] = useState('#b45309')
  const [boneLen, setBoneLen] = useState('170')
  const [svg, setSvg] = useState('')

  const parsed = useMemo(() => {
    const categories: Category[] = []
    const errors: string[] = []
    text
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .forEach((line, index) => {
        const match = line.match(/^([^:：]+)[:：]\s*(.*)$/)
        if (!match) {
          errors.push(`第 ${index + 1} 行缺少冒号：${line}`)
          return
        }
        categories.push({ name: match[1].trim(), causes: splitCauses(match[2]) })
      })
    return { categories, errors }
  }, [text])

  const build = () => {
    const categories = parsed.categories
    if (categories.length === 0) {
      setSvg('')
      return
    }
    const spacing = 218
    const padding = 40
    const headWidth = 250
    const spineStart = padding + 40
    const centerY = 300
    const up = Number(boneLen)
    const down = Number(boneLen) * 0.92

    const spineEnd = spineStart + categories.length * spacing
    const width = spineEnd + headWidth + padding
    const height = centerY + down + 150

    const parts: string[] = []
    parts.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="PingFang SC, Microsoft YaHei, sans-serif">`)
    parts.push(`<rect width="${width}" height="${height}" fill="#ffffff"/>`)

    // 主脊
    parts.push(`<line x1="${spineStart}" y1="${centerY}" x2="${spineEnd + 6}" y2="${centerY}" stroke="#0f172a" stroke-width="3"/>`)
    parts.push(`<path d="M${spineEnd + 6} ${centerY}l-12 -6v12z" fill="#0f172a"/>`)

    // 问题头
    parts.push(`<rect x="${spineEnd + 14}" y="${centerY - 56}" width="${headWidth - 20}" height="112" rx="12" fill="${accent}"/>`)
    wrapChars(problem || '待分析问题', 9, 3).forEach((line, index, all) => {
      parts.push(
        `<text x="${spineEnd + 14 + (headWidth - 20) / 2}" y="${centerY - 10 + index * 26 + (all.length === 1 ? 12 : 0)}" font-size="15" font-weight="600" fill="#ffffff" text-anchor="middle">${escapeXml(line)}</text>`,
      )
    })

    categories.forEach((category, index) => {
      const isUp = index % 2 === 0
      const anchorX = spineStart + 40 + index * spacing
      const tipX = anchorX - 96
      const tipY = isUp ? centerY - up : centerY + down

      parts.push(`<line x1="${anchorX}" y1="${centerY}" x2="${tipX}" y2="${tipY}" stroke="${accent}" stroke-width="2.2"/>`)
      // 分类名（放在骨端外侧）
      const labelY = isUp ? tipY - 12 : tipY + 22
      parts.push(`<text x="${tipX + 4}" y="${labelY}" font-size="14" font-weight="700" fill="${accent}">${escapeXml(category.name)}</text>`)

      category.causes.slice(0, 4).forEach((cause, causeIndex) => {
        const t = 0.32 + causeIndex * 0.2
        const baseX = anchorX + (tipX - anchorX) * t
        const baseY = centerY + (tipY - centerY) * t
        const endX = baseX - 132
        parts.push(`<line x1="${baseX}" y1="${baseY}" x2="${endX}" y2="${baseY}" stroke="#cbd5e1" stroke-width="1.4"/>`)
        wrapChars(cause, 11, 2).forEach((line, lineIndex, all) => {
          const offset = isUp ? -6 - (all.length - 1 - lineIndex) * 15 : 15 + lineIndex * 15
          parts.push(`<text x="${endX}" y="${baseY + offset}" font-size="11" fill="#334155" text-anchor="start">${escapeXml(line)}</text>`)
        })
      })
    })

    // 图注
    parts.push(`<text x="${padding}" y="${height - 22}" font-size="12" fill="#94a3b8">共 ${categories.length} 类原因 · ${categories.reduce((sum, item) => sum + item.causes.length, 0)} 条子原因</text>`)

    parts.push('</svg>')
    setSvg(parts.join(''))
  }

  return (
    <ToolLayout title="鱼骨图生成器" description="一行一个分类，斜杠分隔具体原因，自动上下交错排布成鱼骨">
      <Panel title="主问题">
        <Field label="要分析的问题" hint="会显示在右侧鱼头里">
          <Input value={problem} onChange={setProblem} placeholder="线上订单接口偶发超时" />
        </Field>
      </Panel>

      <Panel title="分类与原因" action={<span className="chip">{parsed.categories.length} 类</span>}>
        <TextBox value={text} onChange={setText} rows={9} placeholder="人: 培训不足 / 交接不清" />
        <div className="faint" style={{ fontSize: 12, marginTop: 8 }}>
          每行「分类: 原因1 / 原因2 / 原因3」，每类最多显示 4 条原因；常用人机料法环五类
        </div>
        {parsed.errors.length > 0 && (
          <div style={{ marginTop: 10, fontSize: 12, color: 'var(--danger)' }}>
            {parsed.errors.slice(0, 4).map((error) => <div key={error}>{error}</div>)}
          </div>
        )}
      </Panel>

      <Panel title="样式">
        <div className="grid2">
          <Field label="主色">
            <Input value={accent} onChange={setAccent} placeholder="#b45309" />
          </Field>
          <Field label="骨长">
            <Select
              value={boneLen}
              onChange={setBoneLen}
              options={[
                { value: '140', label: '短 140' },
                { value: '170', label: '标准 170' },
                { value: '210', label: '长 210（原因多）' },
              ]}
            />
          </Field>
        </div>
        <div className="row" style={{ marginTop: 6 }}>
          <Button onClick={build} disabled={parsed.categories.length === 0}>生成鱼骨图</Button>
          <Button variant="ghost" onClick={() => svg && downloadSvgFile(svg, 'fishbone.svg')} disabled={!svg}>下载 SVG</Button>
          <Button variant="ghost" onClick={() => svg && downloadSvgPng(svg, 'fishbone.png', 2)} disabled={!svg}>下载 PNG（2x）</Button>
        </div>
      </Panel>

      <Panel title="预览">
        {svg ? (
          <div style={{ overflow: 'auto', border: '1px solid var(--border)', borderRadius: 10, background: 'var(--surface-2)', padding: 8 }}>
            <img src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`} alt="鱼骨图预览" style={{ display: 'block', maxWidth: '100%' }} />
          </div>
        ) : (
          <div className="faint" style={{ fontSize: 13 }}>填好分类后点「生成鱼骨图」</div>
        )}
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>分类按顺序上下交替生长，奇数类在上、偶数类在下，读起来不打架。</li>
          <li>子原因文字过长会自动折行到两行，超出用省略号收尾。</li>
          <li>要加第五、第六条原因，直接在同一行继续用斜杠追加即可，最多显示 4 条。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
