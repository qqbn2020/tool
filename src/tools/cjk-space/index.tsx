import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, ResultBox, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import styles from './cjk-space.module.css'

const CJK = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/
const LATIN = /[A-Za-z]/
const DIGIT = /[0-9]/

const SAMPLE = 'ToolHub是纯前端工具箱，支持JSON格式化与Base64编码，2026年新增58个工具。'

function addSpaces(text: string, withDigit: boolean): string {
  const chars = Array.from(text)
  let out = ''
  for (let index = 0; index < chars.length; index++) {
    const current = chars[index]
    const next = chars[index + 1]
    out += current
    if (!next) continue
    const currentCjk = CJK.test(current)
    const nextCjk = CJK.test(next)
    const currentLatin = LATIN.test(current)
    const nextLatin = LATIN.test(next)
    const currentDigit = DIGIT.test(current)
    const nextDigit = DIGIT.test(next)

    if (currentCjk && (nextLatin || (withDigit && nextDigit))) out += ' '
    else if (nextCjk && (currentLatin || (withDigit && currentDigit))) out += ' '
  }
  return out
}

function collapseCjkGap(text: string): string {
  const chars = Array.from(text)
  let out = ''
  for (let index = 0; index < chars.length; index++) {
    const current = chars[index]
    if (current === ' ' && CJK.test(chars[index - 1] ?? '')) {
      let cursor = index
      while (chars[cursor] === ' ') cursor++
      if (CJK.test(chars[cursor] ?? '')) {
        index = cursor - 1
        continue
      }
    }
    out += current
  }
  return out
}

export default function CjkSpaceTool() {
  const [input, setInput] = useState(SAMPLE)
  const [withDigit, setWithDigit] = useState(true)
  const [trimCjk, setTrimCjk] = useState(true)
  const toast = useToast()

  const { output, added, removed } = useMemo(() => {
    const spaced = withDigit ? addSpaces(input, true) : addSpaces(input, false)
    const final = trimCjk ? collapseCjkGap(spaced) : spaced
    const countSpaces = (text: string) => (text.match(/ /g) ?? []).length
    return {
      output: final,
      added: Math.max(0, countSpaces(final) - countSpaces(input)),
      removed: Math.max(0, countSpaces(input) - countSpaces(final)),
    }
  }, [input, withDigit, trimCjk])

  return (
    <ToolLayout
      title="中英混排加空格"
      description="中文和英文、数字挤在一起时自动补空格（盘古之白），也能清掉「中文 之间」多余空格"
    >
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
        <TextBox value={input} onChange={setInput} rows={7} placeholder="粘贴中英混排的文本…" />
        <div className={styles.options}>
          <label className={styles.checkbox}>
            <input type="checkbox" checked={withDigit} onChange={(event) => setWithDigit(event.target.checked)} />
            中文与数字之间也加空格
          </label>
          <label className={styles.checkbox}>
            <input type="checkbox" checked={trimCjk} onChange={(event) => setTrimCjk(event.target.checked)} />
            去掉汉字之间的空格
          </label>
        </div>
      </Panel>

      <Panel
        title="处理结果"
        action={
          <div className="row">
            {added > 0 && <span className="chip chip-ok">新增 {added} 个空格</span>}
            {removed > 0 && <span className="chip">移除 {removed} 个空格</span>}
            <Button
              disabled={!output}
              onClick={async () => {
                if (await copyText(output)) toast('已复制结果', 'success')
                else toast('复制失败', 'error')
              }}
            >
              复制
            </Button>
          </div>
        }
      >
        <ResultBox value={output} rows={7} />
        <p className={styles.note}>
          只处理汉字与拉丁字母/数字的直接相邻，标点与空格不会被重复插入；英文单词内部的空格原样保留。
        </p>
      </Panel>
    </ToolLayout>
  )
}
