import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, ResultBox, Select, TextBox } from '../../shared/components/Controls'

type Freq = 'always' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'never'

export default function SitemapGenTool() {
  const [urls, setUrls] = useState('https://example.com/\nhttps://example.com/about\nhttps://example.com/blog')
  const [freq, setFreq] = useState<Freq>('weekly')
  const [priority, setPriority] = useState('0.8')
  const [lastmod, setLastmod] = useState(() => new Date().toISOString().slice(0, 10))

  const out = useMemo(() => {
    const list = urls
      .split(/\s+/)
      .map((item) => item.trim())
      .filter(Boolean)
    const invalid = list.filter((item) => !/^https?:\/\/[^\s]+$/i.test(item))
    const valid = list.filter((item) => /^https?:\/\/[^\s]+$/i.test(item))
    const origin = valid[0] ? new URL(valid[0]).origin : 'https://example.com'

    const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${valid
  .map(
    (url) => `  <url>
    <loc>${url.replace(/&/g, '&amp;')}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${freq}</changefreq>
    <priority>${priority}</priority>
  </url>`,
  )
  .join('\n')}
</urlset>`

    const robots = `User-agent: *
Allow: /
Disallow: /admin/
Disallow: /*?*

Sitemap: ${origin}/sitemap.xml`
    return { list, valid, invalid, sitemap, robots, origin }
  }, [freq, lastmod, priority, urls])

  return (
    <ToolLayout title="sitemap 与 robots 生成" description="sitemap 单文件上限 5 万个 URL / 50MB；超过就得切分片并在 sitemap index 里引用">
      <Panel title="页面">
        <Field label="URL 列表" hint="每行一个，必须带 https:// 或 http://">
          <TextBox value={urls} onChange={setUrls} rows={7} />
        </Field>
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'flex-end', marginTop: 12 }}>
          <Field label="lastmod" inline hint="YYYY-MM-DD">
            <Input value={lastmod} onChange={setLastmod} ariaLabel="lastmod" style={{ width: 150 }} />
          </Field>
          <Field label="changefreq" inline>
            <Select
              value={freq}
              onChange={(value) => setFreq(value as Freq)}
              options={[
                { value: 'always', label: 'always' },
                { value: 'hourly', label: 'hourly' },
                { value: 'daily', label: 'daily' },
                { value: 'weekly', label: 'weekly' },
                { value: 'monthly', label: 'monthly' },
                { value: 'yearly', label: 'yearly' },
                { value: 'never', label: 'never' },
              ]}
              ariaLabel="changefreq"
            />
          </Field>
          <Field label="priority" inline hint="0.0–1.0">
            <Input value={priority} onChange={setPriority} ariaLabel="priority" style={{ width: 100 }} />
          </Field>
          <div className="chip mono">{out.valid.length} 条有效</div>
          {out.invalid.length > 0 && <div className="chip" style={{ color: 'var(--danger)' }}>{out.invalid.length} 条格式不对</div>}
        </div>
      </Panel>

      <Panel title="sitemap.xml">
        <ResultBox value={out.sitemap} rows={16} />
      </Panel>

      <Panel title="robots.txt">
        <ResultBox value={out.robots} rows={8} />
      </Panel>

      <Panel title="提交与注意事项">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, fontSize: 13, lineHeight: 1.9 }}>
          <li>Google 用 Search Console 提交 <span className="mono">/sitemap.xml</span>；百度用「普通收录 - sitemap」，国内还需 ICP 备案页可访问。</li>
          <li>robots 里的 <span className="mono">Disallow: /*?*</span> 会屏蔽所有带参数的 URL，若列表页靠参数分页（?page=2）请改成只屏蔽特定参数。</li>
          <li>robots.txt 不是安全措施：它只能请求爬虫不要抓，敏感目录必须靠鉴权。</li>
          <li>出现 404 的死链别放进 sitemap，否则会拉低整站抓取信任度；上站前先批量探活。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
