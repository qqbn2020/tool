import { useEffect, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import { md5, sha } from '../../shared/lib/crypto'
import styles from './hash.module.css'

type Algo = 'MD5' | 'SHA-1' | 'SHA-256' | 'SHA-384' | 'SHA-512'
const ALGOS: Algo[] = ['MD5', 'SHA-1', 'SHA-256', 'SHA-384', 'SHA-512']

export default function HashTool() {
  const [input, setInput] = useState('')
  const [results, setResults] = useState<Record<Algo, string>>({
    'MD5': '', 'SHA-1': '', 'SHA-256': '', 'SHA-384': '', 'SHA-512': '',
  })
  const [busy, setBusy] = useState(false)
  const toast = useToast()

  const run = async () => {
    setBusy(true)
    try {
      const next = {} as Record<Algo, string>
      for (const algo of ALGOS) {
        next[algo] = algo === 'MD5' ? md5(input) : await sha(input, algo)
      }
      setResults(next)
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => {
    if (input) void run()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [input])

  return (
    <ToolLayout title="哈希计算" description="一次算出多种摘要，输入即自动计算，全程本地进行">
      <Panel title="输入文本">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="输入要计算哈希的文本…"
          rows={4}
          className={styles.input}
          spellCheck={false}
        />
      </Panel>

      <div className={styles.results}>
        {ALGOS.map((algo) => (
          <div key={algo} className={styles.resultCard}>
            <div className={styles.resultHead}>
              <span className={styles.algo}>{algo}</span>
              <Button
                variant="ghost"
                disabled={!results[algo]}
                onClick={async () => {
                  if (await copyText(results[algo])) toast(`${algo} 已复制`, 'success')
                }}
              >
                复制
              </Button>
            </div>
            <div className={`${styles.digest} mono`}>{results[algo] || (busy ? '计算中…' : '—')}</div>
          </div>
        ))}
      </div>
    </ToolLayout>
  )
}
