import { useEffect, useMemo, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const enc = new TextEncoder()

const toHex = (buffer: ArrayBuffer) =>
  [...new Uint8Array(buffer)].map(byte => byte.toString(16).padStart(2, '0')).join('')

const toBase64 = (buffer: ArrayBuffer) => {
  const bytes = new Uint8Array(buffer)
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary)
}

export default function Pbkdf2Tool() {
  const toast = useToast()
  const [password, setPassword] = useState('correct horse battery staple')
  const [salt, setSalt] = useState('toolhub-salt-2026')
  const [iterations, setIterations] = useState('210000')
  const [hash, setHash] = useState<'SHA-256' | 'SHA-512'>('SHA-256')
  const [length, setLength] = useState('32')
  const [output, setOutput] = useState('')
  const [elapsed, setElapsed] = useState<number | null>(null)
  const [error, setError] = useState('')
  const stale = useRef(0)

  const params = useMemo(() => {
    const iter = Math.max(1000, Math.min(2000000, Number(iterations) || 210000))
    const len = Math.max(16, Math.min(64, Number(length) || 32))
    return { iter, len }
  }, [iterations, length])

  useEffect(() => {
    const token = ++stale.current
    const timer = setTimeout(async () => {
      try {
        const started = performance.now()
        const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits'])
        const bits = await crypto.subtle.deriveBits(
          { name: 'PBKDF2', salt: enc.encode(salt), iterations: params.iter, hash },
          key,
          params.len * 8
        )
        if (token !== stale.current) return
        setOutput(toHex(bits) + '\n\nBase64:\n' + toBase64(bits))
        setElapsed(performance.now() - started)
        setError('')
      } catch (reason) {
        if (token !== stale.current) return
        setError(reason instanceof Error ? reason.message : String(reason))
        setOutput('')
      }
    }, 280)
    return () => clearTimeout(timer)
  }, [password, salt, hash, params])

  const advice = useMemo(() => {
    if (params.iter < 100000) return '轮数偏低：OWASP 2023 建议 PBKDF2-SHA256 至少 600000 轮，SHA-512 至少 210000 轮。'
    if (params.iter < 210000) return '轮数接近下限，对高价值账户建议再加一档。'
    return '轮数符合 OWASP 2023 基线，实际部署按硬件性能取「单次验证耗时约 0.2–0.5 秒」的值。'
  }, [params.iter])

  const derived = useMemo(() => output.split('\n\nBase64:\n')[0] ?? '', [output])

  return (
    <ToolLayout
      title="PBKDF2 派生密钥"
      description="口令不直接当密钥，加盐反复哈希才能拖慢爆破，这里按标准参数现算"
    >
      <Panel title="参数">
        <div className="grid2">
          <Field label="口令">
            <Input value={password} onChange={setPassword} placeholder="口令" />
          </Field>
          <Field label="盐" hint="每个用户一个随机盐，不要复用">
            <Input value={salt} onChange={setSalt} placeholder="salt" />
          </Field>
          <Field label="迭代轮数">
            <Input value={iterations} onChange={setIterations} type="number" min={1000} max={2000000} step={10000} />
          </Field>
          <Field label="派生长度（字节）">
            <Input value={length} onChange={setLength} type="number" min={16} max={64} step={8} />
          </Field>
        </div>
        <Field label="哈希算法">
          <Segmented
            value={hash}
            onChange={setHash}
            options={[
              { value: 'SHA-256', label: 'SHA-256' },
              { value: 'SHA-512', label: 'SHA-512' },
            ]}
          />
        </Field>
        <div className="faint" style={{ fontSize: 12 }}>
          {advice}
        </div>
      </Panel>

      <Panel
        title="派生结果"
        action={elapsed === null ? undefined : <span className="chip">耗时 {elapsed.toFixed(0)} ms</span>}
      >
        {error ? (
          <div style={{ color: 'var(--danger)', fontSize: 13 }}>{error}</div>
        ) : (
          <>
            <ResultBox value={output} rows={8} />
            <div className="row" style={{ marginTop: 8 }}>
              <Button
                onClick={async () => {
                  const ok = await copyText(derived)
                  toast(ok ? '已复制 HEX' : '复制失败', ok ? 'success' : 'error')
                }}
              >
                复制 HEX
              </Button>
            </div>
          </>
        )}
      </Panel>

      <Panel title="工程建议">
        <table className="data-table">
          <thead>
            <tr>
              <th>用途</th>
              <th>推荐算法</th>
              <th>说明</th>
            </tr>
          </thead>
          <tbody>
            {[
              ['口令存库', 'Argon2id', '内存硬，抗 GPU/ASIC，优先于 PBKDF2'],
              ['口令存库（兼容）', 'PBKDF2-SHA256 ≥ 600000', 'FIPS 环境与老系统常见'],
              ['从口令生成加密密钥', 'PBKDF2 / scrypt + 随机盐', '盐与轮数随密文一起存'],
              ['密钥扩展（HKDF）', 'HKDF-SHA256', '不需要「慢」，用「HKDF 派生」工具'],
            ].map(row => (
              <tr key={row[0]}>
                <td>{row[0]}</td>
                <td className="mono" style={{ fontSize: 12 }}>{row[1]}</td>
                <td className="faint">{row[2]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>同样口令同样盐必须得到同样结果，所以盐必须是每个用户随机且公开保存的（不是秘密）。</li>
          <li>别把 PBKDF2 当通用密钥扩展用：它刻意很慢，只在「人为拖慢爆破」时才有意义。</li>
          <li>存库格式一般写成 `pbkdf2_sha256$600000$盐base64$摘要base64`，参数随用户走才能将来升级。</li>
          <li>浏览器里跑大轮数会占用主线程一段时间，本工具已做防抖，实际产品请放到 Worker。</li>
          <li>计算全部在本机 WebCrypto 完成，口令不会离开浏览器。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
