import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const pemToBuffer = (pem: string): ArrayBuffer | null => {
  const body = pem
    .replace(/-----BEGIN [^-]+-----/g, '')
    .replace(/-----END [^-]+-----/g, '')
    .replace(/\s+/g, '')
  if (!body) return null
  try {
    const binary = atob(body)
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
    return bytes.buffer as ArrayBuffer
  } catch {
    return null
  }
}

const bufferToBase64 = (buffer: ArrayBuffer) => {
  const bytes = new Uint8Array(buffer)
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary)
}

const base64ToBuffer = (text: string): ArrayBuffer | null => {
  try {
    const binary = atob(text.replace(/\s+/g, ''))
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
    return bytes.buffer as ArrayBuffer
  } catch {
    return null
  }
}

export default function RsaEncryptTool() {
  const [mode, setMode] = useState<'encrypt' | 'decrypt'>('encrypt')
  const [pem, setPem] = useState('')
  const [message, setMessage] = useState('这是一段用 RSA 公钥加密的测试文本')
  const [output, setOutput] = useState('')
  const [busy, setBusy] = useState(false)
  const toast = useToast()

  const byteLength = useMemo(() => new TextEncoder().encode(message).length, [message])

  const run = async () => {
    const der = pemToBuffer(pem)
    if (!der) {
      toast('PEM 内容无法解析，请粘贴完整的公钥或私钥', 'error')
      return
    }
    if (!message.trim()) {
      toast('请输入要处理的文本', 'error')
      return
    }
    setBusy(true)
    try {
      if (mode === 'encrypt') {
        const key = await crypto.subtle.importKey('spki', der, { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['encrypt'])
        const plain = new TextEncoder().encode(message)
        if (plain.length > 190) {
          toast('2048 位密钥最多加密 190 字节，请缩短文本或分段处理', 'error')
          setBusy(false)
          return
        }
        const plainBuffer = plain.slice().buffer as ArrayBuffer
        const encrypted = await crypto.subtle.encrypt({ name: 'RSA-OAEP' }, key, plainBuffer)
        setOutput(bufferToBase64(encrypted))
        toast('加密完成', 'success')
      } else {
        const key = await crypto.subtle.importKey('pkcs8', der, { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['decrypt'])
        const cipher = base64ToBuffer(message)
        if (!cipher) {
          toast('密文需要是 Base64 编码', 'error')
          setBusy(false)
          return
        }
        const decrypted = await crypto.subtle.decrypt({ name: 'RSA-OAEP' }, key, cipher)
        setOutput(new TextDecoder().decode(decrypted))
        toast('解密完成', 'success')
      }
    } catch (error) {
      setOutput('')
      toast(error instanceof Error ? `处理失败：${error.message}` : '处理失败，请检查密钥与密文是否匹配', 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <ToolLayout description="用 PEM 格式的 RSA 公钥加密文本、私钥解密密文，算法为 RSA-OAEP(SHA-256)，全程在浏览器本地完成；可配合 RSA 密钥对生成工具使用。">
      <Panel title="模式">
        <Segmented
          value={mode}
          onChange={value => setMode(value as 'encrypt' | 'decrypt')}
          options={[
            { value: 'encrypt', label: '公钥加密' },
            { value: 'decrypt', label: '私钥解密' },
          ]}
        />
      </Panel>

      <Panel title={mode === 'encrypt' ? '公钥（SPKI PEM）' : '私钥（PKCS#8 PEM）'}>
        <TextBox value={pem} onChange={setPem} rows={6} placeholder="-----BEGIN PUBLIC KEY-----" />
        <div className="faint" style={{ marginTop: 8 }}>
          {mode === 'encrypt'
            ? '公钥以 -----BEGIN PUBLIC KEY----- 开头，可以安全公开。'
            : '私钥以 -----BEGIN PRIVATE KEY----- 开头，请不要发给任何人。'}
        </div>
      </Panel>

      <Panel
        title={mode === 'encrypt' ? '明文' : '密文（Base64）'}
        action={
          <Button onClick={() => void run()} disabled={busy}>
            {busy ? '处理中…' : mode === 'encrypt' ? '加密' : '解密'}
          </Button>
        }
      >
        <TextBox value={message} onChange={setMessage} rows={mode === 'encrypt' ? 5 : 4} />
        {mode === 'encrypt' && (
          <div className="faint" style={{ marginTop: 8 }}>
            当前 {byteLength} 字节；2048 位密钥上限 190 字节，3072 位 318 字节，4096 位 446 字节。
          </div>
        )}
      </Panel>

      <Panel
        title="结果"
        action={
          <Button
            variant="ghost"
            onClick={() => {
              void copyText(output)
              toast('已复制', 'success')
            }}
          >
            复制
          </Button>
        }
      >
        <TextBox value={output} onChange={setOutput} rows={6} placeholder={mode === 'encrypt' ? 'Base64 密文' : '解密后的明文'} />
      </Panel>

      <Panel title="使用须知">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>RSA-OAEP 只能加密短消息，长文本请先用 AES 加密内容，再用 RSA 加密 AES 密钥。</li>
          <li>公钥加密后的密文只有对应私钥能解，换一把密钥解密会直接报错。</li>
          <li>同一条明文每次加密结果都不同（OAEP 带随机填充），这是正常现象。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
