import { useEffect, useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, Segmented } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import styles from './totp.module.css'

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'

function base32Decode(input: string): Uint8Array {
  const cleaned = input.toUpperCase().replace(/[\s=-]/g, '')
  let bits = ''
  for (const char of cleaned) {
    const value = ALPHABET.indexOf(char)
    if (value < 0) throw new Error(`密钥含非法字符「${char}」，Base32 只能用 A-Z 与 2-7`)
    bits += value.toString(2).padStart(5, '0')
  }
  const bytes = new Uint8Array(Math.floor(bits.length / 8))
  for (let index = 0; index < bytes.length; index++) {
    bytes[index] = parseInt(bits.slice(index * 8, index * 8 + 8), 2)
  }
  return bytes
}

async function hotp(
  key: Uint8Array,
  counter: number,
  digits: number,
  algorithm: 'SHA-1' | 'SHA-256' | 'SHA-512',
): Promise<string> {
  const buffer = new ArrayBuffer(8)
  const view = new DataView(buffer)
  view.setUint32(0, Math.floor(counter / 2 ** 32))
  view.setUint32(4, counter >>> 0)
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    key as unknown as BufferSource,
    { name: 'HMAC', hash: algorithm },
    false,
    ['sign'],
  )
  const signature = new Uint8Array(await crypto.subtle.sign('HMAC', cryptoKey, buffer))
  const offset = signature[signature.length - 1] & 0x0f
  const binary =
    ((signature[offset] & 0x7f) << 24) |
    (signature[offset + 1] << 16) |
    (signature[offset + 2] << 8) |
    signature[offset + 3]
  return String(binary % 10 ** digits).padStart(digits, '0')
}

const SAMPLE_SECRET = 'JBSWY3DPEHPK3PXP'

export default function TotpTool() {
  const [secret, setSecret] = useState(SAMPLE_SECRET)
  const [digits, setDigits] = useState(6)
  const [period, setPeriod] = useState(30)
  const [algorithm, setAlgorithm] = useState<'SHA-1' | 'SHA-256' | 'SHA-512'>('SHA-1')
  const [check, setCheck] = useState('')
  const [now, setNow] = useState(() => Date.now())
  const [codes, setCodes] = useState<{ current: string; next: string; previous: string }>({
    current: '',
    next: '',
    previous: '',
  })
  const [error, setError] = useState('')
  const toast = useToast()

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    let cancelled = false
    const run = async () => {
      try {
        const key = base32Decode(secret)
        if (key.length === 0) {
          setCodes({ current: '', next: '', previous: '' })
          setError('请输入 Base32 密钥')
          return
        }
        const counter = Math.floor(now / 1000 / period)
        const [current, next, previous] = await Promise.all([
          hotp(key, counter, digits, algorithm),
          hotp(key, counter + 1, digits, algorithm),
          hotp(key, counter - 1, digits, algorithm),
        ])
        if (cancelled) return
        setCodes({ current, next, previous })
        setError('')
      } catch (err) {
        if (cancelled) return
        setCodes({ current: '', next: '', previous: '' })
        setError(err instanceof Error ? err.message : '生成失败')
      }
    }
    void run()
    return () => {
      cancelled = true
    }
  }, [secret, digits, period, algorithm, now])

  const remaining = useMemo(() => {
    const seconds = Math.floor(now / 1000)
    return period - (seconds % period)
  }, [now, period])

  const verified = useMemo(() => {
    if (!check.trim() || !codes.current) return null
    return check.trim() === codes.current
  }, [check, codes.current])

  return (
    <ToolLayout
      title="TOTP 动态验证码"
      description="输入 Base32 密钥，本地算出与身份验证器一致的动态码，可用于自测或临时代码找回"
    >
      <Panel
        title="参数"
        action={
          <Button variant="ghost" onClick={() => setSecret(SAMPLE_SECRET)}>
            填入示例密钥
          </Button>
        }
      >
        <div className={styles.fields}>
          <Field label="Base32 密钥" hint="身份验证器里的那串字母，空格与 = 会自动忽略">
            <Input value={secret} onChange={setSecret} ariaLabel="Base32 密钥" />
          </Field>
          <Field label="位数">
            <Segmented
              value={String(digits)}
              onChange={(value) => setDigits(Number(value))}
              options={[
                { value: '6', label: '6 位' },
                { value: '8', label: '8 位' },
              ]}
            />
          </Field>
          <Field label="周期">
            <Segmented
              value={String(period)}
              onChange={(value) => setPeriod(Number(value))}
              options={[
                { value: '30', label: '30 秒' },
                { value: '60', label: '60 秒' },
              ]}
            />
          </Field>
          <Field label="算法">
            <Segmented
              value={algorithm}
              onChange={setAlgorithm}
              options={[
                { value: 'SHA-1', label: 'SHA1' },
                { value: 'SHA-256', label: 'SHA256' },
                { value: 'SHA-512', label: 'SHA512' },
              ]}
            />
          </Field>
        </div>
      </Panel>

      <Panel
        title="当前动态码"
        action={
          <Button
            disabled={!codes.current}
            onClick={async () => {
              if (await copyText(codes.current)) toast('已复制动态码', 'success')
              else toast('复制失败', 'error')
            }}
          >
            复制
          </Button>
        }
      >
        {error ? (
          <div className={styles.error}>{error}</div>
        ) : (
          <>
            <div className={styles.code}>{codes.current.replace(/(\d{3})(?=\d)/g, '$1 ')}</div>
            <div className={styles.progressRow}>
              <span className={styles.progressTrack}>
                <span
                  className={styles.progressFill}
                  style={{ width: `${(remaining / period) * 100}%` }}
                />
              </span>
              <span className={styles.remaining}>{remaining}s</span>
            </div>
            <div className={styles.side}>
              <div className={styles.sideItem}>
                <span className={styles.sideLabel}>上一个</span>
                <span className={styles.sideValue}>{codes.previous}</span>
              </div>
              <div className={styles.sideItem}>
                <span className={styles.sideLabel}>下一个</span>
                <span className={styles.sideValue}>{codes.next}</span>
              </div>
            </div>
          </>
        )}
      </Panel>

      <Panel title="校验一个动态码">
        <div className={styles.verifyRow}>
          <Input value={check} onChange={setCheck} placeholder="粘贴收到的验证码" ariaLabel="待校验验证码" />
          {verified !== null && (
            <span className={verified ? styles.ok : styles.bad}>
              {verified ? '与当前动态码一致' : '与当前动态码不一致'}
            </span>
          )}
        </div>
        <div className={styles.tips}>
          <span className="chip">HMAC 由浏览器 Web Crypto 本地计算，密钥不出设备</span>
          <span className="chip">与 RFC 6238 标准算法一致</span>
        </div>
      </Panel>
    </ToolLayout>
  )
}
