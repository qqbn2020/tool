import { useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Input, Segmented } from '../../shared/components/Controls'
import { cached, fetchJson } from '../../shared/lib/fetch-json'

type Mode = 'whois' | 'ssl'

interface RdapEvent { eventAction: string; eventDate: string }
interface RdapEntity { handle: string; roles: string[]; vcardArray?: any[] }
interface RdapResponse {
  ldhName?: string
  status?: string[]
  events?: RdapEvent[]
  entities?: RdapEntity[]
  nameservers?: { ldhName: string }[]
  error?: string
  title?: string
}
interface Cert {
  common_name: string
  name_value: string
  issuer_name: string
  not_before: string
  not_after: string
  serial_number: string
}

const EVENT_LABELS: Record<string, string> = {
  registration: '注册时间',
  expiration: '到期时间',
  'last changed': '最后变更',
  'last update of RDAP database': '数据库更新',
}

function vcardName(entity: RdapEntity): string {
  const rows = entity.vcardArray?.[1] ?? []
  const fn = rows.find((row: any[]) => row[0] === 'fn')
  return fn?.[3] || entity.handle || '—'
}

export default function WhoisTool() {
  const [mode, setMode] = useState<Mode>('whois')
  const [domain, setDomain] = useState('example.com')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [whois, setWhois] = useState<RdapResponse | null>(null)
  const [certs, setCerts] = useState<Cert[]>([])

  const normalize = (input: string) => input.trim().replace(/^https?:\/\//, '').replace(/\/.*$/, '').split(':')[0].toLowerCase()

  const query = async () => {
    const host = normalize(domain)
    if (!host || !host.includes('.')) {
      setError('请输入有效域名，例如 example.com')
      return
    }
    setBusy(true)
    setError('')
    setWhois(null)
    setCerts([])
    try {
      if (mode === 'whois') {
        // 用 RDAP（WHOIS 的现代替代品），rdap.org 会重定向到权威注册局
        const data = await cached(
          `rdap:${host}`,
          60 * 60 * 1000,
          () => fetchJson<RdapResponse>(`https://rdap.org/domain/${encodeURIComponent(host)}`, {}, 15000),
        )
        if (data.error) throw new Error(data.title || data.error)
        setWhois(data)
      } else {
        const data = await cached(
          `crt:${host}`,
          60 * 60 * 1000,
          () => fetchJson<Cert[]>(`https://crt.sh/?q=${encodeURIComponent(host)}&output=json`, { headers: { Accept: 'application/json' } }, 15000),
        )
        if (!Array.isArray(data)) throw new Error('证书服务暂不可用，请稍后重试')
        const unique = data
          .filter((c) => c.name_value?.split('\n').some((n) => n.trim().toLowerCase() === host || n.trim().toLowerCase() === `*.${host}`))
          .sort((a, b) => (b.not_after || '').localeCompare(a.not_after || ''))
          .slice(0, 20)
        setCerts(unique.length ? unique : data.slice(0, 20))
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '查询失败，服务可能暂时不可用')
    } finally {
      setBusy(false)
    }
  }

  return (
    <ToolLayout title="WHOIS / SSL 证书查询" description="查询域名注册信息（RDAP）与 SSL 证书记录。基于公共 RDAP 与 crt.sh 服务，域名会发送给第三方；服务不稳定时请稍后重试">
      <Panel title="查询">
        <Segmented
          value={mode}
          onChange={(v) => { setMode(v); setError('') }}
          options={[{ value: 'whois', label: 'WHOIS 注册信息' }, { value: 'ssl', label: 'SSL 证书记录' }]}
        />
        <div className="row" style={{ gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: 200 }}>
            <Input value={domain} onChange={setDomain} placeholder="example.com" ariaLabel="域名" />
          </div>
          <Button onClick={() => void query()} disabled={busy}>{busy ? '查询中…' : '查询'}</Button>
        </div>
        {error && <p className="faint" style={{ color: 'var(--danger)', marginTop: 10 }}>{error}</p>}
      </Panel>

      {mode === 'whois' && whois && (
        <Panel title={`注册信息 · ${whois.ldhName || domain}`}>
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table">
              <tbody>
                {whois.status && (
                  <tr><td className="faint">状态</td><td>{whois.status.join('、')}</td></tr>
                )}
                {(whois.events ?? []).map((e, i) => (
                  <tr key={i}>
                    <td className="faint">{EVENT_LABELS[e.eventAction] ?? e.eventAction}</td>
                    <td className="mono">{e.eventDate}</td>
                  </tr>
                ))}
                {(whois.entities ?? []).map((e, i) => (
                  <tr key={`e${i}`}>
                    <td className="faint">{(e.roles ?? []).includes('registrar') ? '注册商' : (e.roles ?? []).join('、') || '联系人'}</td>
                    <td>{vcardName(e)}</td>
                  </tr>
                ))}
                {whois.nameservers && whois.nameservers.length > 0 && (
                  <tr>
                    <td className="faint">域名服务器</td>
                    <td className="mono">{whois.nameservers.map((n) => n.ldhName).join('\n')}</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      {mode === 'ssl' && certs.length > 0 && (
        <Panel title="SSL 证书记录" action={<span className="chip">{certs.length} 条</span>}>
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table">
              <thead><tr><th>通用名</th><th>签发者</th><th>生效</th><th>到期</th></tr></thead>
              <tbody>
                {certs.map((c, i) => (
                  <tr key={i}>
                    <td className="mono" style={{ wordBreak: 'break-all' }}>{c.common_name}</td>
                    <td title={c.issuer_name}>{c.issuer_name?.split(',')[0] || '—'}</td>
                    <td className="mono">{c.not_before?.slice(0, 10) || '—'}</td>
                    <td className="mono">{c.not_after?.slice(0, 10) || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      <Panel title="关于数据去向">
        <p className="faint" style={{ margin: 0, lineHeight: 1.8 }}>
          WHOIS 信息通过 RDAP 公共接口（rdap.org，自动重定向到权威注册局）查询；SSL 证书记录来自 crt.sh 证书透明度日志。查询时域名会发送给这些第三方服务，结果缓存 1 小时。部分注册局会隐藏注册人隐私信息。
        </p>
      </Panel>
    </ToolLayout>
  )
}
