import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Select, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import styles from './text-lines.module.css'

type SortMode = 'none' | 'asc' | 'desc' | 'len-asc' | 'len-desc'
type FilterMode = 'none' | 'keep' | 'drop'

const SAMPLE = `苹果
香蕉

苹果
  橙子  
葡萄
香蕉
西瓜`

export default function TextLinesTool() {
  const [input, setInput] = useState('')
  const [removeEmpty, setRemoveEmpty] = useState(true)
  const [trimLines, setTrimLines] = useState(true)
  const [dedupe, setDedupe] = useState(true)
  const [ignoreCase, setIgnoreCase] = useState(false)
  const [sortMode, setSortMode] = useState<SortMode>('none')
  const [prefix, setPrefix] = useState('')
  const [suffix, setSuffix] = useState('')
  const [withIndex, setWithIndex] = useState(false)
  const [indexStart, setIndexStart] = useState('1')
  const [indexSeparator, setIndexSeparator] = useState('.')
  const [reverse, setReverse] = useState(false)
  const [filterMode, setFilterMode] = useState<FilterMode>('none')
  const [keywords, setKeywords] = useState('')
  const toast = useToast()

  const { output, stats } = useMemo(() => {
    if (!input.trim()) return { output: '', stats: { before: 0, after: 0, removed: 0, duplicates: 0 } }

    const rawLines = input.split(/\r?\n/)
    let lines = rawLines

    if (trimLines) lines = lines.map((line) => line.trim())
    if (removeEmpty) lines = lines.filter((line) => line.length > 0)

    const keywordList = keywords
      .split(/[,，\n]/)
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean)
    if (filterMode !== 'none' && keywordList.length > 0) {
      lines = lines.filter((line) => {
        const matched = keywordList.some((keyword) => line.toLowerCase().includes(keyword))
        return filterMode === 'keep' ? matched : !matched
      })
    }

    let duplicates = 0
    if (dedupe) {
      const seen = new Set<string>()
      const unique: string[] = []
      for (const line of lines) {
        const key = ignoreCase ? line.toLowerCase() : line
        if (seen.has(key)) {
          duplicates++
          continue
        }
        seen.add(key)
        unique.push(line)
      }
      lines = unique
    }

    switch (sortMode) {
      case 'asc':
        lines = [...lines].sort((a, b) => a.localeCompare(b, 'zh-Hans-CN'))
        break
      case 'desc':
        lines = [...lines].sort((a, b) => b.localeCompare(a, 'zh-Hans-CN'))
        break
      case 'len-asc':
        lines = [...lines].sort((a, b) => a.length - b.length || a.localeCompare(b, 'zh-Hans-CN'))
        break
      case 'len-desc':
        lines = [...lines].sort((a, b) => b.length - a.length || a.localeCompare(b, 'zh-Hans-CN'))
        break
      default:
        break
    }

    if (reverse) lines = [...lines].reverse()

    const start = Number(indexStart)
    const base = Number.isFinite(start) ? start : 1
    const result = lines.map((line, index) => {
      let value = `${prefix}${line}${suffix}`
      if (withIndex) value = `${index + base}${indexSeparator}${value}`
      return value
    })

    return {
      output: result.join('\n'),
      stats: {
        before: rawLines.length,
        after: result.length,
        removed: rawLines.length - result.length,
        duplicates,
      },
    }
  }, [
    input, removeEmpty, trimLines, dedupe, ignoreCase, sortMode,
    prefix, suffix, withIndex, indexStart, indexSeparator, reverse, filterMode, keywords,
  ])

  return (
    <ToolLayout title="文本行处理" description="把关键词、域名、片单之类的批量文本按行清洗整理，规则可任意组合，实时预览结果">
      <Panel
        title="原始文本"
        action={
          <div className="row">
            <Button variant="ghost" onClick={() => setInput(SAMPLE)}>
              填入示例
            </Button>
            <Button variant="ghost" onClick={() => setInput('')}>
              清空
            </Button>
          </div>
        }
      >
        <TextBox value={input} onChange={setInput} rows={10} placeholder={'每行一条内容，例如：\n苹果\n香蕉\n苹果'} />
      </Panel>

      <Panel title="处理规则">
        <div className={styles.checks}>
          <label className={styles.check}>
            <input type="checkbox" checked={removeEmpty} onChange={(event) => setRemoveEmpty(event.target.checked)} />
            去除空行
          </label>
          <label className={styles.check}>
            <input type="checkbox" checked={trimLines} onChange={(event) => setTrimLines(event.target.checked)} />
            去除行首尾空格
          </label>
          <label className={styles.check}>
            <input type="checkbox" checked={dedupe} onChange={(event) => setDedupe(event.target.checked)} />
            去除重复行
          </label>
          <label className={styles.check}>
            <input type="checkbox" checked={ignoreCase} onChange={(event) => setIgnoreCase(event.target.checked)} />
            去重时忽略大小写
          </label>
          <label className={styles.check}>
            <input type="checkbox" checked={withIndex} onChange={(event) => setWithIndex(event.target.checked)} />
            添加行号
          </label>
          <label className={styles.check}>
            <input type="checkbox" checked={reverse} onChange={(event) => setReverse(event.target.checked)} />
            反转行顺序
          </label>
        </div>

        <div className={styles.form}>
          <Field label="排序方式">
            <Select
              value={sortMode}
              onChange={(value) => setSortMode(value as SortMode)}
              ariaLabel="排序方式"
              options={[
                { value: 'none', label: '保持原顺序' },
                { value: 'asc', label: '按字符升序' },
                { value: 'desc', label: '按字符降序' },
                { value: 'len-asc', label: '按长度从短到长' },
                { value: 'len-desc', label: '按长度从长到短' },
              ]}
            />
          </Field>
          <Field label="行前缀">
            <Input value={prefix} onChange={setPrefix} placeholder="如 https://" ariaLabel="行前缀" />
          </Field>
          <Field label="行后缀">
            <Input value={suffix} onChange={setSuffix} placeholder="如 /index.html" ariaLabel="行后缀" />
          </Field>
          {withIndex && (
            <Field label="行号起始">
              <Input type="number" value={indexStart} onChange={setIndexStart} ariaLabel="行号起始" />
            </Field>
          )}
          {withIndex && (
            <Field label="行号分隔符">
              <Input value={indexSeparator} onChange={setIndexSeparator} ariaLabel="行号分隔符" style={{ width: 90 }} />
            </Field>
          )}
          <Field label="关键词过滤">
            <Select
              value={filterMode}
              onChange={(value) => setFilterMode(value as FilterMode)}
              ariaLabel="关键词过滤"
              options={[
                { value: 'none', label: '不过滤' },
                { value: 'keep', label: '仅保留包含关键词的行' },
                { value: 'drop', label: '删除包含关键词的行' },
              ]}
            />
          </Field>
          <Field label="关键词" hint="多个关键词用逗号分隔，忽略大小写">
            <Input value={keywords} onChange={setKeywords} placeholder="苹果, 香蕉" ariaLabel="关键词" />
          </Field>
        </div>
      </Panel>

      <Panel
        title="处理结果"
        action={
          <div className="row">
            <span className="chip">原 {stats.before} 行</span>
            <span className="chip chip-ok">结果 {stats.after} 行</span>
            {stats.duplicates > 0 && <span className="chip">去重 {stats.duplicates} 行</span>}
            <Button
              disabled={!output}
              onClick={async () => {
                if (await copyText(output)) toast('已复制处理结果', 'success')
                else toast('复制失败', 'error')
              }}
            >
              复制
            </Button>
          </div>
        }
      >
        <ResultBox value={output} rows={12} placeholder="处理后的文本会显示在这里…" />
      </Panel>
    </ToolLayout>
  )
}
