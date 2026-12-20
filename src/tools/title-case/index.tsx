import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

type Style = 'ap' | 'chicago' | 'apa' | 'sentence'

const SMALL = new Set([
  'a', 'an', 'and', 'as', 'at', 'but', 'by', 'for', 'from', 'in', 'into', 'nor', 'of', 'on', 'onto', 'or', 'over',
  'per', 'so', 'the', 'to', 'up', 'via', 'vs', 'with', 'yet',
])

const KEEP_UPPER = new Set(['i', 'api', 'http', 'https', 'url', 'json', 'html', 'css', 'js', 'ts', 'sql', 'php', 'ai', 'ui', 'ux', 'id'])

const cap = (word: string) => (word.length === 0 ? word : word[0].toUpperCase() + word.slice(1))

const transformWord = (word: string, position: 'first' | 'last' | 'middle', style: Style) => {
  const core = word.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '')
  if (!core) return word
  const lower = core.toLowerCase()
  if (KEEP_UPPER.has(lower)) return word.replace(core, lower.toUpperCase())
  const hasInnerUpper = /[a-z][A-Z]/.test(core)
  const hasDigits = /\d/.test(core)
  if (hasInnerUpper || hasDigits) return word

  const isSmall = SMALL.has(lower)
  if (style === 'sentence') {
    if (position === 'first') return word.replace(core, cap(lower))
    return word.replace(core, lower)
  }
  const isEdge = position === 'first' || position === 'last'
  if (style === 'chicago') {
    if (isSmall && !isEdge) return word.replace(core, lower)
    return word.replace(core, cap(lower))
  }
  // AP 与 APA 都保留 4 字母及以上小词的首字母大写；AP 将介词一律小写，APA 保留 4 字母以上介词大写
  if (isSmall && !isEdge) {
    if (style === 'ap') return word.replace(core, lower)
    return word.replace(core, cap(lower))
  }
  return word.replace(core, cap(lower))
}

const titleCase = (text: string, style: Style) => {
  const words = text.split(/(\s+)/)
  const wordIndexes: number[] = []
  words.forEach((word, index) => {
    if (word.trim()) wordIndexes.push(index)
  })
  return words
    .map((word, index) => {
      if (!word.trim()) return word
      const positionIndex = wordIndexes.indexOf(index)
      const position = positionIndex === 0 ? 'first' : positionIndex === wordIndexes.length - 1 ? 'last' : 'middle'
      // 冒号、问号、句点之后的词按首词处理
      const before = words.slice(0, index).join('')
      const afterBreak = /[:?!.]["'”’)]?\s*$/.test(before)
      return transformWord(word, afterBreak ? 'first' : position, style)
    })
    .join('')
}

export default function TitleCaseTool() {
  const [text, setText] = useState('the quick brown fox: a study of api design in the wild')
  const [style, setStyle] = useState<Style>('ap')
  const toast = useToast()

  const output = useMemo(() => titleCase(text, style), [text, style])

  return (
    <ToolLayout description="英文标题大小写工具：按 AP、Chicago、APA 或句首大写规则处理，小词规则、冒号后首字母与全是缩写的词都会保留。">
      <Panel
        title="原文"
        action={
          <Button
            variant="ghost"
            onClick={() => {
              void copyText(output)
              toast('已复制结果', 'success')
            }}
          >
            复制结果
          </Button>
        }
      >
        <TextBox value={text} onChange={setText} rows={4} />
      </Panel>

      <Panel title="规则">
        <Field label="风格" hint="AP 把小词一律小写；Chicago 与 APA 保留 4 字母以上小词的首字母大写；句首大写只把每句第一个词大写">
          <Segmented
            value={style}
            onChange={value => setStyle(value as Style)}
            options={[
              { value: 'ap', label: 'AP' },
              { value: 'chicago', label: 'Chicago' },
              { value: 'apa', label: 'APA' },
              { value: 'sentence', label: '句首大写' },
            ]}
          />
        </Field>
        <div className="faint" style={{ marginTop: 8 }}>
          固定小写词：a an and as at but by for from in into nor of on onto or over per so the to up via vs with yet
        </div>
      </Panel>

      <Panel title="结果">
        <ResultBox value={output} rows={4} />
      </Panel>
    </ToolLayout>
  )
}
