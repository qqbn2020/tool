import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const escapeAttr = (text: string) => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

export default function HtmlVideoEmbedTool() {
  const [mp4, setMp4] = useState('https://example.com/video.mp4')
  const [webm, setWebm] = useState('')
  const [poster, setPoster] = useState('https://example.com/poster.jpg')
  const [width, setWidth] = useState('640')
  const [controls, setControls] = useState(true)
  const [autoplay, setAutoplay] = useState(false)
  const [muted, setMuted] = useState<'on' | 'off'>('on')
  const [loop, setLoop] = useState(false)
  const [inline, setInline] = useState<'on' | 'off'>('on')
  const [preload, setPreload] = useState('metadata')
  const [track, setTrack] = useState('')
  const toast = useToast()

  const code = useMemo(() => {
    const attrs: string[] = []
    if (controls) attrs.push('controls')
    if (autoplay) attrs.push('autoplay')
    if (autoplay && muted === 'on') attrs.push('muted')
    if (loop) attrs.push('loop')
    if (inline === 'on') attrs.push('playsinline')
    attrs.push(`preload="${preload}"`)
    if (poster.trim()) attrs.push(`poster="${escapeAttr(poster.trim())}"`)
    if (width.trim()) attrs.push(`width="${width.trim()}"`)
    attrs.push('style="max-width:100%;height:auto"')

    const lines: string[] = []
    lines.push(`<video ${attrs.join(' ')}>`)
    if (webm.trim()) lines.push(`  <source src="${escapeAttr(webm.trim())}" type="video/webm" />`)
    lines.push(`  <source src="${escapeAttr(mp4.trim())}" type="video/mp4" />`)
    if (track.trim()) lines.push(`  <track kind="subtitles" src="${escapeAttr(track.trim())}" srclang="zh" label="中文" default />`)
    lines.push('  你的浏览器不支持 video 标签。')
    lines.push('</video>')
    return lines.join('\n')
  }, [mp4, webm, poster, width, controls, autoplay, muted, loop, inline, preload, track])

  return (
    <ToolLayout
      title="视频标签生成"
      description="生成 HTML5 video 标签：多格式 source 按顺序回退，自动播放必须同时静音才被浏览器允许，附字幕 track 与封面 poster。"
    >
      <Panel title="源">
        <Field label="MP4 地址">
          <Input value={mp4} onChange={setMp4} placeholder="https://example.com/video.mp4" />
        </Field>
        <Field label="WebM 地址" hint="可选，放在 MP4 前面可获得更好的压缩率">
          <Input value={webm} onChange={setWebm} placeholder="https://example.com/video.webm" />
        </Field>
        <div className="grid2">
          <Field label="封面图 poster">
            <Input value={poster} onChange={setPoster} placeholder="https://example.com/poster.jpg" />
          </Field>
          <Field label="宽度">
            <Input value={width} onChange={setWidth} type="number" min={0} step={10} />
          </Field>
        </div>
        <Field label="字幕文件（.vtt）" hint="可选，WebVTT 格式">
          <Input value={track} onChange={setTrack} placeholder="https://example.com/sub.vtt" />
        </Field>
      </Panel>

      <Panel title="行为">
        <div className="row" style={{ flexWrap: 'wrap', gap: 12 }}>
          <label className="chip" style={{ cursor: 'pointer' }}>
            <input type="checkbox" checked={controls} onChange={event => setControls(event.target.checked)} style={{ marginRight: 6 }} />
            显示控制条
          </label>
          <label className="chip" style={{ cursor: 'pointer' }}>
            <input type="checkbox" checked={autoplay} onChange={event => setAutoplay(event.target.checked)} style={{ marginRight: 6 }} />
            自动播放
          </label>
          <label className="chip" style={{ cursor: 'pointer' }}>
            <input type="checkbox" checked={loop} onChange={event => setLoop(event.target.checked)} style={{ marginRight: 6 }} />
            循环
          </label>
        </div>
        <div className="grid2">
          <Field label="静音" hint="自动播放时浏览器要求静音">
            <Segmented
              value={muted}
              onChange={value => setMuted(value as 'on' | 'off')}
              options={[
                { value: 'on', label: '静音' },
                { value: 'off', label: '有声' },
              ]}
            />
          </Field>
          <Field label="内联播放（iOS）">
            <Segmented
              value={inline}
              onChange={value => setInline(value as 'on' | 'off')}
              options={[
                { value: 'on', label: 'playsinline' },
                { value: 'off', label: '全屏' },
              ]}
            />
          </Field>
        </div>
        <Field label="预加载">
          <Segmented
            value={preload}
            onChange={setPreload}
            options={[
              { value: 'none', label: 'none' },
              { value: 'metadata', label: 'metadata' },
              { value: 'auto', label: 'auto' },
            ]}
          />
        </Field>
      </Panel>

      <Panel
        title="代码"
        action={
          <Button
            onClick={() => {
              void copyText(code)
              toast('已复制', 'success')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={code} rows={12} />
      </Panel>

      <Panel title="提示">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>自动播放不带 muted 会被 Chrome / Safari 直接拦截，这是浏览器策略，不是代码错误。</li>
          <li>跨域视频要加 `crossorigin` 才能在 canvas 里截帧；只播放不需要。</li>
          <li>iOS 上 `playsinline` 可避免进入全屏；否则只能全屏播放。</li>
          <li>多格式 source 会按顺序尝试，浏览器选第一个能解码的。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
