import { useEffect, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const ITERATIONS = 4096

export default function WpaPskTool() {
  const [ssid, setSsid] = useState('MyHomeWiFi')
  const [password, setPassword] = useState('correct horse battery staple')
  const [mode, setMode] = useState<'gen' | 'check'>('gen')
  const [psk, setPsk] = useState('')
  const [verifyTarget, setVerifyTarget] = useState('')
  const [verdict, setVerdict] = useState('')
  const [busy, setBusy] = useState(false)
  const toast = useToast()

  const compute = async (): Promise<string | null> => {
    if (!password || password.length < 8 || password.length > 63) {
      toast('WPA 密码长度需为 8–63 个字符', 'error')
      return null
    }
    const encoder = new TextEncoder()
    const baseKey = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits'])
    const bits = await crypto.subtle.deriveBits(
      { name: 'PBKDF2', salt: encoder.encode(ssid), iterations: ITERATIONS, hash: 'SHA-1' },
      baseKey,
      256,
    )
    const hex = [...new Uint8Array(bits)].map(byte => byte.toString(16).padStart(2, '0')).join('')
    return hex.toUpperCase()
  }

  const run = async () => {
    setBusy(true)
    try {
      const result = await compute()
      if (result) {
        setPsk(result)
        if (mode === 'check') {
          const target = verifyTarget.replace(/[^0-9a-fA-F]/g, '').toUpperCase()
          setVerdict(!target ? '请输入要核对的 PSK' : target === result ? 'PSK 一致，密码正确' : 'PSK 不一致，密码不是这个')
        }
        toast('计算完成', 'success')
      }
    } catch (error) {
      toast(error instanceof Error ? error.message : '计算失败', 'error')
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => {
    setVerdict('')
  }, [verifyTarget, password, ssid])

  return (
    <ToolLayout
      title="WPA 密码转 PSK"
      description="路由器后台的 WPA/WPA2 预共享密钥（PSK）等于 PBKDF2-SHA1(密码, 盐=SSID, 4096 轮, 256 位)。这里按标准算法在本地算出 64 位十六进制 PSK，可与路由器导出的值核对。"
    >
      <Panel title="参数">
        <div className="grid2">
          <Field label="SSID（WiFi 名称）" hint="SSID 就是盐，名称不同 PSK 就不同，区分大小写">
            <Input value={ssid} onChange={setSsid} placeholder="MyHomeWiFi" />
          </Field>
          <Field label="无线密码" hint="8–63 个字符">
            <Input value={password} onChange={setPassword} type="password" placeholder="8–63 位密码" />
          </Field>
        </div>
        <Field label="模式">
          <Segmented
            value={mode}
            onChange={value => setMode(value as 'gen' | 'check')}
            options={[
              { value: 'gen', label: '只算 PSK' },
              { value: 'check', label: '核对已有 PSK' },
            ]}
          />
        </Field>
        {mode === 'check' && (
          <Field label="要核对的 PSK" hint="64 位十六进制，可带冒号或空格">
            <Input value={verifyTarget} onChange={setVerifyTarget} placeholder="a1b2c3..." />
          </Field>
        )}
      </Panel>

      <Panel
        title="PSK"
        action={
          <div className="row" style={{ gap: 8 }}>
            <Button onClick={() => void run()} disabled={busy}>
              {busy ? '计算中…' : '计算 PSK'}
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                void copyText(psk)
                toast('已复制 PSK', 'success')
              }}
            >
              复制
            </Button>
          </div>
        }
      >
        <ResultBox value={psk} rows={3} placeholder="点「计算 PSK」生成 64 位十六进制结果" />
        {verdict && <div className={verdict.startsWith('PSK 一致') ? 'chip chip-ok' : 'chip'} style={{ marginTop: 12 }}>{verdict}</div>}
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>PSK 由 SSID 与密码共同决定，改 WiFi 名称也要改所有设备的连接配置。</li>
          <li>WPA3 使用 SAE 握手，不再使用这套 PSK 推导方式，本工具仅适用于 WPA/WPA2-Personal。</li>
          <li>4096 轮 PBKDF2 的设计初衷就是让暴力破解变慢，因此弱密码依然很危险。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
