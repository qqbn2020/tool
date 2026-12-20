import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

type Kind = 'isbn10' | 'isbn13' | 'issn'

const isbn10Check = (digits: string): { ok: boolean; check: string } => {
  let sum = 0
  for (let i = 0; i < 9; i += 1) sum += Number(digits[i]) * (10 - i)
  const remainder = (11 - (sum % 11)) % 11
  const check = remainder === 10 ? 'X' : String(remainder)
  return { ok: check === digits[9].toUpperCase(), check }
}

const isbn13Check = (digits: string): { ok: boolean; check: string } => {
  let sum = 0
  for (let i = 0; i < 12; i += 1) sum += Number(digits[i]) * (i % 2 === 0 ? 1 : 3)
  const check = String((10 - (sum % 10)) % 10)
  return { ok: check === digits[12], check }
}

const issnCheck = (digits: string): { ok: boolean; check: string } => {
  let sum = 0
  for (let i = 0; i < 7; i += 1) sum += Number(digits[i]) * (8 - i)
  const remainder = (11 - (sum % 11)) % 11
  const check = remainder === 10 ? 'X' : String(remainder)
  return { ok: check === digits[7].toUpperCase(), check }
}

export default function IsbnTool() {
  const [kind, setKind] = useState<Kind>('isbn13')
  const [raw, setRaw] = useState('978-7-115-54608-1')
  const toast = useToast()

  const out = useMemo(() => {
    const clean = raw.replace(/[^0-9Xx]/g, '').toUpperCase()
    if (!clean) return { clean, valid: false, message: '请输入编号', check: '', conversions: [] as string[], prefix: '' }
    if (kind === 'isbn10') {
      if (clean.length !== 10) return { clean, valid: false, message: 'ISBN-10 应为 10 位（末位可为 X）', check: '', conversions: [], prefix: '' }
      const result = isbn10Check(clean)
      const core = `978${clean.slice(0, 9)}`
      const isbn13 = `${core}${isbn13Check(`${core}0`).check}`
      return {
        clean,
        valid: result.ok,
        message: result.ok ? '校验位正确' : `校验位应为 ${result.check}，当前是 ${clean[9]}`,
        check: result.check,
        conversions: [`ISBN-13：${isbn13}`, `带连字符（按原分组）：${clean.slice(0, 1)}-${clean.slice(1, 4)}-${clean.slice(4, 9)}-${clean[9]}`],
        prefix: '978',
      }
    }
    if (kind === 'isbn13') {
      if (clean.length !== 13) return { clean, valid: false, message: 'ISBN-13 应为 13 位', check: '', conversions: [], prefix: '' }
      const result = isbn13Check(clean)
      const conversions: string[] = []
      if (clean.startsWith('978')) {
        const core = clean.slice(3, 12)
        const isbn10 = `${core}${isbn10Check(`${core}0`).check}`
        conversions.push(`ISBN-10：${isbn10}`)
      }
      conversions.push(`EAN-13 条码：${clean}`)
      return {
        clean,
        valid: result.ok,
        message: result.ok ? '校验位正确' : `校验位应为 ${result.check}，当前是 ${clean[12]}`,
        check: result.check,
        conversions,
        prefix: clean.slice(0, 3),
      }
    }
    if (clean.length !== 8) return { clean, valid: false, message: 'ISSN 应为 8 位（末位可为 X）', check: '', conversions: [], prefix: '' }
    const result = issnCheck(clean)
    return {
      clean,
      valid: result.ok,
      message: result.ok ? '校验位正确' : `校验位应为 ${result.check}，当前是 ${clean[7]}`,
      check: result.check,
      conversions: [`标准写法：${clean.slice(0, 4)}-${clean.slice(4)}`],
      prefix: '',
    }
  }, [raw, kind])

  const kindLabel = { isbn10: 'ISBN-10', isbn13: 'ISBN-13', issn: 'ISSN' }[kind]

  return (
    <ToolLayout title="ISBN / ISSN 校验" description="录入书目、核对库存条码时先验校验位，错一位整批数据都会挂">
      <Panel
        title="输入"
        action={
          <Segmented
            value={kind}
            onChange={(value) => setKind(value as Kind)}
            options={[
              { value: 'isbn10', label: 'ISBN-10' },
              { value: 'isbn13', label: 'ISBN-13' },
              { value: 'issn', label: 'ISSN' },
            ]}
          />
        }
      >
        <Field label={`${kindLabel} 编号`} hint="连字符与空格会自动忽略">
          <Input value={raw} onChange={setRaw} ariaLabel={kindLabel} />
        </Field>
        <div className="row" style={{ marginTop: 12, gap: 8, flexWrap: 'wrap' }}>
          <Button variant="ghost" onClick={() => { setKind('isbn13'); setRaw('978-7-115-54608-1') }}>ISBN-13 示例</Button>
          <Button variant="ghost" onClick={() => { setKind('isbn10'); setRaw('0-306-40615-2') }}>ISBN-10 示例</Button>
          <Button variant="ghost" onClick={() => { setKind('issn'); setRaw('0378-5955') }}>ISSN 示例</Button>
        </div>
      </Panel>

      <Panel
        title={out.valid ? '校验通过' : '校验未通过'}
        action={
          <Button variant="ghost" disabled={!out.clean} onClick={() => copyText(out.conversions.join('\n')).then((ok) => toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error'))}>
            复制转换结果
          </Button>
        }
      >
        <div style={{ marginBottom: 12, fontSize: 14, fontWeight: 600, color: out.valid ? 'var(--success)' : 'var(--danger)' }}>{out.message}</div>
        <table className="data-table">
          <tbody>
            <tr>
              <td style={{ width: 170 }}>规范化数字</td>
              <td className="mono">{out.clean || '—'}</td>
            </tr>
            <tr>
              <td>长度 / 校验位</td>
              <td className="mono">{out.clean.length} 位 / {out.check || '—'}</td>
            </tr>
            <tr>
              <td>前缀</td>
              <td className="mono">{out.prefix ? `${out.prefix}${out.prefix === '978' ? '（图书）' : out.prefix === '979' ? '（图书 / 乐谱）' : ''}` : '—'}</td>
            </tr>
          </tbody>
        </table>
        {out.conversions.length > 0 && <ResultBox value={out.conversions.join('\n')} rows={4} />}
      </Panel>

      <Panel title="算法">
        <ResultBox
          rows={6}
          value={`ISBN-10：Σ 前 9 位 × (10…2) 后对 11 取余，校验位 = 11 − 余数（10 记作 X）
ISBN-13：Σ 奇数位 × 1 + 偶数位 × 3，校验位 = 10 − (和 mod 10)
ISSN：Σ 前 7 位 × (8…2) 后对 11 取余，校验位 = 11 − 余数（10 记作 X）

ISBN-10 与 13 互转只是加/去 978 前缀并重算校验位；979 开头的书没有对应的 ISBN-10。
前缀只说明语种/国家组的首位（978-7 = 中国大陆），完整出版者分组需要出版社号表，本工具不做拆分。`}
        />
      </Panel>
    </ToolLayout>
  )
}
