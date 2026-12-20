import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const RATIOS: Array<{ value: string; label: string; ratio: string }> = [
  { value: '56.25', label: '16:9', ratio: '56.25%' },
  { value: '75', label: '4:3', ratio: '75%' },
  { value: '100', label: '1:1', ratio: '100%' },
  { value: '150', label: '2:3 竖屏', ratio: '150%' },
]

const escapeAttr = (text: string) => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

const youtubeId = (url: string) => {
  const match = /(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([\w-]{6,})/.exec(url)
  return match ? match[1] : ''
}

const biliId = (url: string) => {
  const match = /(BV[\w]+)/.exec(url)
  return match ? match[1] : ''
}

export default function IframeEmbedGenTool() {
  const [mode, setMode] = useState<'generic' | 'youtube' | 'bilibili'>('generic')
  const [url, setUrl] = useState('https://example.com/embed')
  const [title, setTitle] = useState('嵌入内容')
  const [ratio, setRatio] = useState('56.25')
  const [lazy, setLazy] = useState<'on' | 'off'>('on')
  const [allowFull, setAllowFull] = useState<'on' | 'off'>('on')
  const [sandbox, setSandbox] = useState<'none' | 'strict' | 'scripts'>('none')
  const toast = useToast()

  const src = useMemo(() => {
    if (mode === 'youtube') {
      const id = youtubeId(url) || url
      return id.startsWith('http') ? url : `https://www.youtube.com/embed/${id}`
    }
    if (mode === 'bilibili') {
      const bvid = biliId(url) || url
      return bvid.startsWith('http') ? url : `https://player.bilibili.com/player.html?bvid=${bvid}&autoplay=0`
    }
    return url
  }, [mode, url])

  const code = useMemo(() => {
    const attrs: string[] = [`src="${escapeAttr(src)}"`, `title="${escapeAttr(title)}"`]
    if (lazy === 'on') attrs.push('loading="lazy"', 'referrerpolicy="no-referrer-when-downgrade"')
    if (allowFull === 'on') attrs.push('allowfullscreen')
    if (mode !== 'generic') attrs.push('allow="accelerometer; autoplay; clipboard-write; encrypted-media; picture-in-picture"')
    if (sandbox !== 'none') {
      attrs.push(`sandbox="${sandbox === 'strict' ? '' : 'allow-scripts allow-same-origin allow-popups'}"`)
    }
    attrs.push('style="border:0;width:100%;height:100%;display:block"')

    const padding = RATIOS.find(item => item.value === ratio) ?? RATIOS[0]
    return [
      `<!-- 响应式容器：宽高比 ${padding.label} -->`,
      '<div style="position:relative;width:100%;padding-top:' + padding.ratio + ';border-radius:12px;overflow:hidden">',
      `  <iframe ${attrs.join(' ')}></iframe>`,
      '</div>',
      '',
      `<!-- 固定尺寸写法 -->`,
      `<iframe ${attrs.filter(attr => !attr.startsWith('style')).join(' ')} width="640" height="${Math.round(640 * (Number(padding.value) / 100))}" style="border:0"></iframe>`,
    ].join('\n')
  }, [src, title, lazy, allowFull, mode, sandbox, ratio])

  return (
    <ToolLayout
      title="网页嵌入代码生成"
      description="生成响应式 iframe 嵌入代码，支持普通网页、YouTube 与 B 站视频；宽高比用 padding-top 撑开，移动端不会塌陷。"
    >
      <Panel title="来源">
        <Field label="类型">
          <Segmented
            value={mode}
            onChange={value => setMode(value as 'generic' | 'youtube' | 'bilibili')}
            options={[
              { value: 'generic', label: '普通网页' },
              { value: 'youtube', label: 'YouTube' },
              { value: 'bilibili', label: 'B 站' },
            ]}
          />
        </Field>
        <Field
          label={mode === 'generic' ? '嵌入地址' : '视频链接或 ID'}
          hint={mode === 'youtube' ? '可直接粘贴 watch / youtu.be 链接，会自动提取视频 ID' : mode === 'bilibili' ? '粘贴含 BV 号的链接即可' : '目标页面需允许被 iframe 引用（无 X-Frame-Options 限制）'}
        >
          <Input value={url} onChange={setUrl} placeholder={mode === 'youtube' ? 'https://www.youtube.com/watch?v=xxxx' : 'https://example.com/embed'} />
        </Field>
        <Field label="标题（无障碍必填）">
          <Input value={title} onChange={setTitle} placeholder="嵌入内容" />
        </Field>
      </Panel>

      <Panel title="选项">
        <div className="grid2">
          <Field label="宽高比">
            <Segmented
              value={ratio}
              onChange={setRatio}
              options={RATIOS.map(item => ({ value: item.value, label: item.label }))}
            />
          </Field>
          <Field label="懒加载">
            <Segmented
              value={lazy}
              onChange={value => setLazy(value as 'on' | 'off')}
              options={[
                { value: 'on', label: 'loading=lazy' },
                { value: 'off', label: '立即加载' },
              ]}
            />
          </Field>
          <Field label="全屏">
            <Segmented
              value={allowFull}
              onChange={value => setAllowFull(value as 'on' | 'off')}
              options={[
                { value: 'on', label: '允许' },
                { value: 'off', label: '不允许' },
              ]}
            />
          </Field>
          <Field label="sandbox" hint="严格模式禁止脚本，适合纯展示内容">
            <Segmented
              value={sandbox}
              onChange={value => setSandbox(value as 'none' | 'strict' | 'scripts')}
              options={[
                { value: 'none', label: '不加' },
                { value: 'strict', label: '严格' },
                { value: 'scripts', label: '允许脚本' },
              ]}
            />
          </Field>
        </div>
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

      <Panel title="注意">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>目标站点若返回 `X-Frame-Options: DENY` 或 CSP `frame-ancestors`，iframe 会空白，这是对方的策略。</li>
          <li>iframe 里的页面拿不到父页面的 cookie，跨域也无法直接读 DOM，需要 postMessage 通信。</li>
          <li>`sandbox` 为空字符串时是最严格模式：禁止脚本、表单与同源，很多第三方页面会直接白屏。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
