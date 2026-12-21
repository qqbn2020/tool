import { useRef, useState } from 'react'
import ToolLayout from '../components/ToolLayout'
import Panel from '../components/Panel'
import { useToast } from '../components/Toast'
import { Button, Field, Range, Select, Input } from '../components/Controls'
import FilePicker from '../components/FilePicker'

export interface FxControl {
  key: string
  label: string
  type: 'range' | 'number' | 'select' | 'text'
  def: string
  min?: number
  max?: number
  step?: number
  options?: { value: string; label: string }[]
}

export interface AudioFxToolProps {
  description: string
  controls?: FxControl[]
  /** 处理 AudioBuffer，返回新的 buffer 或原地修改后返回 */
  process: (buffer: AudioBuffer, ctx: AudioContext, v: Record<string, string>) => AudioBuffer | Promise<AudioBuffer>
  notes?: string
}

/** 通用音频处理：上传音频 → Web Audio 处理 → 播放 + 下载 WAV */
export default function AudioFxTool({ description, controls = [], process, notes }: AudioFxToolProps) {
  const [fileName, setFileName] = useState('audio')
  const [result, setResult] = useState<AudioBuffer | null>(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [raw, setRaw] = useState<Record<string, string>>(() => {
    const o: Record<string, string> = {}
    for (const c of controls) o[c.key] = c.def
    return o
  })
  const sourceBufferRef = useRef<AudioBuffer | null>(null)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const toast = useToast()

  const getCtx = () => {
    if (!audioCtxRef.current) audioCtxRef.current = new AudioContext()
    return audioCtxRef.current
  }

  const onFile = async (file?: File) => {
    if (!file) return
    setErr('')
    setBusy(true)
    try {
      const ctx = getCtx()
      const arr = await file.arrayBuffer()
      const decoded = await ctx.decodeAudioData(arr)
      sourceBufferRef.current = decoded
      setFileName(file.name.replace(/\.[^.]+$/, ''))
      const out = await process(decoded, ctx, raw)
      setResult(out)
      toast('音频已载入并处理', 'success')
    } catch (e) {
      setErr('音频解析失败：' + (e instanceof Error ? e.message : String(e)))
    } finally {
      setBusy(false)
    }
  }

  const reprocess = async () => {
    const src = sourceBufferRef.current
    if (!src) return
    setBusy(true)
    try {
      const out = await process(src, getCtx(), raw)
      setResult(out)
    } catch (e) {
      setErr('处理失败：' + (e instanceof Error ? e.message : String(e)))
    } finally {
      setBusy(false)
    }
  }

  const play = () => {
    if (!result) return
    const ctx = getCtx()
    const src = ctx.createBufferSource()
    src.buffer = result
    src.connect(ctx.destination)
    src.start()
  }

  const download = () => {
    if (!result) return
    const wav = audioBufferToWav(result)
    const blob = new Blob([wav], { type: 'audio/wav' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = fileName + '-processed.wav'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    toast('已下载 WAV', 'success')
  }

  return (
    <ToolLayout description={description}>
      <Panel title="选择音频">
        <FilePicker
          accept="audio/*"
          iconName="music"
          label="选择音频"
          hint="支持 MP3 / WAV / OGG 等音频，也可直接把文件拖进来"
          fileName={result ? fileName : undefined}
          fileMeta={result ? `${result.duration.toFixed(1)}s · ${result.sampleRate}Hz · ${result.numberOfChannels} 声道` : undefined}
          busy={busy}
          onFiles={(files) => { void onFile(files[0]) }}
        />
        {err && <p className="faint" style={{ color: 'var(--danger)', marginTop: 10 }}>{err}</p>}
      </Panel>

      {controls.length > 0 && (
        <Panel title="参数" action={<Button onClick={() => { void reprocess() }} disabled={!sourceBufferRef.current || busy}>应用参数</Button>}>
          <div className="grid2">
            {controls.map((c) => (
              <Field key={c.key} label={c.label}>
                {c.type === 'range' ? (
                  <div className="row" style={{ gap: 10, alignItems: 'center' }}>
                    <Range value={Number(raw[c.key])} min={c.min ?? 0} max={c.max ?? 100} step={c.step ?? 1}
                      onChange={(x) => setRaw((p) => ({ ...p, [c.key]: String(x) }))} ariaLabel={c.label} />
                    <span className="mono faint" style={{ minWidth: 44 }}>{raw[c.key]}</span>
                  </div>
                ) : c.type === 'select' ? (
                  <Select value={raw[c.key]} options={c.options || []}
                    onChange={(x) => setRaw((p) => ({ ...p, [c.key]: x }))} ariaLabel={c.label} />
                ) : c.type === 'number' ? (
                  <Input type="number" value={raw[c.key]} min={c.min} max={c.max} step={c.step}
                    onChange={(x) => setRaw((p) => ({ ...p, [c.key]: x }))} ariaLabel={c.label} />
                ) : (
                  <Input value={raw[c.key]} onChange={(x) => setRaw((p) => ({ ...p, [c.key]: x }))} ariaLabel={c.label} />
                )}
              </Field>
            ))}
          </div>
        </Panel>
      )}

      <Panel title="结果" action={
        <div className="row" style={{ gap: 8 }}>
          <Button onClick={play} disabled={!result || busy} variant="ghost">播放</Button>
          <Button onClick={download} disabled={!result || busy}>下载 WAV</Button>
        </div>
      }>
        {busy ? <p className="faint">处理中…</p> : result ? (
          <div className="faint">处理完成：时长 {result.duration.toFixed(2)}s，{result.numberOfChannels} 声道，{result.sampleRate}Hz。</div>
        ) : <p className="faint">请选择一个音频文件开始处理。</p>}
        {notes && <p className="faint" style={{ marginTop: 10, lineHeight: 1.8 }}>{notes}</p>}
      </Panel>
    </ToolLayout>
  )
}

/** AudioBuffer → WAV 字节 */
export function audioBufferToWav(buffer: AudioBuffer): ArrayBuffer {
  const numCh = buffer.numberOfChannels
  const len = buffer.length
  const sampleRate = buffer.sampleRate
  const bytesPerSample = 2
  const blockAlign = numCh * bytesPerSample
  const dataSize = len * blockAlign
  const ab = new ArrayBuffer(44 + dataSize)
  const view = new DataView(ab)
  const writeStr = (off: number, s: string) => { for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i)) }
  writeStr(0, 'RIFF'); view.setUint32(4, 36 + dataSize, true)
  writeStr(8, 'WAVE'); writeStr(12, 'fmt '); view.setUint32(16, 16, true)
  view.setUint16(20, 1, true); view.setUint16(22, numCh, true)
  view.setUint32(24, sampleRate, true); view.setUint32(28, sampleRate * blockAlign, true)
  view.setUint16(32, blockAlign, true); view.setUint16(34, 16, true)
  writeStr(36, 'data'); view.setUint32(40, dataSize, true)
  const channels: Float32Array[] = []
  for (let c = 0; c < numCh; c++) channels.push(buffer.getChannelData(c))
  let off = 44
  for (let i = 0; i < len; i++) {
    for (let c = 0; c < numCh; c++) {
      let s = Math.max(-1, Math.min(1, channels[c][i]))
      view.setInt16(off, s < 0 ? s * 0x8000 : s * 0x7fff, true)
      off += 2
    }
  }
  return ab
}
