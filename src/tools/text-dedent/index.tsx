import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

type Mode = 'dedent' | 'indent2' | 'indent4' | 'tabs' | 'spaces' | 'trim' | 'wrap'

export default function TextDedentTool() {
  const [text, setText] = useState(`    function hello() {
      console.log('hi')
        return true
    }`)
  const [mode, setMode] = useState<Mode>('dedent')
  const toast = useToast()

  const output = useMemo(() => {
    const lines = text.split('\n')
    if (mode === 'trim') return lines.map(l => l.trimEnd()).join('\n')
    if (mode === 'tabs') return lines.map(l => l.replace(/^\t/gm, '').replace(/^ {4}/g, '\t')).join('\n').replace(/^ {4}/gm, '\t')
    if (mode === 'spaces') return lines.map(l => l.replace(/\t/g, '    ')).join('\n')
    if (mode === 'indent2') return lines.map(l => (l.trim() === '' ? l : '  ' + l)).join('\n')
    if (mode === 'indent4') return lines.map(l => (l.trim() === '' ? l : '    ' + l)).join('\n')
    const nonEmpty = lines.filter(l => l.trim() !== '')
    const minIndent = nonEmpty.length === 0
      ? 0
      : Math.min(...nonEmpty.map(l => (l.match(/^[ \t]*/) ?? [''])[0].replace(/\t/g, '    ').length))
    return lines.map(l => (l.trim() === '' ? '' : l.replace(/\t/g, '    ').slice(minIndent))).join('\n')
  }, [text, mode])

  const stats = useMemo(() => {
    const lines = text.split('\n')
    const empty = lines.filter(l => l.trim() === '').length
    const tabs = (text.match(/\t/g) ?? []).length
    const trailing = lines.filter(l => /[ \t]+$/.test(l)).length
    const maxLen = Math.max(...lines.map(l => l.length))
    return { lines: lines.length, empty, tabs, trailing, maxLen, chars: text.length }
  }, [text])

  return (
    <ToolLayout
      title="缩进整理"
      description="去公共缩进、Tab 与空格互换、批量加缩进或清理行尾空格，代码与文档粘贴后常用。"
    >
      <Panel title="处理方式">
        <Segmented
          value={mode}
          onChange={value => setMode(value as Mode)}
          options={[
            { value: 'dedent', label: '去公共缩进' },
            { value: 'indent2', label: '加 2 空格' },
            { value: 'indent4', label: '加 4 空格' },
            { value: 'tabs', label: '空格转 Tab' },
            { value: 'spaces', label: 'Tab 转空格' },
            { value: 'trim', label: '清行尾空白' },
          ]}
        />
      </Panel>

      <Panel title="输入">
        <Field label="文本">
          <TextBox value={text} onChange={setText} rows={9} placeholder="粘贴代码或文档" />
        </Field>
        <div className="row" style={{ gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
          <span className="chip mono">{stats.lines} 行</span>
          <span className="chip mono">{stats.chars} 字符</span>
          <span className="chip mono">{stats.empty} 空行</span>
          <span className="chip mono">{stats.tabs} 个 Tab</span>
          <span className="chip mono">{stats.trailing} 行有行尾空白</span>
          <span className="chip mono">最长 {stats.maxLen} 字符</span>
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

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>「去公共缩进」只删所有非空行都有的最小缩进，保留代码内部的层级关系。</li>
          <li>Tab 与空格混用是缩进错误的第一大来源，团队统一用哪种应在 .editorconfig 里固定。</li>
          <li>行尾空白在 Git diff 里很碍眼，提交前跑一次清理能显著减少无意义变更。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
