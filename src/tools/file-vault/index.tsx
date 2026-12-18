import { useRef, useState } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { icon } from '../../shared/lib/icons'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { decryptFile, downloadBlob, encryptFile, ENCRYPTION_ITERATIONS } from '../../shared/lib/file-crypto'
import styles from './vault.module.css'

function humanSize(n: number) {
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`
  return `${(n / 1024 / 1024).toFixed(2)} MB`
}

export default function FileVaultTool() {
  const [password, setPassword] = useState('')
  const [encFile, setEncFile] = useState<File | null>(null)
  const [decFile, setDecFile] = useState<File | null>(null)
  const [encOutput, setEncOutput] = useState<{ blob: Blob; name: string } | null>(null)
  const [decOutput, setDecOutput] = useState<{ blob: Blob; name: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const encRef = useRef<HTMLInputElement>(null)
  const decRef = useRef<HTMLInputElement>(null)
  const toast = useToast()

  const doEncrypt = async () => {
    if (!encFile || !password) {
      toast('请选择文件并输入口令', 'error')
      return
    }
    setBusy(true)
    try {
      const { blob } = await encryptFile(encFile, password)
      setEncOutput({ blob, name: `${encFile.name}.enc` })
      toast('加密完成', 'success')
    } catch {
      toast('加密失败', 'error')
    } finally {
      setBusy(false)
    }
  }

  const doDecrypt = async () => {
    if (!decFile || !password) {
      toast('请选择加密文件并输入口令', 'error')
      return
    }
    setBusy(true)
    try {
      const { blob, meta } = await decryptFile(decFile, password)
      setDecOutput({ blob, name: meta.name })
      toast('解密成功', 'success')
    } catch (e) {
      setDecOutput(null)
      toast(e instanceof Error ? e.message : '解密失败', 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <ToolLayout
      title="文件加密保险箱"
      description="AES-256-GCM 认证加密任意文件；文件名等元数据经 AAD 绑定，篡改会立即被发现"
    >
      <Panel title="加密口令">
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="输入加密/解密口令（两侧需一致）"
          className={styles.input}
        />
        <div className={styles.notice}>
          PBKDF2-SHA256 · {ENCRYPTION_ITERATIONS.toLocaleString()} 次迭代 · AES-256-GCM（AEAD 认证加密）。
          口令仅用于本地派生密钥，请务必牢记，遗失后无法恢复文件。
        </div>
      </Panel>

      <div className={styles.grid}>
        <Panel title="加密文件">
          <input
            ref={encRef}
            type="file"
            hidden
            onChange={(e) => {
              setEncFile(e.target.files?.[0] ?? null)
              setEncOutput(null)
              e.target.value = ''
            }}
          />
          <div className={styles.drop} onClick={() => encRef.current?.click()}>
            {encFile ? (
              <div className={styles.fileInfo}>
                <div className={styles.fileName}>{encFile.name}</div>
                <div className="muted">{humanSize(encFile.size)} · 点击更换</div>
              </div>
            ) : (
              <div className={styles.hint}>
                <div className={styles.icon}><FontAwesomeIcon icon={icon('upload')} /></div>
                <p>点击选择要加密的文件</p>
                <p className="muted">支持任意文件类型</p>
              </div>
            )}
          </div>
          <Button onClick={doEncrypt} disabled={busy || !encFile || !password} style={{ marginTop: 12, width: '100%' }}>
            {busy ? '处理中…' : '加密并生成容器'}
          </Button>
          {encOutput && (
            <div className={styles.output}>
              <div className="spread">
                <span className={styles.fileName}>{encOutput.name}</span>
                <span className="muted">{humanSize(encOutput.blob.size)}</span>
              </div>
              <Button
                variant="ghost"
                onClick={() => downloadBlob(encOutput.blob, encOutput.name)}
                style={{ marginTop: 8, width: '100%' }}
              >
                下载加密文件
              </Button>
            </div>
          )}
        </Panel>

        <Panel title="解密文件">
          <input
            ref={decRef}
            type="file"
            hidden
            accept=".enc,application/octet-stream"
            onChange={(e) => {
              setDecFile(e.target.files?.[0] ?? null)
              setDecOutput(null)
              e.target.value = ''
            }}
          />
          <div className={styles.drop} onClick={() => decRef.current?.click()}>
            {decFile ? (
              <div className={styles.fileInfo}>
                <div className={styles.fileName}>{decFile.name}</div>
                <div className="muted">{humanSize(decFile.size)} · 点击更换</div>
              </div>
            ) : (
              <div className={styles.hint}>
                <div className={styles.icon}><FontAwesomeIcon icon={icon('folder')} /></div>
                <p>点击选择 .enc 加密容器</p>
                <p className="muted">口令错误或篡改会拒绝解密</p>
              </div>
            )}
          </div>
          <Button onClick={doDecrypt} disabled={busy || !decFile || !password} style={{ marginTop: 12, width: '100%' }}>
            {busy ? '处理中…' : '解密文件'}
          </Button>
          {decOutput && (
            <div className={styles.output}>
              <div className="spread">
                <span className={styles.fileName}>{decOutput.name}</span>
                <span className="muted">{humanSize(decOutput.blob.size)}</span>
              </div>
              <Button
                variant="ghost"
                onClick={() => downloadBlob(decOutput.blob, decOutput.name)}
                style={{ marginTop: 8, width: '100%' }}
              >
                下载还原文件
              </Button>
            </div>
          )}
        </Panel>
      </div>

      <Panel title="容器格式说明">
        <div className={styles.format}>
          <code>MAGIC(8) | VERSION(1) | SALT_LEN(1) | SALT | IV_LEN(1) | IV | AAD_LEN(2) | AAD(文件名元数据) | CIPHERTEXT+GCM_TAG</code>
          <p className="muted">
            AAD 中记录原始文件名、类型与大小并参与认证。任何对文件名、头部或密文的改动，都会使 GCM 认证标签校验失败，从而拒绝解密。
          </p>
        </div>
      </Panel>
    </ToolLayout>
  )
}
