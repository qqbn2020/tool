import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, ResultBox, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'

interface Rule {
  carrier: string
  test: (code: string) => boolean
  hint: string
}

const RULES: Rule[] = [
  { carrier: '顺丰速运', test: (c) => /^(SF)?\d{12,15}$/.test(c) && (c.startsWith('SF') || /^(75|78|98|58)/.test(c) || c.length === 12), hint: 'SF 开头或 12–15 位纯数字' },
  { carrier: '京东物流', test: (c) => /^(JD|JDL|JDV|JDX)/.test(c), hint: 'JD / JDL / JDV / JDX 开头' },
  { carrier: '中通快递', test: (c) => /^(ZT|78|76|75|68|73|74|77|66|64)/.test(c) && c.length >= 12, hint: 'ZT 开头或 78/76/75 等 12 位数字' },
  { carrier: '圆通速递', test: (c) => /^(YT|DVA)/.test(c) || (/^(8[0-9]|D)/.test(c) && c.length >= 12), hint: 'YT 开头，或 8 开头 12 位数字' },
  { carrier: '申通快递', test: (c) => /^(STO|ST)/.test(c) || (/^(77|88|66|55)/.test(c) && c.length >= 12), hint: 'STO/ST 开头或 77/88 开头' },
  { carrier: '韵达速递', test: (c) => /^(YD)/.test(c) || (/^(43|45|46|47|31|46)/.test(c) && c.length >= 13), hint: 'YD 开头或 43/45/46/47 开头 13 位' },
  { carrier: '极兔速递', test: (c) => /^(JT)/.test(c) || (/^(JT)/.test(c)), hint: 'JT 开头' },
  { carrier: '邮政 EMS', test: (c) => /^[A-Z]{2}\d{9}(CN|US|HK|JP)$/.test(c), hint: '两位字母 + 9 位数字 + 国家代码' },
  { carrier: '德邦快递', test: (c) => /^(DPK|DOP)/.test(c) || (/^(5|6|7|8)/.test(c) && c.length === 10), hint: 'DPK 开头或 10 位数字' },
  { carrier: '天天快递', test: (c) => /^(TT)/.test(c) || (/^(00|11)/.test(c) && c.length >= 12), hint: 'TT 开头' },
  { carrier: '百世快递', test: (c) => /^(BEST|BS)/.test(c) || (/^(A|B)/.test(c) && c.length >= 12), hint: 'BEST 开头，或以字母开头的 12 位' },
  { carrier: '中国邮政包裹', test: (c) => /^(9|1)/.test(c) && c.length >= 13, hint: '9 或 1 开头 13 位数字' },
]

const SAMPLE = `SF1234567890123
JD0123456789012
78012345678901
YT1234567890123
1Z999AA10123456784`

export default function ExpressIdentifyTool() {
  const [text, setText] = useState(SAMPLE)
  const toast = useToast()

  const results = useMemo(() => {
    const codes = text.split(/[\s,，;；]+/).map((c) => c.trim().toUpperCase()).filter(Boolean)
    return codes.map((code) => {
      const hits = RULES.filter((r) => r.test(code))
      const digits = code.replace(/\D/g, '').length
      if (hits.length === 0) {
        return { code, carrier: '未识别', hint: `长度 ${code.length}，含 ${digits} 位数字`, confidence: '低' }
      }
      return {
        code,
        carrier: hits.map((h) => h.carrier).join(' / '),
        hint: hits.map((h) => h.hint).join('；'),
        confidence: hits.length === 1 ? '高' : '中（多规则命中）',
      }
    })
  }, [text])

  const table = results.map((r) => `${r.code}\t${r.carrier}\t可信度 ${r.confidence}\t${r.hint}`).join('\n')

  return (
    <ToolLayout description="按各承运商的编码规则反推快递单号属于哪家公司，支持一次粘贴多个单号。规则匹配不保证 100% 准确">
      <Panel title="快递单号">
        <TextBox value={text} onChange={setText} rows={8} placeholder="每行一个单号，也支持空格/逗号分隔" />
        <div className="row" style={{ gap: 8, marginTop: 12 }}>
          <Button variant="ghost" onClick={() => setText(SAMPLE)}>填入示例</Button>
          <Button variant="ghost" disabled={!table} onClick={() => { void navigator.clipboard.writeText(table); toast('已复制识别结果', 'success') }}>复制结果</Button>
          {results.length > 0 && <span className="chip">{results.length} 个单号</span>}
        </div>
      </Panel>

      {results.length > 0 && (
        <Panel title="识别结果">
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr><th>单号</th><th>承运商</th><th>可信度</th><th>依据</th></tr>
              </thead>
              <tbody>
                {results.map((r) => (
                  <tr key={r.code}>
                    <td className="mono">{r.code}</td>
                    <td>{r.carrier}</td>
                    <td>{r.confidence}</td>
                    <td className="faint" style={{ fontSize: 12 }}>{r.hint}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div style={{ marginTop: 12 }}>
            <ResultBox value={table} rows={Math.min(results.length + 1, 10)} />
          </div>
        </Panel>
      )}

      <Panel title="说明">
        <p className="faint" style={{ margin: 0, lineHeight: 1.8 }}>
          各快递公司的号段规则会随业务调整变化，同一段数字也可能被多家命中。识别结果仅用于判断「大概属于哪家」，
          真正查询轨迹仍要去对应官网或快递 100 等平台，本工具不联网、不查询物流。
        </p>
      </Panel>
    </ToolLayout>
  )
}
