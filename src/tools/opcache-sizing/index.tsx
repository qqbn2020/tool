import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import { formatFileSize } from '../../shared/lib/file-size'
import { estimateOpcache } from './opcache'

const VERDICT_COLOR: Record<string, string> = { 合理: '#15803d', 偏紧: '#b45309', 不够: '#dc2626' }

export default function OpcacheSizingTool() {
  const [phpFiles, setPhpFiles] = useState('8000')
  const [avgFileKb, setAvgFileKb] = useState('12')
  const [rps, setRps] = useState('300')
  const [workers, setWorkers] = useState('32')
  const [hitRate, setHitRate] = useState('99.5')
  const toast = useToast()

  const result = useMemo(() => {
    try {
      return {
        ok: true as const,
        data: estimateOpcache({
          phpFiles: Number(phpFiles),
          avgFileKb: Number(avgFileKb),
          rps: Number(rps),
          workers: Number(workers),
          hitRate: Number(hitRate),
        }),
      }
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : '估算失败' }
    }
  }, [phpFiles, avgFileKb, rps, workers, hitRate])

  const copyIni = async () => {
    if (!result.ok) return
    const ok = await copyText(result.data.ini)
    toast(ok ? '已复制配置' : '复制失败', ok ? 'success' : 'error')
  }

  return (
    <ToolLayout title="OPcache 内存估算" description="按文件体积算 opcode 常驻内存，顺手给出 memory_consumption 与 max_accelerated_files">
      <Panel title="参数">
        <div className="grid2">
          <Field label="PHP 文件数" hint="含 vendor">
            <Input value={phpFiles} onChange={setPhpFiles} ariaLabel="PHP 文件数" />
          </Field>
          <Field label="平均文件体积（KB）">
            <Input value={avgFileKb} onChange={setAvgFileKb} ariaLabel="平均文件体积" />
          </Field>
          <Field label="请求速率（QPS）">
            <Input value={rps} onChange={setRps} ariaLabel="请求速率" />
          </Field>
          <Field label="FPM 工作进程数">
            <Input value={workers} onChange={setWorkers} ariaLabel="工作进程数" />
          </Field>
          <Field label="当前命中率（%）">
            <Input value={hitRate} onChange={setHitRate} ariaLabel="命中率" />
          </Field>
        </div>
      </Panel>

      {result.ok ? (
        <>
          <Panel title="估算结果">
            <div className="row" style={{ flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
              <span className="chip" style={{ color: '#fff', background: VERDICT_COLOR[result.data.verdict], border: 'none' }}>
                命中率{result.data.verdict}
              </span>
              <span className="chip">需要 {result.data.neededMb} MB</span>
              <span className="chip chip-ok">建议开 {result.data.recommendedMb} MB</span>
              <span className="chip">max_accelerated_files={result.data.maxAcceleratedFiles}</span>
              <span className="chip chip-warn">每秒重编译 {result.data.recompilesPerSecond} 次</span>
            </div>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <tbody>
                <tr style={{ borderTop: '1px solid var(--line)' }}>
                  <td className="faint" style={{ padding: '6px 8px' }}>单脚本 opcode</td>
                  <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{formatFileSize(result.data.perFileBytes)}</td>
                  <td className="faint" style={{ padding: '6px 8px' }}>源码 × 2.6 + 2KB 元信息</td>
                </tr>
                <tr style={{ borderTop: '1px solid var(--line)' }}>
                  <td className="faint" style={{ padding: '6px 8px' }}>全部脚本合计</td>
                  <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{formatFileSize(result.data.totalFilesBytes)}</td>
                  <td className="faint" style={{ padding: '6px 8px' }}>含 15% 余量后 = {result.data.neededMb} MB</td>
                </tr>
                <tr style={{ borderTop: '1px solid var(--line)' }}>
                  <td className="faint" style={{ padding: '6px 8px' }}>重编译开销</td>
                  <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{result.data.recompileCostMs} ms/秒</td>
                  <td className="faint" style={{ padding: '6px 8px' }}>按每次 1.2ms 粗算</td>
                </tr>
              </tbody>
            </table>
          </Panel>

          <Panel title="php.ini" action={<Button variant="ghost" onClick={() => void copyIni()}>复制配置</Button>}>
            <ResultBox value={result.data.ini} rows={16} />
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
          <li>opcode 体积按源码的 2.6 倍估算（真实值随代码密度、字符串表在 2–3.5 倍之间浮动）。</li>
          <li>max_accelerated_files 只能取 200 / 1000 / 2000 / 4000 / 8000 / 16000 / 32000 / 64000 等固定档位，配置后会向上取整到实际哈希表大小。</li>
          <li>命中率低于 99% 通常是内存不足或文件数超限，OPcache 会重启并清空全部缓存——这时看 <span className="mono">opcache_statistics.cache_full</span> 与 <span className="mono">oom_restarts</span>。</li>
          <li>不估算 JIT（<span className="mono">opcache.jit_buffer_size</span>）、preload 常驻类、以及 <span className="mono">interned_strings</span> 的精确占用。</li>
          <li>建议先用估算值上线，再连续跑 <span className="mono">opcache_get_status</span> 看 used_memory 与 free_memory 校准。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
