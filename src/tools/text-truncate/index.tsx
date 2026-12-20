import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented, Select, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

type Mode = 'char' | 'word' | 'byte'

const byteLen = (s: string) => new TextEncoder().encode(s).length

const lengthByMode = (s: string, mode: Mode) => {
  if (mode === 'char') return Array.from(s).length
  if (mode === 'byte') return byteLen(s)
  return s.trim() === '' ? 0 : s.trim().split(/\s+/).length
}

export default function TextTruncateTool() {
  const [text, setText] = useState('周五下午三点开产品评审会，请各位提前十分钟到会议室，带上本季度数据看板截图与竞品分析结论。')
  const [mode, setMode] = useState<Mode>('char')
  const [limit, setLimit] = useState('30')
  const [ellipsis, setEllipsis] = useState<'…' | '...' | ''>('…')
  const [keepWord, setKeepWord] = useState<'cut' | 'word'>('word')
  const toast = useToast()

  const result = useMemo(() => {
    const max = Math.round(Number(limit))
    if (!Number.isFinite(max) || max <= 0) return { ok: false as const, error: '上限需大于 0' }
    const total = lengthByMode(text, mode)
    const chars = Array.from(text)
    let acc = ''
    let used = 0
    if (mode === 'word') {
      const words = text.trim().split(/\s+/)
      const kept: string[] = []
      for (const w of words) {
        if (kept.length >= max) break
        kept.push(w)
      }
      acc = kept.join(' ')
      used = kept.length
    } else {
      for (const ch of chars) {
        const cost = mode === 'byte' ? byteLen(ch) : 1
        if (used + cost > max) break
        acc += ch
        used += cost
      }
    }
    if (keepWord === 'word' && mode !== 'word') {
      const lastSpace = Math.max(acc.lastIndexOf(' '), acc.lastIndexOf('，'), acc.lastIndexOf('。'), acc.lastIndexOf('、'))
      if (lastSpace > 0 && lastSpace > acc.length * 0.6) acc = acc.slice(0, lastSpace)
    }
    const truncated = used < total || acc !== text
    const output = truncated ? acc.trimEnd() + ellipsis : text
    return {
      ok: true as const,
      output, total, used,
      outLen: lengthByMode(output, mode),
      truncated,
      hasEllipsis: ellipsis !== '',
    }
  }, [text, mode, limit, ellipsis, keepWord])

  const textOut = result.ok ? result.output : result.error

  return (
    <ToolLayout
      title="文本截断工具"
      description="按字符数、词数或 UTF-8 字节数截断文本并加省略号，可选在词或标点边界处断开。"
    >
      <Panel title="输入">
        <Field label="原文">
          <TextBox value={text} onChange={setText} rows={5} placeholder="粘贴需要截断的文本" />
        </Field>
        <div className="grid2" style={{ marginTop: 12 }}>
          <Field label="截断口径">
            <Segmented
              value={mode}
              onChange={value => setMode(value as Mode)}
              options={[
                { value: 'char', label: '按字符' },
                { value: 'word', label: '按词数' },
                { value: 'byte', label: '按字节' },
              ]}
            />
          </Field>
          <Field label="上限">
            <Input value={limit} onChange={setLimit} type="number" min={1} step={1} ariaLabel="上限" />
          </Field>
          <Field label="省略号">
            <Segmented
              value={ellipsis}
              onChange={value => setEllipsis(value as '…' | '...' | '')}
              options={[
                { value: '…', label: '…' },
                { value: '...', label: '...' },
                { value: '', label: '不加' },
              ]}
            />
          </Field>
          <Field label="断开位置">
            <Select
              value={keepWord}
              onChange={value => setKeepWord(value as 'cut' | 'word')}
              options={[
                { value: 'word', label: '尽量在词 / 标点处断开' },
                { value: 'cut', label: '严格按上限硬切' },
              ]}
              ariaLabel="断开位置"
            />
          </Field>
        </div>
        {!result.ok && <div style={{ marginTop: 8, color: 'var(--danger)' }}>{result.error}</div>}
      </Panel>

      {result.ok && (
        <Panel title="统计">
          <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
            <span className="chip mono">原文 {result.total} {mode === 'char' ? '字符' : mode === 'word' ? '词' : '字节'}</span>
            <span className="chip mono">保留 {result.used}</span>
            <span className="chip chip-ok mono">输出长度 {result.outLen}</span>
            <span className="chip mono">{result.truncated ? '已截断' : '未超过上限'}</span>
          </div>
        </Panel>
      )}

      <Panel
        title="截断结果"
        action={
          <Button
            onClick={() => {
              void copyText(textOut)
              toast('已复制', 'success')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={textOut} rows={6} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>字符口径按 Unicode 码点计数，即 emoji 与生僻字计 1 个，而字符串 `length` 会把 emoji 算成 2。</li>
          <li>字节口径按 UTF-8：中文 3 字节、ASCII 1 字节、emoji 4 字节，适合限制数据库字段或短信长度。</li>
          <li>省略号也占用长度，若平台限制严格（如 60 字），可把上限减去省略号长度再截断。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
