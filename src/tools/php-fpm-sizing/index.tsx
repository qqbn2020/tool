import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import { sizeFpm } from './fpm'

const VERDICT_COLOR: Record<string, string> = { 内存充裕: '#15803d', 刚好够用: '#b45309', 内存不足: '#dc2626' }

export default function PhpFpmSizingTool() {
  const [memoryMb, setMemoryMb] = useState('4096')
  const [processMb, setProcessMb] = useState('48')
  const [reserveMb, setReserveMb] = useState('1024')
  const [rps, setRps] = useState('500')
  const [avgRequestMs, setAvgRequestMs] = useState('120')
  const [padding, setPadding] = useState('1.5')
  const toast = useToast()

  const result = useMemo(() => {
    try {
      return {
        ok: true as const,
        data: sizeFpm({
          memoryMb: Number(memoryMb),
          processMb: Number(processMb),
          reserveMb: Number(reserveMb),
          rps: Number(rps),
          avgRequestMs: Number(avgRequestMs),
          padding: Number(padding),
        }),
      }
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : '估算失败' }
    }
  }, [memoryMb, processMb, reserveMb, rps, avgRequestMs, padding])

  const copyIni = async () => {
    if (!result.ok) return
    const ok = await copyText(result.data.ini)
    toast(ok ? '已复制配置' : '复制失败', ok ? 'success' : 'error')
  }

  return (
    <ToolLayout title="PHP-FPM 进程数估算" description="并发算一遍、内存算一遍，取小的那个才是安全的 pm.max_children">
      <Panel title="参数">
        <div className="grid2">
          <Field label="可用内存（MB）" hint="整机内存里分给 PHP 的部分">
            <Input value={memoryMb} onChange={setMemoryMb} ariaLabel="可用内存" />
          </Field>
          <Field label="单进程常驻（MB）" hint="ps 里 RSS 的平均值">
            <Input value={processMb} onChange={setProcessMb} ariaLabel="单进程内存" />
          </Field>
          <Field label="预留内存（MB）">
            <Input value={reserveMb} onChange={setReserveMb} ariaLabel="预留内存" />
          </Field>
          <Field label="请求速率（QPS）">
            <Input value={rps} onChange={setRps} ariaLabel="请求速率" />
          </Field>
          <Field label="平均处理时间（ms）">
            <Input value={avgRequestMs} onChange={setAvgRequestMs} ariaLabel="平均处理时间" />
          </Field>
          <Field label="安全系数" hint="给突发留的倍数，建议 1.5">
            <Input value={padding} onChange={setPadding} ariaLabel="安全系数" />
          </Field>
        </div>
      </Panel>

      {result.ok ? (
        <>
          <Panel title="估算结果">
            <div className="row" style={{ flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
              <span className="chip" style={{ color: '#fff', background: VERDICT_COLOR[result.data.verdict], border: 'none' }}>
                {result.data.verdict}
              </span>
              <span className="chip">并发 {result.data.concurrency}</span>
              <span className="chip chip-ok">pm.max_children = {result.data.maxChildren}</span>
              <span className="chip">内存上限 {result.data.maxByMemory} 个</span>
              <span className="chip chip-warn">负载率 {result.data.utilization}%</span>
            </div>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <tbody>
                <tr style={{ borderTop: '1px solid var(--line)' }}>
                  <td className="faint" style={{ padding: '6px 8px' }}>并发需求 → 需要进程</td>
                  <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{result.data.concurrency} → {result.data.neededChildren}</td>
                  <td className="faint" style={{ padding: '6px 8px' }}>QPS × 平均耗时 × 安全系数</td>
                </tr>
                <tr style={{ borderTop: '1px solid var(--line)' }}>
                  <td className="faint" style={{ padding: '6px 8px' }}>满载内存占用</td>
                  <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{result.data.peakMemoryMb} MB</td>
                  <td className="faint" style={{ padding: '6px 8px' }}>剩余 {result.data.spareMemoryMb} MB</td>
                </tr>
                <tr style={{ borderTop: '1px solid var(--line)' }}>
                  <td className="faint" style={{ padding: '6px 8px' }}>spare 进程</td>
                  <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{result.data.startServers} / {result.data.minSpare} / {result.data.maxSpare}</td>
                  <td className="faint" style={{ padding: '6px 8px' }}>start / min / max</td>
                </tr>
              </tbody>
            </table>
          </Panel>

          <Panel title="php-fpm.conf" action={<Button variant="ghost" onClick={() => void copyIni()}>复制配置</Button>}>
            <ResultBox value={result.data.ini} rows={15} />
          </Panel>

          {result.data.warnings.length > 0 && (
            <Panel title="风险提示">
              <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, lineHeight: 1.9, color: 'var(--danger)' }}>
                {result.data.warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            </Panel>
          )}
        </>
      ) : (
        <Panel title="估算失败">
          <div style={{ color: 'var(--danger)', fontSize: 13 }}>{result.error}</div>
        </Panel>
      )}

      <Panel title="说明与边界">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>并发按利特尔法则 <span className="mono">QPS × 平均耗时</span> 估算；真实分布在长尾接口上会更吃进程，所以乘安全系数。</li>
          <li>max_children 取「并发需要」与「内存能撑」的较小值，内存才是硬约束——超了会被 OOM Killer 杀掉。</li>
          <li>pm=dynamic 适合大多数场景；流量长期平稳且机器独享时 pm=static 少一次 fork 开销，但要一次性占满内存。</li>
          <li>单进程内存请用 <span className="mono">ps -o rss</span> 或 <span className="mono">/fpm-status</span> 的真实值，不要用 peak；偏大通常是内存泄漏或大数组。</li>
          <li>不建模 Nginx upstream keepalive、listen backlog 长度与内核 somaxconn 的具体排队行为，也不考虑慢请求占满进程后的雪崩。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
