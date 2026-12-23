import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import { auditHeaders, type Level } from './audit'

const SAMPLE = `HTTP/1.1 200 OK
Server: nginx/1.24.0
Content-Type: text/html; charset=utf-8
X-Powered-By: PHP/8.3.6
X-Frame-Options: ALLOW-FROM https://a.com
Referrer-Policy: unsafe-url
Set-Cookie: PHPSESSID=abc123; path=/
Access-Control-Allow-Origin: *`

const LEVEL_COLOR: Record<Level, string> = {
  通过: '#15803d',
  建议改进: '#b45309',
  高风险: '#dc2626',
}

export default function SecurityHeadersAuditTool() {
  const [input, setInput] = useState(SAMPLE)
  const toast = useToast()

  const result = useMemo(() => {
    try {
      return { ok: true as const, data: auditHeaders(input) }
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : '解析失败' }
    }
  }, [input])

  const copyFix = async () => {
    if (!result.ok) return
    const text = result.data.checks
      .filter((check) => check.level !== '通过')
      .map((check) => '# ' + check.name + ' — ' + check.issue + '\n' + check.fix)
      .join('\n\n')
    const ok = await copyText(text || '全部通过，无需修复')
    toast(ok ? '已复制修复清单' : '复制失败', ok ? 'success' : 'error')
  }

  return (
    <ToolLayout title="响应头安全体检" description="粘贴一段响应头，逐项检查 HSTS、CSP、点击劫持、Cookie 属性、CORS 与版本泄露">
      <Panel
        title="响应头"
        action={
          <div className="row">
            <Button variant="ghost" onClick={() => setInput(SAMPLE)}>填入示例</Button>
            <Button variant="ghost" onClick={() => setInput('')}>清空</Button>
          </div>
        }
      >
        <TextBox value={input} onChange={setInput} rows={12} mono placeholder={'HTTP/1.1 200 OK\nContent-Type: text/html\n…'} />
      </Panel>

      {result.ok ? (
        <>
          <Panel title="总体结论">
            <div className="row" style={{ flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
              <span className="chip" style={{ color: '#fff', background: LEVEL_COLOR[result.data.level], border: 'none' }}>
                {result.data.level}
              </span>
              <span className="chip">得分 {result.data.score}/100</span>
              <span className="chip">通过 {result.data.counts.通过}</span>
              <span className="chip chip-warn">建议改进 {result.data.counts.建议改进}</span>
              <span className="chip" style={{ color: LEVEL_COLOR.高风险 }}>高风险 {result.data.counts.高风险}</span>
            </div>
            {result.data.warnings.length > 0 && (
              <ul className="faint" style={{ margin: '10px 0 0', paddingLeft: 18, fontSize: 13, lineHeight: 1.8 }}>
                {result.data.warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel
            title="逐项检查"
            action={<Button variant="ghost" onClick={() => void copyFix()}>复制修复清单</Button>}
          >
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr className="faint">
                    <th style={{ textAlign: 'left', padding: '6px 8px' }}>项</th>
                    <th style={{ textAlign: 'left', padding: '6px 8px' }}>结论</th>
                    <th style={{ textAlign: 'left', padding: '6px 8px' }}>问题</th>
                    <th style={{ textAlign: 'left', padding: '6px 8px' }}>建议</th>
                  </tr>
                </thead>
                <tbody>
                  {result.data.checks.map((check) => (
                    <tr key={check.key} style={{ borderTop: '1px solid var(--line)' }}>
                      <td style={{ padding: '6px 8px', whiteSpace: 'nowrap' }}>
                        <div>{check.name}</div>
                        {check.value && <div className="mono faint" style={{ fontSize: 11, maxWidth: 240, wordBreak: 'break-all' }}>{check.value}</div>}
                      </td>
                      <td style={{ padding: '6px 8px', color: LEVEL_COLOR[check.level], whiteSpace: 'nowrap' }}>{check.level}</td>
                      <td className="faint" style={{ padding: '6px 8px' }}>{check.issue}</td>
                      <td className="mono faint" style={{ padding: '6px 8px', fontSize: 12 }}>{check.fix}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>

          <Panel title={'识别到的原始头（共 ' + result.data.headers.length + ' 个）'}>
            <div style={{ overflowX: 'auto', maxHeight: 260, overflowY: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <tbody>
                  {result.data.headers.map((header, index) => (
                    <tr key={header.name + index} style={{ borderTop: index ? '1px solid var(--line)' : 'none' }}>
                      <td className="mono" style={{ padding: '6px 8px', whiteSpace: 'nowrap', verticalAlign: 'top' }}>{header.name}</td>
                      <td className="mono faint" style={{ padding: '6px 8px', wordBreak: 'break-all' }}>{header.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </>
      ) : (
        <Panel title="解析失败">
          <div style={{ color: 'var(--danger)', fontSize: 13 }}>{result.error}</div>
        </Panel>
      )}

      <Panel title="说明与边界">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>检查项：HSTS、CSP（含 Report-Only 与 unsafe-inline/eval 判断）、X-Frame-Options / frame-ancestors、X-Content-Type-Options、Referrer-Policy、Permissions-Policy、技术栈版本泄露、Set-Cookie 的 HttpOnly/Secure、CORS 通配。</li>
          <li>得分是经验公式：通过记 1 分、建议改进记 0.5 分、高风险记 0 分，再折算百分制，只用于横向比较，不代表真实安全水位。</li>
          <li>只看头，不看页面内容：有没有 XSS、SQL 注入、越权等漏洞不在检查范围。</li>
          <li>CSP 只做「明显宽松项」的字符串判断，不理解完整策略语义（例如 nonce 与 hash 混用、report-uri 是否可达）。</li>
          <li>没有覆盖 COOP / COEP / CORP、Clear-Site-Data、Expect-CT（已被弃用）等较新或已退场的头。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
