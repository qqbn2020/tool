import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const SAMPLE = `const a = 1
function f() {
  return a
}`

export default function TextLineNumberTool() {
  const [text, setText] = useState(SAMPLE)
  const [mode, setMode] = useState<'add' | 'remove'>('add')
  const [start, setStart] = useState('1')
  const [pad, setPad] = useState<'on' | 'off'>('off')
  const [sep, setSep] = useState<'tab' | 'dot' | 'bar'>('bar')
  const toast = useToast()

  const output = useMemo(() => {
    const lines = text.split('\n')
    if (mode === 'remove') {
      return lines
        .map(line => line.replace(/^\s*\d+([.:|)\]\t]|\s{2,}|\t)\s?/, ''))
        .join('\n')
    }
    const from = Number(start) || 1
    const total = from + lines.length - 1
    const width = String(Math.max(total, from)).length
    return lines
      .map((line, index) => {
        const number = String(from + index)
        const label = pad === 'on' ? number.padStart(width, '0') : number.padStart(width, ' ')
        const glue = sep === 'tab' ? '\t' : sep === 'dot' ? '. ' : '| '
        return `${label}${glue}${line}`
      })
      .join('\n')
  }, [text, mode, start, pad, sep])

  return (
    <ToolLayout
      title="代码行号增删"
      description="给代码或日志逐行加行号（可补零、可从指定行开始），也能把复制粘贴带进来的行号去掉，方便贴回编辑器。"
    >
      <Panel title="原文">
        <TextBox value={text} onChange={setText} rows={10} />
      </Panel>

      <Panel title="选项">
        <Field label="操作">
          <Segmented
            value={mode}
            onChange={value => setMode(value as 'add' | 'remove')}
            options={[
              { value: 'add', label: '加行号' },
              { value: 'remove', label: '去行号' },
            ]}
          />
        </Field>
        {mode === 'add' && (
          <div className="grid2">
            <Field label="起始行">
              <Input value={start} onChange={setStart} type="number" ariaLabel="起始行" />
            </Field>
            <Field label="补零">
              <Segmented
                value={pad}
                onChange={value => setPad(value as 'on' | 'off')}
                options={[
                  { value: 'on', label: '补零' },
                  { value: 'off', label: '空格对齐' },
                ]}
              />
            </Field>
            <Field label="分隔符">
              <Segmented
                value={sep}
                onChange={value => setSep(value as 'tab' | 'dot' | 'bar')}
                options={[
                  { value: 'bar', label: '竖线' },
                  { value: 'dot', label: '点' },
                  { value: 'tab', label: 'Tab' },
                ]}
              />
            </Field>
          </div>
        )}
      </Panel>

      <Panel
        title="结果"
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
