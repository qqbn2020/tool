import { useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, ResultBox, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import { base64ToBytes, bytesToBase64, derToPem, pemToDer, toHex } from '../../shared/lib/pem'
import styles from './rsa.module.css'

type Scheme = 'RSA-PSS' | 'RSASSA-PKCS1-v1_5'
const enc = new TextEncoder()

function schemeParams(scheme: Scheme): RsaHashedKeyGenParams | RsaHashedImportParams {
  return { name: scheme, hash: 'SHA-256' }
}

/** 根据算法把 PEM 文本导入为 CryptoKey */
async function importKey(pem: string, scheme: Scheme, isPrivate: boolean): Promise<CryptoKey> {
  const der = pemToDer(pem, isPrivate ? 'PRIVATE KEY' : 'PUBLIC KEY')
  return crypto.subtle.importKey(
    isPrivate ? 'pkcs8' : 'spki',
    der as BufferSource,
    schemeParams(scheme),
    false,
    isPrivate ? ['sign'] : ['verify'],
  )
}

export default function RsaSignTool() {
  const [scheme, setScheme] = useState<Scheme>('RSA-PSS')
  const [modulus, setModulus] = useState(2048)
  const [publicPem, setPublicPem] = useState('')
  const [privatePem, setPrivatePem] = useState('')
  const [pubKey, setPubKey] = useState<CryptoKey | null>(null)
  const [privKey, setPrivKey] = useState<CryptoKey | null>(null)
  const [message, setMessage] = useState('')
  const [signature, setSignature] = useState('')
  const [sigBytes, setSigBytes] = useState<Uint8Array | null>(null)
  const [verifyMsg, setVerifyMsg] = useState('')
  const [verifySig, setVerifySig] = useState('')
  const [verifyResult, setVerifyResult] = useState<boolean | null>(null)
  const [busy, setBusy] = useState(false)
  const toast = useToast()

  const generate = async () => {
    setBusy(true)
    try {
      const pair = await crypto.subtle.generateKey(
        {
          name: scheme,
          modulusLength: modulus,
          publicExponent: new Uint8Array([1, 0, 1]),
          hash: 'SHA-256',
        },
        true,
        ['sign', 'verify'],
      ) as CryptoKeyPair
      const pubDer = new Uint8Array(await crypto.subtle.exportKey('spki', pair.publicKey))
      const privDer = new Uint8Array(await crypto.subtle.exportKey('pkcs8', pair.privateKey))
      setPublicPem(derToPem(pubDer, 'PUBLIC KEY'))
      setPrivatePem(derToPem(privDer, 'PRIVATE KEY'))
      setPubKey(pair.publicKey)
      setPrivKey(pair.privateKey)
      setSignature(''); setSigBytes(null); setVerifyResult(null)
      toast('密钥对已生成', 'success')
    } catch {
      toast('生成失败', 'error')
    } finally {
      setBusy(false)
    }
  }

  const sign = async () => {
    if (!privKey || !message) {
      toast('请先生成或导入私钥，并输入消息', 'error')
      return
    }
    try {
      const algorithm = scheme === 'RSA-PSS'
        ? { name: 'RSA-PSS', saltLength: 32 }
        : { name: 'RSASSA-PKCS1-v1_5' }
      const sig = new Uint8Array(await crypto.subtle.sign(algorithm, privKey, enc.encode(message)))
      setSigBytes(sig)
      setSignature(bytesToBase64(sig))
      toast('签名成功', 'success')
    } catch {
      toast('签名失败', 'error')
    }
  }

  const verify = async () => {
    if (!verifySig.trim() || !verifyMsg) {
      toast('请输入待验消息与签名', 'error')
      return
    }
    setBusy(true)
    try {
      const key = pubKey ?? await importKey(publicPem, scheme, false)
      const algorithm = scheme === 'RSA-PSS'
        ? { name: 'RSA-PSS', saltLength: 32 }
        : { name: 'RSASSA-PKCS1-v1_5' }
      const ok = await crypto.subtle.verify(
        algorithm,
        key,
        pemSigToBytes(verifySig) as BufferSource,
        enc.encode(verifyMsg),
      )
      setVerifyResult(ok)
      toast(ok ? '验签通过：签名有效' : '验签失败：签名无效', ok ? 'success' : 'error')
    } catch (e) {
      setVerifyResult(false)
      toast(`验签出错：${e instanceof Error ? e.message : '公钥或签名格式不正确'}`, 'error')
    } finally {
      setBusy(false)
    }
  }

  const loadPrivate = async (pem: string) => {
    setPrivatePem(pem)
    setPrivKey(null)
    if (!pem.trim()) return
    try {
      setPrivKey(await importKey(pem, scheme, true))
      toast('私钥已导入', 'success')
    } catch {
      toast('私钥格式不正确', 'error')
    }
  }

  const loadPublic = async (pem: string) => {
    setPublicPem(pem)
    setPubKey(null)
    if (!pem.trim()) return
    try {
      setPubKey(await importKey(pem, scheme, false))
      toast('公钥已导入', 'success')
    } catch {
      toast('公钥格式不正确', 'error')
    }
  }

  return (
    <ToolLayout title="RSA 签名验签" description="非对称数字签名：私钥签名、公钥验签。密钥与数据仅在浏览器本地处理">
      <Panel
        title="算法与密钥对"
        action={
          <Button onClick={generate} disabled={busy}>
            {busy ? '生成中…' : '生成密钥对'}
          </Button>
        }
      >
        <div className={styles.controls}>
          <label className={styles.field}>
            <span>签名方案</span>
            <select
              value={scheme}
              onChange={(e) => {
                setScheme(e.target.value as Scheme)
                setPubKey(null); setPrivKey(null)
              }}
              className={styles.select}
            >
              <option value="RSA-PSS">RSA-PSS（推荐）</option>
              <option value="RSASSA-PKCS1-v1_5">RSASSA-PKCS1-v1_5</option>
            </select>
          </label>
          <label className={styles.field}>
            <span>密钥长度</span>
            <select
              value={modulus}
              onChange={(e) => { setModulus(Number(e.target.value)); setPubKey(null); setPrivKey(null) }}
              className={styles.select}
            >
              <option value={2048}>2048 bit</option>
              <option value={4096}>4096 bit</option>
            </select>
          </label>
        </div>
        <div className={styles.notice}>
          切换算法或长度后需重新生成密钥。生成的私钥不会上传，刷新页面即失效，请妥善保存。
        </div>
      </Panel>

      <Panel title="公钥 (SPKI PEM)">
        <div className="row" style={{ alignItems: 'stretch' }}>
          <TextBox value={publicPem} onChange={loadPublic} rows={4} placeholder="-----BEGIN PUBLIC KEY-----…" />
          <Button
            variant="ghost"
            disabled={!publicPem}
            onClick={async () => { if (await copyText(publicPem)) toast('公钥已复制', 'success') }}
          >
            复制
          </Button>
        </div>
      </Panel>

      <Panel title="私钥 (PKCS#8 PEM)">
        <div className="row" style={{ alignItems: 'stretch' }}>
          <TextBox value={privatePem} onChange={loadPrivate} rows={4} placeholder="-----BEGIN PRIVATE KEY-----…" />
          <Button
            variant="ghost"
            disabled={!privatePem}
            onClick={async () => { if (await copyText(privatePem)) toast('私钥已复制', 'success') }}
          >
            复制
          </Button>
        </div>
      </Panel>

      <Panel
        title="签名（使用私钥）"
        action={<Button onClick={sign} disabled={!privKey || !message}>签名</Button>}
      >
        <TextBox value={message} onChange={setMessage} placeholder="输入要签名的消息…" rows={3} />
        <div style={{ marginTop: 12 }}>
          <ResultBox value={signature} placeholder="Base64 签名将显示在这里…" />
        </div>
        {sigBytes && (
          <div className={`${styles.hex} mono`}>
            HEX: {toHex(sigBytes)}
            <Button
              variant="ghost"
              onClick={async () => { if (await copyText(toHex(sigBytes))) toast('HEX 已复制', 'success') }}
            >
              复制 HEX
            </Button>
          </div>
        )}
      </Panel>

      <Panel
        title="验签（使用公钥）"
        action={<Button onClick={verify} disabled={busy}>验签</Button>}
      >
        <TextBox value={verifyMsg} onChange={(v) => { setVerifyMsg(v); setVerifyResult(null) }} placeholder="输入待验证的原始消息…" rows={3} />
        <div style={{ marginTop: 12 }}>
          <TextBox value={verifySig} onChange={(v) => { setVerifySig(v); setVerifyResult(null) }} placeholder="粘贴 Base64 签名…" rows={3} />
        </div>
        {verifyResult !== null && (
          <div className={`${styles.verifyResult} ${verifyResult ? styles.valid : styles.invalid}`}>
            {verifyResult ? '✓ 验签通过：签名有效，消息未被篡改' : '✗ 验签失败：签名无效或消息不匹配'}
          </div>
        )}
      </Panel>
    </ToolLayout>
  )
}

/** 签名既支持 Base64，也兼容 HEX 与 PEM 形式 */
function pemSigToBytes(input: string): Uint8Array {
  const clean = input.trim()
  if (clean.startsWith('-----BEGIN')) {
    const m = clean.match(/-----BEGIN SIGNATURE-----([\s\S]*?)-----END SIGNATURE-----/)
    if (m) return base64ToBytes(m[1])
  }
  if (/^[0-9a-fA-F]+$/.test(clean) && clean.length % 2 === 0) {
    const out = new Uint8Array(clean.length / 2)
    for (let i = 0; i < out.length; i++) out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16)
    return out
  }
  return base64ToBytes(clean)
}
