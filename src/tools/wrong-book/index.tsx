import { useEffect, useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Segmented, Select, TextBox } from '../../shared/components/Controls'

interface Item {
  id: number
  subject: string
  question: string
  answer: string
  mastered: boolean
}

const KEY = 'toolhub-wrong-book'
const SUBJECTS = ['数学', '语文', '英语', '物理', '化学', '生物', '历史', '地理', '政治', '其他']

const load = (): Item[] => {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as Item[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export default function WrongBookTool() {
  const [items, setItems] = useState<Item[]>(load)
  const [subject, setSubject] = useState('数学')
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState('')
  const [filter, setFilter] = useState<'all' | 'todo' | 'done'>('all')

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(items))
    } catch {
      /* 忽略 */
    }
  }, [items])

  const add = () => {
    if (!question.trim()) return
    setItems((prev) => [{ id: Date.now(), subject, question: question.trim(), answer: answer.trim(), mastered: false }, ...prev])
    setQuestion('')
    setAnswer('')
  }

  const shown = useMemo(
    () => items.filter((item) => (filter === 'all' ? true : filter === 'todo' ? !item.mastered : item.mastered)),
    [items, filter],
  )

  const exportTxt = () => {
    const text = shown
      .map((item, index) => (index + 1) + '. [' + item.subject + '] ' + item.question + '\n答案：' + (item.answer || '未填写'))
      .join('\n\n')
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = '错题本.txt'
    link.click()
  }

  const total = items.length
  const mastered = items.filter((item) => item.mastered).length

  return (
    <ToolLayout description="把做错的题记下来，标好答案与是否掌握，随时筛选复习，可导出成文本打印">
      <Panel title="录入错题">
        <div className="row" style={{ gap: 14, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="科目" inline>
            <Select value={subject} onChange={setSubject} options={SUBJECTS.map((item) => ({ value: item, label: item }))} ariaLabel="科目" />
          </Field>
        </div>
        <div className="stack" style={{ gap: 10, marginTop: 12 }}>
          <TextBox value={question} onChange={setQuestion} rows={3} placeholder="粘贴题目（支持多行）" />
          <TextBox value={answer} onChange={setAnswer} rows={2} placeholder="正确答案与解析（可空）" />
        </div>
        <div className="row" style={{ gap: 10, marginTop: 12 }}>
          <Button onClick={add} disabled={!question.trim()}>加入错题本</Button>
          <Button variant="ghost" onClick={exportTxt} disabled={shown.length === 0}>导出文本</Button>
          <span className="chip">共 {total} 题 · 已掌握 {mastered}</span>
        </div>
      </Panel>

      <Panel title="错题列表">
        <div className="row" style={{ gap: 8, marginBottom: 12 }}>
          <Segmented value={filter} onChange={(value) => setFilter(value)} options={[{ value: 'all', label: '全部' }, { value: 'todo', label: '未掌握' }, { value: 'done', label: '已掌握' }]} />
        </div>
        {shown.length === 0 && <p className="faint" style={{ margin: 0 }}>还没有错题。</p>}
        <div className="stack" style={{ gap: 10 }}>
          {shown.map((item) => (
            <div key={item.id} style={{ border: '1px solid var(--border)', borderRadius: 10, padding: 12, background: item.mastered ? 'var(--surface-2)' : 'transparent' }}>
              <div className="row" style={{ gap: 8, justifyContent: 'space-between', flexWrap: 'wrap' }}>
                <span className="chip">{item.subject}</span>
                <div className="row" style={{ gap: 8 }}>
                  <button type="button" className="chip" style={{ cursor: 'pointer' }} onClick={() => setItems((prev) => prev.map((row) => (row.id === item.id ? { ...row, mastered: !row.mastered } : row)))}>
                    {item.mastered ? '标记未掌握' : '标记已掌握'}
                  </button>
                  <button type="button" className="chip" style={{ cursor: 'pointer' }} onClick={() => setItems((prev) => prev.filter((row) => row.id !== item.id))}>删除</button>
                </div>
              </div>
              <p style={{ margin: '10px 0 6px', whiteSpace: 'pre-wrap', fontSize: 13.5, lineHeight: 1.8 }}>{item.question}</p>
              {item.answer && <p className="faint" style={{ margin: 0, whiteSpace: 'pre-wrap', fontSize: 12.5, lineHeight: 1.8 }}>答案：{item.answer}</p>}
            </div>
          ))}
        </div>
      </Panel>

      <Panel title="科目说明">
        <p className="faint" style={{ margin: 0, lineHeight: 1.8, fontSize: 12.5 }}>
          快速录入默认给数学、语文、英语、物理四科，其他科目可在录入后自行归类；数据保存在本机浏览器，换设备不会同步，重要错题记得先导出文本。
        </p>
      </Panel>
    </ToolLayout>
  )
}
