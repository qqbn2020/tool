import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { ResultBox, Segmented, Field, Select, Input } from '../../shared/components/Controls'

const RESOLUTIONS = [
  { value: '7680x4320', label: '8K 7680×4320' },
  { value: '3840x2160', label: '4K 3840×2160' },
  { value: '2560x1440', label: '2K 2560×1440' },
  { value: '1920x1080', label: '1080p 1920×1080' },
  { value: '1280x720', label: '720p 1280×720' },
  { value: '854x480', label: '480p 854×480' },
  { value: '640x360', label: '360p 640×360' },
  { value: '1080x1920', label: '竖屏 1080×1920' },
  { value: '720x1280', label: '竖屏 720×1280' },
]

const CODECS = [
  { value: 'h264', label: 'H.264 / AVC（兼容最好）', bpp: 0.08 },
  { value: 'h265', label: 'H.265 / HEVC（省 40%）', bpp: 0.05 },
  { value: 'av1', label: 'AV1（省 50%，编码慢）', bpp: 0.04 },
  { value: 'vp9', label: 'VP9', bpp: 0.05 },
]

function fmtSize(bytes: number): string {
  const mb = bytes / 1024 / 1024
  if (mb >= 1024) return `${(mb / 1024).toFixed(2)} GB`
  if (mb >= 1) return `${mb.toFixed(1)} MB`
  return `${(bytes / 1024).toFixed(0)} KB`
}

export default function VideoBitrateTool() {
  const [mode, setMode] = useState<'size' | 'bitrate'>('bitrate')
  const [resolution, setResolution] = useState('1920x1080')
  const [fps, setFps] = useState('30')
  const [minutes, setMinutes] = useState('10')
  const [seconds, setSeconds] = useState('0')
  const [codec, setCodec] = useState('h264')
  const [videoKbps, setVideoKbps] = useState('6000')
  const [audioKbps, setAudioKbps] = useState('128')
  const [targetMb, setTargetMb] = useState('200')
  const [uploadMbps, setUploadMbps] = useState('50')

  const computed = useMemo(() => {
    const [w, h] = resolution.split('x').map(Number)
    const fpsValue = Number(fps) || 30
    const durationSec = (Number(minutes) || 0) * 60 + (Number(seconds) || 0)
    const audio = Number(audioKbps) || 0
    const codecInfo = CODECS.find(item => item.value === codec) ?? CODECS[0]
    const recommendedKbps = (w * h * fpsValue * codecInfo.bpp) / 1000

    let video = Number(videoKbps) || 0
    if (mode === 'size') {
      const totalBits = (Number(targetMb) || 0) * 1024 * 1024 * 8
      const totalKbps = durationSec > 0 ? totalBits / durationSec / 1000 : 0
      video = Math.max(0, totalKbps - audio)
    }
    const totalKbps = video + audio
    const bytes = (totalKbps * 1000 * durationSec) / 8
    const perHourBytes = totalKbps * 1000 * 3600 / 8
    const uploadSec = Number(uploadMbps) > 0 ? (bytes * 8) / (Number(uploadMbps) * 1e6) : 0
    const bpp = durationSec > 0 && w * h * fpsValue > 0 ? (video * 1000) / (w * h * fpsValue) : 0
    const ratio = recommendedKbps > 0 ? video / recommendedKbps : 0
    return { w, h, fpsValue, durationSec, audio, video, totalKbps, bytes, perHourBytes, uploadSec, bpp, recommendedKbps, ratio, codecInfo }
  }, [mode, resolution, fps, minutes, seconds, codec, videoKbps, audioKbps, targetMb, uploadMbps])

  const verdict = useMemo(() => {
    if (computed.ratio === 0) return { text: '等待输入', tone: 'faint' }
    if (computed.ratio < 0.5) return { text: '码率偏低，暗部与快速运动容易糊成色块', tone: 'warn' }
    if (computed.ratio < 0.8) return { text: '码率略低，适合静态画面或屏幕录制', tone: 'warn' }
    if (computed.ratio <= 1.6) return { text: '码率合适，画质与体积平衡', tone: 'ok' }
    if (computed.ratio <= 3) return { text: '码率偏高，画质提升有限但体积明显变大', tone: 'warn' }
    return { text: '码率过高，通常浪费空间，可降一档', tone: 'warn' }
  }, [computed.ratio])

  const summary = useMemo(() => {
    const mm = Math.floor(computed.durationSec / 60)
    const ss = Math.round(computed.durationSec % 60)
    return `时长：${mm} 分 ${ss} 秒（${computed.durationSec} 秒）
分辨率：${computed.w}×${computed.h} @ ${computed.fpsValue}fps
编码：${computed.codecInfo.label}
视频码率：${Math.round(computed.video)} kbps
音频码率：${computed.audio} kbps
总码率：${Math.round(computed.totalKbps)} kbps
估计体积：${fmtSize(computed.bytes)}
每小时占用：${fmtSize(computed.perHourBytes)}
上传耗时（${uploadMbps} Mbps）：${computed.uploadSec >= 60 ? `${(computed.uploadSec / 60).toFixed(1)} 分钟` : `${computed.uploadSec.toFixed(0)} 秒`}
每像素每帧比特数：${computed.bpp.toFixed(4)} bpp
该编码在此分辨率下的建议码率：${Math.round(computed.recommendedKbps)} kbps`
  }, [computed, uploadMbps])

  return (
    <ToolLayout
      title="视频码率与体积估算"
      description="压制前先算清楚：给定码率能撑多久，给定体积该用多少码率，顺便判断码率是否合理"
    >
      <Panel title="计算方式">
        <Segmented
          value={mode}
          onChange={setMode}
          options={[
            { value: 'bitrate', label: '已知码率 → 估体积' },
            { value: 'size', label: '已知体积 → 求码率' },
          ]}
        />
      </Panel>

      <Panel title="视频参数">
        <div className="grid2">
          <Field label="分辨率">
            <Select value={resolution} onChange={setResolution} options={RESOLUTIONS} />
          </Field>
          <Field label="帧率 (fps)">
            <Select
              value={fps}
              onChange={setFps}
              options={[
                { value: '24', label: '24（电影）' },
                { value: '25', label: '25（PAL）' },
                { value: '30', label: '30' },
                { value: '50', label: '50' },
                { value: '60', label: '60' },
              ]}
            />
          </Field>
        </div>
        <div className="grid2">
          <Field label="时长（分）">
            <Input value={minutes} onChange={setMinutes} type="number" min={0} max={10000} />
          </Field>
          <Field label="时长（秒）">
            <Input value={seconds} onChange={setSeconds} type="number" min={0} max={59} />
          </Field>
        </div>
        <div className="grid2">
          <Field label="编码器">
            <Select value={codec} onChange={setCodec} options={CODECS.map(({ value, label }) => ({ value, label }))} />
          </Field>
          <Field label="音频码率 (kbps)" hint="立体声 AAC 常用 128，音乐内容 192">
            <Input value={audioKbps} onChange={setAudioKbps} type="number" min={0} max={512} />
          </Field>
        </div>
        {mode === 'bitrate' ? (
          <Field label="视频码率 (kbps)">
            <Input value={videoKbps} onChange={setVideoKbps} type="number" min={50} max={200000} />
          </Field>
        ) : (
          <Field label="目标体积 (MB)">
            <Input value={targetMb} onChange={setTargetMb} type="number" min={1} max={100000} />
          </Field>
        )}
        <Field label="上行带宽 (Mbps)" hint="用于估算上传耗时，可填 20 / 50 / 100">
          <Input value={uploadMbps} onChange={setUploadMbps} type="number" min={1} max={10000} />
        </Field>
      </Panel>

      <Panel
        title="估算结果"
        action={
          <span className={`chip ${verdict.tone === 'ok' ? 'chip-ok' : ''}`}>{verdict.text}</span>
        }
      >
        <table className="data-table">
          <tbody>
            <tr>
              <th>视频码率</th>
              <td>{Math.round(computed.video)} kbps</td>
              <th>总码率</th>
              <td>{Math.round(computed.totalKbps)} kbps</td>
            </tr>
            <tr>
              <th>估计体积</th>
              <td>{fmtSize(computed.bytes)}</td>
              <th>每小时</th>
              <td>{fmtSize(computed.perHourBytes)}</td>
            </tr>
            <tr>
              <th>建议码率</th>
              <td>{Math.round(computed.recommendedKbps)} kbps</td>
              <th>实际 / 建议</th>
              <td>{computed.ratio.toFixed(2)} ×</td>
            </tr>
          </tbody>
        </table>
        <ResultBox value={summary} rows={10} />
      </Panel>

      <Panel title="常用码率参考">
        <table className="data-table">
          <thead>
            <tr>
              <th>分辨率</th>
              <th>H.264</th>
              <th>H.265</th>
              <th>AV1</th>
              <th>场景</th>
            </tr>
          </thead>
          <tbody>
            {[
              ['1080p30', '4–8 Mbps', '2.5–5 Mbps', '2–4 Mbps', '网课、录屏、B 站投稿'],
              ['1080p60', '6–12 Mbps', '4–7 Mbps', '3–6 Mbps', '游戏录屏、运动画面'],
              ['1440p30', '9–16 Mbps', '5–10 Mbps', '4–8 Mbps', '高清演示'],
              ['4K30', '25–45 Mbps', '12–22 Mbps', '9–18 Mbps', '航拍、影视素材'],
              ['4K60', '40–70 Mbps', '20–35 Mbps', '15–28 Mbps', '高帧率 4K'],
              ['竖屏 1080p30', '3–6 Mbps', '2–4 Mbps', '1.5–3 Mbps', '短视频平台'],
            ].map(row => (
              <tr key={row[0]}>
                {row.map((cell, index) => (
                  <td key={index}>{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>体积 = 总码率 × 时长 ÷ 8，实际文件会因容器封装与关键帧略大 1%–3%。</li>
          <li>「每像素每帧比特数」（bpp）低于 0.03 基本必糊，0.05–0.1 是常见甜区，屏幕录制可以更低。</li>
          <li>平台二次转码（B 站、抖音）会再压一遍，投稿码率给到建议值上限更稳妥。</li>
          <li>H.265 / AV1 省码率但兼容性差，网页播放要准备 H.264 兜底。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
