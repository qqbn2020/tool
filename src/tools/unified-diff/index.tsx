import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

type Op = { type: ' ' | '-' | '+'; text: string; oldNo: number; newNo: number }

// 行级 LCS，回溯出编辑脚本
function diffLines(a: string[], b: string[]): Op[] {
  const n = a.length
  const m = b.length
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0))
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1])
    }
  }
  const ops: Op[] = []
  let i = 0
  let j = 0
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      ops.push({ type: ' ', text: a[i], oldNo: i + 1, newNo: j + 1 })
      i++
      j++
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      ops.push({ type: '-', text: a[i], oldNo: i + 1, newNo: j + 1 })
      i++
    } else {
      ops.push({ type: '+', text: b[j], oldNo: i + 1, newNo: j + 1 })
      j++
    }
  }
  while (i < n) {
    ops.push({ type: '-', text: a[i], oldNo: i + 1, newNo: j + 1 })
    i++
  }
  while (j < m) {
    ops.push({ type: '+', text: b[j], oldNo: i + 1, newNo: j + 1 })
    j++
  }
  return ops
}

export default function UnifiedDiffTool() {
  const toast = useToast()
  const [oldText, setOldText] = useState('line 1\nline 2\nline 3\nline 4')
  const [newText, setNewText] = useState('line 1\nline two\nline 3\nline 4\nline 5')
  const [context, setContext] = useState('3')
  const [oldName, setOldName] = useState('a/file.txt')
  const [newName, setNewName] = useState('b/file.txt')

  const result = useMemo(() => {
    const a = oldText.split('\n')
    const b = newText.split('\n')
    const ops = diffLines(a, b)
    const ctx = Math.max(0, Math.min(20, Number(context) || 3))
    const changed = ops.map(op => op.type !== ' ')
    if (!changed.some(Boolean)) return { output: '', added: 0, removed: 0, hunks: 0, same: true }

    // 按上下文窗口切 hunks
    const hunks: Op[][] = []
    let index = 0
    while (index < ops.length) {
      if (!changed[index]) {
        index++
        continue
      }
      const start = Math.max(0, index - ctx)
      let end = index
      while (end < ops.length) {
        if (changed[end]) {
          end++
          continue
        }
        // 后续 ctx 行内还有变化则继续
        let lookahead = end
        while (lookahead < ops.length && !changed[lookahead]) lookahead++
        if (lookahead < ops.length && lookahead - end <= ctx * 2) end = lookahead
        else break
      }
      const stop = Math.min(ops.length, end + ctx)
      hunks.push(ops.slice(start, stop))
      index = stop
    }

    const lines: string[] = [`--- ${oldName || 'a/file.txt'}`, `+++ ${newName || 'b/file.txt'}`]
    for (const hunk of hunks) {
      const first = hunk[0]
      const oldStart = first.oldNo
      const newStart = first.newNo
      const oldCount = hunk.filter(op => op.type !== '+').length
      const newCount = hunk.filter(op => op.type !== '-').length
      lines.push(`@@ -${oldStart},${oldCount} +${newStart},${newCount} @@`)
      for (const op of hunk) lines.push(op.type + op.text)
    }
    return {
      output: lines.join('\n'),
      added: ops.filter(op => op.type === '+').length,
      removed: ops.filter(op => op.type === '-').length,
      hunks: hunks.length,
      same: false,
    }
  }, [oldText, newText, context, oldName, newName])

  return (
    <ToolLayout
      title="统一 diff 生成"
      description="两段文本生成标准 unified diff，可直接贴进邮件、工单或另存为 .patch"
    >
      <Panel title="内容">
        <div className="grid2">
          <Field label="旧文本">
            <TextBox value={oldText} onChange={setOldText} rows={10} />
          </Field>
          <Field label="新文本">
            <TextBox value={newText} onChange={setNewText} rows={10} />
          </Field>
        </div>
        <div className="grid2">
          <Field label="旧文件路径">
            <Input value={oldName} onChange={setOldName} placeholder="a/file.txt" />
          </Field>
          <Field label="新文件路径">
            <Input value={newName} onChange={setNewName} placeholder="b/file.txt" />
          </Field>
        </div>
        <Field label="上下文行数" hint="默认 3，和 git diff 一致">
          <Input value={context} onChange={setContext} type="number" min={0} max={20} step={1} />
        </Field>
      </Panel>

      <Panel
        title="unified diff"
        action={
          <span className="chip">
            {result.same ? '无差异' : `+${result.added} / −${result.removed} · ${result.hunks} 块`}
          </span>
        }
      >
        <ResultBox value={result.output || '两段文本完全相同'} rows={20} />
        <div className="row" style={{ marginTop: 8 }}>
          <Button
            disabled={!result.output}
            onClick={async () => {
              const ok = await copyText(result.output)
              toast(ok ? '已复制 diff' : '复制失败', ok ? 'success' : 'error')
            }}
          >
            复制 diff
          </Button>
        </div>
      </Panel>

      <Panel title="怎么用">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>把输出存成 `change.patch`，在仓库根目录执行 `git apply change.patch` 即可应用。</li>
          <li>`@@ -旧起始,旧行数 +新起始,新行数 @@` 是块头，行首 `-` 是删除、`+` 是新增、空格是上下文。</li>
          <li>路径前缀 `a/` 与 `b/` 是 git 的习惯，用 `git apply -p0` 可以关掉前缀剥离。</li>
          <li>行尾空格与换行符差异也会被当成改动，比较前建议先统一换行符。</li>
          <li>本工具按行比较，不做字符级 diff；想看词级差异用「逐词文本对比」。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
