import { useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, ResultBox, TextBox } from '../../shared/components/Controls'
import { loadIpDatabase, searchIpv4, type IpLocation } from './xdb'

interface Row {
  ip: string
  location?: IpLocation
  error?: string
}

type DbStatus = 'idle' | 'loading' | 'ready' | 'error'

const SAMPLES = [
  '8.8.8.8',
  '114.114.114.114',
  '223.5.5.5',
  '113.118.112.93',
]

const EXAMPLES = [
  { label: '常用 DNS', ips: '8.8.8.8\n1.1.1.1\n114.114.114.114\n223.5.5.5' },
  { label: '国内 IP', ips: '113.118.112.93\n120.229.45.92\n58.246.226.254' },
  { label: '保留地址', ips: '192.168.1.1\n10.0.0.1\n127.0.0.1' },
]

export default function IpLocationTool() {
  const [input, setInput] = useState(SAMPLES.join('\n'))
  const [status, setStatus] = useState<DbStatus>('idle')
  const [error, setError] = useState('')
  const [rows, setRows] = useState<Row[]>([])
  const [busy, setBusy] = useState(false)

  const run = async () => {
    const ips = input.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
    if (ips.length === 0) {
      setError('请输入至少一个 IPv4 地址，每行一个')
      return
    }
    if (ips.length > 200) {
      setError('一次最多查询 200 个地址')
      return
    }
    setBusy(true)
    setError('')
    setRows([])
    setStatus('loading')
    try {
      const view = await loadIpDatabase()
      setStatus('ready')
      setRows(ips.map((ip) => {
        if (ip.includes(':')) {
          return { ip, error: '当前离线库仅支持 IPv4，IPv6 未打包' }
        }
        try {
          return { ip, location: searchIpv4(view, ip) }
        } catch (err) {
          return { ip, error: err instanceof Error ? err.message : '查询失败' }
        }
      }))
    } catch (err) {
      setStatus('error')
      setError(err instanceof Error ? err.message : '离线数据库加载失败')
    } finally {
      setBusy(false)
    }
  }

  const copyText = rows
    .map((row) => row.error
      ? `${row.ip}\t查询失败：${row.error}`
      : `${row.ip}\t${row.location?.country ?? ''}\t${row.location?.province ?? ''}\t${row.location?.city ?? ''}\t${row.location?.isp ?? ''}\t${row.location?.countryCode ?? ''}`)
    .join('\n')

  return (
    <ToolLayout title="IP 归属地查询" description="离线查询 IPv4 的国家、省份、城市与运营商；批量粘贴日志里的 IP 也支持，全程不把地址发给任何第三方">
      <Panel
        title="输入 IP 地址"
        action={
          <span className="faint" style={{ fontSize: 12 }}>
            {status === 'idle' && '数据库未加载'}
            {status === 'loading' && '正在加载离线数据库…'}
            {status === 'ready' && '离线数据库已就绪（约 10.6 MB）'}
            {status === 'error' && '数据库加载失败'}
          </span>
        }
      >
        <TextBox
          value={input}
          onChange={setInput}
          rows={6}
          placeholder="每行一个 IPv4 地址，例如 8.8.8.8"
        />
        <div className="row" style={{ gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
          <Button onClick={() => void run()} disabled={busy}>
            {busy ? '查询中…' : '查询归属地'}
          </Button>
          {EXAMPLES.map((example) => (
            <Button key={example.label} variant="ghost" onClick={() => setInput(example.ips)}>
              {example.label}
            </Button>
          ))}
          <Button variant="ghost" onClick={() => setInput('')}>清空</Button>
        </div>
        {error && <p className="faint" style={{ color: 'var(--danger)', marginTop: 10 }}>{error}</p>}
      </Panel>

      {rows.length > 0 && (
        <>
          <Panel title="查询结果" action={<span className="chip">{rows.length} 条</span>}>
            <div style={{ overflowX: 'auto' }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>IP</th>
                    <th>国家 / 地区</th>
                    <th>省份</th>
                    <th>城市</th>
                    <th>运营商 / 组织</th>
                    <th>代码</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.ip}>
                      <td className="mono">{row.ip}</td>
                      {row.error ? (
                        <td colSpan={5} style={{ color: 'var(--danger)' }}>{row.error}</td>
                      ) : (
                        <>
                          <td>{row.location?.country || '—'}</td>
                          <td>{row.location?.province || '—'}</td>
                          <td>{row.location?.city || '—'}</td>
                          <td>{row.location?.isp || '—'}</td>
                          <td className="mono">{row.location?.countryCode || '—'}</td>
                        </>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="faint" style={{ marginTop: 10, lineHeight: 1.7 }}>
              「Reserved」表示私有、回环或保留地址段，不代表真实地理位置。IP 归属地是网络注册信息的近似映射，不能定位到个人，也不能用于身份判定。
            </p>
          </Panel>

          <Panel title="可复制结果（TSV）">
            <ResultBox value={copyText} rows={Math.min(rows.length + 1, 10)} />
          </Panel>
        </>
      )}

      <Panel title="关于数据">
        <p className="faint" style={{ margin: 0, lineHeight: 1.8 }}>
          首次查询会从本站加载约 10.6 MB 的静态离线库（ip2region xdb，Apache-2.0），加载后所有查询都在浏览器内存中完成，不会把 IP 发给任何查询服务。数据来自开源项目{' '}
          <a href="https://github.com/lionsoul2014/ip2region" target="_blank" rel="noreferrer">ip2region</a>
          {' '}并保留其{' '}
          <a href={`${import.meta.env.BASE_URL}ip2region-LICENSE.txt`} target="_blank" rel="noreferrer">许可声明</a>
          ；上游不保证数据实时更新，国内多数记录精确到城市，境外部分记录只到国家。当前仅打包 IPv4 库，IPv6 地址会提示不受支持。
        </p>
      </Panel>
    </ToolLayout>
  )
}
