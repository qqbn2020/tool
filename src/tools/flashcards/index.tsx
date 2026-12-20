import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

interface Card { id: number; front: string; back: string; level: 0 | 1 | 2 }

const initial: Card[] = [
  { id: 1, front: 'serendipity', back: '意外发现珍奇事物的运气', level: 0 },
  { id: 2, front: 'ubiquitous', back: '无处不在的', level: 0 },
  { id: 3, front: 'resilient', back: '有韧性的；能恢复的', level: 1 },
]

const levelLabel = ['生疏', '一般', '熟悉']

export default function FlashcardsTool() {
  const [cards, setCards] = useState<Card[]>(initial)
  const [front, setFront] = useState('')
  const [back, setBack] = useState('')
  const [index, setIndex] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [filter, setFilter] = useState<'all' | '0' | '1' | '2'>('all')
  const toast = useToast()

  const visible = useMemo(() => {
    if (filter === 'all') return cards
    return cards.filter(c => c.level === Number(filter))
  }, [cards, filter])

  const current = visible[Math.min(index, Math.max(0, visible.length - 1))]
  const stats = useMemo(() => ({
    total: cards.length,
    fresh: cards.filter(c => c.level === 0).length,
    mid: cards.filter(c => c.level === 1).length,
    known: cards.filter(c => c.level === 2).length,
  }), [cards])

  const add = () => {
    const f = front.trim()
    const b = back.trim()
    if (!f || !b) {
      toast('正面和背面都要填写', 'error')
      return
    }
    setCards(prev => [{ id: Date.now(), front: f, back: b, level: 0 }, ...prev])
    setFront('')
    setBack('')
    setIndex(0)
    setFlipped(false)
    toast('已添加', 'success')
  }

  const mark = (level: 0 | 1 | 2) => {
    if (!current) return
    setCards(prev => prev.map(c => (c.id === current.id ? { ...c, level } : c)))
    setFlipped(false)
    setIndex(i => (i + 1) % Math.max(1, visible.length))
  }

  const report = useMemo(() => {
    const lines: string[] = []
    lines.push(`词卡共 ${stats.total} 张：生疏 ${stats.fresh}、一般 ${stats.mid}、熟悉 ${stats.known}`)
    lines.push('')
    for (const c of cards) lines.push(`[${levelLabel[c.level]}] ${c.front} — ${c.back}`)
    return lines.join('\n')
  }, [cards, stats])

  return (
    <ToolLayout
      title="单词卡片闪卡"
      description="本地添加词卡，点击翻面自测并按熟悉度标记，可按状态筛选复习。数据只保存在当前页面。"
    >
      <Panel title="添加词卡">
        <div className="grid2">
          <Field label="正面（词 / 问题）">
            <Input value={front} onChange={setFront} placeholder="例如 ubiquitous" ariaLabel="正面" />
          </Field>
          <Field label="背面（释义 / 答案）">
            <Input value={back} onChange={setBack} placeholder="例如 无处不在的" ariaLabel="背面" />
          </Field>
        </div>
        <div className="row" style={{ marginTop: 12 }}>
          <Button onClick={add} variant="primary">添加</Button>
        </div>
      </Panel>

      <Panel title="复习">
        <Segmented
          value={filter}
          onChange={value => {
            setFilter(value as 'all' | '0' | '1' | '2')
            setIndex(0)
            setFlipped(false)
          }}
          options={[
            { value: 'all', label: `全部 ${stats.total}` },
            { value: '0', label: `生疏 ${stats.fresh}` },
            { value: '1', label: `一般 ${stats.mid}` },
            { value: '2', label: `熟悉 ${stats.known}` },
          ]}
        />
        {current ? (
          <div style={{ marginTop: 16 }}>
            <div
              onClick={() => setFlipped(v => !v)}
              style={{
                minHeight: 140,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 10,
                padding: 20,
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-md)',
                background: 'var(--surface-2)',
                cursor: 'pointer',
                textAlign: 'center',
              }}
            >
              <div style={{ fontSize: 24, fontWeight: 600 }}>{current.front}</div>
              <div style={{ color: 'var(--text-muted)' }}>{flipped ? current.back : '点击卡片翻面'}</div>
              <div className="chip">{levelLabel[current.level]}</div>
            </div>
            <div className="row" style={{ marginTop: 12, gap: 8, flexWrap: 'wrap' }}>
              <Button onClick={() => mark(0)}>生疏</Button>
              <Button onClick={() => mark(1)}>一般</Button>
              <Button onClick={() => mark(2)} variant="primary">熟悉</Button>
              <Button onClick={() => { setFlipped(false); setIndex(i => (i + 1) % Math.max(1, visible.length)) }} variant="ghost">跳过</Button>
            </div>
            <div className="faint" style={{ marginTop: 8, fontSize: 13 }}>
              第 {Math.min(index + 1, visible.length)} / {visible.length} 张
            </div>
          </div>
        ) : (
          <div className="faint" style={{ marginTop: 12 }}>该分类下暂无卡片，先添加或切换筛选。</div>
        )}
      </Panel>

      <Panel
        title="词卡列表"
        action={
          <Button
            onClick={() => {
              void copyText(report)
              toast('已复制', 'success')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={report} rows={10} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>翻面后按「生疏 / 一般 / 熟悉」标记，卡片会自动跳到下一张。</li>
          <li>数据仅存在当前页面状态里，刷新会恢复示例卡片，适合临时自测。</li>
          <li>需要长期保存请用「复制」把词表导出，再粘回正面背面批量维护。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
