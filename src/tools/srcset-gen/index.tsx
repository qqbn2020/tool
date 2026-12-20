import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const WIDTH_PRESETS: Record<string, number[]> = {
  '640/1280/1920': [640, 1280, 1920],
  '480/960/1440/1920': [480, 960, 1440, 1920],
  '手机+桌面': [360, 750, 1080, 1920],
  '方形三档': [400, 800, 1200],
}

export default function SrcsetGenTool() {
  const [base, setBase] = useState('https://cdn.example.com/img/cover')
  const [ext, setExt] = useState('jpg')
  const [preset, setPreset] = useState('640/1280/1920')
  const [sizes, setSizes] = useState('(max-width: 700px) 100vw, 700px')
  const [alt, setAlt] = useState('封面图')
  const [webp, setWebp] = useState<'on' | 'off'>('on')
  const toast = useToast()

  const widths = WIDTH_PRESETS[preset] ?? WIDTH_PRESETS['640/1280/1920']

  const srcset = useMemo(() => widths.map(width => `${base}-${width}.${ext} ${width}w`).join(', '), [widths, base, ext])
  const srcsetWebp = useMemo(() => widths.map(width => `${base}-${width}.webp ${width}w`).join(', '), [widths, base])

  const code = useMemo(() => {
    const lines: string[] = []
    lines.push(`<!-- 1x 兜底，srcset 按视口宽度选源 -->`)
    lines.push(`<img`)
    lines.push(`  src="${base}-${widths[Math.min(1, widths.length - 1)]}.${ext}"`)
    lines.push(`  srcset="${srcset}"`)
    lines.push(`  sizes="${sizes}"`)
    lines.push(`  alt="${alt}"`)
    lines.push(`  loading="lazy"`)
    lines.push(`  decoding="async"`)
    lines.push(`  width="${widths[widths.length - 1]}"`)
    lines.push(`  height="${Math.round((widths[widths.length - 1] * 2) / 3)}"`)
    lines.push(`/>`)
    if (webp === 'on') {
      lines.push('')
      lines.push('<!-- 优先 WebP，不支持时回退原格式 -->')
      lines.push('<picture>')
      lines.push(`  <source type="image/webp" srcset="${srcsetWebp}" sizes="${sizes}" />`)
      lines.push(`  <img src="${base}-${widths[Math.min(1, widths.length - 1)]}.${ext}" srcset="${srcset}" sizes="${sizes}" alt="${alt}" loading="lazy" />`)
      lines.push('</picture>')
    }
    lines.push('')
    lines.push('<!-- 需要 1x/2x 固定密度时改用：')
    lines.push(`     srcset="${base}-${widths[0]}.${ext} 1x, ${base}-${widths[widths.length - 1]}.${ext} 2x" -->`)
    return lines.join('\n')
  }, [base, ext, widths, srcset, srcsetWebp, sizes, alt, webp])

  return (
    <ToolLayout
      title="响应式图片 srcset"
      description="按宽度生成 srcset / sizes 与 picture 代码，浏览器会按视口与 DPR 挑最小够用的那张，避免手机上加载 1920 宽的图。"
    >
      <Panel title="图片">
        <Field label="文件名前缀" hint="会拼成 前缀-宽度.扩展名，例如 cover-640.jpg">
          <Input value={base} onChange={setBase} placeholder="https://cdn.example.com/img/cover" />
        </Field>
        <div className="grid2">
          <Field label="扩展名">
            <Segmented
              value={ext}
              onChange={setExt}
              options={[
                { value: 'jpg', label: 'jpg' },
                { value: 'png', label: 'png' },
                { value: 'avif', label: 'avif' },
              ]}
            />
          </Field>
          <Field label="宽度档位">
            <Segmented
              value={preset}
              onChange={setPreset}
              options={Object.keys(WIDTH_PRESETS).map(key => ({ value: key, label: key }))}
            />
          </Field>
          <Field label="sizes" hint="告诉浏览器图片在布局中的实际宽度">
            <Input value={sizes} onChange={setSizes} placeholder="(max-width: 700px) 100vw, 700px" />
          </Field>
          <Field label="alt">
            <Input value={alt} onChange={setAlt} placeholder="封面图" />
          </Field>
        </div>
        <Field label="附加 WebP 版本">
          <Segmented
            value={webp}
            onChange={value => setWebp(value as 'on' | 'off')}
            options={[
              { value: 'on', label: '生成 picture' },
              { value: 'off', label: '只要 img' },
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
        <ResultBox value={code} rows={16} />
      </Panel>

      <Panel title="要点">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>`srcset` 里的 `640w` 是图片真实宽度，浏览器结合 `sizes` 算出需要的显示宽度，再乘 DPR 去挑图。</li>
          <li>不写 `sizes` 默认按 `100vw` 处理，桌面端会被判成很宽而总是取最大图。</li>
          <li>`picture` 里的 `source` 顺序有意义：先写的 WebP / AVIF 优先，最后的 `img` 是兜底。</li>
          <li>写死 width / height 能避免图片加载时的布局跳动（CLS）。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
