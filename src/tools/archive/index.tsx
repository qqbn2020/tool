import { useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import FilePicker from '../../shared/components/FilePicker'
import { Button, Segmented } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { formatFileSize } from '../../shared/lib/file-size'
import { downloadBlob, bytesToBlob } from '../../shared/lib/file-crypto'

type Mode = 'zip' | 'unzip'

interface ZipEntry {
  name: string
  bytes: Uint8Array
}

export default function ArchiveTool() {
  const [mode, setMode] = useState<Mode>('zip')
  const [files, setFiles] = useState<File[]>([])
  const [entries, setEntries] = useState<ZipEntry[]>([])
  const [archiveName, setArchiveName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const toast = useToast()

  const onZipFiles = (picked: File[]) => {
    setError('')
    setFiles(picked)
    setEntries([])
    toast(`已选择 ${picked.length} 个文件`, 'success')
  }

  const onZipFile = async (picked: File[]) => {
    const file = picked[0]
    if (!file) return
    setBusy(true)
    setError('')
    setEntries([])
    setArchiveName(file.name)
    try {
      const { unzipSync } = await import('fflate')
      const data = new Uint8Array(await file.arrayBuffer())
      const unpacked = unzipSync(data)
      const list: ZipEntry[] = Object.entries(unpacked)
        .filter(([name, bytes]) => !name.endsWith('/') && bytes.length > 0)
        .map(([name, bytes]) => ({ name, bytes }))
      setEntries(list)
      toast(`解压出 ${list.length} 个文件`, 'success')
    } catch (err) {
      setError(err instanceof Error ? err.message : '解压失败，文件可能不是有效的 ZIP')
    } finally {
      setBusy(false)
    }
  }

  const doZip = async () => {
    if (files.length === 0) {
      setError('请先选择要压缩的文件')
      return
    }
    setBusy(true)
    setError('')
    try {
      const { zipSync } = await import('fflate')
      const input: Record<string, Uint8Array> = {}
      for (const file of files) {
        input[file.name] = new Uint8Array(await file.arrayBuffer())
      }
      const zipped = zipSync(input, { level: 6 })
      downloadBlob(new Blob([zipped], { type: 'application/zip' }), 'archive.zip')
      toast('已生成 ZIP 文件', 'success')
    } catch (err) {
      setError(err instanceof Error ? err.message : '压缩失败')
    } finally {
      setBusy(false)
    }
  }

  const downloadEntry = (entry: ZipEntry) => {
    const name = entry.name.split('/').pop() || 'file'
    downloadBlob(bytesToBlob(entry.bytes), name)
  }

  return (
    <ToolLayout title="文件压缩与解压" description="把多个文件打包成 ZIP，或解压 ZIP 查看并下载文件。全部在浏览器本地完成，不上传文件">
      <Panel title="模式">
        <Segmented
          value={mode}
          onChange={(v) => { setMode(v); setError('') }}
          options={[{ value: 'zip', label: '压缩为 ZIP' }, { value: 'unzip', label: '解压 ZIP' }]}
        />
      </Panel>

      {mode === 'zip' ? (
        <Panel title="选择要压缩的文件" action={<span className="chip">{files.length} 个</span>}>
          <FilePicker
            multiple
            onFiles={onZipFiles}
            label="点击选择文件，支持多选"
            iconName="folder"
          />
          {files.length > 0 && (
            <ul style={{ margin: '12px 0 0', paddingLeft: 20, lineHeight: 1.8 }}>
              {files.map((file, i) => (
                <li key={`${file.name}-${i}`}><span className="mono">{file.name}</span>{' '}
                  <span className="faint" style={{ fontSize: 12 }}>{formatFileSize(file.size)}</span>
                </li>
              ))}
            </ul>
          )}
          <div style={{ marginTop: 12 }}>
            <Button onClick={() => void doZip()} disabled={busy || files.length === 0}>
              {busy ? '压缩中…' : '压缩并下载 ZIP'}
            </Button>
          </div>
        </Panel>
      ) : (
        <Panel title="选择 ZIP 文件">
          <FilePicker
            accept=".zip,application/zip"
            onFiles={onZipFile}
            label="点击选择 ZIP 文件"
            iconName="folder"
            fileName={archiveName}
            busy={busy}
          />
          {entries.length > 0 && (
            <div style={{ marginTop: 12 }}>
              <p className="faint" style={{ fontSize: 12, margin: '0 0 8px' }}>共 {entries.length} 个文件：</p>
              {entries.map((entry, i) => (
                <div key={`${entry.name}-${i}`} style={{
                  display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px',
                  border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)',
                  background: 'var(--surface-2)', marginBottom: 6,
                }}>
                  <span className="mono" style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={entry.name}>
                    {entry.name}
                  </span>
                  <span className="faint" style={{ fontSize: 12 }}>{formatFileSize(entry.bytes.length)}</span>
                  <Button variant="ghost" onClick={() => downloadEntry(entry)}>下载</Button>
                </div>
              ))}
            </div>
          )}
        </Panel>
      )}

      {error && <Panel title="错误"><p className="faint" style={{ color: 'var(--danger)', margin: 0 }}>{error}</p></Panel>}
    </ToolLayout>
  )
}
