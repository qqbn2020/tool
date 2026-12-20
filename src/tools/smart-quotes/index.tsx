import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, ResultBox, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const SAMPLE = `他说:"这个方案不错,但需要再评估一下..." 我回答:'没问题,下周给你结论'。`

const convertQuotes = (text: string) => {
  let result = ''
  let doubleOpen = true
  let singleOpen = true
  for (const char of text) {
    if (char === '"') {
      result += doubleOpen ? '“' : '”'
      doubleOpen = !doubleOpen
    } else if (char === "'") {
      result += singleOpen ? '‘' : '’'
      singleOpen = !singleOpen
    } else {
      result += char
      if (char === '\n') {
        doubleOpen = true
        singleOpen = true
      }
    }
  }
  return result
}

const RULES: Array<{ key: string; label: string; hint: string; run: (text: string) => string }> = [
  {
    key: 'quotes',
    label: '直引号转中文弯引号',
    hint: '"..." → “...”，交替配对，换行后重置',
    run: convertQuotes,
  },
  {
    key: 'ellipsis',
    label: '省略号规整',
    hint: '... 与。。。统一成 ……',
    run: text => text.replace(/\.{3,}/g, '……').replace(/。{2,}/g, '……'),
  },
  {
    key: 'dash',
    label: '破折号规整',
    hint: '-- 转 —— ，单个连字符保留',
    run: text => text.replace(/(?<!-)--(?!-)/g, '——'),
  },
  {
    key: 'fullpunct',
    label: '英文标点转中文',
    hint: '句中逗号、句号、问号、感叹号、冒号按中文全角输出',
    run: text =>
      text
        .replace(/,(\s?)/g, '，')
        .replace(/\?/g, '？')
        .replace(/!/g, '！')
        .replace(/;(\s?)/g, '；')
        .replace(/([\u4e00-\u9fa5])\.(\s|$)/g, '$1。'),
  },
  {
    key: 'cjk-space',
    label: '删除中文之间的空格',
    hint: '中文字符、中文标点相邻的空格会去掉',
    run: text =>
      text
        .replace(/([\u4e00-\u9fa5\u3000-\u303f\uff00-\uffef])\s+(?=[\u4e00-\u9fa5\u3000-\u303f\uff00-\uffef])/g, '$1')
        .replace(/\s+/g, match => (match.includes('\n') ? match : ' ')),
  },
  {
    key: 'cjk-latin',
    label: '中英文之间补空格',
    hint: '汉字与字母数字之间加一个半角空格',
    run: text =>
      text
        .replace(/([\u4e00-\u9fa5])([A-Za-z0-9])/g, '$1 $2')
        .replace(/([A-Za-z0-9])([\u4e00-\u9fa5])/g, '$1 $2'),
  },
  {
    key: 'bracket',
    label: '括号统一成中文全角',
    hint: '包围中文的圆括号转（），保留英文语境',
    run: text => text.replace(/\(([^()]*[\u4e00-\u9fa5][^()]*)\)/g, '（$1）'),
  },
]

export default function SmartQuotesTool() {
  const [text, setText] = useState(SAMPLE)
  const [enabled, setEnabled] = useState<string[]>(['quotes', 'ellipsis', 'dash'])
  const toast = useToast()

  const output = useMemo(() => {
    let result = text
    for (const rule of RULES) {
      if (enabled.includes(rule.key)) result = rule.run(result)
    }
    return result
  }, [text, enabled])

  const toggle = (key: string) => {
    setEnabled(prev => (prev.includes(key) ? prev.filter(item => item !== key) : [...prev, key]))
  }

  return (
    <ToolLayout title="引号与标点排版" description="把英文直引号、半角标点、省略号与破折号按中文排版习惯规整，适合整理翻译稿与公众号文本。">
      <Panel title="规则">
        <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
          {RULES.map(rule => (
            <label
              key={rule.key}
              className={enabled.includes(rule.key) ? 'chip chip-ok' : 'chip'}
              style={{ cursor: 'pointer' }}
              title={rule.hint}
            >
              <input
                type="checkbox"
                checked={enabled.includes(rule.key)}
                onChange={() => toggle(rule.key)}
                style={{ marginRight: 6 }}
              />
              {rule.label}
            </label>
          ))}
        </div>
      </Panel>

      <Panel title="原文">
        <TextBox value={text} onChange={setText} rows={6} />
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
        <ResultBox value={output} rows={6} />
      </Panel>
    </ToolLayout>
  )
}
