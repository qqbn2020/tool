import { useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, ResultBox, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'

const ITERATIONS = 100000
const enc = new TextEncoder()
const dec = new TextDecoder()

function bytesToBase64(bytes: Uint8Array): string {
  let bin = ''
  bytes.forEach((b) => (bin += String.fromCharCode(b)))
  return btoa(bin)
}

function base64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64.replace(/\s/g, ''))
  return Uint8Array.from(bin, (c) => c.charCodeAt(0))
}

async function deriveKey(password: string, salt: Uint8Array, usage: 'encrypt' | 'decrypt'): Promise<CryptoKey> {
  const baseKey = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: salt as BufferSource, iterations: ITERATIONS, hash: 'SHA-256' },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    [usage],
  )
}

/** 密文格式（Base64）：salt(16) + iv(12) + ciphertext */

export default function AesTool() {
  const [password, setPassword] = useState('')
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')
  const toast = useToast()

  const encrypt = async () => {
    if (!password || !input) {
      toast('请输入口令和明文', 'error')
      return
    }
    try {
      const salt = crypto.getRandomValues(new Uint8Array(16))
      const iv = crypto.getRandomValues(new Uint8Array(12))
      const key = await deriveKey(password, salt, 'encrypt')
      const cipher = new Uint8Array(
        await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv as BufferSource }, key, enc.encode(input)),
      )
      const combined = new Uint8Array(salt.length + iv.length + cipher.length)
      combined.set(salt, 0)
      combined.set(iv, salt.length)
      combined.set(cipher, salt.length + iv.length)
      setOutput(bytesToBase64(combined))
      toast('加密成功', 'success')
    } catch {
      setOutput('')
      toast('加密失败', 'error')
    }
  }

  const decrypt = async () => {
    if (!password || !input) {
      toast('请输入口令和密文', 'error')
      return
    }
    try {
      const combined = base64ToBytes(input)
      if (combined.length < 28) throw new Error('too short')
      const salt = combined.slice(0, 16)
      const iv = combined.slice(16, 28)
      const cipher = combined.slice(28)
      const key = await deriveKey(password, salt, 'decrypt')
      const plain = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: iv as BufferSource },
        key,
        cipher as BufferSource,
      )
      setOutput(dec.decode(plain))
      toast('解密成功', 'success')
    } catch {
      setOutput('')
      toast('解密失败：口令错误或密文格式不正确', 'error')
    }
  }

  return (
    <ToolLayout
      title="AES 加解密"
      description="AES-256-GCM 加密，口令经 PBKDF2（10 万次）派生密钥；密文含盐与 IV，可跨设备解密"
    >
      <Panel title="口令">
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="输入加密/解密口令"
          style={{
            width: '100%',
            padding: '10px 12px',
            border: '1px solid var(--border-strong)',
            borderRadius: 'var(--radius-sm)',
            background: 'var(--surface)',
            color: 'var(--text)',
            outline: 'none',
          }}
        />
      </Panel>

      <Panel
        title="明文 / 密文"
        action={
          <div className="row">
            <Button variant="ghost" onClick={() => setInput(output)} disabled={!output}>
              填入结果
            </Button>
            <Button variant="ghost" onClick={decrypt} disabled={!input || !password}>
              解密
            </Button>
            <Button onClick={encrypt} disabled={!input || !password}>
              加密
            </Button>
          </div>
        }
      >
        <TextBox
          value={input}
          onChange={setInput}
          placeholder="加密时输入明文；解密时粘贴 Base64 密文…"
          rows={5}
        />
      </Panel>

      <Panel
        title="结果"
        action={
          <Button
            onClick={async () => {
              if (output && (await copyText(output))) toast('已复制', 'success')
            }}
            disabled={!output}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={output} />
      </Panel>
    </ToolLayout>
  )
}
