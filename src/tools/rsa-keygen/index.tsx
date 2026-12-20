import { useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, ResultBox, Segmented, Select } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

type Usage = 'encrypt' | 'sign'

const toPem = (buffer: ArrayBuffer, label: string) => {
  let binary = ''
  for (const byte of new Uint8Array(buffer)) binary += String.fromCharCode(byte)
  const base64 = btoa(binary)
  const lines: string[] = []
  for (let i = 0; i < base64.length; i += 64) lines.push(base64.slice(i, i + 64))
  return `-----BEGIN ${label}-----\n${lines.join('\n')}\n-----END ${label}-----`
}

export default function RsaKeygenTool() {
  const toast = useToast()
  const [bits, setBits] = useState('2048')
  const [usage, setUsage] = useState<Usage>('encrypt')
  const [publicPem, setPublicPem] = useState('')
  const [privatePem, setPrivatePem] = useState('')
  const [elapsed, setElapsed] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const generate = async () => {
    setBusy(true)
    setError('')
    try {
      const started = performance.now()
      const algorithm: RsaHashedKeyGenParams = {
        name: usage === 'encrypt' ? 'RSA-OAEP' : 'RSASSA-PKCS1-v1_5',
        modulusLength: Number(bits),
        publicExponent: new Uint8Array([1, 0, 1]),
        hash: 'SHA-256',
      }
      const pair = await crypto.subtle.generateKey(algorithm, true, usage === 'encrypt' ? ['encrypt', 'decrypt'] : ['sign', 'verify'])
      const spki = await crypto.subtle.exportKey('spki', pair.publicKey)
      const pkcs8 = await crypto.subtle.exportKey('pkcs8', pair.privateKey)
      setPublicPem(toPem(spki, 'PUBLIC KEY'))
      setPrivatePem(toPem(pkcs8, 'PRIVATE KEY'))
      setElapsed(performance.now() - started)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason))
    } finally {
      setBusy(false)
    }
  }

  return (
    <ToolLayout
      title="RSA 密钥对生成"
      description="在本地用 WebCrypto 生成密钥对并导出 PEM，私钥不会离开这台设备"
    >
      <Panel title="参数">
        <div className="grid2">
          <Field label="密钥长度" hint="2048 兼容性最好，4096 更慢也更强">
            <Select
              value={bits}
              onChange={setBits}
              options={[
                { value: '2048', label: '2048 位' },
                { value: '3072', label: '3072 位' },
                { value: '4096', label: '4096 位（生成需数秒）' },
              ]}
            />
          </Field>
          <Field label="用途">
            <Segmented
              value={usage}
              onChange={setUsage}
              options={[
                { value: 'encrypt', label: '加密 OAEP' },
                { value: 'sign', label: '签名 PKCS#1' },
              ]}
            />
          </Field>
        </div>
        <div className="row" style={{ gap: 8, marginTop: 4 }}>
          <Button onClick={() => void generate()} disabled={busy}>
            {busy ? '生成中…' : '生成密钥对'}
          </Button>
          {elapsed !== null && <span className="chip">耗时 {elapsed.toFixed(0)} ms</span>}
        </div>
        {error && <div style={{ color: 'var(--danger)', fontSize: 13, marginTop: 8 }}>{error}</div>}
      </Panel>

      {publicPem && (
        <>
          <Panel title="公钥（SPKI PEM）">
            <ResultBox value={publicPem} rows={9} />
            <div className="row" style={{ marginTop: 8 }}>
              <Button
                onClick={async () => {
                  const ok = await copyText(publicPem)
                  toast(ok ? '已复制公钥' : '复制失败', ok ? 'success' : 'error')
                }}
              >
                复制公钥
              </Button>
            </div>
          </Panel>

          <Panel title="私钥（PKCS#8 PEM）">
            <ResultBox value={privatePem} rows={14} />
            <div className="row" style={{ marginTop: 8 }}>
              <Button
                variant="ghost"
                onClick={async () => {
                  const ok = await copyText(privatePem)
                  toast(ok ? '已复制私钥' : '复制失败', ok ? 'success' : 'error')
                }}
              >
                复制私钥
              </Button>
            </div>
            <div style={{ color: 'var(--warning)', fontSize: 12, marginTop: 8 }}>
              私钥一旦复制到剪贴板就可能被其他程序读取，用完请及时清理；不要把私钥提交到仓库或粘贴到在线服务。
            </div>
          </Panel>

          <Panel title="配套命令">
            <ResultBox
              value={[
                '# 校验私钥与公钥是否配对（两个模数应完全一致）',
                'openssl rsa -in private.pem -noout -modulus | openssl md5',
                'openssl rsa -pubin -in public.pem -noout -modulus | openssl md5',
                '',
                '# 用私钥签名、公钥验签',
                'openssl dgst -sha256 -sign private.pem -out sig.bin message.txt',
                'openssl dgst -sha256 -verify public.pem -signature sig.bin message.txt',
                '',
                '# 生成自签证书（本地调试 https 用）',
                'openssl req -new -x509 -key private.pem -out cert.pem -days 365 -subj "/CN=localhost"',
              ].join('\n')}
              rows={15}
            />
          </Panel>
        </>
      )}

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>导出的是标准 spki / pkcs8 结构，OpenSSL、Node、PHP、Java 都能直接读取。</li>
          <li>RSA-OAEP 适合加密短数据与密钥封装，加密内容长度受密钥长度限制；大文件请用「AES + RSA 混合加密」。</li>
          <li>RSASSA-PKCS1-v1_5 兼容性最广，新系统优先考虑 RSA-PSS 或 Ed25519。</li>
          <li>4096 位密钥签名更慢，HTTPS 场景 2048 位仍是主流足够安全的选择。</li>
          <li>生成过程完全在本机 WebCrypto 中完成，页面不会发起任何网络请求。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
