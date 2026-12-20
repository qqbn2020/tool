import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const decodeEntities = (s: string) =>
  s
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")

const stripTags = (s: string) => s.replace(/<[^>]+>/g, '')

const TIME_RE = /^\d{1,2}:\d{2}(:\d{2})?([,.]\d{1,3})?\s*-->/

export default function SubtitleCleanTool() {
  const [input, setInput] = useState(
    '1\n00:00:01,000 --> 00:00:04,000\n<i>Hello there, welcome back.</i>\n\n2\n00:00:04,200 --> 00:00:07,500\n今天我们来聊聊\n断行合并的问题。\n\n3\n00:00:08,000 --> 00:00:11,000\n{\\an8}This line has positioning tags.'
  )
  const [merge, setMerge] = useState<'line' | 'paragraph'>('line')
  const [keepNumber, setKeepNumber] = useState(false)
  const toast = useToast()

  const result = useMemo(() => {
    const raw = input.replace(/\r\n?/g, '\n').split('\n')
    const kept: string[] = []
    let removedTime = 0
    let removedIndex = 0
    let removedTags = 0
    let cues = 0
    for (const line of raw) {
      const trimmed = line.trim()
      if (!trimmed) {
        kept.push('')
        continue
      }
      if (TIME_RE.test(trimmed)) {
        removedTime++
        cues++
        kept.push('')
        continue
      }
      if (/^\d+$/.test(trimmed)) {
        if (keepNumber) kept.push(trimmed)
        else removedIndex++
        if (keepNumber) cues++
        continue
      }
      let body = trimmed
      const before = body
      body = stripTags(body)
      body = body.replace(/\{[^}]*\}/g, '')
      body = decodeEntities(body)
      if (body !== before) removedTags++
      if (body.trim()) kept.push(body.trim())
    }
    // 处理合并
    const merged: string[] = []
    for (const line of kept) {
      if (line === '') {
        if (merged.length && merged[merged.length - 1] !== '') merged.push('')
        continue
      }
      if (merge === 'line' && merged.length && merged[merged.length - 1] !== '') {
        const prev = merged[merged.length - 1]
        const cjk = /[\u4e00-\u9fa5]$/.test(prev) || /^[\u4e00-\u9fa5]/.test(line)
        merged[merged.length - 1] = cjk ? prev + line : `${prev} ${line}`
      } else {
        merged.push(line)
      }
    }
    while (merged.length && merged[merged.length - 1] === '') merged.pop()
    const text = merge === 'paragraph' ? merged.join('\n') : merged.filter(Boolean).join('\n')
    const outLines = text.split('\n').filter(Boolean)
    const words = text.replace(/[\u4e00-\u9fa5]/g, '').split(/\s+/).filter(Boolean).length
    const chars = text.replace(/\s/g, '').length
    return { text, removedTime, removedIndex, removedTags, cues, paragraphs: outLines.length, words, chars }
  }, [input, merge, keepNumber])

  return (
    <ToolLayout title="字幕文本清洗" description="去掉 SRT / VTT 的时间码、序号与样式标签，把断行合并成可读台词。">
      <Panel title="合并方式">
        <Segmented
          value={merge}
          onChange={v => setMerge(v as 'line' | 'paragraph')}
          options={[
            { value: 'line', label: '每个字幕一行' },
            { value: 'paragraph', label: '整段合并' },
          ]}
        />
        <div className="row" style={{ gap: 8, marginTop: 10 }}>
          <Button variant={keepNumber ? 'primary' : 'ghost'} onClick={() => setKeepNumber(v => !v)}>
            {keepNumber ? '保留序号：开' : '保留序号：关'}
          </Button>
        </div>
      </Panel>

      <Panel title="字幕原文">
        <Field label="粘贴 SRT / VTT / ASS 导出的纯文本" hint="支持时间码、<i> 等标签、{\an8} 定位块与 HTML 实体">
          <TextBox value={input} onChange={setInput} rows={12} />
        </Field>
      </Panel>

      <Panel title="统计">
        <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
          <span className="chip mono">识别字幕 {result.cues} 条</span>
          <span className="chip mono">删时间码 {result.removedTime}</span>
          <span className="chip mono">删序号 {result.removedIndex}</span>
          <span className="chip mono">清标签 {result.removedTags}</span>
          <span className="chip chip-ok mono">{result.chars} 字 / {result.words} 词</span>
        </div>
      </Panel>

      <Panel
        title="清洗结果"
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
          <li>时间码判断标准是形如 00:00:01,000 → 00:00:04,000 的行，兼容逗号与小数点毫秒。</li>
          <li>标签清理包括 HTML 标签与 ASS 的花括号样式块，HTML 实体会被还原成字符。</li>
          <li>「每个字幕一行」会合并同一时间码内的多行台词；「整段合并」则全部粘成一段。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
