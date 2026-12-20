import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { TextBox } from '../../shared/components/Controls'
import styles from './freq.module.css'

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')

const SAMPLE =
  'Everyone said the old lighthouse had been empty for years, yet every night at exactly nine the light began to turn. Nobody in the village could explain it, and nobody was willing to climb the stairs to find out why the lamp still burned.'

export default function FreqTool() {
  const [text, setText] = useState(SAMPLE)

  const stats = useMemo(() => {
    const counts = new Array(26).fill(0) as number[]
    let total = 0
    let other = 0
    for (const char of text) {
      const upper = char.toUpperCase()
      const index = LETTERS.indexOf(upper)
      if (index >= 0) {
        counts[index] += 1
        total += 1
      } else if (/\S/.test(char)) {
        other += 1
      }
    }
    const pairs = counts.reduce((sum, count) => sum + count * (count - 1), 0)
    const ic = total > 1 ? pairs / (total * (total - 1)) : 0
    const max = Math.max(...counts, 1)
    const sorted = counts
      .map((count, index) => ({ letter: LETTERS[index], count, ratio: total ? count / total : 0 }))
      .sort((left, right) => right.count - left.count || left.letter.localeCompare(right.letter))
    return { counts, total, other, ic, max, sorted }
  }, [text])

  const hint =
    stats.total === 0
      ? ''
      : stats.ic > 0.06
        ? '重合指数接近 0.065，像单表替换或自然语言英文'
        : stats.ic > 0.045
          ? '重合指数介于两者之间，可能是较短文本或多表混合'
          : '重合指数偏低，倾向维吉尼亚等多表替换密码'

  return (
    <ToolLayout title="字母频率分析" description="密文字母频次、百分比条形图与重合指数，判断密码类型的第一步">
      <Panel title="密文">
        <TextBox
          value={text}
          onChange={setText}
          rows={7}
          placeholder="粘贴密文，非字母字符会自动忽略"
        />
        <div className={styles.summary}>
          <span className={styles.stat}>字母总数 <strong>{stats.total}</strong></span>
          <span className={styles.stat}>其他非空白字符 <strong>{stats.other}</strong></span>
          <span className={styles.stat}>重合指数 IC <strong>{stats.ic.toFixed(4)}</strong></span>
          <span className={styles.stat}>去重字母数 <strong>{stats.counts.filter((c) => c > 0).length}</strong></span>
        </div>
        {hint && <p className={styles.hint}>{hint}</p>}
      </Panel>

      <Panel title="频次分布">
        <div className={styles.chart}>
          {stats.sorted.map((item) => (
            <div key={item.letter} className={styles.bar}>
              <span className={styles.letter}>{item.letter}</span>
              <div className={styles.track}>
                <div
                  className={styles.fill}
                  style={{ width: `${(item.count / stats.max) * 100}%` }}
                />
              </div>
              <span className={styles.count}>{item.count}</span>
              <span className={styles.percent}>{(item.ratio * 100).toFixed(1)}%</span>
            </div>
          ))}
        </div>
      </Panel>
    </ToolLayout>
  )
}
