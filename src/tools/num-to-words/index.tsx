import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
  'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen']
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety']
const SCALES = ['', 'thousand', 'million', 'billion', 'trillion', 'quadrillion', 'quintillion']

const under1000 = (value: number): string => {
  if (value === 0) return ''
  const parts: string[] = []
  const hundreds = Math.floor(value / 100)
  const rest = value % 100
  if (hundreds > 0) parts.push(`${ONES[hundreds]} hundred`)
  if (rest === 0) return parts.join(' ')
  if (rest < 20) parts.push(ONES[rest])
  else {
    const tens = TENS[Math.floor(rest / 10)]
    const ones = rest % 10
    parts.push(ones === 0 ? tens : `${tens}-${ONES[ones]}`)
  }
  return parts.join(' ')
}

const toWords = (value: bigint, british: boolean): string => {
  if (value === 0n) return 'zero'
  const digits = value.toString()
  const groups: number[] = []
  for (let end = digits.length; end > 0; end -= 3) {
    groups.unshift(Number(digits.slice(Math.max(0, end - 3), end)))
  }
  if (groups.length > SCALES.length) return '数字太大（超出 quintillion）'
  const chunks: string[] = []
  groups.forEach((group, index) => {
    if (group === 0) return
    const scale = SCALES[groups.length - 1 - index]
    chunks.push(`${under1000(group)}${scale ? ' ' + scale : ''}`)
  })
  if (british && groups.length > 1) {
    const last = chunks[chunks.length - 1]
    if (groups[groups.length - 1] < 100) {
      chunks[chunks.length - 1] = `and ${last}`
    } else if (chunks.length > 1) {
      chunks[chunks.length - 1] = chunks[chunks.length - 1].replace(/^([a-z]+ hundred)/, '$1 and')
    }
  }
  return chunks.join(', ').replace(', and', ' and')
}

interface WordsOut {
  error: string
  sentence: string
  capital: string
  grouped: string
  digits: number
}

const EMPTY: WordsOut = { error: '', sentence: '', capital: '', grouped: '', digits: 0 }

export default function NumToWordsTool() {
  const [raw, setRaw] = useState('1234567.89')
  const [style, setStyle] = useState<'us' | 'uk'>('us')
  const toast = useToast()

  const out = useMemo<WordsOut>(() => {
    const cleaned = raw.replace(/[,\s]/g, '')
    if (!/^-?\d*\.?\d+$/.test(cleaned)) return { ...EMPTY, error: '请输入数字（可带小数与千分位逗号）' }
    const negative = cleaned.startsWith('-')
    const body = negative ? cleaned.slice(1) : cleaned
    const [intPart, fracPart = ''] = body.split('.')
    if (intPart.length > 21) return { ...EMPTY, error: '整数部分超出 quintillion 范围' }
    const words = toWords(BigInt(intPart || '0'), style === 'uk')
    const fracWords = fracPart
      ? fracPart.split('').map((digit) => ONES[Number(digit)]).join(' ')
      : ''
    const sentence = `${negative ? 'minus ' : ''}${words}${fracWords ? ` point ${fracWords}` : ''}`
    return {
      error: '',
      sentence,
      capital: sentence.charAt(0).toUpperCase() + sentence.slice(1),
      grouped: `${intPart || '0'}${fracPart ? '.' + fracPart : ''}`,
      digits: (intPart || '0').length,
    }
  }, [raw, style])

  return (
    <ToolLayout title="数字转英文单词" description="写英文合同、发票金额栏时，把数字转成 one million two hundred… 的标准读法">
      <Panel
        title="输入"
        action={
          <Segmented
            value={style}
            onChange={(value) => setStyle(value as 'us' | 'uk')}
            options={[
              { value: 'us', label: '美式（无 and）' },
              { value: 'uk', label: '英式（含 and）' },
            ]}
          />
        }
      >
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="数字" inline hint="支持负数与小数，逗号自动忽略">
            <Input value={raw} onChange={setRaw} placeholder="1234567.89" ariaLabel="数字" />
          </Field>
          <Button
            variant="ghost"
            disabled={!!out.error}
            onClick={() => copyText(out.sentence).then((ok) => toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error'))}
          >
            复制单词
          </Button>
        </div>
      </Panel>

      <Panel title="结果">
        {out.error ? (
          <p className="faint" style={{ margin: 0, color: 'var(--danger)' }}>{out.error}</p>
        ) : (
          <>
            <ResultBox value={out.sentence} rows={3} />
            <table className="data-table" style={{ marginTop: 12 }}>
              <tbody>
                <tr>
                  <td style={{ width: 190 }}>句首大写</td>
                  <td className="mono">{out.capital}</td>
                </tr>
                <tr>
                  <td>规范化数字</td>
                  <td className="mono">{out.grouped}</td>
                </tr>
                <tr>
                  <td>整数位数</td>
                  <td className="mono">{out.digits}</td>
                </tr>
              </tbody>
            </table>
            <p className="faint" style={{ marginTop: 10, lineHeight: 1.8 }}>
              小数部分按位读（point eight nine），不合并成 eighty-nine。英式读法在百位与更低位之间加 and，
              并在最后两个量级之间用 and 连接；美式可全省略。合同金额通常还要在结尾写 only（如
              {' '}<code className="mono">US Dollars One Thousand Only</code>）。
            </p>
          </>
        )}
      </Panel>
    </ToolLayout>
  )
}
