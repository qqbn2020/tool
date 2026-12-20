import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const escapeAttr = (text: string): string => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

export default function HtmlMetaTool() {
  const [title, setTitle] = useState('ToolHub · 纯前端在线工具箱')
  const [desc, setDesc] = useState('217 个开发者与日常小工具，全部在浏览器本地运行，数据不上传。')
  const [url, setUrl] = useState('https://qqbn2020.github.io/tool/')
  const [image, setImage] = useState('https://qqbn2020.github.io/tool/og.png')
  const [site, setSite] = useState('ToolHub')
  const [locale, setLocale] = useState('zh_CN')
  const [card, setCard] = useState<'summary_large_image' | 'summary'>('summary_large_image')
  const [jsonLd, setJsonLd] = useState<'none' | 'website' | 'article'>('website')
  const toast = useToast()

  const out = useMemo(() => {
    const t = escapeAttr(title.trim())
    const d = escapeAttr(desc.trim())
    const u = escapeAttr(url.trim())
    const img = escapeAttr(image.trim())
    const lines: string[] = [
      `<title>${t}</title>`,
      `<meta name="description" content="${d}">`,
      `<link rel="canonical" href="${u}">`,
      '',
      `<meta property="og:type" content="${jsonLd === 'article' ? 'article' : 'website'}">`,
      `<meta property="og:title" content="${t}">`,
      `<meta property="og:description" content="${d}">`,
      `<meta property="og:url" content="${u}">`,
      `<meta property="og:site_name" content="${escapeAttr(site.trim())}">`,
      `<meta property="og:locale" content="${locale}">`,
      `<meta property="og:image" content="${img}">`,
      `<meta property="og:image:width" content="1200">`,
      `<meta property="og:image:height" content="630">`,
      '',
      `<meta name="twitter:card" content="${card}">`,
      `<meta name="twitter:title" content="${t}">`,
      `<meta name="twitter:description" content="${d}">`,
      `<meta name="twitter:image" content="${img}">`,
    ]
    if (jsonLd !== 'none') {
      const schema =
        jsonLd === 'website'
          ? {
              '@context': 'https://schema.org',
              '@type': 'WebSite',
              name: site.trim(),
              url: url.trim(),
              description: desc.trim(),
            }
          : {
              '@context': 'https://schema.org',
              '@type': 'Article',
              headline: title.trim(),
              description: desc.trim(),
              image: [image.trim()],
              mainEntityOfPage: url.trim(),
            }
      lines.push('', '<script type="application/ld+json">', JSON.stringify(schema, null, 2), '</script>')
    }
    return lines.join('\n')
  }, [title, desc, url, image, site, locale, card, jsonLd])

  const titleLen = title.trim().length
  const descLen = desc.trim().length
  const titleHint = titleLen === 0 ? '必填' : titleLen > 60 ? `偏长（${titleLen} 字符，搜索结果通常显示 30–60 个汉字宽度）` : `合适（${titleLen} 字符）`
  const descHint = descLen === 0 ? '建议填写' : descLen > 160 ? `偏长（${descLen}，建议 ≤ 160）` : `合适（${descLen} 字符）`

  return (
    <ToolLayout title="社交卡片 Meta 生成" description="分享到微信、X、Telegram 时那张卡片的标题图描述，全在这一段标签里">
      <Panel title="内容">
        <div className="grid2" style={{ gap: 12 }}>
          <Field label={`标题 · ${titleHint}`}>
            <Input value={title} onChange={setTitle} ariaLabel="标题" />
          </Field>
          <Field label="站点名">
            <Input value={site} onChange={setSite} ariaLabel="站点名" />
          </Field>
        </div>
        <Field label={`描述 · ${descHint}`}>
          <TextBox value={desc} onChange={setDesc} rows={2} />
        </Field>
        <div className="grid2" style={{ gap: 12 }}>
          <Field label="页面地址（canonical）">
            <Input value={url} onChange={setUrl} ariaLabel="页面地址" />
          </Field>
          <Field label="分享图（建议 1200×630）">
            <Input value={image} onChange={setImage} ariaLabel="分享图" />
          </Field>
        </div>
        <div className="row" style={{ marginTop: 12, gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          <Segmented
            value={card}
            onChange={(value) => setCard(value as 'summary_large_image' | 'summary')}
            options={[
              { value: 'summary_large_image', label: '大图卡片' },
              { value: 'summary', label: '小图卡片' },
            ]}
          />
          <Segmented
            value={jsonLd}
            onChange={(value) => setJsonLd(value as 'none' | 'website' | 'article')}
            options={[
              { value: 'website', label: 'JSON-LD 网站' },
              { value: 'article', label: 'JSON-LD 文章' },
              { value: 'none', label: '不要' },
            ]}
          />
          <Field label="locale" inline>
            <Input value={locale} onChange={setLocale} ariaLabel="locale" />
          </Field>
        </div>
      </Panel>

      <Panel
        title="预览"
        action={<Button variant="ghost" onClick={() => copyText(out).then((ok) => toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error'))}>复制片段</Button>}
      >
        <div style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', overflow: 'hidden', background: '#f1f5f9', maxWidth: 560 }}>
          <div style={{ height: card === 'summary_large_image' ? 160 : 80, background: 'linear-gradient(135deg, #6d28d9, #0891b2)' }} />
          <div style={{ padding: '10px 14px', color: '#0f172a' }}>
            <div className="faint" style={{ fontSize: 11.5, textTransform: 'uppercase', letterSpacing: 0.5 }}>{url.replace(/^https?:\/\//, '').split('/')[0]}</div>
            <div style={{ fontWeight: 600, fontSize: 14.5, marginTop: 2 }}>{title || '（标题）'}</div>
            <div style={{ fontSize: 12.5, color: '#475569', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{desc || '（描述）'}</div>
          </div>
        </div>
      </Panel>

      <Panel title="HTML 片段">
        <ResultBox value={out} rows={20} />
        <p className="faint" style={{ marginTop: 10, lineHeight: 1.8 }}>
          微信读 <code className="mono">og:title</code> 与 <code className="mono">og:image</code>，X 读 twitter 系列但会回退到 og；
          分享图必须是绝对地址，且部分平台不支持 webp。改了 meta 之后各平台有缓存，需要重新抓取刷新。
        </p>
      </Panel>
    </ToolLayout>
  )
}
