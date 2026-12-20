import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

interface Verb { base: string; past: string; pp: string; cn: string }

const verbs: Verb[] = [
  { base: 'be', past: 'was/were', pp: 'been', cn: '是' },
  { base: 'begin', past: 'began', pp: 'begun', cn: '开始' },
  { base: 'break', past: 'broke', pp: 'broken', cn: '打破' },
  { base: 'bring', past: 'brought', pp: 'brought', cn: '带来' },
  { base: 'build', past: 'built', pp: 'built', cn: '建造' },
  { base: 'buy', past: 'bought', pp: 'bought', cn: '买' },
  { base: 'catch', past: 'caught', pp: 'caught', cn: '抓住' },
  { base: 'choose', past: 'chose', pp: 'chosen', cn: '选择' },
  { base: 'come', past: 'came', pp: 'come', cn: '来' },
  { base: 'cut', past: 'cut', pp: 'cut', cn: '切' },
  { base: 'do', past: 'did', pp: 'done', cn: '做' },
  { base: 'draw', past: 'drew', pp: 'drawn', cn: '画' },
  { base: 'drink', past: 'drank', pp: 'drunk', cn: '喝' },
  { base: 'drive', past: 'drove', pp: 'driven', cn: '驾驶' },
  { base: 'eat', past: 'ate', pp: 'eaten', cn: '吃' },
  { base: 'fall', past: 'fell', pp: 'fallen', cn: '落下' },
  { base: 'feel', past: 'felt', pp: 'felt', cn: '感觉' },
  { base: 'find', past: 'found', pp: 'found', cn: '找到' },
  { base: 'fly', past: 'flew', pp: 'flown', cn: '飞' },
  { base: 'forget', past: 'forgot', pp: 'forgotten', cn: '忘记' },
  { base: 'get', past: 'got', pp: 'got/gotten', cn: '得到' },
  { base: 'give', past: 'gave', pp: 'given', cn: '给' },
  { base: 'go', past: 'went', pp: 'gone', cn: '去' },
  { base: 'grow', past: 'grew', pp: 'grown', cn: '生长' },
  { base: 'have', past: 'had', pp: 'had', cn: '有' },
  { base: 'hear', past: 'heard', pp: 'heard', cn: '听见' },
  { base: 'hold', past: 'held', pp: 'held', cn: '握住' },
  { base: 'keep', past: 'kept', pp: 'kept', cn: '保持' },
  { base: 'know', past: 'knew', pp: 'known', cn: '知道' },
  { base: 'lead', past: 'led', pp: 'led', cn: '领导' },
  { base: 'leave', past: 'left', pp: 'left', cn: '离开' },
  { base: 'lend', past: 'lent', pp: 'lent', cn: '借出' },
  { base: 'lose', past: 'lost', pp: 'lost', cn: '丢失' },
  { base: 'make', past: 'made', pp: 'made', cn: '制作' },
  { base: 'mean', past: 'meant', pp: 'meant', cn: '意味着' },
  { base: 'meet', past: 'met', pp: 'met', cn: '遇见' },
  { base: 'pay', past: 'paid', pp: 'paid', cn: '支付' },
  { base: 'put', past: 'put', pp: 'put', cn: '放' },
  { base: 'read', past: 'read', pp: 'read', cn: '读' },
  { base: 'ride', past: 'rode', pp: 'ridden', cn: '骑' },
  { base: 'ring', past: 'rang', pp: 'rung', cn: '响铃' },
  { base: 'rise', past: 'rose', pp: 'risen', cn: '上升' },
  { base: 'run', past: 'ran', pp: 'run', cn: '跑' },
  { base: 'say', past: 'said', pp: 'said', cn: '说' },
  { base: 'see', past: 'saw', pp: 'seen', cn: '看见' },
  { base: 'sell', past: 'sold', pp: 'sold', cn: '卖' },
  { base: 'send', past: 'sent', pp: 'sent', cn: '发送' },
  { base: 'set', past: 'set', pp: 'set', cn: '设置' },
  { base: 'sing', past: 'sang', pp: 'sung', cn: '唱' },
  { base: 'sit', past: 'sat', pp: 'sat', cn: '坐' },
  { base: 'sleep', past: 'slept', pp: 'slept', cn: '睡' },
  { base: 'speak', past: 'spoke', pp: 'spoken', cn: '说' },
  { base: 'spend', past: 'spent', pp: 'spent', cn: '花费' },
  { base: 'stand', past: 'stood', pp: 'stood', cn: '站' },
  { base: 'swim', past: 'swam', pp: 'swum', cn: '游泳' },
  { base: 'take', past: 'took', pp: 'taken', cn: '拿' },
  { base: 'teach', past: 'taught', pp: 'taught', cn: '教' },
  { base: 'tell', past: 'told', pp: 'told', cn: '告诉' },
  { base: 'think', past: 'thought', pp: 'thought', cn: '想' },
  { base: 'throw', past: 'threw', pp: 'thrown', cn: '扔' },
  { base: 'understand', past: 'understood', pp: 'understood', cn: '理解' },
  { base: 'wake', past: 'woke', pp: 'woken', cn: '醒来' },
  { base: 'wear', past: 'wore', pp: 'worn', cn: '穿' },
  { base: 'win', past: 'won', pp: 'won', cn: '赢' },
  { base: 'write', past: 'wrote', pp: 'written', cn: '写' },
]

export default function IrregularVerbsTool() {
  const [query, setQuery] = useState('')
  const [mode, setMode] = useState<'en' | 'cn'>('en')
  const toast = useToast()

  const list = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return verbs
    return verbs.filter(v => (mode === 'en'
      ? v.base.includes(q) || v.past.includes(q) || v.pp.includes(q)
      : v.cn.includes(query.trim())))
  }, [query, mode])

  const text = useMemo(() => list.map(v => `${v.base}\t${v.past}\t${v.pp}\t${v.cn}`).join('\n'), [list])

  return (
    <ToolLayout
      title="英语不规则动词表"
      description="收录 65 个高频不规则动词的原形、过去式与过去分词，支持英文或中文反查。"
    >
      <Panel title="查询">
        <div className="grid2">
          <Field label="关键词">
            <Input value={query} onChange={setQuery} placeholder="如 write / wrote / 写" ariaLabel="关键词" />
          </Field>
          <Field label="搜索范围">
            <Segmented
              value={mode}
              onChange={value => setMode(value as 'en' | 'cn')}
              options={[
                { value: 'en', label: '英文' },
                { value: 'cn', label: '中文' },
              ]}
            />
          </Field>
        </div>
      </Panel>

      <Panel title={`结果（${list.length} 个）`}>
        <table className="data-table">
          <thead>
            <tr><th>原形</th><th>过去式</th><th>过去分词</th><th>释义</th></tr>
          </thead>
          <tbody>
            {list.map(v => (
              <tr key={v.base}>
                <td className="mono">{v.base}</td>
                <td className="mono">{v.past}</td>
                <td className="mono">{v.pp}</td>
                <td className="faint">{v.cn}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      <Panel
        title="词表文本"
        action={
          <Button
            onClick={() => {
              void copyText(text)
              toast('已复制', 'success')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={text} rows={12} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>按 ABC / ABB / AAA 三类记忆更快：begin-began-begun（ABC）、buy-bought-bought（ABB）、cut-cut-cut（AAA）。</li>
          <li>read 的过去式拼写相同但读音变为 /red/，书写时不会体现差异。</li>
          <li>get 的过去分词美式为 gotten、英式为 got，两种都可接受。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
