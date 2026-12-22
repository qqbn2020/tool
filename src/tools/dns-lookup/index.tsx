import { useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Input, Select } from '../../shared/components/Controls'
import { fetchJson } from '../../shared/lib/fetch-json'

interface Answer { name: string; type: number; TTL: number; data: string }

const TYPES = ['A', 'AAAA', 'MX', 'TXT', 'NS', 'CNAME', 'SOA', 'CAA', 'PTR']
const TYPE_NAMES: Record<number, string> = {
  1: 'A', 28: 'AAAA', 15: 'MX', 16: 'TXT', 2: 'NS', 5: 'CNAME', 6: 'SOA', 257: 'CAA', 12: 'PTR',
}

/** 依次尝试的 DoH 服务：国内优先阿里 DNS，海外可用 Cloudflare / Google 兜底 */
const PROVIDERS: { name: string; url: (host: string, type: string) => string }[] = [
  { name: '阿里 DNS', url: (h, t) => `https://dns.alidns.com/resolve?name=${encodeURIComponent(h)}&type=${encodeURIComponent(t)}` },
  { name: 'Cloudflare', url: (h, t) => `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(h)}&type=${encodeURIComponent(t)}` },
  { name: 'Google', url: (h, t) => `https://dns.google/resolve?name=${encodeURIComponent(h)}&type=${encodeURIComponent(t)}` },
]

export default function DnsLookupTool() {
  const [domain, setDomain] = useState('example.com')
  const [type, setType] = useState('A')
  const [answers, setAnswers] = useState<Answer[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [meta, setMeta] = useState('')

  const lookup = async () => {
    const host = domain.trim().replace(/^https?:\/\//, '').replace(/\/.*$/, '')
    if (!host) {
      setError('请输入域名')
      return
    }
    setBusy(true)
    setError('')
    setAnswers([])
    setMeta('')
    try {
      let data: { Status: number; Answer?: Answer[] } | null = null
      let used = ''
      let lastError = ''
      for (const provider of PROVIDERS) {
        try {
          data = await fetchJson<{ Status: number; Answer?: Answer[] }>(provider.url(host, type), {}, 8000)
          used = provider.name
          break
        } catch (err) {
          lastError = err instanceof Error ? err.message : '查询失败'
        }
      }
      if (!data) {
        setError(`查询失败：${lastError}`)
        return
      }
      if (data.Status !== 0 && !data.Answer) {
        setError(data.Status === 3 ? '域名不存在（NXDOMAIN）' : `查询失败（DNS 状态码 ${data.Status}）`)
        return
      }
      const list = data.Answer ?? []
      setAnswers(list)
      setMeta(`${host} · ${type} · ${list.length} 条记录 · ${used}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : '查询失败')
    } finally {
      setBusy(false)
    }
  }

  return (
    <ToolLayout title="DNS 记录查询" description="查询域名的 A / AAAA / MX / TXT 等 DNS 记录。优先使用阿里 DNS 的 DoH 接口，失败时自动切换 Cloudflare / Google；你输入的域名会发送给对应服务商，本工具不缓存、不记录查询内容">
      <Panel title="查询">
        <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: 200 }}>
            <Input value={domain} onChange={setDomain} placeholder="example.com" ariaLabel="域名" />
          </div>
          <Select value={type} onChange={setType} options={TYPES.map((t) => ({ value: t, label: t }))} ariaLabel="记录类型" />
          <Button onClick={() => void lookup()} disabled={busy}>{busy ? '查询中…' : '查询'}</Button>
        </div>
        {error && <p className="faint" style={{ color: 'var(--danger)', marginTop: 10 }}>{error}</p>}
      </Panel>

      {answers.length > 0 && (
        <Panel title="解析结果" action={<span className="chip">{meta}</span>}>
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table">
              <thead><tr><th>类型</th><th>名称</th><th>TTL</th><th>记录值</th></tr></thead>
              <tbody>
                {answers.map((a, i) => (
                  <tr key={i}>
                    <td className="mono">{TYPE_NAMES[a.type] ?? a.type}</td>
                    <td className="mono">{a.name}</td>
                    <td className="mono">{a.TTL}s</td>
                    <td className="mono" style={{ wordBreak: 'break-all' }}>{a.data}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      <Panel title="关于数据去向">
        <p className="faint" style={{ margin: 0, lineHeight: 1.8 }}>
          本工具使用公共 DNS over HTTPS 接口（默认阿里 DNS，失败时依次切换 Cloudflare 与 Google）。点击查询时，你填写的域名与记录类型会发送给对应服务商。请勿查询敏感或内部域名。
        </p>
      </Panel>
    </ToolLayout>
  )
}
