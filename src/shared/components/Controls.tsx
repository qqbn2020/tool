import type { ChangeEvent, CSSProperties, ReactNode } from 'react'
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

/** 带复制按钮的输出框（只读） */
export function ResultBox({
  value,
  placeholder = '结果将显示在这里…',
  rows = 6,
}: {
  value: string
  placeholder?: string
  rows?: number
}) {
  return (
    <textarea
      className={styles.result}
      value={value}
      placeholder={placeholder}
      readOnly
      spellCheck={false}
      rows={rows}
    />
  )
}

/** 通用多行输入框 */
export function TextBox({
  value,
  onChange,
  placeholder,
  rows = 7,
  mono = true,
}: {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  rows?: number
  mono?: boolean
}) {
  return (
    <textarea
      className={`${styles.input} ${mono ? '' : styles.sans}`}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      rows={rows}
      spellCheck={false}
    />
  )
}

/** 单行输入框 */
export function Input({
  value,
  onChange,
  placeholder,
  type = 'text',
  min,
  max,
  step,
  style,
  ariaLabel,
}: {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  type?: 'text' | 'number' | 'password' | 'date' | 'time'
  min?: number
  max?: number
  step?: number
  style?: CSSProperties
  ariaLabel?: string
}) {
  return (
    <input
      className={styles.line}
      type={type}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      min={min}
      max={max}
      step={step}
      style={style}
      aria-label={ariaLabel}
      spellCheck={false}
    />
  )
}

export interface SelectOption {
  value: string
  label: string
}

/** 下拉选择 */
export function Select({
  value,
  onChange,
  options,
  ariaLabel,
  style,
  grow = false,
}: {
  value: string
  onChange: (value: string) => void
  options: SelectOption[]
  ariaLabel?: string
  style?: CSSProperties
  grow?: boolean
}) {
  return (
    <select
      className={`${styles.select} ${grow ? styles.growSelect : ''}`}
      value={value}
      onChange={(event: ChangeEvent<HTMLSelectElement>) => onChange(event.target.value)}
      aria-label={ariaLabel}
      style={style}
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  )
}

/** 表单字段：标签 + 控件 + 说明 */
export function Field({
  label,
  hint,
  children,
  inline = false,
}: {
  label: string
  hint?: string
  children: ReactNode
  inline?: boolean
}) {
  return (
    <label className={`${styles.field} ${inline ? styles.fieldInline : ''}`}>
      <span className={styles.fieldLabel}>{label}</span>
      <span className={styles.fieldControl}>{children}</span>
      {hint && <span className={styles.fieldHint}>{hint}</span>}
    </label>
  )
}

/** 滑块 */
export function Range({
  value,
  onChange,
  min = 0,
  max = 100,
  step = 1,
  ariaLabel,
}: {
  value: number
  onChange: (value: number) => void
  min?: number
  max?: number
  step?: number
  ariaLabel?: string
}) {
  return (
    <input
      className={styles.range}
      type="range"
      value={value}
      min={min}
      max={max}
      step={step}
      aria-label={ariaLabel}
      onChange={(event) => onChange(Number(event.target.value))}
    />
  )
}

/** 分段切换按钮组 */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T
  onChange: (value: T) => void
  options: { value: T; label: string }[]
}) {
  return (
    <div className={styles.segmented} role="group">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className={`${styles.segBtn} ${option.value === value ? styles.segActive : ''}`}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
