import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

export default function CornellNotesTool() {
  const [topic, setTopic] = useState('React useEffect 清理函数')
  const [cues, setCues] = useState('为什么需要清理？\n清理函数何时执行？\n依赖数组变化时会发生什么？')
  const [notes, setNotes] = useState('effect 返回的函数会在组件卸载前执行\n依赖变化时先执行上一次的清理，再执行新的 effect\n漏写依赖会导致订阅泄漏、定时器重复')
  const [summary, setSummary] = useState('清理函数是副作用生命周期的闭环，必须在依赖变化与卸载两个时机被正确触发。')
  const toast = useToast()

  const outputs = useMemo(() => {
    const cueList = cues.split('\n').map(s => s.trim()).filter(Boolean)
    const noteList = notes.split('\n').map(s => s.trim()).filter(Boolean)
    const plain: string[] = []
    plain.push(`【主题】${topic || '（未填）'}`)
    plain.push('')
    plain.push('【线索问题】')
    if (cueList.length === 0) plain.push('  （无）')
    cueList.forEach((c, i) => plain.push(`  ${i + 1}. ${c}`))
    plain.push('')
    plain.push('【笔记】')
    if (noteList.length === 0) plain.push('  （无）')
    noteList.forEach(n => plain.push(`  · ${n}`))
    plain.push('')
    plain.push('【总结】')
    plain.push(`  ${summary.trim() || '（未填）'}`)
    plain.push('')
    plain.push('【复习提示】')
    plain.push(`  24 小时内回顾一次，7 天后用线索栏遮住笔记自测。`)

    const markdown = [
      `# ${topic || '未命名笔记'}`,
      '',
      '## 线索问题',
      ...(cueList.length ? cueList.map((c, i) => `${i + 1}. ${c}`) : ['-']),
      '',
      '## 笔记',
      ...(noteList.length ? noteList.map(n => `- ${n}`) : ['-']),
      '',
      '## 总结',
      summary.trim() || '-',
      '',
      '> 复习节奏：24 小时内回顾，7 天后遮住笔记自测。',
    ].join('\n')

    return { plain: plain.join('\n'), markdown, cueCount: cueList.length, noteCount: noteList.length }
  }, [topic, cues, notes, summary])

  return (
    <ToolLayout
      title="康奈尔笔记模板"
      description="按「线索—笔记—总结」三区分栏整理学习内容，一键导出纯文本或 Markdown。"
    >
      <Panel title="内容">
        <Field label="主题">
          <Input value={topic} onChange={setTopic} placeholder="这节课 / 这本书的主题" ariaLabel="主题" />
        </Field>
        <div className="grid2" style={{ marginTop: 12 }}>
          <Field label="线索栏（每行一个问题）" hint="看完笔记后自测用">
            <TextBox value={cues} onChange={setCues} rows={6} placeholder="为什么需要清理？" />
          </Field>
          <Field label="笔记栏（每行一个要点）">
            <TextBox value={notes} onChange={setNotes} rows={6} placeholder="effect 返回的函数会在卸载前执行" />
          </Field>
        </div>
        <Field label="总结栏">
          <TextBox value={summary} onChange={setSummary} rows={3} placeholder="用两三句话概括核心结论" />
        </Field>
      </Panel>

      <Panel title="版面预览">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 10 }}>
          <div style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', padding: 10, background: 'var(--surface-2)' }}>
            <div className="faint" style={{ fontSize: 12, marginBottom: 6 }}>线索 {outputs.cueCount} 条</div>
            {cues.split('\n').filter(s => s.trim()).map((c, i) => (
              <div key={i} style={{ fontSize: 13, padding: '3px 0', borderBottom: '1px dashed var(--border)' }}>{c}</div>
            ))}
          </div>
          <div style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', padding: 10 }}>
            <div className="faint" style={{ fontSize: 12, marginBottom: 6 }}>笔记 {outputs.noteCount} 条</div>
            {notes.split('\n').filter(s => s.trim()).map((n, i) => (
              <div key={i} style={{ fontSize: 13, padding: '3px 0' }}>· {n}</div>
            ))}
          </div>
        </div>
        <div style={{ marginTop: 10, borderTop: '2px solid var(--border-strong)', paddingTop: 8, fontSize: 13 }}>
          <span className="faint">总结：</span>{summary || '（未填）'}
        </div>
      </Panel>

      <Panel
        title="导出纯文本"
        action={
          <Button
            onClick={() => {
              void copyText(outputs.plain)
              toast('已复制纯文本', 'success')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={outputs.plain} rows={12} />
      </Panel>

      <Panel
        title="导出 Markdown"
        action={
          <Button
            onClick={() => {
              void copyText(outputs.markdown)
              toast('已复制 Markdown', 'success')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={outputs.markdown} rows={12} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>康奈尔三区：右侧记要点，左侧写可自测的问题，底部用两三句话总结。</li>
          <li>线索栏不要抄概念定义，要写成能直接问自己的问题，复习时遮住右侧作答。</li>
          <li>总结栏是提炼而非重复，写不出总结通常说明这块还没真正理解。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
