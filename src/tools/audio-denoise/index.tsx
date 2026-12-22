import { useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import FilePicker from '../../shared/components/FilePicker'
import { Button, Field, Range, Select } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { formatFileSize } from '../../shared/lib/file-size'
import { loadFFmpeg, saveOutput, ffmpegLogs, tailLog } from '../../shared/runtime/ffmpegEngine'

export default function AudioDenoiseTool() {
  const [file, setFile] = useState<File | null>(null)
  const [strength, setStrength] = useState(5) // 1–10 档，映射到 afftdn 的噪声门限 -70 ~ -25 dB
  const nf = -70 + (strength - 1) * 5
  const [normalize, setNormalize] = useState(true)
  const [format, setFormat] = useState<'wav' | 'mp3'>('wav')
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const fileRef = useRef<File | null>(null)
  const toast = useToast()

  const run = async () => {
    const f = fileRef.current
    if (!f) { toast('请先选择音频文件', 'error'); return }
    setBusy(true); setError(''); setStatus('')
    try {
      const ff = await loadFFmpeg(setStatus)
      const ext = (f.name.split('.').pop() || 'wav').toLowerCase()
      const inName = `input.${ext}`
      const outName = format === 'wav' ? 'output.wav' : 'output.mp3'
      setStatus('正在写入音频…')
      await ff.writeFile(inName, new Uint8Array(await f.arrayBuffer()))
      // afftdn：nf 是噪声门限（dB，合法范围 -80 ~ -20），越靠近 -20 判定为噪声的范围越大
      const chain = [`afftdn=nf=${nf}`]
      if (normalize) chain.push('loudnorm=I=-16:TP=-1.5:LRA=11')
      const args = ['-i', inName, '-af', chain.join(',')]
      if (format === 'wav') args.push('-c:a', 'pcm_s16le')
      else args.push('-c:a', 'libmp3lame', '-b:a', '192k')
      args.push(outName)
      setStatus('正在降噪处理…')
      const code = await ff.exec(args)
      if (code !== 0) throw new Error('ffmpeg 退出码 ' + code + '（' + tailLog(ffmpegLogs()) + '）')
      const bytes = await ff.readFile(outName)
      saveOutput(bytes, f.name.replace(/\.[^.]+$/, '') + `-clean.${format}`, format === 'wav' ? 'audio/wav' : 'audio/mpeg')
      await ff.deleteFile(inName).catch(() => {})
      await ff.deleteFile(outName).catch(() => {})
      setStatus(`完成，已导出 ${formatFileSize(bytes.length)} 的 ${format.toUpperCase()}`)
      toast('降噪完成', 'success')
    } catch (err) {
      setError(err instanceof Error ? err.message : '处理失败')
      setStatus('')
    } finally { setBusy(false) }
  }

  return (
    <ToolLayout description="对录音做 FFT 降噪并可选响度归一化，适合会议录音、口播、采访去底噪。文件不上传服务器">
      <Panel title="选择音频">
        <FilePicker
          accept="audio/*"
          iconName="music"
          label="选择音频文件"
          hint="支持 WAV / MP3 / M4A / FLAC / OGG"
          fileName={file?.name}
          fileMeta={file ? formatFileSize(file.size) : undefined}
          busy={busy}
          onFiles={(files) => {
            const f = files[0]
            if (!f) return
            fileRef.current = f; setFile(f); setError(''); setStatus('')
          }}
        />
      </Panel>

      <Panel title="参数">
        <div className="grid2">
          <Field label="降噪强度" hint="档位越大，判为噪声的门限越高、降噪越激进">
            <div className="row" style={{ gap: 10, alignItems: 'center' }}>
              <Range value={strength} onChange={setStrength} min={1} max={10} ariaLabel="降噪强度" />
              <span className="mono faint" style={{ minWidth: 70 }}>{strength} 档 / {nf} dB</span>
            </div>
          </Field>
          <Field label="响度归一化">
            <label className="row" style={{ gap: 8, alignItems: 'center' }}>
              <input type="checkbox" checked={normalize} onChange={(e) => setNormalize(e.target.checked)} />
              <span className="faint">统一到 -16 LUFS（接近播客标准）</span>
            </label>
          </Field>
          <Field label="输出格式">
            <Select
              value={format}
              onChange={(v) => setFormat(v as 'wav' | 'mp3')}
              options={[{ value: 'wav', label: 'WAV（无损）' }, { value: 'mp3', label: 'MP3（192k）' }]}
              ariaLabel="输出格式"
            />
          </Field>
        </div>
        <div className="row" style={{ gap: 8, marginTop: 12 }}>
          <Button onClick={() => void run()} disabled={!file || busy}>{busy ? '处理中…' : '降噪并下载'}</Button>
        </div>
        {status && <p className="faint" style={{ marginTop: 10 }}>{status}</p>}
        {error && <p className="faint" style={{ color: 'var(--danger)', marginTop: 10 }}>{error}</p>}
        <p className="faint" style={{ marginTop: 10, lineHeight: 1.7 }}>
          FFT 降噪对稳态噪声（电流声、风扇声、空调声）效果最好，人声与音乐也会被轻微削弱，强度不要拉太满。
        </p>
      </Panel>
    </ToolLayout>
  )
}



