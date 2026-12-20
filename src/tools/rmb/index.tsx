import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, Segmented } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import styles from './rmb.module.css'

type Style = 'upper' | 'lower'

const UPPER_DIGITS = ['零', '壹', '贰', '叁', '肆', '伍', '陆', '柒', '捌', '玖']
const LOWER_DIGITS = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九']
const UPPER_SMALL = ['', '拾', '佰', '仟']
const LOWER_SMALL = ['', '十', '百', '千']
const BIG_UNITS = ['', '万', '亿', '万亿']

const DIGIT_VALUE: Record<string, number> = {
  零: 0, 〇: 0, 壹: 1, 一: 1, 贰: 2, 二: 2, 两: 2, 叁: 3, 三: 3,
  肆: 4, 四: 4, 伍: 5, 五: 5, 陆: 6, 六: 6, 柒: 7, 七: 7,
  捌: 8, 八: 8, 玖: 9, 九: 9,
}

const SMALL_UNIT_VALUE: Record<string, number> = {
  拾: 10, 十: 10, 佰: 100, 百: 100, 仟: 1000, 千: 1000,
}

const thousandSeparator = new Intl.NumberFormat('zh-CN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

function sectionText(section: number, digits: string[], small: string[]): string {
  let text = ''
  let zero = true
  let unit = 0
  let value = section
  while (value > 0) {
    const digit = value % 10
    if (digit === 0) {
      if (!zero) {
        text = digits[0] + text
        zero = true
      }
    } else {
      zero = false
      text = digits[digit] + small[unit] + text
    }
    unit++
    value = Math.floor(value / 10)
  }
  return text
}

function integerText(integer: number, digits: string[], small: string[]): string {
  if (integer === 0) return digits[0]
  const sections: number[] = []
  let rest = integer
  while (rest > 0) {
    sections.push(rest % 10000)
    rest = Math.floor(rest / 10000)
  }
  let out = ''
  for (let index = sections.length - 1; index >= 0; index--) {
    const section = sections[index]
    if (section === 0) {
      if (out && !out.endsWith(digits[0])) out += digits[0]
      continue
    }
    const needsZero = out && section < 1000
    out += (needsZero ? digits[0] : '') + sectionText(section, digits, small) + BIG_UNITS[index]
  }
  return out.replace(new RegExp(`${digits[0]}{2,}`, 'g'), digits[0]).replace(new RegExp(`${digits[0]}+$`), '')
}

interface RmbResult {
  text: string
  integer: string
  jiao: number
  fen: number
  negative: boolean
}

function toRmb(input: string, style: Style): RmbResult | { error: string } {
  const raw = input.trim().replace(/,/g, '')
  if (!raw) return { error: '请输入金额' }
  if (!/^-?\d+(\.\d+)?$/.test(raw)) return { error: '金额格式不正确，请只输入数字，例如 12345.67' }

  const negative = raw.startsWith('-')
  const unsigned = negative ? raw.slice(1) : raw
  const [intPartRaw, decPartRaw = ''] = unsigned.split('.')
  const intPart = intPartRaw.replace(/^0+(?=\d)/, '')
  if (intPart.length > 15) return { error: '金额过大，最多支持 15 位整数（千万亿级）' }

  const decimals = (decPartRaw + '000').slice(0, 3)
  let jiao = Number(decimals[0])
  let fen = Number(decimals[1])
  if (Number(decimals[2]) >= 5) {
    fen++
    if (fen >= 10) {
      fen = 0
      jiao++
    }
  }
  let integer = Number(intPart)
  if (jiao >= 10) {
    jiao = 0
    integer++
  }

  const digits = style === 'upper' ? UPPER_DIGITS : LOWER_DIGITS
  const small = style === 'upper' ? UPPER_SMALL : LOWER_SMALL

  let text = `${integerText(integer, digits, small)}元`
  if (jiao === 0 && fen === 0) {
    text += '整'
  } else {
    if (jiao > 0) text += `${digits[jiao]}角`
    else text += digits[0]
    if (fen > 0) text += `${digits[fen]}分`
  }
  if (negative && (integer > 0 || jiao > 0 || fen > 0)) text = `负${text}`

  return { text, integer: intPart, jiao, fen, negative }
}

function parseRmbText(input: string): { value: number; yuan: string } | { error: string } {
  let text = input.trim().replace(/\s/g, '').replace(/^人民币/, '').replace(/圆/g, '元').replace(/整$/, '')
  if (!text) return { error: '请输入大写金额' }

  const negative = text.startsWith('负')
  if (negative) text = text.slice(1)

  const yuanIndex = text.indexOf('元')
  const intPart = yuanIndex >= 0 ? text.slice(0, yuanIndex) : text
  const decPart = yuanIndex >= 0 ? text.slice(yuanIndex + 1) : ''

  let total = 0
  let section = 0
  let digit = 0

  for (const char of intPart) {
    const digitValue = DIGIT_VALUE[char]
    if (digitValue !== undefined) {
      digit = digitValue
      continue
    }
    if (SMALL_UNIT_VALUE[char]) {
      section += (digit || (section === 0 ? 1 : 0)) * SMALL_UNIT_VALUE[char]
      digit = 0
      continue
    }
    if (char === '万') {
      total += (section + digit) * 10000
      section = 0
      digit = 0
      continue
    }
    if (char === '亿') {
      total = (total + section + digit) * 100000000
      section = 0
      digit = 0
      continue
    }
    return { error: `无法识别的字符「${char}」` }
  }
  total += section + digit

  let cents = 0
  for (let index = 0; index < decPart.length; index++) {
    const char = decPart[index]
    if (char === '角') {
      cents += digit * 10
      digit = 0
      continue
    }
    if (char === '分') {
      cents += digit
      digit = 0
      continue
    }
    const digitValue = DIGIT_VALUE[char]
    if (digitValue !== undefined) {
      digit = digitValue
      continue
    }
    return { error: `无法识别的字符「${char}」` }
  }

  const value = total + cents / 100
  if (!Number.isFinite(value)) return { error: '金额解析失败' }
  return { value: negative ? -value : value, yuan: thousandSeparator.format(negative ? -value : value) }
}

export default function RmbTool() {
  const [amount, setAmount] = useState('12345.67')
  const [style, setStyle] = useState<Style>('upper')
  const [upperInput, setUpperInput] = useState('人民币壹万贰仟叁佰肆拾伍元陆角柒分')
  const toast = useToast()

  const result = useMemo(() => toRmb(amount, style), [amount, style])
  const reverse = useMemo(() => (upperInput.trim() ? parseRmbText(upperInput) : null), [upperInput])

  const output = result && 'text' in result ? result.text : ''

  return (
    <ToolLayout title="人民币金额大写" description="合同、发票、报销单常用：数字金额一键转中文大写，也能把大写金额还原成数字">
      <Panel
        title="金额输入"
        action={
          <Segmented
            value={style}
            onChange={setStyle}
            options={[
              { value: 'upper', label: '大写 壹贰叁' },
              { value: 'lower', label: '小写 一二三' },
            ]}
          />
        }
      >
        <Field label="数字金额" hint="支持小数与负数，最多两位小数（第三位四舍五入）">
          <Input value={amount} onChange={setAmount} placeholder="12345.67" ariaLabel="数字金额" />
        </Field>

        {result && 'error' in result && <div className={styles.error}>✗ {result.error}</div>}

        {result && 'text' in result && (
          <div className={styles.cards}>
            <div className={styles.card}>
              <span className={styles.cardLabel}>元</span>
              <span className={styles.cardValue}>{result.integer || '0'}</span>
            </div>
            <div className={styles.card}>
              <span className={styles.cardLabel}>角</span>
              <span className={styles.cardValue}>{result.jiao}</span>
            </div>
            <div className={styles.card}>
              <span className={styles.cardLabel}>分</span>
              <span className={styles.cardValue}>{result.fen}</span>
            </div>
          </div>
        )}
      </Panel>

      <Panel
        title="大写结果"
        action={
          <Button
            disabled={!output}
            onClick={async () => {
              if (await copyText(output)) toast('已复制大写金额', 'success')
              else toast('复制失败', 'error')
            }}
          >
            复制
          </Button>
        }
      >
        <div className={styles.output}>{output || '—'}</div>
      </Panel>

      <Panel title="大写转数字">
        <Field label="大写金额" hint="例如：人民币壹万贰仟叁佰肆拾伍元陆角柒分">
          <Input value={upperInput} onChange={setUpperInput} placeholder="人民币壹万贰仟叁佰肆拾伍元陆角柒分" ariaLabel="大写金额" />
        </Field>
        {reverse && 'error' in reverse && <div className={styles.error}>✗ {reverse.error}</div>}
        {reverse && 'value' in reverse && (
          <div className={styles.reverseResult}>
            <span className={styles.cardLabel}>解析结果</span>
            <span className={styles.reverseValue}>¥ {reverse.yuan}</span>
            <span className={styles.reverseRaw}>{reverse.value}</span>
          </div>
        )}
      </Panel>
    </ToolLayout>
  )
}
