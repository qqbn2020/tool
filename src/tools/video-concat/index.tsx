import { useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import FilePicker from '../../shared/components/FilePicker'
import { Button, Field, Input, Select, Segmented } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { formatFileSize } from '../../shared/lib/file-size'
import { loadFFmpeg, saveOutput, ffmpegLogs, tailLog } from '../../shared/runtime/ffmpegEngine'

type Mode = 'copy' | 'reencode'

const SIZES = [
  { value: '1920x1080', label: '1920 × 1080' },
  { value: '1280x720', label: '1280 × 720' },
  { value: '1080x1920', label: '1080 × 1920（竖屏）' },
  { value: '854x480', label: '854 × 480' },
]

export default function VideoConcatTool() {
  const [files, setFiles] = useState<File[]>([])
  const [mode, setMode] = useState<Mode>('copy')
  const [size, setSize] = useState('1280x720')
  const [fps, setFps] = useState('30')
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const listRef = useRef<File[]>([])
  const toast = useToast()

  const add = (picked: File[]) => {
    const next = [...listRef.current, ...picked.filter((f) => f.type.startsWith('video/') || /\.(mp4|webm|mov|mkv|avi)$/i.test(f.name))]
    listRef.current = next
    setFiles(next)
    setError(''); setStatus('')
  }

  const move = (from: number, to: number) => {
    if (to < 0 || to >= listRef.current.length) return
    const next = [...listRef.current]
    const [it] = next.splice(from, 1)
    next.splice(to, 0, it)
    listRef.current = next
    setFiles(next)
  }

  const remove = (index: number) => {
    const next = listRef.current.filter((_, i) => i !== index)
    listRef.current = next
    setFiles(next)
  }

  const run = async () => {
    if (listRef.current.length < 2) { toast('至少选择 2 段视频', 'error'); return }
    setBusy(true); setError(''); setStatus('')
    try {
      const ff = await loadFFmpeg(setStatus)
      const names: string[] = []
      for (const [i, f] of listRef.current.entries()) {
        const ext = (f.name.split('.').pop() || 'mp4').toLowerCase()
        const name = `in${i}.${ext}`
        setStatus(`正在写入第 ${i + 1}/${listRef.current.length} 段视频…`)
        await ff.writeFile(name, new Uint8Array(await f.arrayBuffer()))
        names.push(name)
      }

      let args: string[]
      if (mode === 'copy') {
        const listText = names.map((n) => `file '${n}'`).join('\n')
        await ff.writeFile('list.txt', new TextEncoder().encode(listText))
        args = ['-f', 'concat', '-safe', '0', '-i', 'list.txt', '-c', 'copy', 'output.mp4']
      } else {
        const [w, h] = size.split('x').map(Number)
        const filters: string[] = []
        const labels: string[] = []
        names.forEach((n, i) => {
          filters.push(
            `[${i}:v]scale=${w}:${h}:force_original_aspect_ratio=decrease,pad=${w}:${h}:(ow-iw)/2:(oh-ih)/2,setsar=1,fps=${fps}[v${i}]`,
          )
          labels.push(`[v${i}][${i}:a]`)
        })
        const n = names.length
        const filter = filters.join(';') + ';' + labels.join('') + `concat=n=${n}:v=1:a=1[v][a]`
        args = [...names.flatMap((x) => ['-i', x]), '-filter_complex', filter, '-map', '[v]', '-map', '[a]',
          '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '23', '-c:a', 'aac', '-b:a', '128k', 'output.mp4']
      }

      setStatus('正在合并，视频越长越慢…')
      const code = await ff.exec(args)
      if (code !== 0) {
        throw new Error(mode === 'copy'
          ? '快速合并不支持规格不一致的视频，请切换到「统一重编码」再试'
          : 'ffmpeg 退出码 ' + code + '（' + tailLog(ffmpegLogs()) + '）')
      }
      const bytes = await ff.readFile('output.mp4')
      saveOutput(bytes, 'merged.mp4', 'video/mp4')
      for (const n of names) await ff.deleteFile(n).catch(() => {})
      await ff.deleteFile('list.txt').catch(() => {})
      await ff.deleteFile('output.mp4').catch(() => {})
      setStatus(`完成，已导出 ${formatFileSize(bytes.length)} 的 MP4`)
      toast('视频已合并', 'success')
    } catch (err) {
      setError(err instanceof Error ? err.message : '合并失败')
      setStatus('')
    } finally { setBusy(false) }
  }

  return (
    <ToolLayout description="按顺序拼接多段视频。规格相同可秒级合并；尺寸或编码不同时用「统一重编码」自动缩放补边">
      <Panel title="选择视频" action={<span className="chip">{files.length} 段</span>}>
        <FilePicker
          accept="video/*"
          multiple
          iconName="video"
          label="选择视频，支持多选"
          onFiles={add}
          busy={busy}
        />
        {files.length > 0 && (
          <div style={{ marginTop: 12 }}>
            {files.map((f, index) => (
              <div key={`${f.name}-${index}`} style={{
                display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px',
                border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)',
                background: 'var(--surface-2)', marginBottom: 6,
              }}>
                <span className="mono faint" style={{ minWidth: 20 }}>{index + 1}</span>
                <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={f.name}>{f.name}</span>
                <span className="faint" style={{ fontSize: 12 }}>{formatFileSize(f.size)}</span>
                <Button variant="ghost" onClick={() => move(index, index - 1)} disabled={index === 0}>上移</Button>
                <Button variant="ghost" onClick={() => move(index, index + 1)} disabled={index === files.length - 1}>下移</Button>
                <Button variant="ghost" onClick={() => remove(index)}>移除</Button>
              </div>
            ))}
          </div>
        )}
      </Panel>

      <Panel title="合并方式">
        <Segmented
          value={mode}
          onChange={(v) => { setMode(v); setError('') }}
          options={[{ value: 'copy', label: '快速合并（不重编码）' }, { value: 'reencode', label: '统一重编码' }]}
        />
        {mode === 'reencode' && (
          <div className="grid2" style={{ marginTop: 12 }}>
            <Field label="输出尺寸">
              <Select value={size} onChange={setSize} options={SIZES} ariaLabel="输出尺寸" />
            </Field>
            <Field label="帧率">
              <Input type="number" value={fps} onChange={setFps} min={10} max={60} />
            </Field>
          </div>
        )}
        <div className="row" style={{ gap: 8, marginTop: 12 }}>
          <Button onClick={() => void run()} disabled={files.length < 2 || busy}>{busy ? '合并中…' : '合并并下载'}</Button>
        </div>
        {status && <p className="faint" style={{ marginTop: 10 }}>{status}</p>}
        {error && <p className="faint" style={{ color: 'var(--danger)', marginTop: 10 }}>{error}</p>}
        <p className="faint" style={{ marginTop: 10, lineHeight: 1.7 }}>
          快速合并只适用于分辨率、编码、帧率一致的片段；重编码模式要求每段都带音轨，较慢但兼容性最好。
        </p>
      </Panel>
    </ToolLayout>
  )
}

