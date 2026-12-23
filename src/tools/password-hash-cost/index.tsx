import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import { estimateHash, type HashAlgo } from './hashcost'

export default function PasswordHashCostTool() {
  const [algorithm, setAlgorithm] = useState<HashAlgo>('bcrypt')
  const [cost, setCost] = useState('12')
  const [memoryMb, setMemoryMb] = useState('64')
  const [iterations, setIterations] = useState('3')
  const [parallelism, setParallelism] = useState('1')
  const [loginQps, setLoginQps] = useState('200')
  const [cpuCores, setCpuCores] = useState('8')
  const [budgetMs, setBudgetMs] = useState('300')
  const toast = useToast()

  const result = useMemo(() => {
    try {
      return {
        ok: true as const,
        data: estimateHash({
          algorithm,
          cost: Number(cost),
          memoryMb: Number(memoryMb),
          iterations: Number(iterations),
          parallelism: Number(parallelism),
          loginQps: Number(loginQps),
          cpuCores: Number(cpuCores),
          budgetMs: Number(budgetMs),
        }),
      }
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : '计算失败' }
    }
  }, [algorithm, cost, memoryMb, iterations, parallelism, loginQps, cpuCores, budgetMs])

  const copyCode = async () => {
    if (!result.ok) return
    const ok = await copyText(result.data.code)
    toast(ok ? '已复制代码' : '复制失败', ok ? 'success' : 'error')
  }

  return (
    <ToolLayout title="密码哈希成本参数" description="bcrypt cost 和 Argon2id 参数选多少才既安全又不拖垮登录接口">
      <Panel title="参数">
        <Field label="算法">
          <Segmented
            value={algorithm}
            onChange={(value) => setAlgorithm(value)}
            options={[
              { value: 'bcrypt', label: 'bcrypt' },
              { value: 'argon2id', label: 'Argon2id' },
            ]}
          />
        </Field>
        <div className="grid2" style={{ marginTop: 12 }}>
          {algorithm === 'bcrypt' ? (
            <Field label="cost（4–31）" hint="每 +1 耗时翻倍">
              <Input value={cost} onChange={setCost} ariaLabel="bcrypt cost" />
            </Field>
          ) : (
            <>
              <Field label="内存（MB）">
                <Input value={memoryMb} onChange={setMemoryMb} ariaLabel="Argon2 内存" />
              </Field>
              <Field label="迭代次数">
                <Input value={iterations} onChange={setIterations} ariaLabel="迭代次数" />
              </Field>
              <Field label="并行度（threads）">
                <Input value={parallelism} onChange={setParallelism} ariaLabel="并行度" />
              </Field>
            </>
          )}
          <Field label="登录 QPS">
            <Input value={loginQps} onChange={setLoginQps} ariaLabel="登录 QPS" />
          </Field>
          <Field label="CPU 核数">
            <Input value={cpuCores} onChange={setCpuCores} ariaLabel="CPU 核数" />
          </Field>
          <Field label="单次允许耗时（ms）">
            <Input value={budgetMs} onChange={setBudgetMs} ariaLabel="允许耗时" />
          </Field>
        </div>
      </Panel>

      {result.ok ? (
        <>
          <Panel title="估算结果">
            <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
              <span className="chip" style={{ color: '#fff', background: result.data.fitsBudget && result.data.fitsLoad ? '#15803d' : '#dc2626', border: 'none' }}>
                单次约 {result.data.estimatedMs} ms
              </span>
              <span className="chip">单核 {result.data.perCorePerSecond} 次/秒</span>
              <span className="chip chip-ok">整机上限 {result.data.maxQps} QPS</span>
              <span className="chip">CPU 占用 {result.data.cpuUsagePercent}%</span>
              <span className="chip">峰值内存 {result.data.memoryGb === 0 ? '≈4 KB' : result.data.memoryGb + ' GB'}</span>
            </div>
            <div style={{ fontSize: 13, lineHeight: 1.9, marginTop: 10 }}>{result.data.suggestion}</div>
            {result.data.warnings.length > 0 && (
              <ul className="faint" style={{ margin: '10px 0 0', paddingLeft: 18, fontSize: 13, lineHeight: 1.9 }}>
                {result.data.warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="PHP 代码" action={<Button variant="ghost" onClick={() => void copyCode()}>复制代码</Button>}>
            <ResultBox value={result.data.code} rows={18} />
          </Panel>
        </>
      ) : (
        <Panel title="计算失败">
          <div style={{ color: 'var(--danger)', fontSize: 13 }}>{result.error}</div>
        </Panel>
      )}

      <Panel title="说明与边界">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>bcrypt 耗时模型：以 cost=10 约 65ms（现代 x86 单核）为基准，cost 每加 1 翻倍；ARM 服务器通常要慢 2–3 倍。</li>
          <li>Argon2id 耗时主要受内存带宽限制，这里按「内存 MB × 0.15ms × 迭代」粗略估算，只用于比较参数档位。</li>
          <li>OWASP 参考：bcrypt cost ≥ 10（推荐 12）；Argon2id 19MB / 2 次迭代 / 1 并行起步，服务器级可以上 46MB / 1 次。</li>
          <li>「整机上限 QPS」是不做其他事、全部核都在算哈希的理想值；真实业务里还要留余量给 DB、模板渲染。</li>
          <li>参数只是成本选择，不涉及密码策略、泄露检测、二次验证；也不估算 GPU/ASIC 爆破成本。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
