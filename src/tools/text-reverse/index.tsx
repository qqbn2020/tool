import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

type Mode = 'all' | 'lines' | 'words' | 'eachLine'

const reverseChars = (text: string): string => Array.from(text).reverse().join('')

const reverseWords = (text: string): string =>
  text
    .split(/(\s+)/)
    .filter((part) => part !== '')
    .reverse()
    .join('')

export default function TextReverseTool() {
  const [raw, setRaw] = useState('工具大全 ToolHub\n第二行：你好，世界！\n👨‍👩‍👧 abc 中文')
  const [mode, setMode] = useState<Mode>('all')
  const toast = useToast()

  const out = useMemo(() => {
    if (!raw) return { value: '', note: '' }
    const lines = raw.split(/\r?\n/)
    if (mode === 'all') {
      return { value: reverseChars(raw), note: `整段倒序：${Array.from(raw).length} 个字符` }
    }
    if (mode === 'lines') {
      return { value: lines.slice().reverse().join('\n'), note: `行序反转：${lines.length} 行` }
    }
    if (mode === 'eachLine') {
      return { value: lines.map(reverseChars).join('\n'), note: '每行内部倒序，行序不变' }
    }
    return { value: reverseWords(raw), note: '按空白分隔的单词倒序，行结构保留' }
  }, [raw, mode])

  return (
    <ToolLayout title="文本倒序" description="判断回文、做趣味文案、检查字符边界时都好用；emoji 组合不会被打散">
      <Panel
        title="输入"
        action={
          <Segmented
            value={mode}
            onChange={(value) => setMode(value as Mode)}
            options={[
              { value: 'all', label: '整段倒序' },
              { value: 'lines', label: '行序反转' },
              { value: 'eachLine', label: '每行倒序' },
              { value: 'words', label: '单词倒序' },
            ]}
          />
        }
      >
        <Field label="原文">
          <TextBox value={raw} onChange={setRaw} rows={7} />
        </Field>
        <p className="faint" style={{ marginTop: 8, fontSize: 12.5 }}>{out.note}</p>
      </Panel>

      <Panel
        title="结果"
        action={
          <Button variant="ghost" disabled={!out.value} onClick={() => copyText(out.value).then((ok) => toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error'))}>
            复制
          </Button>
        }
      >
        <ResultBox value={out.value} rows={7} />
      </Panel>

      <Panel title="回文检测">
        <ResultBox
          rows={3}
          value={
            raw
              ? `去空白与标点后倒序是否等于原文：${
                  reverseChars(raw.replace(/[\s\p{P}\p{S}]/gu, '')) === raw.replace(/[\s\p{P}\p{S}]/gu, '') ? '是，是回文' : '否'
                }`
              : '输入文本后显示'
          }
        />
      </Panel>
    </ToolLayout>
  )
}
