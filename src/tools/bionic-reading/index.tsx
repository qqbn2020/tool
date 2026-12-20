import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const SAMPLE = `阅读是把视觉符号转成意义的过程。仿生阅读通过加粗每个词的前几个字母，给眼睛制造更多"锚点"，让视线更快落位。

Bionic reading bolds the first letters of every word, which some readers find faster to scan.`

const escapeHtml = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

const boldWord = (word: string, ratio: number) => {
  const chars = [...word]
  if (chars.length <= 1) return { head: word, tail: '' }
  const isCjk = /[\u4e00-\u9fa5]/.test(chars[0])
  const min = isCjk ? 1 : 2
  const head = Math.max(min, Math.round(chars.length * ratio))
  const safeHead = Math.min(head, chars.length - 1)
  return { head: chars.slice(0, safeHead).join(''), tail: chars.slice(safeHead).join('') }
}

export default function BionicReadingTool() {
  const [text, setText] = useState(SAMPLE)
  const [ratio, setRatio] = useState('0.45')
  const [format, setFormat] = useState<'html' | 'markdown'>('html')
  const toast = useToast()

  const ratioValue = Math.max(0.2, Math.min(0.8, Number(ratio) || 0.45))

  const html = useMemo(() => {
    return text
      .split(/\n{2,}/)
      .map(paragraph => {
        const body = paragraph
          .split(/(\s+)/)
          .map(chunk => {
            if (!chunk.trim()) return chunk
            const { head, tail } = boldWord(chunk, ratioValue)
            return `<b>${escapeHtml(head)}</b>${escapeHtml(tail)}`
          })
          .join('')
        return `<p>${body}</p>`
      })
      .join('\n')
  }, [text, ratioValue])

  const markdown = useMemo(() => {
    return text
      .split(/\n{2,}/)
      .map(paragraph =>
        paragraph
          .split(/(\s+)/)
          .map(chunk => {
            if (!chunk.trim()) return chunk
            const { head, tail } = boldWord(chunk, ratioValue)
            return `**${head}**${tail}`
          })
          .join(''),
      )
      .join('\n\n')
  }, [text, ratioValue])

  const output = format === 'html' ? html : markdown

  return (
    <ToolLayout
      title="仿生阅读加粗"
      description="把每个词的前一部分加粗，形成视觉锚点帮助快速定位；中文按整词（被空格/标点切开的一段）取首字加粗，输出 HTML 或 Markdown。"
    >
      <Panel title="原文">
        <TextBox value={text} onChange={setText} rows={8} />
      </Panel>

      <Panel title="参数">
        <div className="grid2">
          <Field label="加粗比例" hint="0.2–0.8，英文单词取前 2 个字母以上">
            <Segmented
              value={ratio}
              onChange={setRatio}
              options={[
                { value: '0.35', label: '轻 35%' },
                { value: '0.45', label: '中 45%' },
                { value: '0.6', label: '重 60%' },
              ]}
            />
          </Field>
          <Field label="输出格式">
            <Segmented
              value={format}
              onChange={value => setFormat(value as 'html' | 'markdown')}
              options={[
                { value: 'html', label: 'HTML' },
                { value: 'markdown', label: 'Markdown' },
              ]}
            />
          </Field>
        </div>
      </Panel>

      <Panel
        title="效果"
        action={
          <Button
            onClick={() => {
              void copyText(output)
              toast('已复制', 'success')
            }}
          >
            复制代码
          </Button>
        }
      >
        <div
          style={{
            padding: 16,
            borderRadius: 'var(--radius-md)',
            background: 'var(--surface-2)',
            lineHeight: 1.9,
            marginBottom: 12,
          }}
          // 内容由本地文本经转义后拼接，不含外部脚本
          dangerouslySetInnerHTML={{ __html: html }}
        />
        <ResultBox value={output} rows={10} />
      </Panel>
    </ToolLayout>
  )
}
