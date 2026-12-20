import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, Segmented, Select } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import styles from './number-base.module.css'

const BASES = [
  { value: 'auto', label: '自动识别' },
  { value: '2', label: '二进制 (2)' },
  { value: '8', label: '八进制 (8)' },
  { value: '10', label: '十进制 (10)' },
  { value: '16', label: '十六进制 (16)' },
  { value: '36', label: '36 进制 (36)' },
]

const OUTPUT_BASES = [
  { base: 2, label: '二进制', prefix: '0b' },
  { base: 8, label: '八进制', prefix: '0o' },
  { base: 10, label: '十进制', prefix: '' },
  { base: 16, label: '十六进制', prefix: '0x' },
  { base: 36, label: '36 进制', prefix: '' },
]

function detectBase(raw: string): number {
  const value = raw.trim().toLowerCase()
  if (value.startsWith('0x')) return 16
  if (value.startsWith('0b')) return 2
  if (value.startsWith('0o')) return 8
  return 10
}

function parseToBigInt(raw: string, base: number): bigint | null {
  let value = raw.trim().toLowerCase().replace(/\s|_/g, '')
  if (!value) return null
  if (base === 16) value = value.replace(/^0x/, '')
  if (base === 2) value = value.replace(/^0b/, '')
  if (base === 8) value = value.replace(/^0o/, '')

  let negative = false
  if (value.startsWith('-')) {
    negative = true
    value = value.slice(1)
  } else if (value.startsWith('+')) {
    value = value.slice(1)
  }
  if (!value) return null

  let result = 0n
  const radix = BigInt(base)
  for (const char of value) {
    const digit = parseInt(char, 36)
    if (Number.isNaN(digit) || digit >= base) return null
    result = result * radix + BigInt(digit)
  }
  return negative ? -result : result
}

function groupBinary(binary: string): string {
  const sign = binary.startsWith('-') ? '-' : ''
  const digits = sign ? binary.slice(1) : binary
  const padded = digits.padStart(Math.ceil(digits.length / 4) * 4, '0')
  return sign + padded.replace(/(.{4})(?=.)/g, '$1 ')
}

export default function NumberBaseTool() {
  const [value, setValue] = useState('')
  const [sourceBase, setSourceBase] = useState('auto')
  const toast = useToast()

  const base = sourceBase === 'auto' ? detectBase(value) : Number(sourceBase)

  const parsed = useMemo(() => {
    if (!value.trim()) return null
    return parseToBigInt(value, base)
  }, [value, base])

  const results = parsed === null ? [] : OUTPUT_BASES.map((item) => ({
    ...item,
    text: parsed.toString(item.base).toUpperCase(),
  }))

  const decimal = parsed === null ? null : parsed.toString(10)
  const bitLength = parsed === null ? 0 : parsed < 0n ? (-parsed).toString(2).length : parsed.toString(2).length

  return (
    <ToolLayout title="进制转换" description="在常用进制之间转换整数，支持超大整数、负号、下划线与 0x/0b/0o 前缀">
      <Panel title="输入">
        <div className={styles.inputRow}>
          <Input
            value={value}
            onChange={setValue}
            placeholder="例如 255 / 0xFF / 0b11111111 / -1024"
            ariaLabel="待转换的数值"
            style={{ flex: 1, minWidth: 200 }}
          />
          <Field label="输入进制">
            <Select value={sourceBase} onChange={setSourceBase} options={BASES} ariaLabel="输入进制" />
          </Field>
        </div>
        <div className={styles.hint}>
          当前按 <strong>{base}</strong> 进制解析
          {sourceBase === 'auto' && value.trim() && '（未识别前缀时默认十进制）'}
          {parsed === null && value.trim() && <span className={styles.invalid}> · 含有非法字符</span>}
        </div>
      </Panel>

      {parsed !== null && (
        <>
          <div className={styles.grid}>
            {results.map((item) => (
              <button
                type="button"
                key={item.base}
                className={styles.cell}
                onClick={async () => {
                  if (await copyText(item.text)) toast(`已复制${item.label}`, 'success')
                }}
                title="点击复制"
              >
                <span className={styles.cellLabel}>{item.label}</span>
                <span className={styles.cellValue}>{item.text}</span>
                <span className={styles.cellBase}>base {item.base}</span>
              </button>
            ))}
          </div>

          <Panel title="详细信息">
            <div className={styles.details}>
              <div className={styles.detailRow}>
                <span>二进制（按 4 位分组）</span>
                <code>{groupBinary(parsed.toString(2))}</code>
              </div>
              <div className={styles.detailRow}>
                <span>位数</span>
                <code>{bitLength} bit</code>
              </div>
              <div className={styles.detailRow}>
                <span>十进制</span>
                <code>{decimal}</code>
              </div>
              <div className={styles.detailRow}>
                <span>是否为零</span>
                <code>{parsed === 0n ? '是' : '否'}</code>
              </div>
            </div>
          </Panel>
        </>
      )}

      {parsed === null && value.trim() && (
        <div className={styles.empty}>输入内容无法按 {base} 进制解析，请检查字符或切换输入进制</div>
      )}

      <Panel title="快捷输入">
        <div className={styles.quick}>
          {['255', '0xFF', '0b1010', '1048576', '-1', '9223372036854775807'].map((sample) => (
            <Button key={sample} variant="ghost" onClick={() => setValue(sample)}>
              {sample}
            </Button>
          ))}
        </div>
        <div className={styles.quick} style={{ marginTop: 10 }}>
          <Segmented
            value={sourceBase}
            onChange={setSourceBase}
            options={[
              { value: 'auto', label: '自动' },
              { value: '10', label: '10' },
              { value: '16', label: '16' },
              { value: '2', label: '2' },
            ]}
          />
        </div>
      </Panel>
    </ToolLayout>
  )
}
