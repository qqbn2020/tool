import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Input, Segmented } from '../../shared/components/Controls'
import styles from './pwd-strength.module.css'

const COMMON_WORDS = [
  'password', 'admin', 'qwerty', 'letmein', 'welcome', 'iloveyou', 'monkey', 'dragon', 'abc123',
  '123456', '111111', '000000', 'passw0rd', 'root', 'test', 'guest', 'login', 'master', 'sunshine',
]

const KEYBOARD_RUNS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm', '1234567890', 'qazwsx', '1qaz2wsx']

const SEQUENCES = 'abcdefghijklmnopqrstuvwxyz0123456789'

function analyze(password: string) {
  const pools: { label: string; size: number }[] = []
  if (/[a-z]/.test(password)) pools.push({ label: '小写字母', size: 26 })
  if (/[A-Z]/.test(password)) pools.push({ label: '大写字母', size: 26 })
  if (/[0-9]/.test(password)) pools.push({ label: '数字', size: 10 })
  if (/[^a-zA-Z0-9]/.test(password)) pools.push({ label: '符号', size: 33 })
  const poolSize = pools.reduce((sum, item) => sum + item.size, 0)
  const entropy = password.length > 0 && poolSize > 0 ? password.length * Math.log2(poolSize) : 0

  const issues: string[] = []
  if (password) {
    if (password.length < 8) issues.push('长度不足 8 位，建议至少 12 位')
    else if (password.length < 12) issues.push('长度 12 位以上更安全')
    if (pools.length < 3) issues.push('字符类型偏少，混用大小写、数字、符号')
    if (/^(.)\1+$/.test(password)) issues.push('全部为同一字符重复')
    if (/(.)\1{2,}/.test(password)) issues.push('存在连续 3 次以上重复字符')
    const lower = password.toLowerCase()
    if (COMMON_WORDS.some((word) => lower.includes(word))) issues.push('包含常见弱口令或字典词')
    if (KEYBOARD_RUNS.some((run) => lower.includes(run))) issues.push('包含键盘连续按键')
    for (let index = 0; index + 3 <= lower.length; index++) {
      const chunk = lower.slice(index, index + 4)
      const forward = SEQUENCES.indexOf(chunk)
      const backward = SEQUENCES.indexOf(chunk.split('').reverse().join(''))
      if (forward >= 0 || backward >= 0) {
        issues.push('包含 4 位以上顺序字符（如 abcd、4321）')
        break
      }
    }
    if (/(19|20)\d{2}/.test(password)) issues.push('疑似包含年份，容易被字典命中')
    if (/^[a-zA-Z]+$/.test(password) && password.length < 10) issues.push('纯字母且过短')
  }

  // 10^10 次/秒 离线爆破
  const seconds = entropy > 0 ? Math.pow(2, entropy - 1) / 1e10 : 0
  const human = (() => {
    if (!password) return '—'
    if (seconds < 1) return '瞬间'
    const units: [number, string][] = [
      [60, '秒'], [60, '分钟'], [24, '小时'], [365, '天'], [100, '年'], [10, '世纪'],
    ]
    let value = seconds
    let label = '秒'
    for (const [factor, name] of units) {
      label = name
      if (value < factor) break
      value /= factor
    }
    if (value > 1e6) return '远超宇宙年龄'
    return `${value.toFixed(value < 10 ? 1 : 0)} ${label}`
  })()

  let score = 0
  if (entropy >= 30) score = 1
  if (entropy >= 50) score = 2
  if (entropy >= 70) score = 3
  if (entropy >= 90) score = 4
  if (issues.some((item) => item.includes('弱口令') || item.includes('同一字符'))) score = Math.min(score, 1)

  const levels = ['极弱', '弱', '中等', '强', '很强']
  return { pools, poolSize, entropy, issues, human, seconds, score, level: levels[score] }
}

export default function PwdStrengthTool() {
  const [password, setPassword] = useState('')
  const [visible, setVisible] = useState<'hide' | 'show'>('hide')
  const result = useMemo(() => analyze(password), [password])

  return (
    <ToolLayout title="密码强度评估" description="熵值、离线爆破耗时与弱模式检查，密码不上传只在本地计算">
      <Panel
        title="待评估密码"
        action={
          <Segmented
            value={visible}
            onChange={setVisible}
            options={[
              { value: 'hide', label: '隐藏' },
              { value: 'show', label: '显示' },
            ]}
          />
        }
      >
        <Input
          value={password}
          onChange={setPassword}
          type={visible === 'hide' ? 'password' : 'text'}
          placeholder="输入要评估的密码"
          ariaLabel="待评估密码"
        />
        <div className={styles.meter}>
          <div
            className={styles.meterFill}
            data-level={result.score}
            style={{ width: `${(result.score + 1) * 20}%` }}
          />
        </div>
        <div className={styles.meterLabel}>
          <span>强度：<strong>{password ? result.level : '—'}</strong></span>
          <span>熵 ≈ <strong>{result.entropy.toFixed(1)} bit</strong></span>
          <span>字符集 <strong>{result.poolSize}</strong></span>
          <span>离线爆破 <strong>{result.human}</strong></span>
        </div>
      </Panel>

      <Panel title="字符构成">
        <div className={styles.pools}>
          {result.pools.length === 0 && <span className={styles.faint}>尚未输入</span>}
          {result.pools.map((item) => (
            <span key={item.label} className="chip chip-ok">
              {item.label}（{item.size}）
            </span>
          ))}
        </div>
      </Panel>

      <Panel title="问题与建议">
        {result.issues.length === 0 ? (
          <p className={styles.ok}>{password ? '未检出常见弱模式，继续保持唯一、不重复使用。' : '输入密码后显示检查结果。'}</p>
        ) : (
          <ul className={styles.issues}>
            {result.issues.map((issue) => (
              <li key={issue}>{issue}</li>
            ))}
          </ul>
        )}
      </Panel>
    </ToolLayout>
  )
}
