import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const COUNTRIES: Record<string, { len: number; name: string }> = {
  AD: { len: 24, name: '安道尔' },
  AT: { len: 20, name: '奥地利' },
  BE: { len: 16, name: '比利时' },
  CH: { len: 21, name: '瑞士' },
  CZ: { len: 24, name: '捷克' },
  DE: { len: 22, name: '德国' },
  DK: { len: 18, name: '丹麦' },
  ES: { len: 24, name: '西班牙' },
  FI: { len: 18, name: '芬兰' },
  FR: { len: 27, name: '法国' },
  GB: { len: 22, name: '英国' },
  IE: { len: 22, name: '爱尔兰' },
  IT: { len: 27, name: '意大利' },
  LU: { len: 20, name: '卢森堡' },
  NL: { len: 18, name: '荷兰' },
  NO: { len: 15, name: '挪威' },
  PL: { len: 28, name: '波兰' },
  PT: { len: 25, name: '葡萄牙' },
  SE: { len: 24, name: '瑞典' },
  TR: { len: 26, name: '土耳其' },
}

const toDigits = (text: string): string =>
  Array.from(text)
    .map((char) => (/[0-9]/.test(char) ? char : String(char.charCodeAt(0) - 55)))
    .join('')

const mod97 = (digits: string): number => {
  let remainder = 0n
  const base = 97n
  for (const char of digits) {
    remainder = (remainder * 10n + BigInt(char)) % base
  }
  return Number(remainder)
}

export default function IbanTool() {
  const [raw, setRaw] = useState('DE89 3704 0044 0532 0130 00')
  const toast = useToast()

  const out = useMemo(() => {
    const clean = raw.replace(/[\s-]/g, '').toUpperCase()
    if (!clean) return { clean: '', valid: false, reason: '请输入 IBAN', grouped: '', country: '', check: '', bban: '', bank: '', mod: '' }
    if (!/^[A-Z]{2}[0-9]{2}[A-Z0-9]+$/.test(clean)) {
      return { clean, valid: false, reason: '格式不对：应是 2 位国家码 + 2 位校验位 + 最多 30 位字母数字', grouped: '', country: '', check: '', bban: '', bank: '', mod: '' }
    }
    const countryCode = clean.slice(0, 2)
    const info = COUNTRIES[countryCode]
    if (info && clean.length !== info.len) {
      return { clean, valid: false, reason: `${info.name}的 IBAN 固定 ${info.len} 位，当前 ${clean.length} 位`, grouped: '', country: info.name, check: clean.slice(2, 4), bban: clean.slice(4), bank: '', mod: '' }
    }
    const rearranged = `${clean.slice(4)}${clean.slice(0, 4)}`
    const remainder = mod97(toDigits(rearranged))
    const valid = remainder === 1
    const grouped = clean.replace(/(.{4})/g, '$1 ').trim()
    return {
      clean,
      valid,
      reason: valid ? '校验通过' : `mod-97 余数是 ${remainder}，应为 1`,
      grouped,
      country: info ? `${info.name}（${countryCode}）` : `${countryCode}（未收录，仅校验位数）`,
      check: clean.slice(2, 4),
      bban: clean.slice(4),
      bank: clean.slice(4, 12),
      mod: String(remainder),
    }
  }, [raw])

  return (
    <ToolLayout title="IBAN 校验与解析" description="跨境汇款前先验一遍：位数、国家长度、mod-97 三项都能救命">
      <Panel title="输入">
        <Field label="IBAN" hint="空格和短横会自动忽略，大小写不敏感">
          <Input value={raw} onChange={setRaw} placeholder="DE89 3704 0044 0532 0130 00" ariaLabel="IBAN" />
        </Field>
        <div className="row" style={{ marginTop: 12, gap: 8, flexWrap: 'wrap' }}>
          <Button variant="ghost" onClick={() => setRaw('DE89 3704 0044 0532 0130 00')}>德国示例</Button>
          <Button variant="ghost" onClick={() => setRaw('GB82 WEST 1234 5698 7654 32')}>英国示例</Button>
          <Button variant="ghost" onClick={() => setRaw('FR14 2004 1010 0505 0001 3M02 606')}>法国示例</Button>
          <Button variant="ghost" onClick={() => setRaw('NL91 ABNA 0417 1643 00')}>荷兰示例</Button>
        </div>
      </Panel>

      <Panel
        title={out.valid ? '校验通过' : '校验未通过'}
        action={
          <Button variant="ghost" disabled={!out.grouped} onClick={() => copyText(out.grouped).then((ok) => toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error'))}>
            复制标准写法
          </Button>
        }
      >
        <div style={{ marginBottom: 12, fontSize: 14, fontWeight: 600, color: out.valid ? 'var(--success)' : 'var(--danger)' }}>{out.reason}</div>
        <table className="data-table">
          <tbody>
            <tr>
              <td style={{ width: 150 }}>标准写法</td>
              <td className="mono" style={{ fontSize: 14, letterSpacing: 0.5 }}>{out.grouped || '—'}</td>
            </tr>
            <tr>
              <td>长度</td>
              <td className="mono">{out.clean.length} 位</td>
            </tr>
            <tr>
              <td>国家 / 校验位</td>
              <td className="mono">{out.country || '—'} / {out.check || '—'}</td>
            </tr>
            <tr>
              <td>BBAN</td>
              <td className="mono" style={{ wordBreak: 'break-all' }}>{out.bban || '—'}</td>
            </tr>
            <tr>
              <td>前 8 位（银行识别）</td>
              <td className="mono">{out.bank || '—'}</td>
            </tr>
            <tr>
              <td>mod-97 余数</td>
              <td className="mono">{out.mod || '—'}</td>
            </tr>
          </tbody>
        </table>
      </Panel>

      <Panel title="校验原理">
        <ResultBox
          rows={5}
          value={`1) 去掉空格与非字母数字，转大写
2) 把前 4 位挪到末尾：${out.clean ? `${out.clean.slice(4)}${out.clean.slice(0, 4)}`.slice(0, 40) + (out.clean.length > 10 ? '…' : '') : '—'}
3) 字母换数字（A=10 … Z=35）
4) 整串大数对 97 取余，结果必须是 1

IBAN 只校验结构和校验位，不代表账户真实存在或属于你。`}
        />
        <p className="faint" style={{ marginTop: 10, lineHeight: 1.8 }}>
          各国长度取自 ISO 13616 登记表（本工具收录 20 个常用国家，其它国家只做通用 mod-97 校验）。
          汇款时务必再用收款行回单核对账户名，IBAN 正确但户名不符仍会退汇并扣手续费。
        </p>
      </Panel>
    </ToolLayout>
  )
}
