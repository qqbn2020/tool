import { useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Segmented } from '../../shared/components/Controls'

const toHex = (buffer: ArrayBuffer) =>
  [...new Uint8Array(buffer)].map((byte) => byte.toString(16).padStart(2, '0')).join('')

export default function EcdhDemoTool() {
  const [curve, setCurve] = useState<'P-256' | 'P-384' | 'P-521'>('P-256')
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<{
    alicePub: string
    bobPub: string
    aliceSecret: string
    bobSecret: string
    ms: number
  } | null>(null)
  const [error, setError] = useState('')

  const run = async () => {
    setBusy(true)
    setError('')
    try {
      const started = performance.now()
      const alice = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: curve }, true, ['deriveBits'])
      const bob = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: curve }, true, ['deriveBits'])
      const alicePub = await crypto.subtle.exportKey('raw', alice.publicKey)
      const bobPub = await crypto.subtle.exportKey('raw', bob.publicKey)
      const bits = curve === 'P-256' ? 256 : curve === 'P-384' ? 384 : 528
      const aliceSecret = await crypto.subtle.deriveBits({ name: 'ECDH', public: bob.publicKey }, alice.privateKey, bits)
      const bobSecret = await crypto.subtle.deriveBits({ name: 'ECDH', public: alice.publicKey }, bob.privateKey, bits)
      setResult({
        alicePub: toHex(alicePub),
        bobPub: toHex(bobPub),
        aliceSecret: toHex(aliceSecret),
        bobSecret: toHex(bobSecret),
        ms: Math.round(performance.now() - started),
      })
    } catch (err) {
      setError('演示失败：' + (err instanceof Error ? err.message : String(err)))
    } finally {
      setBusy(false)
    }
  }

  const same = result ? result.aliceSecret === result.bobSecret : false

  return (
    <ToolLayout description="ECDH 密钥协商演示：双方各自生成密钥对并交换公钥，用 WebCrypto 计算出同一份共享密钥">
      <Panel title="曲线与执行">
        <div className="row" style={{ gap: 14, flexWrap: 'wrap', alignItems: 'center' }}>
          <Segmented value={curve} onChange={(value) => setCurve(value)} options={[{ value: 'P-256', label: 'P-256' }, { value: 'P-384', label: 'P-384' }, { value: 'P-521', label: 'P-521' }]} />
          <Button onClick={() => void run()} disabled={busy}>{busy ? '计算中…' : '生成并协商密钥'}</Button>
          {result && <span className="chip">耗时 {result.ms} ms</span>}
          {result && <span className="chip">{same ? '双方密钥一致 ✓' : '密钥不一致 ✗'}</span>}
        </div>
        {error && <p style={{ color: 'var(--danger)', marginTop: 10, fontSize: 13.5 }}>{error}</p>}
      </Panel>

      {result && (
        <>
          <Panel title="交换的公钥">
            <div className="stack" style={{ gap: 10 }}>
              <div>
                <span className="faint" style={{ fontSize: 12.5 }}>Alice 公钥</span>
                <div className="mono" style={{ fontSize: 12, wordBreak: 'break-all', marginTop: 4, lineHeight: 1.7 }}>{result.alicePub}</div>
              </div>
              <div>
                <span className="faint" style={{ fontSize: 12.5 }}>Bob 公钥</span>
                <div className="mono" style={{ fontSize: 12, wordBreak: 'break-all', marginTop: 4, lineHeight: 1.7 }}>{result.bobPub}</div>
              </div>
            </div>
          </Panel>

          <Panel title="各自算出的共享密钥">
            <div className="stack" style={{ gap: 10 }}>
              <div>
                <span className="faint" style={{ fontSize: 12.5 }}>Alice：自己的私钥 + Bob 的公钥</span>
                <div className="mono" style={{ fontSize: 12, wordBreak: 'break-all', marginTop: 4, lineHeight: 1.7 }}>{result.aliceSecret}</div>
              </div>
              <div>
                <span className="faint" style={{ fontSize: 12.5 }}>Bob：自己的私钥 + Alice 的公钥</span>
                <div className="mono" style={{ fontSize: 12, wordBreak: 'break-all', marginTop: 4, lineHeight: 1.7 }}>{result.bobSecret}</div>
              </div>
            </div>
          </Panel>
        </>
      )}

      <Panel title="原理">
        <p className="faint" style={{ margin: 0, lineHeight: 1.9, fontSize: 12.5 }}>
          ECDH 基于椭圆曲线上的离散对数难题：双方各自生成私钥 d 与公钥 Q = d·G，交换公钥后计算 S = d·Q对方。
          因为 d₁·(d₂·G) = d₂·(d₁·G)，两端得到同一个点，其横坐标就是共享密钥。
          窃听者拿得到 G、Q₁、Q₂，但要从 Q 反推出 d 在计算上不可行。整个过程由浏览器 WebCrypto 原生完成，不联网不上传。
        </p>
      </Panel>
    </ToolLayout>
  )
}
