import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import styles from './chn-num.module.css'

type Mode = 'toChinese' | 'toNumber'
type Style = 'lower' | 'upper'

const LOWER_DIGITS = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九']
const UPPER_DIGITS = ['零', '壹', '贰', '叁', '肆', '伍', '陆', '柒', '捌', '玖']
const LOWER_UNITS = ['', '十', '百', '千']
const UPPER_UNITS = ['', '拾', '佰', '仟']
const BIG_UNITS = ['', '万', '亿', '万亿']

function sectionToText(section: number, digits: string[], units: string[]): string {
  const str = String(section).padStart(4, '0')
  let out = ''
  let pendingZero = false
  for (let index = 0; index < 4; index++) {
    const digit = Number(str[index])
    if (digit === 0) {
      pendingZero = true
      continue
    }
    if (pendingZero && out) out += digits[0]
    pendingZero = false
    out += digits[digit] + units[3 - index]
  }
  return out
}

function intToChinese(value: number, upper: boolean): string | null {
  if (!Number.isFinite(value) || value < 0) return null
  if (value > 1e16) return null
  const digits = upper ? UPPER_DIGITS : LOWER_DIGITS
  const units = upper ? UPPER_UNITS : LOWER_UNITS
  if (value === 0) return digits[0]

  const sections: { section: number; big: number }[] = []
  let rest = Math.floor(value)
  let index = 0
  while (rest > 0) {
    sections.push({ section: rest % 10000, big: index })
    rest = Math.floor(rest / 10000)
    index++
  }

  let out = ''
  for (let position = sections.length - 1; position >= 0; position--) {
    const { section, big } = sections[position]
    if (section === 0) {
      if (out && !out.endsWith(digits[0])) out += digits[0]
      continue
    }
    out += sectionToText(section, digits, units) + (BIG_UNITS[big] ?? '')
  }

  out = out.replace(new RegExp(`^${digits[1]}${units[1]}`), units[1])
  return out
}

function numberToChinese(raw: string, upper: boolean): string {
  const cleaned = raw.replace(/[,\s_]/g, '')
  if (!/^-?\d*(\.\d+)?$/.test(cleaned) || cleaned === '' || cleaned === '-') {
    return '请输入合法的数字，例如 12345 或 3.14'
  }
  const negative = cleaned.startsWith('-')
  const body = negative ? cleaned.slice(1) : cleaned
  const [intPart, decPart] = body.split('.')
  const intValue = Number(intPart || '0')
  const intText = intToChinese(intValue, upper)
  if (intText === null) return '数字过大，仅支持 1 亿亿以内的整数部分'

  let out = negative ? `负${intText}` : intText
  if (decPart) {
    const digits = upper ? UPPER_DIGITS : LOWER_DIGITS
    out += `点${Array.from(decPart).map((char) => digits[Number(char)]).join('')}`
  }
  return out
}

const CHAR_VALUES: Record<string, number> = {
  零: 0, 〇: 0, 一: 1, 壹: 1, 二: 2, 贰: 2, 两: 2, 三: 3, 叁: 3, 四: 4, 肆: 4,
  五: 5, 伍: 5, 六: 6, 陆: 6, 七: 7, 柒: 7, 八: 8, 捌: 8, 九: 9, 玖: 9,
}
const UNIT_VALUES: Record<string, number> = { 十: 10, 拾: 10, 百: 100, 佰: 100, 千: 1000, 仟: 1000 }

function chineseToNumber(raw: string): { value: number | null; message?: string } {
  const text = raw.trim().replace(/[\s,，]/g, '')
  if (!text) return { value: null, message: '请输入中文数字，例如 一万二千三百四十五' }

  const negative = text.startsWith('负')
  const body = negative ? text.slice(1) : text
  const [intText, decText] = body.split(/[点點]/)

  let total = 0
  let section = 0
  let digit = 0
  let hasDigit = false
  let seen = false

  for (const char of intText) {
    if (char in CHAR_VALUES) {
      digit = CHAR_VALUES[char]
      hasDigit = true
      seen = true
    } else if (char in UNIT_VALUES) {
      section += (hasDigit ? digit : 1) * UNIT_VALUES[char]
      digit = 0
      hasDigit = false
      seen = true
    } else if (char === '万') {
      total += (section + digit) * 10000
      section = 0
      digit = 0
      hasDigit = false
      seen = true
    } else if (char === '亿') {
      total = (total + section + digit) * 1e8
      section = 0
      digit = 0
      hasDigit = false
      seen = true
    } else {
      return { value: null, message: `无法识别的字符「${char}」` }
    }
  }

  let value = total + section + digit
  if (decText) {
    let scale = 0.1
    for (const char of decText) {
      if (!(char in CHAR_VALUES)) return { value: null, message: `小数部分含无法识别的字符「${char}」` }
      value += CHAR_VALUES[char] * scale
      scale /= 10
    }
  }
  if (!seen) return { value: null, message: '没有识别到中文数字' }
  return { value: negative ? -value : value }
}

const SAMPLE = '12345'

export default function ChnNumTool() {
  const [mode, setMode] = useState<Mode>('toChinese')
  const [style, setStyle] = useState<Style>('lower')
  const [input, setInput] = useState(SAMPLE)
  const toast = useToast()

  const { output, error } = useMemo(() => {
    if (mode === 'toChinese') {
      const text = numberToChinese(input, style === 'upper')
      const failed = text.startsWith('请输入') || text.startsWith('数字过大')
      return { output: text, error: failed ? text : '' }
    }
    const { value, message } = chineseToNumber(input)
    if (value === null) return { output: '', error: message ?? '解析失败' }
    return { output: String(Number(value.toFixed(6))), error: '' }
  }, [mode, style, input])

  return (
    <ToolLayout
      title="中文数字转换"
      description="写合同、票据、章节号常用：数字转中文（小写/大写），也能把「一万二千」读回数字"
    >
      <Panel
        title={mode === 'toChinese' ? '阿拉伯数字' : '中文数字'}
        action={
          <div className="row">
            <Button
              variant="ghost"
              onClick={() => setInput(mode === 'toChinese' ? SAMPLE : '一万二千三百四十五')}
            >
              填入示例
            </Button>
            <Button variant="ghost" onClick={() => setInput('')}>
              清空
            </Button>
          </div>
        }
      >
        <div className={styles.options}>
          <Segmented
            value={mode}
            onChange={setMode}
            options={[
              { value: 'toChinese', label: '数字 → 中文' },
              { value: 'toNumber', label: '中文 → 数字' },
            ]}
          />
          {mode === 'toChinese' && (
            <Segmented
              value={style}
              onChange={setStyle}
              options={[
                { value: 'lower', label: '小写（一万）' },
                { value: 'upper', label: '大写（壹万）' },
              ]}
            />
          )}
        </div>
        <Input
          value={input}
          onChange={setInput}
          placeholder={mode === 'toChinese' ? '如 12345 或 3.14' : '如 一万二千三百四十五'}
          ariaLabel="输入内容"
        />
      </Panel>

      <Panel
        title="转换结果"
        action={
          <Button
            disabled={!output || !!error}
            onClick={async () => {
              if (await copyText(output)) toast('已复制结果', 'success')
              else toast('复制失败', 'error')
            }}
          >
            复制
          </Button>
        }
      >
        {error ? <div className={styles.error}>{error}</div> : <ResultBox value={output} rows={3} />}
        <div className={styles.tips}>
          <span className="chip">小写：零一二三四五六七八九十百千万亿</span>
          <span className="chip">大写：零壹贰叁肆伍陆柒捌玖拾佰仟</span>
          <span className="chip">支持小数与负数</span>
        </div>
      </Panel>
    </ToolLayout>
  )
}
