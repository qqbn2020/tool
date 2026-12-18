import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import styles from './case.module.css'

/** 把任意文本切成单词数组，兼容空格、下划线、连字符与驼峰边界 */
function toWords(text: string): string[] {
  return text
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .split(/[^A-Za-z0-9\u4e00-\u9fff]+/)
    .filter(Boolean)
}

export default function CaseTool() {
  const [input, setInput] = useState('')
  const toast = useToast()

  const results = useMemo(() => {
    const words = toWords(input)
    const cap = (w: string) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()
    return [
      { label: '全大写 UPPERCASE', value: input.toUpperCase() },
      { label: '全小写 lowercase', value: input.toLowerCase() },
      { label: '首字母大写 Title Case', value: words.map(cap).join(' ') },
      { label: '驼峰 camelCase', value: words.map((w, i) => (i === 0 ? w.toLowerCase() : cap(w))).join('') },
      { label: '帕斯卡 PascalCase', value: words.map(cap).join('') },
      { label: '蛇形 snake_case', value: words.map((w) => w.toLowerCase()).join('_') },
      { label: '烤串 kebab-case', value: words.map((w) => w.toLowerCase()).join('-') },
      { label: '常量 CONSTANT_CASE', value: words.map((w) => w.toUpperCase()).join('_') },
    ]
  }, [input])

  return (
    <ToolLayout title="文本大小写转换" description="一次生成 8 种常见命名格式，逐条复制">
      <Panel title="输入文本">
        <TextBox
          value={input}
          onChange={setInput}
          placeholder="例如：hello world 或 userName 或 user-name…"
          rows={3}
        />
      </Panel>

      <div className={styles.grid}>
        {results.map((item) => (
          <Panel key={item.label} title={item.label}>
            <div className={styles.row}>
              <span className={`${styles.value} mono`}>{item.value || '—'}</span>
              <Button
                variant="ghost"
                disabled={!item.value}
                onClick={async () => {
                  if (await copyText(item.value)) toast('已复制', 'success')
                }}
              >
                复制
              </Button>
            </div>
          </Panel>
        ))}
      </div>
    </ToolLayout>
  )
}
