import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Segmented, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import styles from './diff.module.css'

type RowType = 'equal' | 'del' | 'add'

interface Row {
  type: RowType
  text: string
  a: number | null
  b: number | null
}

const MAX_RENDER = 4000

function naiveDiff(a: string[], b: string[]): Row[] {
  const rows: Row[] = []
  const total = Math.max(a.length, b.length)
  for (let index = 0; index < total; index++) {
    if (a[index] === b[index]) {
      rows.push({ type: 'equal', text: a[index] ?? '', a: index + 1, b: index + 1 })
    } else {
      if (index < a.length) rows.push({ type: 'del', text: a[index], a: index + 1, b: null })
      if (index < b.length) rows.push({ type: 'add', text: b[index], a: null, b: index + 1 })
    }
  }
  return rows
}

/** 基于最长公共子序列的行级对比 */
function lineDiff(a: string[], b: string[], normalize: (line: string) => string): Row[] {
  const n = a.length
  const m = b.length
  if (n === 0) return b.map((text, index) => ({ type: 'add', text, a: null, b: index + 1 }))
  if (m === 0) return a.map((text, index) => ({ type: 'del', text, a: index + 1, b: null }))
  if (n * m > 4_000_000) return naiveDiff(a, b)

  const dp: Uint32Array[] = []
  for (let i = 0; i <= n; i++) dp.push(new Uint32Array(m + 1))
  for (let i = n - 1; i >= 0; i--) {
    const row = dp[i]
    const next = dp[i + 1]
    for (let j = m - 1; j >= 0; j--) {
      row[j] =
        normalize(a[i]) === normalize(b[j])
          ? next[j + 1] + 1
          : Math.max(next[j], row[j + 1])
    }
  }

  const rows: Row[] = []
  let i = 0
  let j = 0
  while (i < n && j < m) {
    if (normalize(a[i]) === normalize(b[j])) {
      rows.push({ type: 'equal', text: a[i], a: i + 1, b: j + 1 })
      i++
      j++
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      rows.push({ type: 'del', text: a[i], a: i + 1, b: null })
      i++
    } else {
      rows.push({ type: 'add', text: b[j], a: null, b: j + 1 })
      j++
    }
  }
  while (i < n) {
    rows.push({ type: 'del', text: a[i], a: i + 1, b: null })
    i++
  }
  while (j < m) {
    rows.push({ type: 'add', text: b[j], a: null, b: j + 1 })
    j++
  }
  return rows
}

export default function DiffTool() {
  const [left, setLeft] = useState('')
  const [right, setRight] = useState('')
  const [ignoreSpace, setIgnoreSpace] = useState<'strict' | 'trim'>('strict')
  const toast = useToast()

  const normalize = ignoreSpace === 'trim' ? (line: string) => line.trim() : (line: string) => line

  const { rows, added, removed } = useMemo(() => {
    const a = left ? left.replace(/\r\n/g, '\n').split('\n') : []
    const b = right ? right.replace(/\r\n/g, '\n').split('\n') : []
    const result = lineDiff(a, b, normalize)
    return {
      rows: result,
      added: result.filter((row) => row.type === 'add').length,
      removed: result.filter((row) => row.type === 'del').length,
    }
  }, [left, right, ignoreSpace])

  const unified = useMemo(
    () =>
      rows
        .map((row) => `${row.type === 'add' ? '+' : row.type === 'del' ? '-' : ' '}${row.text}`)
        .join('\n'),
    [rows],
  )

  const visible = rows.length > MAX_RENDER ? rows.slice(0, MAX_RENDER) : rows

  return (
    <ToolLayout title="文本对比" description="按行比较两段文本，红色为删除、绿色为新增，相同行保持原样">
      <div className={styles.inputs}>
        <Panel title="原始文本">
          <TextBox
            value={left}
            onChange={setLeft}
            placeholder="粘贴修改前的内容…"
            rows={9}
          />
        </Panel>
        <Panel title="新文本">
          <TextBox
            value={right}
            onChange={setRight}
            placeholder="粘贴修改后的内容…"
            rows={9}
          />
        </Panel>
      </div>

      <Panel
        title="对比结果"
        action={
          <div className="row">
            <Segmented
              value={ignoreSpace}
              onChange={setIgnoreSpace}
              options={[
                { value: 'strict', label: '精确比较' },
                { value: 'trim', label: '忽略行首尾空格' },
              ]}
            />
            <Button
              variant="ghost"
              disabled={!rows.length}
              onClick={async () => {
                if (await copyText(unified)) toast('已复制 unified diff', 'success')
                else toast('复制失败', 'error')
              }}
            >
              复制差异
            </Button>
          </div>
        }
      >
        <div className={styles.stats}>
          <span className={`chip ${added ? 'chip-ok' : ''}`}>+{added} 行新增</span>
          <span className={`chip ${removed ? 'chip-warn' : ''}`}>-{removed} 行删除</span>
          <span className="chip">{rows.length} 行参与对比</span>
        </div>

        {rows.length === 0 ? (
          <div className={styles.empty}>在左右两侧输入文本后，这里会显示逐行差异</div>
        ) : (
          <div className={styles.viewer}>
            {visible.map((row, index) => (
              <div
                key={`${row.type}-${index}`}
                className={`${styles.line} ${styles[row.type]}`}
              >
                <span className={styles.lineNoA}>{row.a ?? ''}</span>
                <span className={styles.lineNoB}>{row.b ?? ''}</span>
                <span className={styles.mark}>
                  {row.type === 'add' ? '+' : row.type === 'del' ? '−' : ' '}
                </span>
                <span className={styles.text}>{row.text || ' '}</span>
              </div>
            ))}
            {rows.length > MAX_RENDER && (
              <div className={styles.more}>内容较长，仅展示前 {MAX_RENDER} 行差异</div>
            )}
          </div>
        )}
      </Panel>
    </ToolLayout>
  )
}
