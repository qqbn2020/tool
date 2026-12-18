import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, ResultBox, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import styles from './stats.module.css'

interface Stat {
  label: string
  value: number
}

export default function TextStatsTool() {
  const [text, setText] = useState('')
  const toast = useToast()

  const { stats, lines, unique } = useMemo(() => {
    const chars = text.length
    const chinese = (text.match(/[\u4e00-\u9fff]/g) || []).length
    const words = (text.match(/[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g) || []).length
    const lineArr = text.split('\n')
    const nonEmptyLines = lineArr.filter((l) => l.trim().length > 0)
    const paragraphs = text.split(/\n\s*\n/).filter((p) => p.trim().length > 0).length
    const seen = new Set<string>()
    const uniqueLines = nonEmptyLines.filter((l) => {
      const key = l.trim()
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
    return {
      stats: [
        { label: '总字符数', value: chars },
        { label: '中文字数', value: chinese },
        { label: '英文单词', value: words },
        { label: '行数', value: lineArr.length },
        { label: '非空行', value: nonEmptyLines.length },
        { label: '段落数', value: paragraphs },
      ] as Stat[],
      lines: nonEmptyLines.length,
      unique: uniqueLines.join('\n'),
    }
  }, [text])

  return (
    <ToolLayout title="文本统计" description="实时统计字数、行数与段落数，一键去除重复行">
      <Panel title="输入文本">
        <TextBox value={text} onChange={setText} placeholder="粘贴或输入文本…" rows={9} />
      </Panel>

      <Panel title="统计结果">
        <div className={styles.grid}>
          {stats.map((s) => (
            <div key={s.label} className={styles.stat}>
              <div className={styles.statValue}>{s.value.toLocaleString()}</div>
              <div className={styles.statLabel}>{s.label}</div>
            </div>
          ))}
        </div>
      </Panel>

      <Panel
        title="去重后的非空行"
        action={
          <Button
            onClick={async () => {
              if (await copyText(unique)) toast('已复制', 'success')
              else toast('复制失败', 'error')
            }}
            disabled={!unique}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={unique} placeholder={`共 ${lines} 行非空内容，去重后显示在这里…`} />
      </Panel>
    </ToolLayout>
  )
}
