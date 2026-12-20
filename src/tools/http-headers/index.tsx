import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

interface HeaderRow {
  name: string
  side: '请求' | '响应' | '双向'
  example: string
  note: string
}

const GROUPS: { group: string; rows: HeaderRow[] }[] = [
  {
    group: '内容协商与表示',
    rows: [
      { name: 'Accept', side: '请求', example: 'application/json, text/plain;q=0.9', note: '客户端能接受的类型，q 表示优先级' },
      { name: 'Accept-Encoding', side: '请求', example: 'gzip, br', note: '支持的压缩算法，服务端据此决定是否压缩' },
      { name: 'Accept-Language', side: '请求', example: 'zh-CN,zh;q=0.9,en;q=0.8', note: '语言偏好，多语言站点据此返回内容' },
      { name: 'Content-Type', side: '双向', example: 'application/json; charset=utf-8', note: '报文体的媒体类型，传文件用 multipart/form-data' },
      { name: 'Content-Length', side: '双向', example: '1024', note: '报文体字节数；分块传输时不出现' },
      { name: 'Content-Encoding', side: '双向', example: 'gzip', note: '报文体压缩方式，与 Accept-Encoding 对应' },
      { name: 'Transfer-Encoding', side: '响应', example: 'chunked', note: '分块传输，长度未知时使用' },
    ],
  },
  {
    group: '缓存',
    rows: [
      { name: 'Cache-Control', side: '双向', example: 'public, max-age=3600, s-maxage=86400', note: '缓存策略核心头；no-store 完全不缓存，no-cache 要回源校验' },
      { name: 'ETag', side: '响应', example: 'W/"5f8-1a2b3c"', note: '资源指纹，配合 If-None-Match 做协商缓存' },
      { name: 'If-None-Match', side: '请求', example: '"5f8-1a2b3c"', note: '带上上次的 ETag，命中则返回 304' },
      { name: 'Last-Modified', side: '响应', example: 'Sun, 20 Dec 2026 08:00:00 GMT', note: '最后修改时间，配合 If-Modified-Since' },
      { name: 'Expires', side: '响应', example: 'Sun, 20 Dec 2026 09:00:00 GMT', note: 'HTTP/1.0 的绝对过期时间，已被 Cache-Control 取代' },
      { name: 'Age', side: '响应', example: '120', note: '该响应在代理缓存中已存放的秒数' },
      { name: 'Vary', side: '响应', example: 'Accept-Encoding, Accept-Language', note: '告诉缓存按哪些请求头区分版本，漏写易串内容' },
    ],
  },
  {
    group: '连接与状态',
    rows: [
      { name: 'Host', side: '请求', example: 'example.com:443', note: 'HTTP/1.1 必填，虚拟主机据此分流' },
      { name: 'Connection', side: '双向', example: 'keep-alive', note: 'HTTP/1.1 默认长连接；close 表示用完关闭' },
      { name: 'Cookie', side: '请求', example: 'sid=abc; theme=dark', note: '客户端回传的 Cookie，注意大小与安全属性' },
      { name: 'Set-Cookie', side: '响应', example: 'sid=abc; Path=/; HttpOnly; Secure; SameSite=Lax', note: '下发 Cookie；SameSite=Lax 可挡大部分 CSRF' },
      { name: 'Location', side: '响应', example: '/login', note: '配合 3xx 做跳转' },
      { name: 'Retry-After', side: '响应', example: '120', note: '配合 429 / 503 告诉客户端多久后重试' },
      { name: 'Server', side: '响应', example: 'nginx', note: '服务器标识，生产环境建议精简以免暴露版本' },
    ],
  },
  {
    group: '跨域与安全',
    rows: [
      { name: 'Origin', side: '请求', example: 'https://app.example.com', note: '跨域请求的来源，CORS 判断依据' },
      { name: 'Access-Control-Allow-Origin', side: '响应', example: 'https://app.example.com', note: '允许的来源，配 credentials 时不能用 *' },
      { name: 'Access-Control-Allow-Methods', side: '响应', example: 'GET, POST, PUT, DELETE', note: '预检请求返回允许的方法' },
      { name: 'Access-Control-Allow-Headers', side: '响应', example: 'Content-Type, Authorization', note: '预检返回允许的自定义头' },
      { name: 'Access-Control-Max-Age', side: '响应', example: '86400', note: '预检结果缓存秒数，减少 OPTIONS 次数' },
      { name: 'Strict-Transport-Security', side: '响应', example: 'max-age=31536000; includeSubDomains', note: 'HSTS，强制浏览器后续走 HTTPS' },
      { name: 'Content-Security-Policy', side: '响应', example: "default-src 'self'; img-src 'self' data:", note: '限制资源加载来源，是防 XSS 的最后一道闸' },
      { name: 'X-Content-Type-Options', side: '响应', example: 'nosniff', note: '禁止浏览器猜测类型，避免把文本当脚本执行' },
      { name: 'X-Frame-Options', side: '响应', example: 'DENY', note: '禁止被 iframe 嵌套，防点击劫持（CSP frame-ancestors 更优）' },
      { name: 'Referrer-Policy', side: '响应', example: 'strict-origin-when-cross-origin', note: '控制 Referer 携带多少信息' },
      { name: 'Authorization', side: '请求', example: 'Bearer eyJhbGciOi...', note: '携带凭证，必须走 HTTPS' },
      { name: 'WWW-Authenticate', side: '响应', example: 'Bearer realm="api"', note: '配合 401 告知认证方式' },
    ],
  },
  {
    group: '调试与追踪',
    rows: [
      { name: 'User-Agent', side: '请求', example: 'Mozilla/5.0 (Windows NT 10.0) ...', note: '客户端标识，可伪造，不要用于安全判断' },
      { name: 'Referer', side: '请求', example: 'https://example.com/list', note: '来源页面，常被用于防盗链，也可能泄露隐私' },
      { name: 'X-Forwarded-For', side: '请求', example: '203.0.113.7, 10.0.0.2', note: '代理链上的客户端 IP，取第一个，需防伪造' },
      { name: 'X-Request-Id', side: '双向', example: '7f3c1a9e', note: '链路追踪 ID，前后端日志用它串起来' },
      { name: 'Range / Content-Range', side: '双向', example: 'bytes=0-1023', note: '分段下载与断点续传' },
      { name: 'Accept-Ranges', side: '响应', example: 'bytes', note: '声明支持分段请求，视频拖动进度条依赖它' },
    ],
  },
]

export default function HttpHeadersTool() {
  const [query, setQuery] = useState('')
  const [side, setSide] = useState<'all' | '请求' | '响应'>('all')
  const toast = useToast()

  const groups = useMemo(() => {
    const keyword = query.trim().toLowerCase()
    return GROUPS.map((group) => ({
      group: group.group,
      rows: group.rows.filter((row) => {
        if (side !== 'all' && row.side !== side && row.side !== '双向') return false
        if (!keyword) return true
        return row.name.toLowerCase().includes(keyword) || row.example.toLowerCase().includes(keyword) || row.note.includes(keyword)
      }),
    })).filter((group) => group.rows.length > 0)
  }, [query, side])

  const total = groups.reduce((acc, group) => acc + group.rows.length, 0)

  return (
    <ToolLayout title="HTTP 头速查" description="内容协商、缓存、跨域安全、调试追踪五组常用头，含示例值与易踩的坑">
      <Panel
        title="筛选"
        action={
          <div className="row" style={{ gap: 8 }}>
            {(['all', '请求', '响应'] as const).map((item) => (
              <Button key={item} variant={side === item ? 'primary' : 'ghost'} onClick={() => setSide(item)}>
                {item === 'all' ? '全部' : item}
              </Button>
            ))}
            <Button variant="ghost" onClick={() => setQuery('')}>
              清空
            </Button>
          </div>
        }
      >
        <Field label="输入头名、示例或说明关键词" hint="例如 cache、cors、etag">
          <Input value={query} onChange={setQuery} placeholder="cache / cors / etag" ariaLabel="搜索头" />
        </Field>
        <p className="faint" style={{ marginTop: 10 }}>
          命中 {total} 条，点头名复制。
        </p>
      </Panel>

      {groups.map((group) => (
        <Panel key={group.group} title={group.group}>
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: 260 }}>字段</th>
                <th style={{ width: 70 }}>方向</th>
                <th style={{ width: 300 }}>示例</th>
                <th>说明</th>
              </tr>
            </thead>
            <tbody>
              {group.rows.map((row) => (
                <tr
                  key={row.name}
                  style={{ cursor: 'pointer' }}
                  onClick={() => copyText(row.name).then((ok) => toast(ok ? `已复制 ${row.name}` : '复制失败', ok ? 'success' : 'error'))}
                  title="点击复制头名"
                >
                  <td className="mono">{row.name}</td>
                  <td>
                    <span className="chip">{row.side}</span>
                  </td>
                  <td className="mono faint" style={{ fontSize: 12.5 }}>{row.example}</td>
                  <td className="faint">{row.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      ))}
    </ToolLayout>
  )
}
