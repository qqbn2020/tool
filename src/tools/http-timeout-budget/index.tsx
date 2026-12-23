import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import { planTimeouts } from './timeout'

export default function HttpTimeoutBudgetTool() {
  const [clientBudgetMs, setClientBudgetMs] = useState('3000')
  const [clientMarginPercent, setClientMarginPercent] = useState('10')
  const [gatewayMs, setGatewayMs] = useState('3000')
  const [appMs, setAppMs] = useState('3000')
  const [dbMs, setDbMs] = useState('2000')
  const [dbAttempts, setDbAttempts] = useState('1')
  const [cacheMs, setCacheMs] = useState('100')
  const [upstreamMs, setUpstreamMs] = useState('2500')
  const [upstreamAttempts, setUpstreamAttempts] = useState('2')
  const [backoffMs, setBackoffMs] = useState('100')
  const [gatewayOverheadMs, setGatewayOverheadMs] = useState('20')
  const [appOverheadMs, setAppOverheadMs] = useState('30')
  const toast = useToast()

  const result = useMemo(() => {
    try {
      return {
        ok: true as const,
        data: planTimeouts({
          clientBudgetMs: Number(clientBudgetMs),
          clientMarginPercent: Number(clientMarginPercent),
          gatewayMs: Number(gatewayMs),
          appMs: Number(appMs),
          dbMs: Number(dbMs),
          dbAttempts: Number(dbAttempts),
          cacheMs: Number(cacheMs),
          upstreamMs: Number(upstreamMs),
          upstreamAttempts: Number(upstreamAttempts),
          backoffMs: Number(backoffMs),
          gatewayOverheadMs: Number(gatewayOverheadMs),
          appOverheadMs: Number(appOverheadMs),
        }),
      }
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : '计算失败' }
    }
  }, [clientBudgetMs, clientMarginPercent, gatewayMs, appMs, dbMs, dbAttempts, cacheMs, upstreamMs, upstreamAttempts, backoffMs, gatewayOverheadMs, appOverheadMs])

  const copyCode = async (text: string) => {
    const ok = await copyText(text)
    toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error')
  }

  return (
    <ToolLayout title="全链路超时预算" description="用户只肯等 3 秒，那网关、应用、DB、上游各该设多少？顺便揪出层层错位">
      <Panel title="预算与当前配置">
        <div className="grid2">
          <Field label="用户侧总预算（ms）">
            <Input value={clientBudgetMs} onChange={setClientBudgetMs} ariaLabel="用户侧预算" />
          </Field>
          <Field label="客户端留白（%）">
            <Input value={clientMarginPercent} onChange={setClientMarginPercent} ariaLabel="客户端留白" />
          </Field>
          <Field label="网关超时（ms）">
            <Input value={gatewayMs} onChange={setGatewayMs} ariaLabel="网关超时" />
          </Field>
          <Field label="网关转发开销（ms）">
            <Input value={gatewayOverheadMs} onChange={setGatewayOverheadMs} ariaLabel="网关开销" />
          </Field>
          <Field label="应用超时（ms）">
            <Input value={appMs} onChange={setAppMs} ariaLabel="应用超时" />
          </Field>
          <Field label="应用内开销（ms）">
            <Input value={appOverheadMs} onChange={setAppOverheadMs} ariaLabel="应用开销" />
          </Field>
          <Field label="DB 超时（ms）">
            <Input value={dbMs} onChange={setDbMs} ariaLabel="DB 超时" />
          </Field>
          <Field label="DB 尝试次数" hint="含首次，1 = 不重试">
            <Input value={dbAttempts} onChange={setDbAttempts} ariaLabel="DB 尝试次数" />
          </Field>
          <Field label="缓存超时（ms）">
            <Input value={cacheMs} onChange={setCacheMs} ariaLabel="缓存超时" />
          </Field>
          <Field label="上游超时（ms）">
            <Input value={upstreamMs} onChange={setUpstreamMs} ariaLabel="上游超时" />
          </Field>
          <Field label="上游尝试次数">
            <Input value={upstreamAttempts} onChange={setUpstreamAttempts} ariaLabel="上游尝试次数" />
          </Field>
          <Field label="重试退避（ms）">
            <Input value={backoffMs} onChange={setBackoffMs} ariaLabel="重试退避" />
          </Field>
        </div>
      </Panel>

      {result.ok ? (
        <>
          <Panel title="最坏情况推演">
            <div className="row" style={{ flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
              <span className="chip" style={{ color: '#fff', background: result.data.fits ? '#15803d' : '#dc2626', border: 'none' }}>
                最坏 {result.data.totalWorstMs} ms
              </span>
              <span className="chip">可用预算 {result.data.usableMs} ms</span>
              <span className={result.data.fits ? 'chip chip-ok' : 'chip chip-warn'}>
                {result.data.fits ? '余量 ' + result.data.slackMs + ' ms' : '超支 ' + Math.abs(result.data.slackMs) + ' ms'}
              </span>
            </div>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr className="faint">
                  <th style={{ textAlign: 'left', padding: '6px 8px' }}>层</th>
                  <th style={{ textAlign: 'right', padding: '6px 8px' }}>最坏耗时</th>
                  <th style={{ textAlign: 'right', padding: '6px 8px' }}>占预算</th>
                  <th style={{ textAlign: 'left', padding: '6px 8px' }}>说明</th>
                </tr>
              </thead>
              <tbody>
                {result.data.layers.map((layer) => (
                  <tr key={layer.name} style={{ borderTop: '1px solid var(--line)' }}>
                    <td style={{ padding: '6px 8px' }}>{layer.name}</td>
                    <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{layer.worstMs} ms</td>
                    <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{Math.round(layer.share)}%</td>
                    <td className="faint" style={{ padding: '6px 8px', fontSize: 12 }}>{layer.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>

          {result.data.violations.length > 0 && (
            <Panel title="配置问题">
              <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, lineHeight: 1.9, color: 'var(--danger)' }}>
                {result.data.violations.map((violation) => (
                  <li key={violation}>{violation}</li>
                ))}
              </ul>
            </Panel>
          )}

          {result.data.warnings.length > 0 && (
            <Panel title="提醒">
              <ul className="faint" style={{ margin: 0, paddingLeft: 18, fontSize: 13, lineHeight: 1.9 }}>
                {result.data.warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            </Panel>
          )}

          {result.data.suggestions.map((suggestion) => (
            <Panel
              key={suggestion.label}
              title={suggestion.label}
              action={<Button variant="ghost" onClick={() => void copyCode(suggestion.code)}>复制</Button>}
            >
              <ResultBox value={suggestion.code} rows={8} />
            </Panel>
          ))}
        </>
      ) : (
        <Panel title="计算失败">
          <div style={{ color: 'var(--danger)', fontSize: 13 }}>{result.error}</div>
        </Panel>
      )}

      <Panel title="说明与边界">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>核心原则：上游超时必须大于下游最坏耗时（含重试），否则上游先断开，下游还在无意义地跑。</li>
          <li>最坏情况按「DB + 上游 + 缓存串行全部耗尽」估算，真实正常路径远小于此值。</li>
          <li>重试会放大耗时：<span className="mono">n 次 × 超时 + (n−1) × 退避</span>，所以重试只用于幂等且快速的调用。</li>
          <li>给出的 Nginx / cURL / PDO / Redis 片段是按预算倒推的自洽值，需按真实压测微调。</li>
          <li>不建模连接池等待、DNS 解析、TCP 重传、keepalive 复用失败等网络层耗时，也不处理流式响应场景。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
