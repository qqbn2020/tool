import type { CSSProperties, ReactNode } from 'react'
import styles from './Controls.module.css'

/** 工具内统一的按钮 */
export function Button({
  children,
  onClick,
  variant = 'primary',
  disabled = false,
  type = 'button',
  style,
}: {
  children: ReactNode
  onClick?: () => void
  variant?: 'primary' | 'ghost' | 'danger'
  disabled?: boolean
  type?: 'button' | 'submit'
  style?: CSSProperties
}) {
  return (
    <button
      type={type}
      className={`${styles.btn} ${styles[variant]}`}
      onClick={onClick}
      disabled={disabled}
      style={style}
    >
      {children}
    </button>
  )
}

/** 带复制按钮的输出框 */
export function ResultBox({ value, placeholder = '结果将显示在这里…' }: { value: string; placeholder?: string }) {
  return (
    <textarea
      className={styles.result}
      value={value}
      placeholder={placeholder}
      readOnly
      spellCheck={false}
    />
  )
}

/** 通用输入文本框 */
export function TextBox({
  value,
  onChange,
  placeholder,
  rows = 7,
}: {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  rows?: number
}) {
  return (
    <textarea
      className={styles.input}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      rows={rows}
      spellCheck={false}
    />
  )
}
