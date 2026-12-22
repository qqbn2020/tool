import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'

const DEFAULT_WORDS = [
  '第一', '最好', '最佳', '顶级', '国家级', '最高级', '绝对', '百分百', '万能', '永久',
  '包治', '根治', '药到病除', '纯天然', '无副作用', '立刻见效', '稳赚', '保本', '零风险', '躺赚',
]

const SAMPLE = '本产品是行业内最好的选择，百分百有效，纯天然无副作用，收益稳定零风险，欢迎咨询。'

export default function SensitiveWordsTool() {
  const [text, setText] = useState(SAMPLE)
  const [dict, setDict] = useState(DEFAULT_WORDS.join('\n'))
  const [replaceWith, setReplaceWith] = useState('*')
  const [caseSensitive, setCaseSensitive] = useState(false)
  const toast = useToast()

  const words = useMemo(
    () => dict.split(/[\n,，、]/).map((w) => w.trim()).filter(Boolean).slice(0, 2000),
    [dict],
  )

  const matches = useMemo(() => {
    if (!text || words.length === 0) return []
    const flags = caseSensitive ? 'g' : 'gi'
    const hits: { word: string; index: number }[] = []
    for (const w of words) {
      const re = new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), flags)
      let m: RegExpExecArray | null
      while ((m = re.exec(text)) !== null) {
        hits.push({ word: m[0], index: m.index })
        if (m.index === re.lastIndex) re.lastIndex++
      }
    }
    return hits.sort((a, b) => a.index - b.index)
  }, [text, words, caseSensitive])

  const summary = useMemo(() => {
    const map = new Map<string, number>()
    for (const h of matches) map.set(h.word, (map.get(h.word) ?? 0) + 1)
    return [...map.entries()].sort((a, b) => b[1] - a[1])
  }, [matches])

  const cleaned = useMemo(() => {
    if (matches.length === 0) return text
    const flags = caseSensitive ? 'g' : 'gi'
    let out = text
    for (const w of words) {
      const re = new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), flags)
      out = out.replace(re, () => replaceWith || '')
    }
    return out
  }, [text, words, matches, replaceWith, caseSensitive])

  const highlighted = useMemo(() => {
    if (matches.length === 0) return ''
    const uniq = new Set(matches.map((m) => m.word))
    let out = text.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c] as string))
    for (const w of [...uniq].sort((a, b) => b.length - a.length)) {
      const re = new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), caseSensitive ? 'g' : 'gi')
      out = out.replace(re, (m) => `<mark style="background:#fee2e2;color:#b91c1c;padding:0 2px;border-radius:3px">${m}</mark>`)
    }
    return out.replace(/\n/g, '<br>')
  }, [text, matches, caseSensitive])

  return (
    <ToolLayout description="用自定义词表检查文案里的极限词、绝对化用语与违禁表述，可一键替换。词表与文本都只在本地处理">
      <Panel title="待检测文本">
        <TextBox value={text} onChange={setText} rows={7} mono={false} placeholder="粘贴要检查的文案…" />
      </Panel>

      <Panel title="敏感词表" action={<span className="chip">{words.length} 个词</span>}>
        <TextBox value={dict} onChange={setDict} rows={6} mono={false} placeholder="一行一个，也支持逗号分隔" />
        <div className="grid2" style={{ marginTop: 12 }}>
          <Field label="替换字符">
            <Input value={replaceWith} onChange={setReplaceWith} placeholder="留空表示直接删除" />
          </Field>
          <Field label="区分大小写">
            <label className="row" style={{ gap: 8, alignItems: 'center' }}>
              <input type="checkbox" checked={caseSensitive} onChange={(e) => setCaseSensitive(e.target.checked)} />
              <span className="faint">{caseSensitive ? '区分' : '不区分'}</span>
            </label>
          </Field>
        </div>
        <div className="row" style={{ gap: 8, marginTop: 12 }}>
          <Button variant="ghost" onClick={() => setDict(DEFAULT_WORDS.join('\n'))}>恢复默认词表</Button>
          <Button variant="ghost" onClick={() => setDict('')}>清空词表</Button>
        </div>
      </Panel>

      <Panel title="检测结果" action={<span className="chip">{matches.length} 处</span>}>
        {matches.length === 0 ? (
          <p className="faint" style={{ margin: 0 }}>没有命中词表里的任何词。注意这只是基于你提供词表的字面匹配，不等同于平台审核结论。</p>
        ) : (
          <>
            <div
              style={{ padding: 12, border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', background: 'var(--surface-2)', lineHeight: 1.8, maxHeight: 260, overflow: 'auto' }}
              dangerouslySetInnerHTML={{ __html: highlighted }}
            />
            <p className="faint" style={{ marginTop: 10 }}>
              {summary.map(([w, n]) => `${w}（${n} 次）`).join('、')}
            </p>
          </>
        )}
      </Panel>

      {matches.length > 0 && (
        <Panel title="替换后文本" action={
          <Button variant="ghost" onClick={() => { void navigator.clipboard.writeText(cleaned); toast('已复制', 'success') }}>复制</Button>
        }>
          <ResultBox value={cleaned} rows={8} />
        </Panel>
      )}
    </ToolLayout>
  )
}
