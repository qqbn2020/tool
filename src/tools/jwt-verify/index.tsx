import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, ResultBox, Select, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import {
  bytesToHex,
  describeClaims,
  JWT_ALGS,
  parseJwt,
  verifyJwt,
  type ClaimRow,
  type JwtParts,
  type KeyKind,
} from './verify'

const SAMPLE_TOKEN =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMDI0IiwibmFtZSI6IuixhuWMheW3peS9nOWPsCIsImlhdCI6MTcwMDAwMDAwMCwiZXhwIjoxOTAwMDAwMDAwfQ.7lZ0oP0dQ9k5m5r5oW0oQ0nS3v3h7e9wq2Yy1c8b4aM'

export default function JwtVerifyTool() {
  const [token, setToken] = useState(SAMPLE_TOKEN)
  const [alg, setAlg] = useState('HS256')
  const [keyKind, setKeyKind] = useState<KeyKind>('secret')
  const [keyText, setKeyText] = useState('')
  const [parts, setParts] = useState<JwtParts | null>(null)
  const [claims, setClaims] = useState<ClaimRow[]>([])
  const [status, setStatus] = useState<{ ok: boolean; text: string; label: string } | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const toast = useToast()

  const headerAlg = parts && typeof parts.header.alg === 'string' ? parts.header.alg : ''

  const run = async () => {
    setError('')
    setBusy(true)
    try {
      const { parts: parsed, result } = await verifyJwt(token, { alg, keyKind, keyText })
      setParts(parsed)
      setClaims(describeClaims(parsed.payload))
      setStatus({ ok: result.ok, text: result.reason, label: `${result.alg} · ${result.keyLabel}` })
      toast(result.ok ? '签名有效' : '签名无效', result.ok ? 'success' : 'error')
    } catch (err) {
      setBusy(false)
      setStatus(null)
      setError(err instanceof Error ? err.message : '验签失败')
      // 即使验签失败也尽量把 token 内容解出来，方便排查
      try {
        const parsed = parseJwt(token)
        setParts(parsed)
        setClaims(describeClaims(parsed.payload))
      } catch {
        setParts(null)
        setClaims([])
      }
      setBusy(false)
      return
    }
    setBusy(false)
  }

  const decodeOnly = () => {
    setError('')
    setStatus(null)
    try {
      const parsed = parseJwt(token)
      setParts(parsed)
      setClaims(describeClaims(parsed.payload))
      toast('已解出 token 内容（未验签）', 'success')
    } catch (err) {
      setParts(null)
      setClaims([])
      setError(err instanceof Error ? err.message : '解析失败')
    }
  }

  const signatureHex = useMemo(() => (parts ? bytesToHex(parts.signatureBytes) : ''), [parts])

  return (
    <ToolLayout title="JWT 验签（HS / RS / PS / ES）" description="在本地用密钥或公钥校验 JWT 签名，算法由你指定而不是听 token 的，避免 alg 混淆">
      <Panel title="Token 与密钥">
        <TextBox value={token} onChange={setToken} rows={5} placeholder="粘贴 JWT；带 Bearer 前缀也可以" />
        <div className="grid2" style={{ marginTop: 12 }}>
          <Field label="校验算法" hint="以你选的算法为准，不信任 token 头里的 alg">
            <Select value={alg} onChange={setAlg} options={JWT_ALGS.map((item) => ({ value: item, label: item }))} />
          </Field>
          <Field label="密钥格式">
            <Select
              value={keyKind}
              onChange={(value) => setKeyKind(value as KeyKind)}
              options={[
                { value: 'secret', label: '共享密钥（HS*）' },
                { value: 'pem', label: 'PEM 公钥（RS/PS/ES）' },
                { value: 'jwk', label: 'JWK 单把公钥' },
              ]}
            />
          </Field>
        </div>
        <div style={{ marginTop: 12 }}>
          <Field
            label={keyKind === 'secret' ? 'HMAC 密钥（按 UTF-8 原文参与计算）' : keyKind === 'pem' ? 'PEM 公钥（SPKI）' : 'JWK JSON'}
            hint={keyKind === 'secret' ? '如果你的密钥是 Base64 之后的值，请先解码成原文再填' : '只支持公钥，不要把私钥贴进来'}
          >
            <TextBox
              value={keyText}
              onChange={setKeyText}
              rows={keyKind === 'secret' ? 2 : 7}
              placeholder={keyKind === 'secret' ? 'your-256-bit-secret' : '-----BEGIN PUBLIC KEY-----…'}
            />
          </Field>
        </div>
        <div className="row" style={{ marginTop: 12, flexWrap: 'wrap' }}>
          <Button onClick={() => void run()} disabled={busy}>{busy ? '校验中…' : '验签'}</Button>
          <Button variant="ghost" onClick={decodeOnly}>只看内容（不验签）</Button>
          <Button variant="ghost" onClick={() => setToken(SAMPLE_TOKEN)}>填入示例</Button>
        </div>
        {error && <div style={{ marginTop: 10, fontSize: 12, color: 'var(--danger)' }}>{error}</div>}
      </Panel>

      {status && (
        <Panel title="验签结果">
          <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
            <span className={status.ok ? 'chip chip-ok' : 'chip chip-warn'}>{status.ok ? '签名有效' : '签名无效'}</span>
            <span className="chip">{status.label}</span>
            {headerAlg && <span className="chip">token 头 alg: {headerAlg}</span>}
          </div>
          <div className="faint" style={{ marginTop: 10, fontSize: 13 }}>{status.text}</div>
        </Panel>
      )}

      {parts && (
        <Panel
          title="Header / Payload"
          action={
            <Button
              variant="ghost"
              onClick={async () => {
                const ok = await copyText(JSON.stringify({ header: parts.header, payload: parts.payload }, null, 2))
                toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error')
              }}
            >
              复制 JSON
            </Button>
          }
        >
          <div className="grid2">
            <Field label="Header">
              <ResultBox value={parts.headerText} rows={8} />
            </Field>
            <Field label="Payload">
              <ResultBox value={parts.payloadText} rows={8} />
            </Field>
          </div>
          <div className="faint" style={{ marginTop: 12, fontSize: 12 }}>签名段（{parts.signatureBytes.length} 字节）hex：</div>
          <ResultBox value={signatureHex} rows={3} />
        </Panel>
      )}

      {claims.length > 0 && (
        <Panel title="声明解读">
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr className="faint">
                  <th style={{ textAlign: 'left', padding: '6px 8px' }}>字段</th>
                  <th style={{ textAlign: 'left', padding: '6px 8px' }}>值</th>
                  <th style={{ textAlign: 'left', padding: '6px 8px' }}>说明</th>
                </tr>
              </thead>
              <tbody>
                {claims.map((row) => (
                  <tr key={row.key} style={{ borderTop: '1px solid var(--line)' }}>
                    <td className="mono" style={{ padding: '6px 8px', whiteSpace: 'nowrap' }}>{row.key}</td>
                    <td className="mono" style={{ padding: '6px 8px', wordBreak: 'break-all' }}>{row.raw}</td>
                    <td
                      style={{
                        padding: '6px 8px',
                        color: row.state === 'error' ? 'var(--danger)' : row.state === 'warn' ? '#b45309' : undefined,
                      }}
                    >
                      {row.human || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      <Panel title="说明与边界">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>验签用浏览器原生 Web Crypto 完成，密钥/公钥只在当前页面内存里，不会上传。</li>
          <li>算法必须由你选择：如果 token 头写 RS256 而你选 HS256，会按 HS256 校验并提示不一致——这正是防 alg 混淆的做法。</li>
          <li>HS* 的密钥按 UTF-8 原文参与计算；很多平台下发的是 Base64 字符串，需要先解码再填，否则一定验不过。</li>
          <li>RS / PS / ES 需要 SPKI 格式的 PEM 公钥；ES 系列签名是 JOSE 的 r‖s 格式，Web Crypto 正好按这个格式校验。</li>
          <li>JWK 只接受单把公钥；传入 JWKS（带 keys 数组）会提示你先挑出 kid 对应的那一把。</li>
          <li>ES512 用 P-521 曲线，个别旧浏览器不支持；本工具只验签，不生成 token（生成请用「JWT 生成与签名」）。</li>
          <li>不校验 iss / aud / scope 等业务规则，过期只看 exp 与 nbf 的时间，不做时钟容差。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
