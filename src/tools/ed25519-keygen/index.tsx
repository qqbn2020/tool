import { useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const toBase64 = (buffer: ArrayBuffer) => {
  const bytes = new Uint8Array(buffer)
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary)
}

const fromBase64 = (text: string): ArrayBuffer | null => {
  try {
    const binary = atob(text.replace(/\s+/g, ''))
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
    return bytes.buffer as ArrayBuffer
  } catch {
    return null
  }
}

const pemToBuffer = (pem: string): ArrayBuffer | null => {
  const body = pem
    .replace(/-----BEGIN [^-]+-----/g, '')
    .replace(/-----END [^-]+-----/g, '')
    .replace(/\s+/g, '')
  return fromBase64(body)
}

const toPem = (der: ArrayBuffer, label: 'PUBLIC KEY' | 'PRIVATE KEY') => {
  const base64 = toBase64(der)
  const lines: string[] = []
  for (let i = 0; i < base64.length; i += 64) lines.push(base64.slice(i, i + 64))
  return `-----BEGIN ${label}-----\n${lines.join('\n')}\n-----END ${label}-----`
}

const ED25519 = { name: 'Ed25519' } as unknown as EcKeyGenParams

export default function Ed25519KeygenTool() {
  const [mode, setMode] = useState<'sign' | 'verify'>('sign')
  const [publicPem, setPublic] = useState('')
  const [privatePem, setPrivate] = useState('')
  const [message, setMessage] = useState('要签名的内容')
  const [signature, setSignature] = useState('')
  const [verifyPem, setVerifyPem] = useState('')
  const [verifyMessage, setVerifyMessage] = useState('要签名的内容')
  const [verifySignature, setVerifySignature] = useState('')
  const [verdict, setVerdict] = useState('')
  const [busy, setBusy] = useState(false)
  const toast = useToast()

  const generate = async () => {
    setBusy(true)
    try {
      const pair = (await crypto.subtle.generateKey(ED25519, true, ['sign', 'verify'])) as CryptoKeyPair
      const spki = await crypto.subtle.exportKey('spki', pair.publicKey)
      const pkcs8 = await crypto.subtle.exportKey('pkcs8', pair.privateKey)
      setPublic(toPem(spki, 'PUBLIC KEY'))
      setPrivate(toPem(pkcs8, 'PRIVATE KEY'))
      const data = new TextEncoder().encode(message)
      const sig = await crypto.subtle.sign(ED25519, pair.privateKey, data.slice().buffer as ArrayBuffer)
      setSignature(toBase64(sig))
      setVerifyMessage(message)
      toast('已生成密钥并签名', 'success')
    } catch (error) {
      toast(
        error instanceof Error
          ? `当前浏览器不支持 Ed25519：${error.message}`
          : '当前浏览器不支持 Ed25519，请使用新版 Chrome / Edge / Safari',
        'error',
      )
    } finally {
      setBusy(false)
    }
  }

  const verify = async () => {
    const der = pemToBuffer(verifyPem)
    const sig = fromBase64(verifySignature)
    if (!der) {
      toast('公钥 PEM 无法解析', 'error')
      return
    }
    if (!sig) {
      toast('签名需要是 Base64 字符串', 'error')
      return
    }
    setBusy(true)
    try {
      const key = await crypto.subtle.importKey('spki', der, ED25519, false, ['verify'])
      const data = new TextEncoder().encode(verifyMessage)
      const ok = await crypto.subtle.verify(ED25519, key, sig, data.slice().buffer as ArrayBuffer)
      setVerdict(ok ? '签名有效：内容与公钥匹配，且未被篡改' : '签名无效：内容、公钥或签名至少有一个不匹配')
    } catch (error) {
      setVerdict(error instanceof Error ? `验证失败：${error.message}` : '验证失败')
    } finally {
      setBusy(false)
    }
  }

  return (
    <ToolLayout
      title="Ed25519 密钥与签名"
      description="Ed25519 基于 Curve25519，密钥与签名都很短；在浏览器用 WebCrypto 生成密钥对、对文本签名并验证，私钥不会离开本机。"
    >
      <Panel title="模式">
        <Segmented
          value={mode}
          onChange={value => setMode(value as 'sign' | 'verify')}
          options={[
            { value: 'sign', label: '生成密钥并签名' },
            { value: 'verify', label: '验证签名' },
          ]}
        />
      </Panel>

      {mode === 'sign' ? (
        <>
          <Panel
            title="生成"
            action={
              <Button onClick={() => void generate()} disabled={busy}>
                {busy ? '处理中…' : '生成并签名'}
              </Button>
            }
          >
            <Field label="待签名文本">
              <TextBox value={message} onChange={setMessage} rows={3} />
            </Field>
          </Panel>

          <Panel
            title="公钥（SPKI PEM）"
            action={
              <Button
                variant="ghost"
                onClick={() => {
                  void copyText(publicPem)
                  toast('已复制公钥', 'success')
                }}
              >
                复制
              </Button>
            }
          >
            <TextBox value={publicPem} onChange={setPublic} rows={5} placeholder="-----BEGIN PUBLIC KEY-----" />
          </Panel>

          <Panel
            title="私钥（PKCS#8 PEM）"
            action={
              <Button
                variant="ghost"
                onClick={() => {
                  void copyText(privatePem)
                  toast('已复制私钥', 'success')
                }}
              >
                复制
              </Button>
            }
          >
            <TextBox value={privatePem} onChange={setPrivate} rows={5} placeholder="-----BEGIN PRIVATE KEY-----" />
            <div className="faint" style={{ marginTop: 8 }}>私钥只在本页面内存中出现，刷新即消失，请自行妥善保存。</div>
          </Panel>

          <Panel
            title="签名（Base64）"
            action={
              <Button
                variant="ghost"
                onClick={() => {
                  void copyText(signature)
                  toast('已复制签名', 'success')
                }}
              >
                复制
              </Button>
            }
          >
            <TextBox value={signature} onChange={setSignature} rows={3} />
            <div className="faint" style={{ marginTop: 8 }}>Ed25519 签名固定 64 字节，编码成 Base64 为 88 个字符。</div>
          </Panel>
        </>
      ) : (
        <>
          <Panel title="公钥">
            <TextBox value={verifyPem} onChange={setVerifyPem} rows={5} placeholder="-----BEGIN PUBLIC KEY-----" />
            <Button
              variant="ghost"
              style={{ marginTop: 8 }}
              onClick={() => {
                setVerifyPem(publicPem)
                setVerifyMessage(message)
                setVerifySignature(signature)
                toast('已填入刚生成的公钥与签名', 'info')
              }}
            >
              使用本次生成的公钥与签名
            </Button>
          </Panel>

          <Panel
            title="被签名内容"
            action={
              <Button onClick={() => void verify()} disabled={busy}>
                {busy ? '验证中…' : '验证'}
              </Button>
            }
          >
            <TextBox value={verifyMessage} onChange={setVerifyMessage} rows={3} />
          </Panel>

          <Panel title="签名（Base64）">
            <TextBox value={verifySignature} onChange={setVerifySignature} rows={3} />
          </Panel>

          <Panel title="结果">{verdict && <div className={verdict.startsWith('签名有效') ? 'chip chip-ok' : 'chip'}>{verdict}</div>}</Panel>
        </>
      )}

      <Panel title="使用说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>Ed25519 公钥 32 字节、私钥 32 字节、签名 64 字节，比 RSA 短得多，适合 JWT、API 签名与许可证。</li>
          <li>同一条消息每次签名结果都相同（确定性签名），这与 RSA / ECDSA 的随机 k 不同。</li>
          <li>改动哪怕一个字符，验签就会失败，因此验签通过即可确认内容未被篡改。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
