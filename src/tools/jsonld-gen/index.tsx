import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

type Kind = 'article' | 'product' | 'faq' | 'organization' | 'breadcrumb'

const FIELDS: Record<Kind, Array<{ key: string; label: string; placeholder: string; required?: boolean }>> = {
  article: [
    { key: 'headline', label: '标题', placeholder: '文章标题', required: true },
    { key: 'author', label: '作者', placeholder: '张三', required: true },
    { key: 'datePublished', label: '发布时间', placeholder: '2026-12-20' },
    { key: 'image', label: '配图地址', placeholder: 'https://example.com/cover.jpg' },
    { key: 'description', label: '摘要', placeholder: '一段 150 字以内的摘要' },
  ],
  product: [
    { key: 'name', label: '商品名', placeholder: '降噪耳机', required: true },
    { key: 'image', label: '主图地址', placeholder: 'https://example.com/p.jpg' },
    { key: 'description', label: '描述', placeholder: '产品卖点' },
    { key: 'price', label: '价格', placeholder: '899' },
    { key: 'currency', label: '币种', placeholder: 'CNY' },
    { key: 'availability', label: '库存状态', placeholder: 'InStock' },
  ],
  faq: [
    { key: 'q1', label: '问题 1', placeholder: '支持退款吗？', required: true },
    { key: 'a1', label: '答案 1', placeholder: '7 天内可退。', required: true },
    { key: 'q2', label: '问题 2', placeholder: '多久发货？' },
    { key: 'a2', label: '答案 2', placeholder: '48 小时内。' },
  ],
  organization: [
    { key: 'name', label: '组织名', placeholder: '某某科技', required: true },
    { key: 'url', label: '官网', placeholder: 'https://example.com', required: true },
    { key: 'logo', label: 'Logo 地址', placeholder: 'https://example.com/logo.png' },
    { key: 'phone', label: '电话', placeholder: '+86-400-000-0000' },
  ],
  breadcrumb: [
    { key: 'names', label: '层级名称', placeholder: '首页, 教程, 这里' },
    { key: 'urls', label: '层级链接', placeholder: 'https://example.com/, https://example.com/t/, https://example.com/t/x' },
  ],
}

export default function JsonLdGenTool() {
  const [kind, setKind] = useState<Kind>('article')
  const [values, setValues] = useState<Record<string, string>>({})
  const [baseUrl, setBaseUrl] = useState('https://example.com/article/1')
  const toast = useToast()

  const fields = FIELDS[kind]
  const set = (key: string, value: string) => setValues(prev => ({ ...prev, [key]: value }))

  const built = useMemo(() => {
    const get = (key: string) => (values[key] ?? '').trim()
    if (kind === 'article') {
      const data: Record<string, unknown> = {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: get('headline') || '文章标题',
        author: { '@type': 'Person', name: get('author') || '作者' },
        datePublished: get('datePublished') || new Date().toISOString().slice(0, 10),
        mainEntityOfPage: baseUrl,
      }
      if (get('image')) data.image = [get('image')]
      if (get('description')) data.description = get('description')
      return data
    }
    if (kind === 'product') {
      const data: Record<string, unknown> = {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: get('name') || '商品名',
      }
      if (get('image')) data.image = [get('image')]
      if (get('description')) data.description = get('description')
      const price = get('price')
      if (price) {
        data.offers = {
          '@type': 'Offer',
          price,
          priceCurrency: get('currency') || 'CNY',
          availability: `https://schema.org/${get('availability') || 'InStock'}`,
          url: baseUrl,
        }
      }
      return data
    }
    if (kind === 'faq') {
      const items: Array<{ '@type': string; name: string; acceptedAnswer: { '@type': string; text: string } }> = []
      for (const index of [1, 2]) {
        const q = get(`q${index}`)
        const a = get(`a${index}`)
        if (q && a) items.push({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })
      }
      return { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: items }
    }
    if (kind === 'organization') {
      const data: Record<string, unknown> = {
        '@context': 'https://schema.org',
        '@type': 'Organization',
        name: get('name') || '组织名',
        url: get('url') || baseUrl,
      }
      if (get('logo')) data.logo = get('logo')
      if (get('phone')) data.contactPoint = { '@type': 'ContactPoint', telephone: get('phone'), contactType: 'customer service' }
      return data
    }
    const names = (get('names') || '首页').split(',').map(item => item.trim()).filter(Boolean)
    const urls = (get('urls') || baseUrl).split(',').map(item => item.trim()).filter(Boolean)
    return {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: names.map((name, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name,
        item: urls[index] ?? baseUrl,
      })),
    }
  }, [kind, values, baseUrl])

  const json = useMemo(() => JSON.stringify(built, null, 2), [built])
  const snippet = useMemo(() => `<script type="application/ld+json">\n${json}\n</script>`, [json])

  const problems = useMemo(() => {
    const get = (key: string) => (values[key] ?? '').trim()
    const list: string[] = []
    for (const field of fields) {
      if (field.required && !get(field.key)) list.push(`缺少「${field.label}」`)
    }
    return list
  }, [fields, values])

  return (
    <ToolLayout
      title="JSON-LD 结构化数据"
      description="生成 schema.org 的 JSON-LD 片段，贴进页面 head 就能让搜索引擎识别文章、商品、FAQ、组织与面包屑。字段名严格按 schema.org 规范。"
    >
      <Panel title="类型">
        <Segmented
          value={kind}
          onChange={value => setKind(value as Kind)}
          options={[
            { value: 'article', label: '文章' },
            { value: 'product', label: '商品' },
            { value: 'faq', label: 'FAQ' },
            { value: 'organization', label: '组织' },
            { value: 'breadcrumb', label: '面包屑' },
          ]}
        />
        <div style={{ marginTop: 12 }}>
          <Field label="页面地址">
            <Input value={baseUrl} onChange={setBaseUrl} placeholder="https://example.com/article/1" />
          </Field>
        </div>
        <div className="grid2">
          {fields.map(field => (
            <Field key={field.key} label={field.label + (field.required ? ' *' : '')}>
              <Input
                value={values[field.key] ?? ''}
                onChange={value => set(field.key, value)}
                placeholder={field.placeholder}
                ariaLabel={field.label}
              />
            </Field>
          ))}
        </div>
        {problems.length > 0 && (
          <div style={{ marginTop: 10, color: 'var(--warning)' }}>{problems.join('；')}</div>
        )}
      </Panel>

      <Panel
        title="JSON-LD"
        action={
          <Button
            onClick={() => {
              void copyText(snippet)
              toast('已复制 script 片段', 'success')
            }}
          >
            复制 script
          </Button>
        }
      >
        <ResultBox value={json} rows={16} />
      </Panel>

      <Panel title="整段代码">
        <TextBox value={snippet} onChange={() => undefined} rows={8} />
        <div className="faint" style={{ marginTop: 8 }}>
          验收方式：Google 富媒体搜索结果测试 → 粘贴页面 URL，看类型是否被识别、有无必填字段告警。
        </div>
      </Panel>
    </ToolLayout>
  )
}
