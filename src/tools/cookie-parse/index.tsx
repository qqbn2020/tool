import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, ResultBox, Segmented, Select, TextBox } from '../../shared/components/Controls'

interface Cookie {
  name: string
  value: string
  attrs: Array<[string, string]>
}

function decode(target: string) {
  try {
    return decodeURIComponent(target)
  } catch {
    return target
  }
}

function parseCookie(header: string): Cookie[] {
  const text = header.trim()
  if (!text) return []
  const parts = text.split(';').map(item => item.trim()).filter(Boolean)
  const cookies: Cookie[] = []
  let current: Cookie | null = null
  for (const part of parts) {
    const eq = part.indexOf('=')
    const name = eq === -1 ? part : part.slice(0, eq).trim()
    const value = eq === -1 ? '' : part.slice(eq + 1).trim()
    const isAttribute = ['path', 'domain', 'expires', 'max-age', 'samesite', 'secure', 'httponly', 'partitioned', 'priority'].includes(name.toLowerCase())
    if (!isAttribute) {
      current = { name, value, attrs: [] }
      cookies.push(current)
    } else if (current) {
      current.attrs.push([name, value])
    }
  }
  return cookies
}

export default function CookieParseTool() {
  const [mode, setMode] = useState<'parse' | 'build'>('parse')
  const [header, setHeader] = useState('session_id=8f3c1a9e; Path=/; Domain=.example.com; Expires=Wed, 21 Oct 2026 07:28:00 GMT; Secure; HttpOnly; SameSite=Lax')
  const [name, setName] = useState('session_id')
  const [value, setValue] = useState('8f3c1a9e')
  const [path, setPath] = useState('/')
  const [domain, setDomain] = useState('')
  const [maxAge, setMaxAge] = useState('604800')
  const [sameSite, setSameSite] = useState('Lax')
  const [secure, setSecure] = useState('yes')
  const [httpOnly, setHttpOnly] = useState('yes')

  const parsed = useMemo(() => parseCookie(header), [header])

  const built = useMemo(() => {
    const segments = [`${name.trim() || 'name'}=${value.trim()}`]
    if (path.trim()) segments.push(`Path=${path.trim()}`)
    if (domain.trim()) segments.push(`Domain=${domain.trim()}`)
    const age = Number(maxAge)
    if (Number.isFinite(age) && maxAge.trim() !== '') {
      segments.push(`Max-Age=${Math.trunc(age)}`)
      const expires = new Date(Date.now() + age * 1000)
      segments.push(`Expires=${expires.toUTCString()}`)
    }
    if (sameSite !== 'none') segments.push(`SameSite=${sameSite}`)
    else segments.push('SameSite=None')
    if (secure === 'yes') segments.push('Secure')
    if (httpOnly === 'yes') segments.push('HttpOnly')
    return segments.join('; ')
  }, [name, value, path, domain, maxAge, sameSite, secure, httpOnly])

  const findings = useMemo(() => {
    const list: string[] = []
    const lowered = header.toLowerCase()
    if (parsed.length === 0) return ['没有解析到 Cookie 内容']
    if (!lowered.includes('secure')) list.push('缺少 Secure：明文 HTTP 下也会发送，容易被中间人截获。')
    if (!lowered.includes('httponly')) list.push('缺少 HttpOnly：JavaScript 可通过 document.cookie 读取，XSS 一旦成功就能直接窃取。')
    if (/samesite=none/i.test(header) && !lowered.includes('secure')) list.push('SameSite=None 必须同时带 Secure，否则现代浏览器会直接拒收。')
    if (!lowered.includes('samesite')) list.push('缺少 SameSite：老浏览器默认宽松放行，跨站请求会带上此 Cookie，建议显式声明。')
    if (!/max-age|expires/i.test(header)) list.push('没有 Max-Age 或 Expires：属于会话 Cookie，关掉浏览器即失效。')
    for (const cookie of parsed) {
      if (cookie.name.startsWith('__Host-') && (!/path=\//i.test(header) || domain)) list.push('__Host- 前缀要求 Path=/ 且不能设置 Domain。')
      if (cookie.name.startsWith('__Secure-') && !lowered.includes('secure')) list.push('__Secure- 前缀要求必须带 Secure 属性。')
      if (cookie.name.startsWith('__Host-') && !lowered.includes('secure')) list.push('__Host- 前缀要求必须带 Secure 属性。')
    }
    if (!domain && path === '/') list.push('提示：未设置 Domain 时是「host-only」Cookie，子域名不会共享，这通常更安全。')
    return list
  }, [header, parsed, domain, path])

  const report = useMemo(() => {
    if (parsed.length === 0) return '未解析到 Cookie'
    return parsed
      .map(cookie => {
        const attrs = cookie.attrs.length ? cookie.attrs.map(([key, val]) => `  ${key}${val ? '=' + val : ''}`).join('\n') : '  （无属性）'
        return `${cookie.name} = ${decode(cookie.value)}\n  原始值：${cookie.value}\n${attrs}`
      })
      .join('\n\n')
  }, [parsed])

  return (
    <ToolLayout
      title="Cookie 解析与生成"
      description="逐条拆开 Cookie 头，看清 Path、Domain、过期与 SameSite，并按安全基线生成 Set-Cookie"
    >
      <Panel title="模式">
        <Segmented
          value={mode}
          onChange={setMode}
          options={[
            { value: 'parse', label: '解析 Cookie' },
            { value: 'build', label: '生成 Set-Cookie' },
          ]}
        />
      </Panel>

      {mode === 'parse' ? (
        <>
          <Panel title="粘贴 Cookie / Set-Cookie">
            <Field label="内容" hint="可以是请求里的 Cookie 头，也可以是响应里的 Set-Cookie">
              <TextBox value={header} onChange={setHeader} rows={5} />
            </Field>
          </Panel>

          <Panel title="解析结果" action={<span className="chip">{parsed.length} 条</span>}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>名称</th>
                  <th>值</th>
                  <th>属性</th>
                </tr>
              </thead>
              <tbody>
                {parsed.map(cookie => (
                  <tr key={cookie.name}>
                    <td className="mono">{cookie.name}</td>
                    <td className="mono" style={{ wordBreak: 'break-all' }}>
                      {decode(cookie.value)}
                    </td>
                    <td className="faint" style={{ fontSize: 12 }}>
                      {cookie.attrs.length ? cookie.attrs.map(([key, val]) => `${key}${val ? '=' + val : ''}`).join(' · ') : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>

          <Panel title="安全体检">
            <ul style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
              {findings.map(item => (
                <li key={item} style={{ color: item.startsWith('提示') ? 'var(--text-muted)' : 'var(--warning)' }}>
                  {item}
                </li>
              ))}
            </ul>
          </Panel>

          <Panel title="逐条明细">
            <ResultBox value={report} rows={10} />
          </Panel>
        </>
      ) : (
        <>
          <Panel title="参数">
            <div className="grid2">
              <Field label="名称">
                <Input value={name} onChange={setName} placeholder="session_id" />
              </Field>
              <Field label="值">
                <Input value={value} onChange={setValue} placeholder="8f3c1a9e" />
              </Field>
              <Field label="Path">
                <Input value={path} onChange={setPath} placeholder="/" />
              </Field>
              <Field label="Domain" hint="留空表示仅当前主机">
                <Input value={domain} onChange={setDomain} placeholder=".example.com" />
              </Field>
              <Field label="Max-Age（秒）" hint="0 表示立即删除">
                <Input value={maxAge} onChange={setMaxAge} type="number" step={3600} />
              </Field>
              <Field label="SameSite">
                <Select
                  value={sameSite}
                  onChange={setSameSite}
                  options={[
                    { value: 'Lax', label: 'Lax（默认，推荐）' },
                    { value: 'Strict', label: 'Strict（最严格）' },
                    { value: 'None', label: 'None（跨站必需 + Secure）' },
                  ]}
                />
              </Field>
              <Field label="Secure">
                <Segmented
                  value={secure}
                  onChange={setSecure}
                  options={[
                    { value: 'yes', label: '开启' },
                    { value: 'no', label: '关闭' },
                  ]}
                />
              </Field>
              <Field label="HttpOnly">
                <Segmented
                  value={httpOnly}
                  onChange={setHttpOnly}
                  options={[
                    { value: 'yes', label: '开启' },
                    { value: 'no', label: '关闭' },
                  ]}
                />
              </Field>
            </div>
          </Panel>

          <Panel title="Set-Cookie 结果">
            <ResultBox value={built} rows={5} />
          </Panel>
        </>
      )}

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>Cookie 头只带 `name=value`；Set-Cookie 头才带属性，而且多个 Set-Cookie 必须分成多行，不能合并。</li>
          <li>`Max-Age` 优先级高于 `Expires`，前者是相对秒数，不受客户端时钟影响。</li>
          <li>`__Host-` 前缀要求 Secure + Path=/ + 无 Domain，是防止子域覆盖的最强写法。</li>
          <li>会话 Cookie 体积上限约 4KB，超过会被浏览器截断，别把整个 JWT 塞进去。</li>
          <li>登出时清除要同时匹配 name、Path 与 Domain，否则删不掉。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
