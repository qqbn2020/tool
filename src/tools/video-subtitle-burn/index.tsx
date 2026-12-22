import { useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import FilePicker from '../../shared/components/FilePicker'
import { Button, Field, Range } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { formatFileSize } from '../../shared/lib/file-size'
import { loadFFmpeg, saveOutput, ffmpegLogs, tailLog } from '../../shared/runtime/ffmpegEngine'

const FONT_URL = () => new URL(`${import.meta.env.BASE_URL}fonts/toolhub-sans.ttf`, document.baseURI).href

type FFmpegWithFs = { createDir?: (path: string) => Promise<boolean> }

export default function VideoSubtitleBurnTool() {
  const [video, setVideo] = useState<File | null>(null)
  const [sub, setSub] = useState<File | null>(null)
  const [size, setSize] = useState(22)
  const [margin, setMargin] = useState(36)
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const videoRef = useRef<File | null>(null)
  const subRef = useRef<File | null>(null)
  const toast = useToast()

  const run = async () => {
    const v = videoRef.current
    const s = subRef.current
    if (!v || !s) { toast('请同时选择视频与字幕文件', 'error'); return }
    setBusy(true); setError(''); setStatus('')
    try {
      const ff = await loadFFmpeg(setStatus)
      const vExt = (v.name.split('.').pop() || 'mp4').toLowerCase()
      const sExt = s.name.split('.').pop()?.toLowerCase() || 'srt'
      const subName = `sub.${sExt}`
      setStatus('正在写入视频、字幕与字体…')
      await ff.writeFile(`input.${vExt}`, new Uint8Array(await v.arrayBuffer()))
      await ff.writeFile(subName, new Uint8Array(await s.arrayBuffer()))
      const fontBytes = new Uint8Array(await (await fetch(FONT_URL())).arrayBuffer())
      // ffmpeg.wasm 的虚拟文件系统里没有子目录时会写入失败，先建 fonts 目录
      try { await (ff as FFmpegWithFs).createDir?.('fonts') } catch { /* 已存在则忽略 */ }
      await ff.writeFile('fonts/toolhub-sans.ttf', fontBytes)

      const style = [
        'FontName=Noto Sans SC',
        `FontSize=${size}`,
        'PrimaryColour=&H00FFFFFF',
        'OutlineColour=&HA0000000',
        'BorderStyle=1',
        'Outline=1.6',
        'Shadow=0',
        'Alignment=2',
        `MarginV=${margin}`,
      ].join(',')
      const vf = `subtitles=${subName}:fontsdir=fonts:force_style='${style}'`
      setStatus('正在压制字幕，长视频需要几分钟…')
      const code = await ff.exec(['-i', `input.${vExt}`, '-vf', vf, '-c:v', 'libx264', '-preset', 'veryfast',
        '-crf', '23', '-c:a', 'copy', 'output.mp4'])
      if (code !== 0) throw new Error('ffmpeg 退出码 ' + code + '（' + tailLog(ffmpegLogs()) + '）')
      const bytes = await ff.readFile('output.mp4')
      saveOutput(bytes, v.name.replace(/\.[^.]+$/, '') + '-subtitled.mp4', 'video/mp4')
      await ff.deleteFile(`input.${vExt}`).catch(() => {})
      await ff.deleteFile(subName).catch(() => {})
      await ff.deleteFile('output.mp4').catch(() => {})
      setStatus(`完成，已导出 ${formatFileSize(bytes.length)} 的硬字幕视频`)
      toast('字幕已烧录', 'success')
    } catch (err) {
      setError(err instanceof Error ? err.message : '处理失败：' + String(err) + ' / ' + tailLog(ffmpegLogs()))
      setStatus('')
    } finally { setBusy(false) }
  }

  return (
    <ToolLayout description="把外挂字幕压进画面变成硬字幕，字幕样式统一重排（白字黑描边），适合直接发视频平台">
      <Panel title="选择视频">
        <FilePicker
          accept="video/*"
          iconName="video"
          label="选择视频文件"
          fileName={video?.name}
          fileMeta={video ? formatFileSize(video.size) : undefined}
          busy={busy}
          onFiles={(files) => {
            const f = files[0]
            if (!f) return
            videoRef.current = f; setVideo(f); setError(''); setStatus('')
          }}
        />
      </Panel>

      <Panel title="选择字幕">
        <FilePicker
          accept=".srt,.ass,.ssa,text/plain"
          iconName="quote"
          label="选择字幕文件（SRT / ASS）"
          hint="支持 .srt / .ass / .ssa，编码建议 UTF-8"
          fileName={sub?.name}
          fileMeta={sub ? formatFileSize(sub.size) : undefined}
          busy={busy}
          onFiles={(files) => {
            const f = files[0]
            if (!f) return
            subRef.current = f; setSub(f); setError(''); setStatus('')
          }}
        />
      </Panel>

      <Panel title="字幕样式">
        <div className="grid2">
          <Field label="字号">
            <div className="row" style={{ gap: 10, alignItems: 'center' }}>
              <Range value={size} onChange={setSize} min={12} max={44} ariaLabel="字号" />
              <span className="mono faint" style={{ minWidth: 32 }}>{size}</span>
            </div>
          </Field>
          <Field label="距底部距离">
            <div className="row" style={{ gap: 10, alignItems: 'center' }}>
              <Range value={margin} onChange={setMargin} min={8} max={160} ariaLabel="底部距离" />
              <span className="mono faint" style={{ minWidth: 32 }}>{margin}</span>
            </div>
          </Field>
        </div>
        <div className="row" style={{ gap: 8, marginTop: 12 }}>
          <Button onClick={() => void run()} disabled={!video || !sub || busy}>{busy ? '压制中…' : '烧录字幕并下载'}</Button>
        </div>
        {status && <p className="faint" style={{ marginTop: 10 }}>{status}</p>}
        {error && <p className="faint" style={{ color: 'var(--danger)', marginTop: 10 }}>{error}</p>}
        <p className="faint" style={{ marginTop: 10, lineHeight: 1.7 }}>
          中文字体由本站托管（Noto Sans SC，GB2312 字符集子集），字幕文件里的样式会被统一覆盖为白字黑描边。
          如果需要字幕时间轴调整，先用「字幕时间轴偏移」工具校正。
        </p>
      </Panel>
    </ToolLayout>
  )
}


