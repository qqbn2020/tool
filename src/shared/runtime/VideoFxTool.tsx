import { useRef, useState } from 'react'
import ToolLayout from '../components/ToolLayout'
import Panel from '../components/Panel'
import { Button, Field, Range, Select, Input } from '../components/Controls'
import FilePicker from '../components/FilePicker'
import { formatFileSize } from '../lib/file-size'
import { useToast } from '../components/Toast'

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

export interface VideoFxToolProps {
  description: string
  controls?: FxControl[]
  /** 输入文件名固定为 input.<ext>，输出文件名固定为 output.<outExt>；返回 ffmpeg 参数数组 */
  args: (inputName: string, outputName: string, v: Record<string, string>) => string[]
  inputExt?: string
  outExt?: string
  outMime?: string
  notes?: string
}

type FFmpegAPI = {
  load: (cfg: { coreURL: string; wasmURL: string; workerURL: string }) => Promise<void>
  exec: (args: string[]) => Promise<number>
  readFile: (name: string) => Promise<Uint8Array>
  writeFile: (name: string, data: Uint8Array) => Promise<void>
  deleteFile: (name: string) => Promise<void>
}

const CDN = 'https://cdn.jsdelivr.net/npm/@ffmpeg/ffmpeg@0.12.15/dist/esm/index.js'
const CORE = 'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.10/dist/esm/ffmpeg-core.js'
const WASM = 'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.10/dist/esm/ffmpeg-core.wasm'
const WORKER = 'https://cdn.jsdelivr.net/npm/@ffmpeg/ffmpeg@0.12.15/dist/esm/worker.js'

/** 通用 ffmpeg 视频处理：上传 → 动态加载 ffmpeg.wasm → 执行命令 → 下载结果 */
export default function VideoFxTool({ description, controls = [], args, inputExt = 'mp4', outExt = 'mp4', outMime = 'video/mp4', notes }: VideoFxToolProps) {
  const [fileName, setFileName] = useState('video')
  const [status, setStatus] = useState('')
  const [done, setDone] = useState(false)
  const [busy, setBusy] = useState(false)
  const [raw, setRaw] = useState<Record<string, string>>(() => {
    const o: Record<string, string> = {}
    for (const c of controls) o[c.key] = c.def
    return o
  })
  const fileRef = useRef<File | null>(null)
  const ffmpegRef = useRef<FFmpegAPI | null>(null)
  const toast = useToast()

  const loadFFmpeg = async (): Promise<FFmpegAPI> => {
    if (ffmpegRef.current) return ffmpegRef.current
    setStatus('正在加载视频引擎（首次约需下载 30MB，请稍候）…')
    const mod: any = await import(/* @vite-ignore */ CDN)
    const ff = new mod.FFmpeg() as FFmpegAPI
    await ff.load({ coreURL: CORE, wasmURL: WASM, workerURL: WORKER })
    ffmpegRef.current = ff
    return ff
  }

  const run = async () => {
    const file = fileRef.current
    if (!file) { toast('请先选择视频文件', 'error'); return }
    setBusy(true); setDone(false)
    try {
      const ff = await loadFFmpeg()
      const inName = 'input.' + inputExt
      const outName = 'output.' + outExt
      setStatus('正在写入视频文件…')
      const bytes = new Uint8Array(await file.arrayBuffer())
      await ff.writeFile(inName, bytes)
      const argv = args(inName, outName, raw)
      setStatus('正在处理视频，请稍候…')
      const code = await ff.exec(argv)
      if (code !== 0) throw new Error('ffmpeg 退出码 ' + code)
      setStatus('处理完成，正在准备下载…')
      const result = await ff.readFile(outName)
      const blob = new Blob([result as any], { type: outMime })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = fileName.replace(/\.[^.]+$/, '') + '-' + outExt + '.' + outExt
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
      await ff.deleteFile(inName).catch(() => {})
      await ff.deleteFile(outName).catch(() => {})
      setStatus('完成，文件已开始下载。')
      setDone(true)
      toast('视频处理完成', 'success')
    } catch (e) {
      setStatus('处理失败：' + (e instanceof Error ? e.message : String(e)))
      toast('处理失败', 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <ToolLayout description={description}>
      <Panel title="选择视频">
        <FilePicker
          accept="video/*"
          iconName="video"
          label="选择视频"
          hint="支持 MP4 / WebM / MOV 等视频，也可直接把文件拖进来"
          fileName={fileRef.current?.name}
          fileMeta={fileRef.current ? formatFileSize(fileRef.current.size) : undefined}
          busy={busy}
          onFiles={(files) => {
            const f = files[0]
            if (!f) return
            fileRef.current = f
            setFileName(f.name)
            setDone(false)
          }}
        />
        <p className="faint" style={{ marginTop: 12, lineHeight: 1.7 }}>
          本工具在浏览器本地调用 ffmpeg 处理视频，文件不会上传到服务器。首次使用需联网下载视频引擎（约 30MB），后续会缓存。
        </p>
      </Panel>

      {controls.length > 0 && (
        <Panel title="参数">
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

      <Panel title="执行" action={<Button onClick={() => { void run() }} disabled={!fileRef.current || busy}>{busy ? '处理中…' : '开始处理'}</Button>}>
        <p className="faint" style={{ lineHeight: 1.8 }}>{status || '选择视频并设置参数后，点击「开始处理」。'}</p>
        {done && <p style={{ color: '#10b981', marginTop: 8 }}>✓ 处理完成，文件已下载。</p>}
        {notes && <p className="faint" style={{ marginTop: 10, lineHeight: 1.8 }}>{notes}</p>}
      </Panel>
    </ToolLayout>
  )
}
