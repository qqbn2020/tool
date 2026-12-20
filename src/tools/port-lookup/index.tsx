import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Input } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

interface PortRow {
  port: number
  proto: string
  service: string
  note: string
  risk?: 'open' | 'warn'
}

const ROWS: PortRow[] = [
  { port: 20, proto: 'TCP', service: 'FTP-DATA', note: 'FTP 数据传输，明文' },
  { port: 21, proto: 'TCP', service: 'FTP', note: 'FTP 控制通道，明文密码', risk: 'warn' },
  { port: 22, proto: 'TCP', service: 'SSH / SFTP', note: '远程登录，建议改端口 + 禁密码登录', risk: 'warn' },
  { port: 23, proto: 'TCP', service: 'Telnet', note: '明文远程登录，务必关闭', risk: 'warn' },
  { port: 25, proto: 'TCP', service: 'SMTP', note: '发信；云主机默认封 25，用 465/587' },
  { port: 53, proto: 'TCP/UDP', service: 'DNS', note: '域名解析' },
  { port: 67, proto: 'UDP', service: 'DHCP', note: '地址分配' },
  { port: 80, proto: 'TCP', service: 'HTTP', note: '明文 Web，建议 301 到 443' },
  { port: 110, proto: 'TCP', service: 'POP3', note: '收信（明文），加密版 995' },
  { port: 123, proto: 'UDP', service: 'NTP', note: '时间同步，偏差会影响 TOTP 与证书' },
  { port: 143, proto: 'TCP', service: 'IMAP', note: '收信（明文），加密版 993' },
  { port: 443, proto: 'TCP', service: 'HTTPS', note: 'TLS Web / HTTP/2 / HTTP/3(QUIC 走 UDP)' },
  { port: 445, proto: 'TCP', service: 'SMB', note: 'Windows 文件共享，公网暴露高危', risk: 'warn' },
  { port: 465, proto: 'TCP', service: 'SMTPS', note: 'SMTP over TLS（隐式）' },
  { port: 587, proto: 'TCP', service: 'SMTP 提交', note: 'STARTTLS，客户端发信首选' },
  { port: 993, proto: 'TCP', service: 'IMAPS', note: 'IMAP over TLS' },
  { port: 995, proto: 'TCP', service: 'POP3S', note: 'POP3 over TLS' },
  { port: 1080, proto: 'TCP', service: 'SOCKS', note: '代理' },
  { port: 1433, proto: 'TCP', service: 'SQL Server', note: '数据库，勿暴露公网', risk: 'warn' },
  { port: 1521, proto: 'TCP', service: 'Oracle', note: '数据库监听', risk: 'warn' },
  { port: 2181, proto: 'TCP', service: 'ZooKeeper', note: '集群协调，未授权可读全量配置', risk: 'warn' },
  { port: 2375, proto: 'TCP', service: 'Docker API', note: '未加密 API，等于交出 root', risk: 'warn' },
  { port: 2376, proto: 'TCP', service: 'Docker API (TLS)', note: '带证书的 Docker 远程 API' },
  { port: 3000, proto: 'TCP', service: 'Node / 前端 dev', note: 'Vite、Next 常用默认端口' },
  { port: 3306, proto: 'TCP', service: 'MySQL / MariaDB', note: '只监听内网或走 SSH 隧道', risk: 'warn' },
  { port: 3389, proto: 'TCP', service: 'RDP', note: 'Windows 远程桌面，爆破重灾区', risk: 'warn' },
  { port: 4444, proto: 'TCP', service: 'Metasploit', note: '渗透测试常用反弹端口', risk: 'warn' },
  { port: 5000, proto: 'TCP', service: 'Flask / .NET dev', note: '开发服务常用' },
  { port: 5432, proto: 'TCP', service: 'PostgreSQL', note: '数据库', risk: 'warn' },
  { port: 5672, proto: 'TCP', service: 'RabbitMQ AMQP', note: '消息队列' },
  { port: 6379, proto: 'TCP', service: 'Redis', note: '无密码 + 公网 = 常见被挖矿入口', risk: 'warn' },
  { port: 6443, proto: 'TCP', service: 'Kubernetes API', note: '集群入口' },
  { port: 8080, proto: 'TCP', service: 'HTTP 备用', note: 'Tomcat、代理、面板常用' },
  { port: 8081, proto: 'TCP', service: 'HTTP 备用', note: 'Nexus、备用实例' },
  { port: 8443, proto: 'TCP', service: 'HTTPS 备用', note: 'Tomcat HTTPS、部分面板' },
  { port: 8888, proto: 'TCP', service: 'Jupyter / 面板', note: '宝塔等面板常用，注意鉴权', risk: 'warn' },
  { port: 9000, proto: 'TCP', service: 'PHP-FPM / Portainer', note: 'PHP-FPM 暴露可直接执行代码', risk: 'warn' },
  { port: 9090, proto: 'TCP', service: 'Prometheus', note: '监控，默认无鉴权', risk: 'warn' },
  { port: 9092, proto: 'TCP', service: 'Kafka', note: '消息队列' },
  { port: 9200, proto: 'TCP', service: 'Elasticsearch', note: '未授权可读写全库', risk: 'warn' },
  { port: 9418, proto: 'TCP', service: 'Git 协议', note: '只读、无认证' },
  { port: 11211, proto: 'TCP/UDP', service: 'Memcached', note: 'UDP 放大攻击常见来源', risk: 'warn' },
  { port: 27017, proto: 'TCP', service: 'MongoDB', note: '默认无鉴权（旧版）', risk: 'warn' },
  { port: 50000, proto: 'TCP', service: 'SAP / DB2', note: '企业系统常用' },
]

export default function PortLookupTool() {
  const [query, setQuery] = useState('')
  const toast = useToast()

  const filtered = useMemo(() => {
    const keyword = query.trim().toLowerCase()
    if (!keyword) return ROWS
    return ROWS.filter(
      (row) =>
        String(row.port).includes(keyword) ||
        row.service.toLowerCase().includes(keyword) ||
        row.note.toLowerCase().includes(keyword) ||
        row.proto.toLowerCase().includes(keyword),
    )
  }, [query])

  const risky = filtered.filter((row) => row.risk).length

  return (
    <ToolLayout title="常用端口速查" description="排查“端口被占”“要不要开防火墙”时先对着表确认一眼">
      <Panel title="检索">
        <div className="row" style={{ gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          <Input value={query} onChange={setQuery} placeholder="3306 / redis / 数据库" ariaLabel="检索端口" />
          <span className="faint mono">{filtered.length} 条，其中 {risky} 条有暴露风险</span>
        </div>
      </Panel>

      <Panel title="端口表">
        <table className="data-table">
          <thead>
            <tr>
              <th style={{ width: 90 }}>端口</th>
              <th style={{ width: 90 }}>协议</th>
              <th style={{ width: 200 }}>服务</th>
              <th>说明</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((row) => (
              <tr key={`${row.port}-${row.service}`}>
                <td>
                  <button
                    onClick={() => copyText(String(row.port)).then((ok) => toast(ok ? `已复制 ${row.port}` : '复制失败', ok ? 'success' : 'error'))}
                    style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', color: 'var(--accent)' }}
                    className="mono"
                  >
                    {row.port}
                  </button>
                </td>
                <td className="mono faint">{row.proto}</td>
                <td>
                  {row.service}
                  {row.risk && <span className="chip" style={{ marginLeft: 6, color: 'var(--warning)', borderColor: 'var(--warning)' }}>风险</span>}
                </td>
                <td className="faint" style={{ fontSize: 13 }}>{row.note}</td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={4} className="faint">没有匹配的端口</td>
              </tr>
            )}
          </tbody>
        </table>
      </Panel>

      <Panel title="Linux 上查端口占用">
        <pre className="mono" style={{ margin: 0, fontSize: 13, lineHeight: 1.9 }}>{`ss -lntp | grep 3306          # 谁在监听
lsof -i :3306                 # 同上，信息更全
netstat -tunlp | grep 8080    # 老系统没有 ss 时
firewall-cmd --list-ports     # CentOS 放行列表
ufw status                    # Ubuntu 放行列表`}</pre>
        <p className="faint" style={{ marginTop: 10 }}>
          从 1024 以下的端口需要 root 才能监听；容器里映射端口别直接写 <code className="mono">0.0.0.0:6379</code>，默认只绑 <code className="mono">127.0.0.1</code> 更安全。
        </p>
      </Panel>
    </ToolLayout>
  )
}
