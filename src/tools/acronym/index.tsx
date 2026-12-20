import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const STOPWORDS = new Set([
  'a', 'an', 'the', 'of', 'for', 'and', 'or', 'to', 'in', 'on', 'at', 'by', 'with', 'from', 'as', 'is', 'are', 'be',
  '的', '了', '和', '与', '及', '在', '对', '为', '是',
])

const splitWords = (text: string) => {
  // 拉丁词整取；中文按字取，避免整句被当成一个词
  const parts = text.match(/[A-Za-z][A-Za-z'-]*|[\u4e00-\u9fa5]|\d+/g) ?? []
  return parts.filter(w => !STOPWORDS.has(w.toLowerCase()))
}

export default function AcronymTool() {
  const [text, setText] = useState('Application Programming Interface\nRepresentational State Transfer')
  const [ignoreStop, setIgnoreStop] = useState(true)
  const [caseStyle, setCaseStyle] = useState<'upper' | 'lower' | 'title'>('upper')
  const toast = useToast()

  const results = useMemo(() => {
    return text
      .split('\n')
      .map(l => l.trim())
      .filter(Boolean)
      .map(line => {
        const words = ignoreStop ? splitWords(line) : line.match(/[A-Za-z][A-Za-z'-]*|[\u4e00-\u9fa5]|\d+/g) ?? []
        const letters = words.map(w => w[0]).join('')
        const styled =
          caseStyle === 'upper'
            ? letters.toUpperCase()
            : caseStyle === 'lower'
              ? letters.toLowerCase()
              : letters.charAt(0).toUpperCase() + letters.slice(1).toLowerCase()
        return { line, words, letters: styled, count: words.length }
      })
  }, [text, ignoreStop, caseStyle])

  const textOut = useMemo(() => {
    if (!results.length) return '请输入至少一行短语'
    const lines: string[] = []
    for (const r of results) {
      lines.push(`${r.line}`)
      lines.push(`  缩写：${r.letters}`)
      lines.push(`  取词：${r.words.join(' · ')}（${r.count} 个）`)
      lines.push('')
    }
    lines.push(`合计 ${results.length} 行`)
    return lines.join('\n').trimEnd()
  }, [results])

  return (
    <ToolLayout title="首字母缩写生成" description="一行一个标题或短语，取其首字母组成缩写，可忽略冠词、介词等停用词。">
      <Panel title="选项">
        <Segmented
          value={caseStyle}
          onChange={v => setCaseStyle(v as 'upper' | 'lower' | 'title')}
          options={[
            { value: 'upper', label: '全大写 API' },
            { value: 'lower', label: '全小写 api' },
            { value: 'title', label: '首字母大写 Api' },
          ]}
        />
        <div className="row" style={{ gap: 8, marginTop: 10 }}>
          <Button variant={ignoreStop ? 'primary' : 'ghost'} onClick={() => setIgnoreStop(v => !v)}>
            {ignoreStop ? '忽略停用词：开' : '忽略停用词：关'}
          </Button>
        </div>
      </Panel>

      <Panel title="输入">
        <Field label="每行一个短语" hint="中英文均可，中文按单字取首字">
          <TextBox value={text} onChange={setText} rows={8} />
        </Field>
      </Panel>

      <Panel title="结果">
        <table className="data-table">
          <thead><tr><th>原文</th><th>缩写</th><th>取词</th></tr></thead>
          <tbody>
            {results.map((r, i) => (
              <tr key={i}>
                <td>{r.line}</td>
                <td className="mono">{r.letters}</td>
                <td className="faint">{r.words.join(' · ')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      <Panel
        title="文本结果"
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
        <ResultBox value={textOut} rows={12} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>停用词表覆盖常见英文冠词介词与少量中文虚词，关闭后所有词都参与取首字母。</li>
          <li>连字符词（State-of-the-Art）默认整体取首字母 S，需要逐段取可先手动拆开。</li>
          <li>缩写撞车很常见，正式场景建议先检索是否已被占用。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
