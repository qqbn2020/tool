import { useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~'

const randomVerifier = (length: number): string => {
  const bytes = new Uint8Array(length)
  crypto.getRandomValues(bytes)
  let out = ''
  for (const byte of bytes) out += ALPHABET[byte % ALPHABET.length]
  return out
}

const b64url = (bytes: Uint8Array): string => {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

const challengeOf = async (verifier: string): Promise<string> => {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))
  return b64url(new Uint8Array(digest))
}

export default function OauthPkceTool() {
  const [mode, setMode] = useState<'new' | 'fromVerifier'>('new')
  const [length, setLength] = useState('64')
  const [verifier, setVerifier] = useState('')
  const [result, setResult] = useState<{ verifier: string; challenge: string; error: string }>({ verifier: '', challenge: '', error: '' })
  const toast = useToast()

  const generate = async () => {
    const size = Math.max(43, Math.min(128, Number(length) || 64))
    const created = randomVerifier(size)
    setVerifier(created)
    setResult({ verifier: created, challenge: await challengeOf(created), error: '' })
  }

  const compute = async () => {
    const value = verifier.trim()
    if (value.length < 43 || value.length > 128) {
      setResult({ verifier: value, challenge: '', error: 'verifier 长度必须是 43–128 个字符（RFC 7636）' })
      return
    }
    if (!/^[A-Za-z0-9\-._~]+$/.test(value)) {
      setResult({ verifier: value, challenge: '', error: 'verifier 只能包含 A-Z a-z 0-9 - . _ ~' })
      return
    }
    setResult({ verifier: value, challenge: await challengeOf(value), error: '' })
  }

  return (
    <ToolLayout title="OAuth PKCE 生成器" description="移动端与 SPA 授权码流程必须带 PKCE：verifier 留本地，challenge 发给授权服务器">
      <Panel
        title="模式"
        action={
          <Segmented
            value={mode}
            onChange={(value) => setMode(value as 'new' | 'fromVerifier')}
            options={[
              { value: 'new', label: '生成新的一对' },
              { value: 'fromVerifier', label: '由 verifier 反算' },
            ]}
          />
        }
      >
        {mode === 'new' ? (
          <div className="row" style={{ gap: 12, alignItems: 'flex-end', flexWrap: 'wrap' }}>
            <Field label="verifier 长度" inline hint="43–128，默认 64">
              <Input value={length} onChange={setLength} type="number" min={43} max={128} ariaLabel="verifier 长度" />
            </Field>
            <Button onClick={() => void generate()}>生成</Button>
          </div>
        ) : (
          <div className="stack" style={{ gap: 10 }}>
            <Field label="code_verifier" hint="43–128 个 URL 安全字符">
              <Input value={verifier} onChange={setVerifier} placeholder="dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk" ariaLabel="verifier" />
            </Field>
            <div>
              <Button onClick={() => void compute()}>计算 S256 challenge</Button>
            </div>
          </div>
        )}
      </Panel>

      <Panel title="结果">
        {result.error ? (
          <p className="faint" style={{ margin: 0, color: 'var(--danger)' }}>{result.error}</p>
        ) : result.challenge ? (
          <>
            <ResultBox value={`code_verifier=${result.verifier}\ncode_challenge=${result.challenge}\ncode_challenge_method=S256`} rows={6} />
            <table className="data-table" style={{ marginTop: 12 }}>
              <tbody>
                <tr>
                  <td style={{ width: 150 }}>verifier 长度</td>
                  <td className="mono">{result.verifier.length}</td>
                </tr>
                <tr>
                  <td>challenge 长度</td>
                  <td className="mono">{result.challenge.length}（S256 固定 43）</td>
                </tr>
                <tr>
                  <td>复制</td>
                  <td>
                    <Button variant="ghost" onClick={() => copyText(result.challenge).then((ok) => toast(ok ? '已复制 challenge' : '复制失败', ok ? 'success' : 'error'))}>
                      challenge
                    </Button>
                    <Button variant="ghost" style={{ marginLeft: 8 }} onClick={() => copyText(result.verifier).then((ok) => toast(ok ? '已复制 verifier' : '复制失败', ok ? 'success' : 'error'))}>
                      verifier
                    </Button>
                  </td>
                </tr>
              </tbody>
            </table>
            <p className="faint" style={{ marginTop: 10, lineHeight: 1.8 }}>
              流程：授权请求带 <code className="mono">code_challenge</code> 与 <code className="mono">code_challenge_method=S256</code>；
              换 token 时带原始 <code className="mono">code_verifier</code>，服务器自己做一次 SHA-256 比对。
              verifier 只能存本地（内存或安全存储），别写进日志与 URL。
            </p>
          </>
        ) : (
          <p className="faint" style={{ margin: 0 }}>生成或输入 verifier 后显示 challenge</p>
        )}
      </Panel>
    </ToolLayout>
  )
}
