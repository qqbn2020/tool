import { useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import FilePicker from '../../shared/components/FilePicker'
import { Button, Field, Select } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { formatFileSize } from '../../shared/lib/file-size'
import { loadFFmpeg, saveOutput, ffmpegLogs, tailLog } from '../../shared/runtime/ffmpegEngine'

type Fmt = 'mp3' | 'aac' | 'wav' | 'flac'

const FORMATS: { value: Fmt; label: string; ext: string; mime: string }[] = [
  { value: 'mp3', label: 'MP3（通用）', ext: 'mp3', mime: 'audio/mpeg' },
  { value: 'aac', label: 'AAC（体积小）', ext: 'm4a', mime: 'audio/mp4' },
  { value: 'wav', label: 'WAV（无损 PCM）', ext: 'wav', mime: 'audio/wav' },
  { value: 'flac', label: 'FLAC（无损压缩）', ext: 'flac', mime: 'audio/flac' },
]

export default function AudioExtractTool() {
  const [file, setFile] = useState<File | null>(null)
  const [fmt, setFmt] = useState<Fmt>('mp3')
  const [quality, setQuality] = useState('192')
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const fileRef = useRef<File | null>(null)
  const toast = useToast()

  const run = async () => {
    const f = fileRef.current
    if (!f) { toast('请先选择视频文件', 'error'); return }
    setBusy(true); setError(''); setStatus('')
    try {
      const ff = await loadFFmpeg(setStatus)
      const ext = (f.name.split('.').pop() || 'mp4').toLowerCase()
      const inName = `input.${ext}`
      const target = FORMATS.find((x) => x.value === fmt)!
      const outName = `output.${target.ext}`
      setStatus('正在写入视频文件…')
      await ff.writeFile(inName, new Uint8Array(await f.arrayBuffer()))
      setStatus('正在提取音轨…')
      const args = ['-i', inName, '-vn']
      if (fmt === 'mp3') args.push('-c:a', 'libmp3lame', '-b:a', `${quality}k`)
      else if (fmt === 'aac') args.push('-c:a', 'aac', '-b:a', `${quality}k`)
      else if (fmt === 'wav') args.push('-c:a', 'pcm_s16le')
      else args.push('-c:a', 'flac')
      args.push(outName)
      const code = await ff.exec(args)
      if (code !== 0) throw new Error('ffmpeg 退出码 ' + code + '（' + tailLog(ffmpegLogs()) + '）')
      const bytes = await ff.readFile(outName)
      saveOutput(bytes, f.name.replace(/\.[^.]+$/, '') + '.' + target.ext, target.mime)
      await ff.deleteFile(inName).catch(() => {})
      await ff.deleteFile(outName).catch(() => {})
      setStatus(`完成，已导出 ${formatFileSize(bytes.length)} 的 ${target.ext.toUpperCase()} 文件`)
      toast('音频已提取', 'success')
    } catch (err) {
      setError(err instanceof Error ? err.message : '提取失败')
      setStatus('')
    } finally { setBusy(false) }
  }

  return (
    <ToolLayout description="从视频中分离出音频轨，支持 MP3 / AAC / WAV / FLAC。引擎由本站托管，文件不上传服务器">
      <Panel title="选择视频">
        <FilePicker
          accept="video/*"
          iconName="video"
          label="选择视频文件"
          fileName={file?.name}
          fileMeta={file ? formatFileSize(file.size) : undefined}
          busy={busy}
          onFiles={(files) => {
            const f = files[0]
            if (!f) return
            fileRef.current = f
            setFile(f); setError(''); setStatus('')
          }}
        />
      </Panel>

      <Panel title="输出设置">
        <div className="grid2">
          <Field label="音频格式">
            <Select value={fmt} onChange={(v) => setFmt(v as Fmt)} options={FORMATS.map((f) => ({ value: f.value, label: f.label }))} ariaLabel="音频格式" />
          </Field>
          {(fmt === 'mp3' || fmt === 'aac') && (
            <Field label="比特率">
              <Select
                value={quality}
                onChange={setQuality}
                options={[{ value: '128', label: '128 kbps（小体积）' }, { value: '192', label: '192 kbps（推荐）' }, { value: '256', label: '256 kbps' }, { value: '320', label: '320 kbps（高音质）' }]}
                ariaLabel="比特率"
              />
            </Field>
          )}
        </div>
        <div className="row" style={{ gap: 8, marginTop: 12 }}>
          <Button onClick={() => void run()} disabled={!file || busy}>{busy ? '处理中…' : '提取并下载'}</Button>
        </div>
        {status && <p className="faint" style={{ marginTop: 10 }}>{status}</p>}
        {error && <p className="faint" style={{ color: 'var(--danger)', marginTop: 10 }}>{error}</p>}
      </Panel>
    </ToolLayout>
  )
}

