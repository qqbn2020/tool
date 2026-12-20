import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const charWidth = (char: string): number => {
  const code = char.codePointAt(0) ?? 0
  if (code === 0x09) return 4
  const wide =
    (code >= 0x1100 && code <= 0x115f) ||
    (code >= 0x2e80 && code <= 0xa4cf) ||
    (code >= 0xac00 && code <= 0xd7a3) ||
    (code >= 0xf900 && code <= 0xfaff) ||
    (code >= 0xfe30 && code <= 0xfe6f) ||
    (code >= 0xff00 && code <= 0xff60) ||
    (code >= 0xffe0 && code <= 0xffe6) ||
    (code >= 0x1f300 && code <= 0x1f9ff)
  return wide ? 2 : 1
}

const widthOf = (text: string): number => Array.from(text).reduce((sum, char) => sum + charWidth(char), 0)

const wrapLine = (line: string, limit: number, breakInside: boolean): string[] => {
  if (widthOf(line) <= limit) return [line]
  const out: string[] = []
  let current = ''
  let width = 0
  for (const char of Array.from(line)) {
    const w = charWidth(char)
    if (width + w > limit && current) {
      const space = breakInside ? -1 : current.lastIndexOf(' ')
      if (space > 0) {
        out.push(current.slice(0, space))
        current = `${current.slice(space + 1)}${char}`
      } else {
        out.push(current)
        current = char
      }
      width = widthOf(current)
    } else {
      current += char
      width += w
    }
  }
  if (current) out.push(current)
  return out
}

export default function TextWrapTool() {
  const [raw, setRaw] = useState(
    'ToolHub 是一个纯前端在线工具箱，全部计算都在浏览器里完成，不上传任何数据。这一行的目的是测试中英文混排折行效果，请把它折成 40 格宽。',
  )
  const [limit, setLimit] = useState('40')
  const [mode, setMode] = useState<'word' | 'hard'>('word')
  const toast = useToast()

  const out = useMemo(() => {
    const size = Math.max(8, Math.min(200, Number(limit) || 40))
    const lines = raw.split(/\r?\n/)
    const wrapped: string[] = []
    for (const line of lines) {
      if (!line.trim()) {
        wrapped.push('')
        continue
      }
      wrapped.push(...wrapLine(line, size, mode === 'hard'))
    }
    const widest = wrapped.reduce((max, line) => Math.max(max, widthOf(line)), 0)
    return { value: wrapped.join('\n'), size, lines: wrapped.length, widest }
  }, [raw, limit, mode])

  return (
    <ToolLayout title="按宽度折行" description="汉字算 2 格、英文算 1 格，按空格优先断开，长单词可选择硬切">
      <Panel
        title="输入"
        action={
          <Segmented
            value={mode}
            onChange={(value) => setMode(value as 'word' | 'hard')}
            options={[
              { value: 'word', label: '按词断开' },
              { value: 'hard', label: '硬切等宽' },
            ]}
          />
        }
      >
        <Field label="宽度（显示格数）" inline>
          <Input value={limit} onChange={setLimit} type="number" min={8} max={200} ariaLabel="宽度" />
        </Field>
        <Field label="原文">
          <TextBox value={raw} onChange={setRaw} rows={7} />
        </Field>
      </Panel>

      <Panel
        title={`结果 · ${out.lines} 行 · 最宽 ${out.widest} 格`}
        action={
          <Button variant="ghost" disabled={!out.value} onClick={() => copyText(out.value).then((ok) => toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error'))}>
            复制
          </Button>
        }
      >
        <ResultBox value={out.value} rows={10} />
        <p className="faint" style={{ marginTop: 10 }}>
          宽度按等宽字体计算。短信按 70 字符/67 汉字折算，终端对齐按 80 或 100 格设置更常见。
        </p>
      </Panel>
    </ToolLayout>
  )
}
