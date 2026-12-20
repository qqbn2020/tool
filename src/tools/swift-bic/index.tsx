import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input } from '../../shared/components/Controls'

const COUNTRIES: Record<string, string> = {
  CN: '中国', HK: '中国香港', TW: '中国台湾', MO: '中国澳门', JP: '日本', KR: '韩国', SG: '新加坡',
  US: '美国', GB: '英国', DE: '德国', FR: '法国', NL: '荷兰', CH: '瑞士', LU: '卢森堡', IE: '爱尔兰',
  AU: '澳大利亚', CA: '加拿大', IN: '印度', AE: '阿联酋', RU: '俄罗斯', BR: '巴西', IT: '意大利', ES: '西班牙',
}

export default function SwiftBicTool() {
  const [bic, setBic] = useState('BKCHCNBJ300')

  const out = useMemo(() => {
    const clean = bic.trim().toUpperCase().replace(/\s/g, '')
    if (!clean) return { error: '请输入 8 位或 11 位 BIC', parts: [] as { label: string; value: string }[], valid: false }
    if (!/^[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?$/.test(clean)) {
      return {
        error: '格式不对：前 4 位字母（银行码）+ 2 位国家字母 + 2 位地区字母数字 + 可选 3 位分行码',
        parts: [],
        valid: false,
      }
    }
    const bank = clean.slice(0, 4)
    const country = clean.slice(4, 6)
    const location = clean.slice(6, 8)
    const branch = clean.slice(8, 11)
    const isPrimary = !branch || branch === 'XXX'
    return {
      error: '',
      valid: true,
      parts: [
        { label: '银行码', value: `${bank}（4 位字母，机构缩写）` },
        { label: '国家码', value: `${country}（ISO 3166，${COUNTRIES[country] ?? '未知/未收录'}）` },
        { label: '地区码', value: `${location}${location === 'BJ' ? '（北京，多为总行所在地）' : ''}` },
        { label: '分行码', value: branch ? `${branch}${branch === 'XXX' ? '（XXX = 主行/总部）' : ''}` : '（未提供 = 视为主行）' },
        { label: '长度', value: `${clean.length} 位（${clean.length === 11 ? '含分行码' : '不含分行码'}）` },
        { label: '性质', value: isPrimary ? '主行 / 总部 BIC' : '分行 BIC' },
      ],
    }
  }, [bic])

  const formatted = useMemo(() => {
    const clean = bic.trim().toUpperCase().replace(/\s/g, '')
    if (clean.length !== 11) return clean
    return `${clean.slice(0, 4)} ${clean.slice(4, 6)} ${clean.slice(6, 8)} ${clean.slice(8)}`
  }, [bic])

  return (
    <ToolLayout title="SWIFT / BIC 解析" description="跨境汇款填错一个字母就会退汇，先确认这 8–11 位到底代表哪家银行哪家分行">
      <Panel title="BIC">
        <Field label="BIC / SWIFT 代码" hint="例：BKCHCNBJ300（中国银行北京分行）、ICBKCNBJSZP">
          <Input value={bic} onChange={setBic} ariaLabel="BIC" style={{ minWidth: 320 }} />
        </Field>
        <p className="mono faint" style={{ marginTop: 8 }}>{formatted || '—'}</p>
      </Panel>

      <Panel title="解析结果">
        {out.error ? (
          <p style={{ margin: 0, color: 'var(--danger)', fontSize: 13.5 }}>{out.error}</p>
        ) : (
          <table className="data-table">
            <tbody>
              {out.parts.map((part) => (
                <tr key={part.label}>
                  <td style={{ width: 120 }}>{part.label}</td>
                  <td className="mono">{part.value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>

      <Panel title="结构说明">
        <table className="data-table">
          <thead>
            <tr>
              <th style={{ width: 120 }}>位置</th>
              <th style={{ width: 130 }}>含义</th>
              <th>取值规则</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="mono">1–4</td>
              <td>银行码</td>
              <td>4 位大写字母，通常是机构名称缩写（如 BKCH = Bank of China）</td>
            </tr>
            <tr>
              <td className="mono">5–6</td>
              <td>国家码</td>
              <td>ISO 3166-1 两位国家 / 地区代码</td>
            </tr>
            <tr>
              <td className="mono">7–8</td>
              <td>地区码</td>
              <td>2 位字母或数字，一般为城市缩写，<span className="mono">XX</span> 表示总行所在国未细分</td>
            </tr>
            <tr>
              <td className="mono">9–11</td>
              <td>分行码</td>
              <td>可选；<span className="mono">XXX</span> 代表主行，省略也视为主行</td>
            </tr>
          </tbody>
        </table>
        <p className="faint" style={{ marginTop: 10, lineHeight: 1.8 }}>
          BIC 只保证格式正确，不代表账户存在。实际汇款还要核对收款行名称与 IBAN / 账号；
          国内银行很多业务用不到 BIC，走 CNAPS 行号即可。要核验 IBAN 可以用「IBAN 校验与解析」。
        </p>
      </Panel>
    </ToolLayout>
  )
}
