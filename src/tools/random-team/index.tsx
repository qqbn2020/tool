import { useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const SAMPLE = `张三
李四
王五
赵六
钱七
孙八
周九
吴十
郑一
冯二`

const shuffle = <T,>(items: T[]): T[] => {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    const temp = copy[i]
    copy[i] = copy[j]
    copy[j] = temp
  }
  return copy
}

export default function RandomTeamTool() {
  const [raw, setRaw] = useState(SAMPLE)
  const [mode, setMode] = useState<'groups' | 'size'>('groups')
  const [groupCount, setGroupCount] = useState('3')
  const [groupSize, setGroupSize] = useState('3')
  const [unique, setUnique] = useState<'on' | 'off'>('on')
  const [groups, setGroups] = useState<string[][]>([])
  const [seedNote, setSeedNote] = useState('')
  const toast = useToast()

  const names = (() => {
    const list = raw
      .split(/\n/)
      .map((line) => line.trim())
      .filter(Boolean)
    return unique === 'on' ? [...new Set(list)] : list
  })()

  const draw = () => {
    if (!names.length) {
      toast('名单是空的', 'error')
      return
    }
    const pool = shuffle(names)
    const target =
      mode === 'groups'
        ? Math.max(1, Math.min(pool.length, Number(groupCount) || 1))
        : Math.max(1, Math.ceil(pool.length / Math.max(1, Number(groupSize) || 1)))
    const buckets: string[][] = Array.from({ length: target }, () => [])
    pool.forEach((name, index) => {
      buckets[index % target].push(name)
    })
    const average = (pool.length / target).toFixed(1)
    setGroups(buckets.map((items) => shuffle(items)))
    setSeedNote(`${pool.length} 人 / ${target} 组，平均 ${average} 人每组`)
    toast('已重新抽签', 'success')
  }

  const text = groups.map((items, index) => `第 ${index + 1} 组（${items.length} 人）：${items.join('、')}`).join('\n')

  return (
    <ToolLayout title="随机分组抽签" description="团建、值班、比赛分组，用 Fisher-Yates 洗牌保证每人概率相同">
      <Panel title="名单">
        <TextBox value={raw} onChange={setRaw} rows={10} placeholder="每行一个名字" />
        <div className="row" style={{ marginTop: 12, gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Segmented
            value={mode}
            onChange={(value) => setMode(value as 'groups' | 'size')}
            options={[
              { value: 'groups', label: '按组数分' },
              { value: 'size', label: '按每组人数分' },
            ]}
          />
          {mode === 'groups' ? (
            <Field label="组数" inline>
              <Input value={groupCount} onChange={setGroupCount} type="number" min={1} ariaLabel="组数" style={{ width: 90 }} />
            </Field>
          ) : (
            <Field label="每组人数" inline>
              <Input value={groupSize} onChange={setGroupSize} type="number" min={1} ariaLabel="每组人数" style={{ width: 90 }} />
            </Field>
          )}
          <Segmented
            value={unique}
            onChange={(value) => setUnique(value as 'on' | 'off')}
            options={[
              { value: 'on', label: '自动去重' },
              { value: 'off', label: '保留重复' },
            ]}
          />
          <Button onClick={draw}>开始抽签</Button>
        </div>
        <p className="faint" style={{ marginTop: 8 }}>当前 {names.length} 人{unique === 'on' && names.length !== raw.split('\n').filter((line) => line.trim()).length ? '（已去重）' : ''}</p>
      </Panel>

      <Panel
        title="结果"
        action={
          <Button variant="ghost" disabled={!groups.length} onClick={() => copyText(text).then((ok) => toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error'))}>
            复制
          </Button>
        }
      >
        {groups.length === 0 ? (
          <p className="faint" style={{ margin: 0 }}>点「开始抽签」生成分组结果</p>
        ) : (
          <div className="grid2" style={{ gap: 12 }}>
            {groups.map((items, index) => (
              <div key={index} style={{ padding: '12px 14px', background: 'var(--surface-2)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
                <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginBottom: 6 }}>第 {index + 1} 组 · {items.length} 人</div>
                <div style={{ fontSize: 14, lineHeight: 1.9 }}>{items.join('、')}</div>
              </div>
            ))}
          </div>
        )}
        {seedNote && <p className="faint" style={{ marginTop: 10 }}>{seedNote}</p>}
      </Panel>

      <Panel title="纯文本结果">
        <ResultBox value={text} rows={8} placeholder="先生成再复制" />
      </Panel>
    </ToolLayout>
  )
}
