import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const utf8ToBase64 = (text: string) => {
  const bytes = new TextEncoder().encode(text)
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary)
}

const base64ToUtf8 = (text: string) => {
  const binary = atob(text)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return new TextDecoder().decode(bytes)
}

export default function AuthHeaderTool() {
  const [mode, setMode] = useState<'build' | 'parse'>('build')
  const [kind, setKind] = useState<'basic' | 'bearer' | 'apikey'>('basic')
  const [user, setUser] = useState('admin')
  const [password, setPassword] = useState('123456')
  const [tokenValue, setTokenValue] = useState('eyJhbGciOiJIUzI1NiJ9.payload.signature')
  const [apiKey, setApiKey] = useState('sk_live_abc123')
  const [headerName, setHeaderName] = useState('X-API-Key')
  const [raw, setRaw] = useState('Authorization: Basic YWRtaW46MTIzNDU2')
  const toast = useToast()

  const built = useMemo(() => {
    if (kind === 'basic') {
      const encoded = utf8ToBase64(`${user}:${password}`)
      return { header: `Authorization: Basic ${encoded}`, encoded, extra: `curl -u '${user}:${password}' https://api.example.com` }
    }
    if (kind === 'bearer') {
      return { header: `Authorization: Bearer ${tokenValue}`, encoded: '', extra: `curl -H "Authorization: Bearer ${tokenValue}" https://api.example.com` }
    }
    return { header: `${headerName}: ${apiKey}`, encoded: '', extra: `curl -H "${headerName}: ${apiKey}" https://api.example.com` }
  }, [kind, user, password, tokenValue, apiKey, headerName])

  const parsed = useMemo(() => {
    const text = raw.trim()
    if (!text) return { error: '请输入一行请求头' }
    const match = /^([\w-]+):\s*(.+)$/.exec(text)
    if (!match) return { error: '格式应为 Name: Value' }
    const name = match[1]
    const value = match[2].trim()
    if (/^basic\s+/i.test(value)) {
      const encoded = value.replace(/^basic\s+/i, '')
      try {
        const decoded = base64ToUtf8(encoded)
        const index = decoded.indexOf(':')
        return {
          name,
          scheme: 'Basic',
          encoded,
          username: index === -1 ? decoded : decoded.slice(0, index),
          password: index === -1 ? '' : decoded.slice(index + 1),
          warning: encoded.startsWith('b64:') ? '部分系统会在 base64 前加 b64: 前缀' : '',
        }
      } catch {
        return { error: 'Basic 后面不是合法 Base64' }
      }
    }
    if (/^bearer\s+/i.test(value)) {
      const token = value.replace(/^bearer\s+/i, '')
      const parts = token.split('.')
      let payload = ''
      if (parts.length === 3) {
        try {
          const normalized = parts[1].replace(/-/g, '+').replace(/_/g, '/')
          payload = base64ToUtf8(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '='))
        } catch {
          payload = '（payload 解码失败）'
        }
      }
      return { name, scheme: 'Bearer', encoded: '', token, payload }
    }
    return { name, scheme: '自定义', encoded: '', token: value }
  }, [raw])

  const report = useMemo(() => {
    const lines: string[] = []
    if (mode === 'build') {
      lines.push(built.header)
      lines.push('')
      lines.push('说明：')
      if (kind === 'basic') {
        lines.push(`用户名:密码 = ${user}:${password}`)
        lines.push(`Base64 = ${built.encoded}`)
        lines.push('Basic 认证把账号密码只做 Base64，等于明文，必须走 HTTPS。')
      } else if (kind === 'bearer') {
        lines.push(`Token 长度 ${tokenValue.length} 字符`)
        lines.push('Bearer 常用于 OAuth2 / JWT，注意不要写进 URL 或日志。')
      } else {
        lines.push(`自定义头 ${headerName}，长度 ${apiKey.length} 字符`)
        lines.push('自定义头名会被某些网关过滤，跨域时需加入 Access-Control-Allow-Headers。')
      }
      lines.push('')
      lines.push('curl 示例：')
      lines.push(built.extra)
      return lines.join('\n')
    }
    if ('error' in parsed) return parsed.error
    lines.push(`头名：${parsed.name}`)
    lines.push(`认证方式：${parsed.scheme}`)
    if (parsed.scheme === 'Basic') {
      lines.push(`Base64：${parsed.encoded}`)
      lines.push(`用户名：${parsed.username ?? ''}`)
      lines.push(`密码：${parsed.password || '（无）'}`)
      if (parsed.warning) lines.push(`提示：${parsed.warning}`)
    } else if (parsed.scheme === 'Bearer') {
      lines.push(`Token：${parsed.token}`)
      if (parsed.payload) {
        lines.push('')
        lines.push('JWT payload：')
        lines.push(parsed.payload)
      }
    } else {
      lines.push(`值：${parsed.token}`)
    }
    return lines.join('\n')
  }, [mode, built, parsed, kind, user, password, tokenValue, apiKey, headerName])

  const reportText = report ?? ''

  return (
    <ToolLayout
      title="认证头构造与解析"
      description="构造 Basic / Bearer / 自定义 API Key 请求头，或把已有的 Authorization 拆开看用户名、Base64 与 JWT payload。"
    >
      <Panel title="模式">
        <Segmented
          value={mode}
          onChange={value => setMode(value as 'build' | 'parse')}
          options={[
            { value: 'build', label: '构造' },
            { value: 'parse', label: '解析' },
          ]}
        />
      </Panel>

      {mode === 'build' ? (
        <Panel title="凭据">
          <Field label="方式">
            <Segmented
              value={kind}
              onChange={value => setKind(value as 'basic' | 'bearer' | 'apikey')}
              options={[
                { value: 'basic', label: 'Basic' },
                { value: 'bearer', label: 'Bearer' },
                { value: 'apikey', label: 'API Key' },
              ]}
            />
          </Field>
          {kind === 'basic' && (
            <div className="grid2">
              <Field label="用户名">
                <Input value={user} onChange={setUser} ariaLabel="用户名" />
              </Field>
              <Field label="密码">
                <Input value={password} onChange={setPassword} ariaLabel="密码" />
              </Field>
            </div>
          )}
          {kind === 'bearer' && (
            <Field label="Token">
              <TextBox value={tokenValue} onChange={setTokenValue} rows={3} />
            </Field>
          )}
          {kind === 'apikey' && (
            <div className="grid2">
              <Field label="头名">
                <Input value={headerName} onChange={setHeaderName} ariaLabel="头名" />
              </Field>
              <Field label="Key">
                <Input value={apiKey} onChange={setApiKey} ariaLabel="API Key" />
              </Field>
            </div>
          )}
        </Panel>
      ) : (
        <Panel title="请求头">
          <Field label="粘贴一行，例如 Authorization: Basic YWRtaW46MTIzNDU2">
            <Input value={raw} onChange={setRaw} ariaLabel="请求头" />
          </Field>
        </Panel>
      )}

      <Panel
        title={mode === 'build' ? '结果' : '解析结果'}
        action={
          <Button
            onClick={() => {
              void copyText(reportText)
              toast('已复制', 'success')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={reportText} rows={14} />
      </Panel>

      {mode === 'build' && (
        <Panel title="请求头">
          <ResultBox
            value={built.header}
            rows={2}
          />
        </Panel>
      )}

      <Panel title="安全提示">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>Basic 不是加密，只是编码；必须配 HTTPS，否则中途可被直接还原。</li>
          <li>Bearer Token 一旦泄露等同于对方拿到账号，注意有效期与刷新机制。</li>
          <li>API Key 不要提交进 Git、不要打进前端包，网关日志里也应打码。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}

