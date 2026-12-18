import { useCallback, useEffect, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, ResultBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import styles from './password.module.css'

type CharsetKey = 'lower' | 'upper' | 'digit' | 'symbol'

const CHARSETS: Record<CharsetKey, string> = {
  lower: 'abcdefghijklmnopqrstuvwxyz',
  upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  digit: '0123456789',
  symbol: '!@#$%^&*()-_=+[]{};:,.?',
}
const CONFUSABLE = new Set('O0oIl1|`~')

/** 使用 crypto.getRandomValues 生成 0..max-1 的均匀随机整数 */
function randomInt(max: number): number {
  const limit = Math.floor(0x100000000 / max) * max
  const buf = new Uint32Array(1)
  let n = 0
  do {
    crypto.getRandomValues(buf)
    n = buf[0]
  } while (n >= limit)
  return n % max
}

function generate(length: number, sets: CharsetKey[], avoidConfusable: boolean): string {
  let pool = sets.map((s) => CHARSETS[s]).join('')
  if (avoidConfusable) {
    pool = Array.from(pool).filter((c) => !CONFUSABLE.has(c)).join('')
  }
  if (!pool) return ''
  // 保证每类选中的字符至少出现一次
  const result: string[] = []
  sets.forEach((s) => {
    let chars = Array.from(CHARSETS[s])
    if (avoidConfusable) chars = chars.filter((c) => !CONFUSABLE.has(c))
    if (chars.length) result.push(chars[randomInt(chars.length)])
  })
  while (result.length < length) result.push(pool[randomInt(pool.length)])
  // 洗牌
  for (let i = result.length - 1; i > 0; i--) {
    const j = randomInt(i + 1)
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result.slice(0, length).join('')
}

function strength(length: number, sets: CharsetKey[]): { label: string; level: number; color: string } {
  const poolSize = sets.reduce((n, s) => n + CHARSETS[s].length, 0)
  const entropy = length * Math.log2(Math.max(poolSize, 1))
  if (entropy < 40) return { label: '弱', level: 1, color: 'var(--danger)' }
  if (entropy < 60) return { label: '中', level: 2, color: '#d97706' }
  if (entropy < 80) return { label: '强', level: 3, color: 'var(--success)' }
  return { label: '很强', level: 4, color: 'var(--success)' }
}

const LABELS: Record<CharsetKey, string> = {
  lower: '小写字母 a-z',
  upper: '大写字母 A-Z',
  digit: '数字 0-9',
  symbol: '特殊符号 !@#…',
}

export default function PasswordTool() {
  const [length, setLength] = useState(16)
  const [enabled, setEnabled] = useState<CharsetKey[]>(['lower', 'upper', 'digit', 'symbol'])
  const [avoid, setAvoid] = useState(false)
  const [password, setPassword] = useState('')
  const toast = useToast()

  const generateNow = useCallback(() => {
    setPassword(generate(length, enabled, avoid))
  }, [length, enabled, avoid])

  useEffect(() => {
    generateNow()
    // 仅在首次挂载时自动生成，避免每次调整参数都重置
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const toggle = (key: CharsetKey) => {
    setEnabled((prev) => {
      if (prev.includes(key)) {
        if (prev.length === 1) return prev
        return prev.filter((k) => k !== key)
      }
      return [...prev, key]
    })
  }

  const s = strength(length, enabled)

  return (
    <ToolLayout title="随机密码生成器" description="基于 Web Crypto 安全随机数，生成的密码仅在本地浏览器产生">
      <Panel title="生成设置">
        <div className={styles.field}>
          <div className="spread">
            <label htmlFor="len">密码长度</label>
            <span className="mono" style={{ color: 'var(--primary)', fontWeight: 600 }}>{length}</span>
          </div>
          <input
            id="len"
            type="range"
            min={4}
            max={64}
            value={length}
            onChange={(e) => setLength(Number(e.target.value))}
            className={styles.range}
          />
        </div>
        <div className={styles.options}>
          {(Object.keys(CHARSETS) as CharsetKey[]).map((key) => (
            <label key={key} className={styles.option}>
              <input
                type="checkbox"
                checked={enabled.includes(key)}
                onChange={() => toggle(key)}
              />
              {LABELS[key]}
            </label>
          ))}
          <label className={styles.option}>
            <input type="checkbox" checked={avoid} onChange={(e) => setAvoid(e.target.checked)} />
            排除易混淆字符 (O/0/l/1…)
          </label>
        </div>
        <Button onClick={generateNow} style={{ marginTop: 4 }}>
          生成密码
        </Button>
      </Panel>

      <Panel title="生成结果">
        <ResultBox value={password} placeholder="点击上方按钮生成…" />
        <div className={styles.strengthRow}>
          <span className="muted">强度：</span>
          <div className={styles.barTrack}>
            <div
              className={styles.barFill}
              style={{ width: `${s.level * 25}%`, background: s.color }}
            />
          </div>
          <span style={{ color: s.color, fontWeight: 600 }}>{s.label}</span>
          <Button
            variant="ghost"
            onClick={async () => {
              if (password && (await copyText(password))) toast('密码已复制', 'success')
              else toast('复制失败', 'error')
            }}
            disabled={!password}
          >
            复制
          </Button>
        </div>
      </Panel>
    </ToolLayout>
  )
}
