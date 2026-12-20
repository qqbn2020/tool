import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const splitRow = (line: string) =>
  line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map(c => c.trim())

export default function MdTableToListTool() {
  const [input, setInput] = useState('| 名称 | 价格 | 数量 |\n| --- | ---: | :---: |\n| 苹果 | 12.5 | 3 |\n| 香蕉 | 8 | 5 |')
  const [mode, setMode] = useState<'list' | 'table'>('list')
  const [style, setStyle] = useState<'bullet' | 'def'>('bullet')
  const toast = useToast()

  const result = useMemo(() => {
    const lines = input.replace(/\r\n?/g, '\n').split('\n').filter(l => l.trim())
    if (mode === 'list') {
      if (!lines.length) return { ok: false as const, error: '请粘贴 Markdown 表格' }
      const header = splitRow(lines[0])
      const bodyStart = /^[\s|:-]+$/.test(lines[1] ?? '') ? 2 : 1
      const rows = lines.slice(bodyStart).map(splitRow)
      if (!rows.length) return { ok: false as const, error: '没有解析到数据行' }
      const out: string[] = []
      rows.forEach((r, idx) => {
        out.push(`- **${r[0] || `第 ${idx + 1} 行`}**`)
        for (let i = 1; i < header.length; i++) {
          out.push(`  - ${header[i]}: ${r[i] ?? ''}`)
        }
      })
      const listText =
        style === 'bullet'
          ? out.join('\n')
          : rows
              .map(r => {
                const fields = header.slice(1).map((h, i) => `${h}: ${r[i + 1] ?? ''}`).join('；')
                return `${r[0] || '—'}：${fields}`
              })
              .join('\n')
      return { ok: true as const, header, rows, text: listText, colCount: header.length }
    }
    // 列表 → 表格
    const items = lines.filter(l => /^[-*+]\s+/.test(l.trim())).map(l => l.replace(/^\s*[-*+]\s+/, '').trim())
    if (!items.length) return { ok: false as const, error: '请粘贴以 - 开头的列表' }
    const parsed = items.map(it => {
      const m = /^(.+?)[:：]\s*(.+)$/.exec(it)
      return m ? { key: m[1].trim(), value: m[2].trim() } : { key: it, value: '' }
    })
    const width = 3
    const table = [`| 项目 | 值 | 备注 |`, `| --- | --- | --- |`]
    for (const p of parsed) table.push(`| ${p.key} | ${p.value} |  |`)
    while (table.length < width + 2) table.push('|  |  |  |')
    return { ok: true as const, header: ['项目', '值', '备注'], rows: parsed.map(p => [p.key, p.value, '']), text: table.join('\n'), colCount: 3 }
  }, [input, mode, style])

  return (
    <ToolLayout title="Markdown 表格转列表" description="Markdown 表格与「字段名: 值」列表互转，适合把表格改写成条目或反向整理。">
      <Panel title="方向">
        <Segmented
          value={mode}
          onChange={v => setMode(v as 'list' | 'table')}
          options={[
            { value: 'list', label: '表格 → 列表' },
            { value: 'table', label: '列表 → 表格' },
          ]}
        />
        {mode === 'list' && (
          <div className="row" style={{ gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
            <Button variant={style === 'bullet' ? 'primary' : 'ghost'} onClick={() => setStyle('bullet')}>嵌套列表</Button>
            <Button variant={style === 'def' ? 'primary' : 'ghost'} onClick={() => setStyle('def')}>单行条目</Button>
          </div>
        )}
      </Panel>

      <Panel title="输入">
        <TextBox value={input} onChange={setInput} rows={10} />
        {!result.ok && <div style={{ marginTop: 8, color: 'var(--danger)' }}>{result.error}</div>}
      </Panel>

      {result.ok && (
        <Panel title="解析结果">
          <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
            <span className="chip chip-ok mono">{result.rows.length} 行</span>
            <span className="chip mono">{result.colCount} 列</span>
          </div>
          <div className="faint" style={{ marginTop: 8 }}>表头：{result.header.join(' · ')}</div>
        </Panel>
      )}

      <Panel
        title="转换结果"
        action={
          <Button
            onClick={() => {
              void copyText(result.ok ? result.text : '')
              toast('已复制', 'success')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={result.ok ? result.text : ''} rows={16} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>表格 → 列表会用第一列作为条目标题，其余列变成「字段名: 值」的子项。</li>
          <li>分隔行（| --- |）会自动识别并跳过，对齐标记不影响解析。</li>
          <li>列表 → 表格按「键：值」拆分，没有冒号的行会整行放进「项目」列。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
