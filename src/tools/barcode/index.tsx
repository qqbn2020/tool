import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, Segmented } from '../../shared/components/Controls'

type Kind = 'ean13' | 'ean8' | 'upca' | 'isbn10'

const MOD11 = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', 'X']

const spec: Record<Kind, { name: string; bodyLength: number; note: string }> = {
  ean13: { name: 'EAN-13', bodyLength: 12, note: '前 12 位算第 13 位，权重从左起 1、3 交替（奇数位 ×1，偶数位 ×3）' },
  ean8: { name: 'EAN-8', bodyLength: 7, note: '小包装用，前 7 位算第 8 位，权重 3、1 交替（从第一位起 ×3）' },
  upca: { name: 'UPC-A', bodyLength: 11, note: '北美零售码，前 11 位算第 12 位，奇数位 ×3、偶数位 ×1' },
  isbn10: { name: 'ISBN-10', bodyLength: 9, note: '书号，前 9 位按 10→2 递减加权求和，模 11 取补（10 记作 X）' },
}

const eanCheck = (body: string, weightStart: number): { digit: string; sum: number; steps: string[] } => {
  const steps: string[] = []
  let sum = 0
  ;[...body].forEach((char, index) => {
    const digit = Number(char)
    const weight = index % 2 === 0 ? weightStart : weightStart === 1 ? 3 : 1
    sum += digit * weight
    steps.push(`${digit}×${weight}`)
  })
  const remainder = sum % 10
  const check = (10 - remainder) % 10
  return { digit: String(check), sum, steps }
}

const isbn10Check = (body: string): { digit: string; sum: number; steps: string[] } => {
  const steps: string[] = []
  let sum = 0
  ;[...body].forEach((char, index) => {
    const digit = Number(char)
    const weight = 10 - index
    sum += digit * weight
    steps.push(`${digit}×${weight}`)
  })
  const remainder = sum % 11
  const value = (11 - remainder) % 11
  return { digit: MOD11[value], sum, steps }
}

interface BarcodeOut {
  error: string
  body: string
  check: string
  sum: number
  steps: string
  full: string
  given: string
  valid: boolean | null
  configName: string
}

export default function BarcodeTool() {
  const [kind, setKind] = useState<Kind>('ean13')
  const [raw, setRaw] = useState('690123456789')

  const out: BarcodeOut = useMemo(() => {
    const clean = raw.replace(/\D/g, '')
    const config = spec[kind]
    const empty: BarcodeOut = { error: '', body: '', check: '', sum: 0, steps: '', full: '', given: '', valid: null, configName: config.name }
    if (clean.length !== config.bodyLength && clean.length !== config.bodyLength + 1) {
      return { ...empty, error: `${config.name} 需要 ${config.bodyLength} 位（或 ${config.bodyLength + 1} 位含校验位），当前 ${clean.length} 位` }
    }
    const body = clean.slice(0, config.bodyLength)
    const given = clean.length === config.bodyLength + 1 ? clean.slice(config.bodyLength) : ''
    const result = kind === 'isbn10' ? isbn10Check(body) : eanCheck(body, kind === 'upca' || kind === 'ean8' ? 3 : 1)
    return {
      ...empty,
      body,
      check: result.digit,
      sum: result.sum,
      steps: result.steps.join(' + '),
      full: body + result.digit,
      given,
      valid: given ? given.toUpperCase() === result.digit : null,
    }
  }, [raw, kind])

  return (
    <ToolLayout title="条码校验位" description="扫出来少一位、输错了自己也不知道？先算校验位，再看原码对不对">
      <Panel
        title="类型"
        action={
          <Segmented
            value={kind}
            onChange={setKind}
            options={[
              { value: 'ean13', label: 'EAN-13' },
              { value: 'ean8', label: 'EAN-8' },
              { value: 'upca', label: 'UPC-A' },
              { value: 'isbn10', label: 'ISBN-10' },
            ]}
          />
        }
      >
        <Field label="数字" hint={spec[kind].note}>
          <Input value={raw} onChange={setRaw} placeholder="690123456789" ariaLabel="条码数字" />
        </Field>
        <p className="faint" style={{ marginTop: 10 }}>
          只填主体部分会算出校验位；连校验位一起填则会判断原码是否正确。非数字字符会被忽略。
        </p>
      </Panel>

      {out.error ? (
        <Panel title="无法计算">
          <p className="faint" style={{ margin: 0 }}>{out.error}</p>
        </Panel>
      ) : (
        <Panel title="结果">
          <table className="data-table">
            <tbody>
              <tr>
                <td style={{ width: 160 }}>类型</td>
                <td>{out.configName}</td>
              </tr>
              <tr>
                <td>加权求和</td>
                <td className="mono" style={{ wordBreak: 'break-all' }}>{out.steps} = {out.sum}</td>
              </tr>
              <tr>
                <td>校验位</td>
                <td className="mono" style={{ fontSize: 16 }}>{out.check}</td>
              </tr>
              <tr>
                <td>完整编码</td>
                <td className="mono" style={{ fontSize: 16, letterSpacing: 2 }}>{out.full}</td>
              </tr>
              {out.valid !== null && (
                <tr>
                  <td>原码是否有效</td>
                  <td className="mono" style={{ color: out.valid ? 'var(--success)' : 'var(--danger)' }}>
                    {out.valid ? '有效' : `无效（给的校验位是 ${out.given}，应为 ${out.check}）`}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          <p className="faint" style={{ marginTop: 10 }}>
            校验位只能发现「单一位错」和大多数换位错误，不能防伪；真正的正品判断要看品牌方与流通渠道。
          </p>
        </Panel>
      )}
    </ToolLayout>
  )
}
