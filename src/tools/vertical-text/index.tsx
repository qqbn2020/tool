import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const SAMPLE = '床前明月光，疑是地上霜。'

// 全角字符区（ASCII 0x21–0x7E 转全角，空格转全角空格）
const toFullWidth = (text: string) =>
  [...text]
    .map(char => {
      const code = char.charCodeAt(0)
      if (code === 0x20) return '　'
      if (code >= 0x21 && code <= 0x7e) return String.fromCharCode(code + 0xfee0)
      return char
    })
    .join('')

// 竖排时横线、括号等需要换成竖排形式
const VERTICAL_MAP: Record<string, string> = {
  '…': '︙',
  '—': '︱',
  '－': '︱',
  '（': '︵',
  '）': '︶',
  '【': '︻',
  '】': '︼',
  '《': '︽',
  '》': '︾',
  '〈': '︿',
  '〉': '﹀',
  '「': '﹁',
  '」': '﹂',
  '『': '﹃',
  '』': '﹄',
  '“': '﹁',
  '”': '﹂',
}

const toVerticalForms = (text: string) =>
  [...text].map(char => VERTICAL_MAP[char] ?? char).join('')

export default function VerticalTextTool() {
  const [text, setText] = useState(SAMPLE)
  const [width, setWidth] = useState('12')
  const [mode, setMode] = useState<'column' | 'stack'>('column')
  const [full, setFull] = useState<'on' | 'off'>('on')
  const [forms, setForms] = useState<'on' | 'off'>('on')
  const toast = useToast()

  const perColumn = Math.max(1, Number(width) || 12)

  const output = useMemo(() => {
    let base = text
    if (full === 'on') base = toFullWidth(base)
    if (forms === 'on') base = toVerticalForms(base)
    if (mode === 'stack') return [...base].filter(char => char !== '\n').join('\n')

    const chars = [...base.replace(/\n/g, '')]
    const columns: string[] = []
    for (let i = 0; i < chars.length; i += perColumn) {
      columns.push(chars.slice(i, i + perColumn).join('\n'))
    }
    // 竖排从右往左读，所以列顺序反转
    return columns.reverse().join('\n\n')
  }, [text, full, forms, mode, perColumn])

  const preview = useMemo(() => {
    const chars = [...(full === 'on' ? toFullWidth(text) : text).replace(/\n/g, '')]
    return chars
  }, [text, full])

  return (
    <ToolLayout
      title="竖排文本生成"
      description="把横排文字拆成竖列（从右往左读）或逐字竖排，可转全角并替换成竖排专用标点，适合做仿古文排版或竖排书法落款。"
    >
      <Panel title="原文">
        <TextBox value={text} onChange={setText} rows={4} />
      </Panel>

      <Panel title="排版">
        <div className="grid2">
          <Field label="每列字数">
            <Segmented
              value={width}
              onChange={setWidth}
              options={[
                { value: '5', label: '5 字' },
                { value: '7', label: '7 字' },
                { value: '12', label: '12 字' },
              ]}
            />
          </Field>
          <Field label="模式">
            <Segmented
              value={mode}
              onChange={value => setMode(value as 'column' | 'stack')}
              options={[
                { value: 'column', label: '分列竖排' },
                { value: 'stack', label: '逐字成行' },
              ]}
            />
          </Field>
          <Field label="全角化">
            <Segmented
              value={full}
              onChange={value => setFull(value as 'on' | 'off')}
              options={[
                { value: 'on', label: '转全角' },
                { value: 'off', label: '保持' },
              ]}
            />
          </Field>
          <Field label="竖排标点">
            <Segmented
              value={forms}
              onChange={value => setForms(value as 'on' | 'off')}
              options={[
                { value: 'on', label: '替换' },
                { value: 'off', label: '不改' },
              ]}
            />
          </Field>
        </div>
      </Panel>

      <Panel title="预览（竖排，从右往左）">
        <div style={{ display: 'flex', flexDirection: 'row-reverse', gap: 16, justifyContent: 'center', padding: 20, background: 'var(--surface-2)', borderRadius: 'var(--radius-md)' }}>
          {Array.from({ length: Math.ceil(preview.length / perColumn) }).map((_, index) => {
            const start = index * perColumn
            return (
              <div key={index} style={{ writingMode: 'vertical-rl', lineHeight: 2, letterSpacing: 2, fontSize: '1.15rem' }}>
                {preview.slice(start, start + perColumn).join('')}
              </div>
            )
          })}
        </div>
      </Panel>

      <Panel
        title="文本结果"
        action={
          <Button
            onClick={() => {
              void copyText(output)
              toast('已复制', 'success')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={output} rows={12} />
      </Panel>
    </ToolLayout>
  )
}
