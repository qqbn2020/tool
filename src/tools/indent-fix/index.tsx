import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const SAMPLE = `function greet(name) {
    if (!name) {
        return 'anonymous'
    }
    return 'hi ' + name
}`

export default function IndentFixTool() {
  const [text, setText] = useState(SAMPLE)
  const [mode, setMode] = useState<'spaces' | 'tabs'>('spaces')
  const [size, setSize] = useState('2')
  const [shift, setShift] = useState<'none' | 'add' | 'remove'>('none')
  const [trimEnd, setTrimEnd] = useState<'on' | 'off'>('on')
  const toast = useToast()

  const width = Math.max(1, Math.min(8, Number(size) || 2))

  const output = useMemo(() => {
    const indent = mode === 'spaces' ? ' '.repeat(width) : '\t'
    return text
      .split('\n')
      .map(line => {
        let result = line.replace(/\t/g, ' '.repeat(width)).replace(/^( +)/, spaces => {
          const count = spaces.length
          if (mode === 'spaces') return ' '.repeat(Math.round(count / width) * width)
          return '\t'.repeat(Math.floor(count / width)) + ' '.repeat(count % width)
        })
        if (shift === 'add' && result.trim()) result = indent + result
        if (shift === 'remove' && result.trim()) {
          if (result.startsWith('\t')) result = result.slice(1)
          else result = result.replace(new RegExp(`^ {1,${width}}`), '')
        }
        if (trimEnd === 'on') result = result.replace(/[ \t]+$/, '')
        return result
      })
      .join('\n')
  }, [text, mode, width, shift, trimEnd])

  const stats = useMemo(() => {
    const lines = text.split('\n')
    const tabs = lines.filter(line => line.startsWith('\t') || /^\s*\t/.test(line)).length
    const spaces = lines.filter(line => /^ +/.test(line)).length
    const trailing = lines.filter(line => /[ \t]+$/.test(line)).length
    return { lines: lines.length, tabs, spaces, trailing }
  }, [text])

  return (
    <ToolLayout title="代码缩进整理" description="把 Tab 与空格混用的代码统一成一种缩进，可整体增加或减少一级，并顺手去掉行尾多余空白。">
      <Panel title="原文">
        <TextBox value={text} onChange={setText} rows={10} />
        <div className="faint" style={{ marginTop: 8 }}>
          共 {stats.lines} 行，Tab 缩进 {stats.tabs} 行，空格缩进 {stats.spaces} 行，行尾有空白 {stats.trailing} 行
        </div>
      </Panel>

      <Panel title="规则">
        <div className="grid2">
          <Field label="缩进字符">
            <Segmented
              value={mode}
              onChange={value => setMode(value as 'spaces' | 'tabs')}
              options={[
                { value: 'spaces', label: '空格' },
                { value: 'tabs', label: 'Tab' },
              ]}
            />
          </Field>
          <Field label="宽度">
            <Segmented
              value={size}
              onChange={setSize}
              options={[
                { value: '2', label: '2' },
                { value: '4', label: '4' },
                { value: '8', label: '8' },
              ]}
            />
          </Field>
          <Field label="整体缩进">
            <Segmented
              value={shift}
              onChange={value => setShift(value as 'none' | 'add' | 'remove')}
              options={[
                { value: 'none', label: '不变' },
                { value: 'add', label: '增加一级' },
                { value: 'remove', label: '减少一级' },
              ]}
            />
          </Field>
          <Field label="行尾空白">
            <Segmented
              value={trimEnd}
              onChange={value => setTrimEnd(value as 'on' | 'off')}
              options={[
                { value: 'on', label: '去掉' },
                { value: 'off', label: '保留' },
              ]}
            />
          </Field>
        </div>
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

      <Panel title="提示">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>不同编辑器默认宽度不同（VS Code 2、Xcode 4、老式终端 8），团队应统一到 .editorconfig。</li>
          <li>Python 混用 Tab 与空格会直接抛 TabError，这个工具可以用来应急修一遍。</li>
          <li>行尾空白在 git diff 里经常造成无意义改动，提交前清掉更干净。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
