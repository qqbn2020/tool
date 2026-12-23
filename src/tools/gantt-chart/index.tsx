import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, Select, TextBox } from '../../shared/components/Controls'
import { downloadSvgFile, downloadSvgPng } from '../../shared/lib/svg-export'

interface Task {
  name: string
  start: Date
  end: Date
  group: string
  color: string
}

const PALETTE = ['#2563eb', '#0d9488', '#f59e0b', '#7c3aed', '#dc2626', '#0891b2', '#65a30d', '#db2777']

const SAMPLE = [
  '需求评审, 2026-01-06, 2026-01-09, 前期',
  '接口开发, 2026-01-09, 2026-01-21, 开发',
  '页面开发, 2026-01-12, 2026-01-24, 开发',
  '联调与自测, 2026-01-24, 2026-01-30, 测试',
  '上线验收, 2026-01-30, 2026-02-03, 收尾',
].join('\n')

const DAY = 86400000

const parseDate = (text: string): Date | null => {
  const clean = text.trim().replace(/[/.]/g, '-')
  const match = clean.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/)
  if (!match) return null
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  return Number.isNaN(date.getTime()) ? null : date
}

const fmt = (date: Date) => `${date.getMonth() + 1}/${date.getDate()}`

const ENTITIES: Record<string, string> = {
  '<': '&lt;',
  '>': '&gt;',
  '&': '&amp;',
  '"': '&quot;',
  "'": '&#39;',
}

const escapeXml = (text: string) => text.replace(/[<>&"']/g, (char) => ENTITIES[char] ?? char)

/** 计算某分组在已有任务中出现的位置，保证同组同色 */
function groupsOf(tasks: Task[], group: string): number {
  const set: string[] = []
  tasks.forEach((task) => {
    if (!set.includes(task.group)) set.push(task.group)
  })
  const index = set.indexOf(group)
  return index < 0 ? set.length : index
}

export default function GanttChartTool() {
  const [text, setText] = useState(SAMPLE)
  const [title, setTitle] = useState('项目排期')
  const [rowHeight, setRowHeight] = useState(30)
  const [showToday, setShowToday] = useState('on')
  const [theme, setTheme] = useState('light')
  const [svg, setSvg] = useState('')

  const parsed = useMemo(() => {
    const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
    const tasks: Task[] = []
    const errors: string[] = []
    lines.forEach((line, index) => {
      const cells = line.split(/[,，\t|]+/).map((cell) => cell.trim())
      if (cells.length < 3) {
        errors.push(`第 ${index + 1} 行格式不对：${line}`)
        return
      }
      const start = parseDate(cells[1])
      const end = parseDate(cells[2])
      if (!start || !end) {
        errors.push(`第 ${index + 1} 行日期无法识别：${cells[1]} / ${cells[2]}`)
        return
      }
      if (end.getTime() < start.getTime()) {
        errors.push(`第 ${index + 1} 行结束时间早于开始时间`)
        return
      }
      const group = cells[3] || '未分组'
      tasks.push({ name: cells[0], start, end, group, color: PALETTE[groupsOf(tasks, group) % PALETTE.length] })
    })
    return { tasks, errors }
  }, [text])

  const build = () => {
    const { tasks } = parsed
    if (tasks.length === 0) {
      setSvg('')
      return
    }
    const now = new Date()
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const minTime = Math.min(...tasks.map((task) => task.start.getTime()))
    const maxTime = Math.max(
      ...tasks.map((task) => task.end.getTime()),
      ...(showToday === 'on' ? [today.getTime()] : []),
    )
    const min = new Date(minTime)
    const max = new Date(maxTime)
    const totalDays = Math.max(1, Math.round((max.getTime() - min.getTime()) / DAY) + 1)

    const labelWidth = 210
    const padding = 24
    const chartWidth = 760
    const dayWidth = chartWidth / totalDays
    const headerHeight = 62
    const width = labelWidth + chartWidth + padding * 2
    const height = headerHeight + tasks.length * rowHeight + padding + 26

    const dark = theme === 'dark'
    const bg = dark ? '#0f172a' : '#ffffff'
    const textColor = dark ? '#e2e8f0' : '#0f172a'
    const muted = dark ? '#94a3b8' : '#64748b'
    const grid = dark ? '#1e293b' : '#eef2f7'

    const xOf = (date: Date) => padding + labelWidth + ((date.getTime() - min.getTime()) / DAY) * dayWidth

    const parts: string[] = []
    parts.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="PingFang SC, Microsoft YaHei, sans-serif">`)
    parts.push(`<rect width="${width}" height="${height}" fill="${bg}"/>`)
    parts.push(`<text x="${padding}" y="30" font-size="17" font-weight="700" fill="${textColor}">${escapeXml(title)}</text>`)
    parts.push(`<text x="${padding}" y="50" font-size="12" fill="${muted}">${fmt(min)} - ${fmt(max)} · 共 ${totalDays} 天 · ${tasks.length} 个任务</text>`)

    const step = Math.max(1, Math.ceil(totalDays / 9))
    for (let day = 0; day <= totalDays; day += step) {
      const x = padding + labelWidth + day * dayWidth
      const date = new Date(min.getTime() + day * DAY)
      parts.push(`<line x1="${x}" y1="${headerHeight - 12}" x2="${x}" y2="${height - padding - 18}" stroke="${grid}" stroke-width="1"/>`)
      parts.push(`<text x="${x + 3}" y="${headerHeight - 18}" font-size="11" fill="${muted}">${fmt(date)}</text>`)
    }

    tasks.forEach((task, index) => {
      const y = headerHeight + index * rowHeight
      const barY = y + rowHeight * 0.22
      const barH = rowHeight * 0.56
      const x1 = xOf(task.start)
      const x2 = xOf(task.end) + dayWidth
      if (index % 2 === 1) {
        parts.push(`<rect x="${padding}" y="${y}" width="${labelWidth + chartWidth}" height="${rowHeight}" fill="${grid}" opacity="0.45"/>`)
      }
      parts.push(`<text x="${padding + 4}" y="${y + rowHeight * 0.66}" font-size="12" fill="${textColor}">${escapeXml(task.name)}</text>`)
      parts.push(`<rect x="${x1}" y="${barY}" width="${Math.max(3, x2 - x1)}" height="${barH}" rx="4" fill="${task.color}"/>`)
      const days = Math.round((task.end.getTime() - task.start.getTime()) / DAY) + 1
      if (x2 - x1 > 62) {
        parts.push(`<text x="${x1 + 8}" y="${barY + barH * 0.72}" font-size="11" fill="#ffffff">${escapeXml(task.group)} · ${days}天</text>`)
      }
    })

    if (showToday === 'on' && today >= min && today <= max) {
      const x = xOf(today)
      parts.push(`<line x1="${x}" y1="${headerHeight - 10}" x2="${x}" y2="${height - padding - 18}" stroke="#ef4444" stroke-width="1.5" stroke-dasharray="4 3"/>`)
      parts.push(`<text x="${x + 4}" y="${headerHeight - 34}" font-size="11" fill="#ef4444">今天</text>`)
    }

    const groups = Array.from(new Set(tasks.map((task) => task.group)))
    let legendX = padding
    groups.forEach((group) => {
      const color = tasks.find((task) => task.group === group)?.color ?? '#94a3b8'
      parts.push(`<rect x="${legendX}" y="${height - padding - 6}" width="10" height="10" rx="2" fill="${color}"/>`)
      parts.push(`<text x="${legendX + 15}" y="${height - padding + 3}" font-size="11" fill="${muted}">${escapeXml(group)}</text>`)
      legendX += 20 + group.length * 12
    })

    parts.push('</svg>')
    setSvg(parts.join(''))
  }

  const downloadSvg = () => {
    if (svg) downloadSvgFile(svg, 'gantt.svg')
  }

  const downloadPng = () => {
    if (svg) downloadSvgPng(svg, 'gantt.png', 2, theme === 'dark' ? '#0f172a' : '#ffffff')
  }

  return (
    <ToolLayout title="甘特图生成器" description="一行一个任务，粘贴任务名 / 开始 / 结束 / 分组，自动排出时间线并导出图片">
      <Panel title="任务清单" action={<span className="chip">{parsed.tasks.length} 个任务</span>}>
        <TextBox value={text} onChange={setText} rows={9} placeholder="任务名, 2026-01-06, 2026-01-09, 分组" />
        <div className="faint" style={{ fontSize: 12, marginTop: 8 }}>
          每行格式：任务名, 开始日期, 结束日期, 分组（逗号、制表符、竖线都能做分隔）
        </div>
        {parsed.errors.length > 0 && (
          <div style={{ marginTop: 10, fontSize: 12, color: 'var(--danger)' }}>
            {parsed.errors.slice(0, 4).map((error) => <div key={error}>{error}</div>)}
          </div>
        )}
      </Panel>

      <Panel title="样式">
        <div className="grid2">
          <Field label="图表标题">
            <Input value={title} onChange={setTitle} placeholder="项目排期" />
          </Field>
          <Field label="主题">
            <Select
              value={theme}
              onChange={setTheme}
              options={[
                { value: 'light', label: '浅色（放文档里）' },
                { value: 'dark', label: '深色（放演示稿）' },
              ]}
            />
          </Field>
          <Field label="行高">
            <Select
              value={String(rowHeight)}
              onChange={(value) => setRowHeight(Number(value))}
              options={[
                { value: '26', label: '紧凑 26px' },
                { value: '30', label: '标准 30px' },
                { value: '38', label: '宽松 38px' },
              ]}
            />
          </Field>
          <Field label="今天标记">
            <Select
              value={showToday}
              onChange={setShowToday}
              options={[
                { value: 'on', label: '显示红色今天线' },
                { value: 'off', label: '不显示' },
              ]}
            />
          </Field>
        </div>
        <div className="row" style={{ marginTop: 6 }}>
          <Button onClick={build} disabled={parsed.tasks.length === 0}>生成甘特图</Button>
          <Button variant="ghost" onClick={downloadSvg} disabled={!svg}>下载 SVG</Button>
          <Button variant="ghost" onClick={downloadPng} disabled={!svg}>下载 PNG（2x）</Button>
        </div>
      </Panel>

      <Panel title="预览">
        {svg ? (
          <div style={{ overflow: 'auto', border: '1px solid var(--border)', borderRadius: 10, background: 'var(--surface-2)', padding: 8 }}>
            <img src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`} alt="甘特图预览" style={{ display: 'block', maxWidth: '100%' }} />
          </div>
        ) : (
          <div className="faint" style={{ fontSize: 13 }}>填好任务后点「生成甘特图」</div>
        )}
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>结束日期当天算作最后一天，所以 1 天的任务也会画出可见宽度。</li>
          <li>分组决定颜色，同组任务自动同色，图例在底部按顺序排布。</li>
          <li>时间跨度长时会自动稀疏刻度，避免文字互相压住。</li>
          <li>PNG 导出按 2 倍分辨率渲染，贴进周报或演示稿不糊。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
