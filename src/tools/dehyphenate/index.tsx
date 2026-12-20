import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const SENTENCE_END = /[。！？!?；;：:…"'”）)]$/

const joinLine = (prev: string, next: string, hyphen: boolean, cjk: boolean) => {
  if (hyphen) {
    // 行尾连字符：去掉连字符后直接拼接（英文单词被断开）
    return `${prev.replace(/[-‐‑–—]$/, '')}${next}`
  }
  if (cjk) {
    // 中文之间直接拼接，不加空格
    return prev + next
  }
  return `${prev} ${next}`
}

export default function DehyphenateTool() {
  const [input, setInput] = useState(
    'This is a long paragraph that was cop-\nied from a PDF and got broken in the mid-\ndle of words.\n\nThe second paragraph starts here and\ncontinues on another line.\n\n这是一个从 PDF 复制出来的中文段落，\n结果被硬换行切断了。'
  )
  const [mode, setMode] = useState<'smart' | 'all' | 'paragraph'>('smart')
  const [keepBlank, setKeepBlank] = useState(true)
  const toast = useToast()

  const result = useMemo(() => {
    const rawLines = input.replace(/\r\n?/g, '\n').split('\n')
    const out: string[] = []
    let joined = 0
    let hyphenFixed = 0
    let paragraphs = 0
    for (let i = 0; i < rawLines.length; i++) {
      const line = rawLines[i].trimEnd()
      const isBlank = line.trim() === ''
      if (isBlank) {
        if (keepBlank) {
          if (out.length && out[out.length - 1] !== '') {
            out.push('')
            paragraphs++
          }
        }
        continue
      }
      if (!out.length || out[out.length - 1] === '') {
        out.push(line)
        continue
      }
      const prev = out[out.length - 1]
      const shouldJoin =
        mode === 'all' ||
        (mode === 'paragraph' ? true : !SENTENCE_END.test(prev))
      if (!shouldJoin) {
        out.push(line)
        continue
      }
      const hyphen = /[-‐‑–—]$/.test(prev) && /^[a-z]/.test(line)
      const cjkBoundary = /[\u4e00-\u9fa5]$/.test(prev) || /^[\u4e00-\u9fa5]/.test(line)
      out[out.length - 1] = joinLine(prev, line.trimStart(), hyphen, cjkBoundary)
      joined++
      if (hyphen) hyphenFixed++
    }
    if (out.length && out[out.length - 1] === '') out.pop()
    const paragraphsFinal = out.filter(l => l !== '').length
    return { text: out.join('\n'), joined, hyphenFixed, lines: rawLines.filter(l => l.trim()).length, paragraphs: paragraphsFinal, removed: rawLines.length - out.length }
  }, [input, mode, keepBlank])

  return (
    <ToolLayout title="断行合并修复" description="把 PDF / OCR 复制出来的硬换行合并成段落，自动修复行尾连字符断词。" >
      <Panel title="合并策略">
        <Segmented
          value={mode}
          onChange={v => setMode(v as 'smart' | 'all' | 'paragraph')}
          options={[
            { value: 'smart', label: '智能（遇句末不合并）' },
            { value: 'paragraph', label: '按段落合并' },
            { value: 'all', label: '全部合并成一行' },
          ]}
        />
        <div className="row" style={{ gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
          <Button variant={keepBlank ? 'primary' : 'ghost'} onClick={() => setKeepBlank(v => !v)}>
            {keepBlank ? '保留段落空行：开' : '保留段落空行：关'}
          </Button>
        </div>
      </Panel>

      <Panel title="原文">
        <Field label="粘贴被硬换行切碎的文本" hint="行尾的 - ‑ – — 后接小写字母时视为被断开的单词">
          <TextBox value={input} onChange={setInput} rows={12} />
        </Field>
      </Panel>

      <Panel title="统计">
        <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
          <span className="chip mono">原 {result.lines} 行</span>
          <span className="chip chip-ok mono">合并 {result.joined} 处</span>
          <span className="chip mono">修复连字符 {result.hyphenFixed} 处</span>
          <span className="chip mono">剩余 {result.paragraphs} 段</span>
        </div>
      </Panel>

      <Panel
        title="结果"
        action={
          <Button
            onClick={() => {
              void copyText(result.text)
              toast('已复制', 'success')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={result.text} rows={14} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>智能模式只在上一行不是句末标点时合并，避免把两句硬粘在一起。</li>
          <li>中文之间拼接不插空格，英文单词之间补一个空格。</li>
          <li>行尾连字符 + 下一行以小写字母开头，判定为断词，去掉连字符直接拼合。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
