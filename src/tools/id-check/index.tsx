import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input } from '../../shared/components/Controls'
import styles from './id-check.module.css'

const WEIGHTS = [7, 9, 10, 5, 8, 4, 2, 1, 6, 3, 7, 9, 10, 5, 8, 4, 2]
const CHECK_CODES = '10X98765432'

const PROVINCES: Record<string, string> = {
  '11': '北京', '12': '天津', '13': '河北', '14': '山西', '15': '内蒙古',
  '21': '辽宁', '22': '吉林', '23': '黑龙江', '31': '上海', '32': '江苏',
  '33': '浙江', '34': '安徽', '35': '福建', '36': '江西', '37': '山东',
  '41': '河南', '42': '湖北', '43': '湖南', '44': '广东', '45': '广西',
  '46': '海南', '50': '重庆', '51': '四川', '52': '贵州', '53': '云南',
  '54': '西藏', '61': '陕西', '62': '甘肃', '63': '青海', '64': '宁夏',
  '65': '新疆', '71': '台湾', '81': '香港', '82': '澳门',
}

interface IdResult {
  ok: boolean
  issues: string[]
  province: string
  birthday: string
  age: number
  gender: string
  expected: string
  actual: string
}

function checkIdCard(input: string): IdResult | null {
  const value = input.trim().toUpperCase()
  if (!value) return null
  const issues: string[] = []

  if (!/^\d{17}[\dX]$/.test(value)) {
    return {
      ok: false,
      issues: ['格式不正确：应为 18 位，前 17 位是数字，最后一位是数字或 X'],
      province: '',
      birthday: '',
      age: 0,
      gender: '',
      expected: '',
      actual: value.slice(-1),
    }
  }

  let sum = 0
  for (let index = 0; index < 17; index++) sum += Number(value[index]) * WEIGHTS[index]
  const expected = CHECK_CODES[sum % 11]
  const actual = value[17]
  if (expected !== actual) issues.push(`校验位不匹配：按前 17 位计算应为 ${expected}，实际为 ${actual}`)

  const year = Number(value.slice(6, 10))
  const month = Number(value.slice(10, 12))
  const day = Number(value.slice(12, 14))
  const birth = new Date(year, month - 1, day)
  const validDate =
    birth.getFullYear() === year && birth.getMonth() === month - 1 && birth.getDate() === day &&
    year >= 1900 && birth.getTime() <= Date.now()
  if (!validDate) issues.push('出生日期段不是一个合法日期')

  const now = new Date()
  let age = now.getFullYear() - year
  if (now.getMonth() + 1 < month || (now.getMonth() + 1 === month && now.getDate() < day)) age--

  return {
    ok: issues.length === 0,
    issues,
    province: PROVINCES[value.slice(0, 2)] ?? `未知（${value.slice(0, 2)}）`,
    birthday: validDate ? `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}` : '—',
    age: validDate ? age : 0,
    gender: Number(value[16]) % 2 === 1 ? '男' : '女',
    expected,
    actual,
  }
}

interface BankResult {
  ok: boolean
  luhn: boolean
  brand: string
  length: number
  formatted: string
}

function detectBrand(digits: string): string {
  if (/^4/.test(digits)) return 'Visa'
  if (/^(5[1-5]|2(2[2-9]|[3-6]\d|7[01]|720))/.test(digits)) return 'Mastercard'
  if (/^62/.test(digits)) return '银联 UnionPay'
  if (/^3[47]/.test(digits)) return 'American Express'
  if (/^35/.test(digits)) return 'JCB'
  if (/^(6011|65|64[4-9])/.test(digits)) return 'Discover'
  if (/^9[0-9]/.test(digits)) return '国内部分借记卡'
  return '未知卡种'
}

function checkBankCard(input: string): BankResult | null {
  const digits = input.replace(/[\s-]/g, '')
  if (!digits) return null
  const numeric = /^\d+$/.test(digits)
  const lengthOk = digits.length >= 12 && digits.length <= 19

  let sum = 0
  for (let index = 0; index < digits.length; index++) {
    let digit = Number(digits[digits.length - 1 - index])
    if (index % 2 === 1) {
      digit *= 2
      if (digit > 9) digit -= 9
    }
    sum += digit
  }
  const luhn = numeric && sum % 10 === 0
  const formatted = digits.replace(/(.{4})/g, '$1 ').trim()

  return {
    ok: numeric && lengthOk && luhn,
    luhn,
    brand: numeric ? detectBrand(digits) : '—',
    length: digits.length,
    formatted: numeric ? formatted : digits,
  }
}

export default function IdCheckTool() {
  const [idNumber, setIdNumber] = useState('110101199003074512')
  const [cardNumber, setCardNumber] = useState('6222021234567890123')

  const idResult = useMemo(() => checkIdCard(idNumber), [idNumber])
  const bankResult = useMemo(() => checkBankCard(cardNumber), [cardNumber])

  return (
    <ToolLayout
      title="身份证 / 银行卡校验"
      description="输入号码即时判断是否合规：身份证校验位、出生日期合法性，银行卡 Luhn 校验与卡种识别"
    >
      <Panel
        title="身份证号校验"
        action={
          idResult ? (
            <span className={`chip ${idResult.ok ? 'chip-ok' : 'chip-warn'}`}>
              {idResult.ok ? '校验通过' : '存在问题'}
            </span>
          ) : undefined
        }
      >
        <Field label="18 位身份证号">
          <Input value={idNumber} onChange={setIdNumber} placeholder="110101199003074512" ariaLabel="身份证号" />
        </Field>

        {idResult && (
          <>
            <div className={styles.cards}>
              <div className={styles.card}>
                <span className={styles.cardLabel}>归属地</span>
                <span className={styles.cardValue}>{idResult.province}</span>
                <span className={styles.cardSub}>按前两位行政区划判断</span>
              </div>
              <div className={styles.card}>
                <span className={styles.cardLabel}>出生日期</span>
                <span className={styles.cardValue}>{idResult.birthday}</span>
                <span className={styles.cardSub}>{idResult.birthday === '—' ? '日期段无效' : `约 ${idResult.age} 岁`}</span>
              </div>
              <div className={styles.card}>
                <span className={styles.cardLabel}>性别</span>
                <span className={styles.cardValue}>{idResult.gender || '—'}</span>
                <span className={styles.cardSub}>第 17 位奇数为男</span>
              </div>
            </div>

            {idResult.issues.length > 0 ? (
              <ul className={styles.issues}>
                {idResult.issues.map((issue) => (
                  <li key={issue}>{issue}</li>
                ))}
              </ul>
            ) : (
              <div className={styles.ok}>✓ 格式与校验位均正确</div>
            )}
          </>
        )}
      </Panel>

      <Panel
        title="银行卡号校验"
        action={
          bankResult ? (
            <span className={`chip ${bankResult.ok ? 'chip-ok' : 'chip-warn'}`}>
              {bankResult.ok ? 'Luhn 通过' : '未通过'}
            </span>
          ) : undefined
        }
      >
        <Field label="银行卡号" hint="支持粘贴带空格或连字符的卡号">
          <Input value={cardNumber} onChange={setCardNumber} placeholder="6222021234567890123" ariaLabel="银行卡号" />
        </Field>

        {bankResult && (
          <>
            <div className={styles.cards}>
              <div className={styles.card}>
                <span className={styles.cardLabel}>卡种</span>
                <span className={styles.cardValue}>{bankResult.brand}</span>
                <span className={styles.cardSub}>按卡号前缀判断</span>
              </div>
              <div className={styles.card}>
                <span className={styles.cardLabel}>位数</span>
                <span className={styles.cardValue}>{bankResult.length}</span>
                <span className={styles.cardSub}>常见为 16 - 19 位</span>
              </div>
              <div className={styles.card}>
                <span className={styles.cardLabel}>Luhn 校验</span>
                <span className={styles.cardValue}>{bankResult.luhn ? '通过' : '失败'}</span>
                <span className={styles.cardSub}>按 Luhn 算法验证</span>
              </div>
            </div>
            <div className={styles.number}>{bankResult.formatted}</div>
            {!bankResult.ok && (
              <div className={styles.warn}>
                未通过校验。可能是因为卡号被脱敏、位数不完整；Luhn 只能验证格式，不能证明卡号真实存在。
              </div>
            )}
          </>
        )}
      </Panel>
    </ToolLayout>
  )
}
