import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const medias = ['cpc', 'social', 'email', 'display', 'referral', 'organic', 'video', 'qr', 'offline']

export default function UtmBuilderTool() {
  const [base, setBase] = useState('https://qqbn2020.github.io/tool/')
  const [source, setSource] = useState('wechat')
  const [medium, setMedium] = useState('social')
  const [campaign, setCampaign] = useState('launch_2026q4')
  const [term, setTerm] = useState('')
  const [content, setContent] = useState('banner_top')
  const toast = useToast()

  const out = useMemo(() => {
    const issues: string[] = []
    let url: URL | null = null
    try {
      url = new URL(base.trim())
    } catch {
      return { value: '', issues: ['基础地址不合法，需要带 http(s)://'] }
    }
    for (const [label, value] of [['source', source], ['medium', medium.trim().toLowerCase()], ['campaign', campaign]] as const) {
      if (!value.trim()) issues.push(`utm_${label} 不能为空`)
      if (/[A-Z]/.test(value)) issues.push(`utm_${label} 建议全小写（当前 ${value}）`)
      if (/\s/.test(value)) issues.push(`utm_${label} 含空格，会被编码成 %20，建议用下划线`)
      if (/[一-龥]/.test(value)) issues.push(`utm_${label} 含中文，部分分析工具统计会乱码，建议用英文`)
    }
    if (medium && !medias.includes(medium.trim().toLowerCase())) issues.push(`medium 用非常见值（${medium}），GA4 归因可能落到 unassigned`)
    url.searchParams.set('utm_source', source.trim())
    url.searchParams.set('utm_medium', medium.trim().toLowerCase())
    url.searchParams.set('utm_campaign', campaign.trim())
    if (term.trim()) url.searchParams.set('utm_term', term.trim())
    if (content.trim()) url.searchParams.set('utm_content', content.trim())
    return { value: url.toString(), issues }
  }, [base, source, medium, campaign, term, content])

  return (
    <ToolLayout title="UTM 推广链接生成" description="渠道数据对不上往往是 utm 拼错了：大小写混用、中文、空格都会让 GA 分家">
      <Panel title="参数">
        <Field label="落地页地址">
          <Input value={base} onChange={setBase} ariaLabel="落地页" />
        </Field>
        <div className="grid2" style={{ gap: 12 }}>
          <Field label="utm_source（来源）" hint="wechat / weibo / douyin / newsletter">
            <Input value={source} onChange={setSource} ariaLabel="来源" />
          </Field>
          <Field label="utm_medium（媒介）" hint={medias.join(' / ')}>
            <Input value={medium} onChange={setMedium} ariaLabel="媒介" />
          </Field>
          <Field label="utm_campaign（活动）" hint="统一命名，如 launch_2026q4">
            <Input value={campaign} onChange={setCampaign} ariaLabel="活动" />
          </Field>
          <Field label="utm_content（素材，可空）" hint="区分同活动的不同位位">
            <Input value={content} onChange={setContent} ariaLabel="素材" />
          </Field>
          <Field label="utm_term（关键词，可空）" hint="多为付费搜索用">
            <Input value={term} onChange={setTerm} ariaLabel="关键词" />
          </Field>
        </div>
      </Panel>

      <Panel
        title="生成链接"
        action={<Button variant="ghost" disabled={!out.value} onClick={() => copyText(out.value).then((ok) => toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error'))}>复制</Button>}
      >
        <ResultBox value={out.value || '基础地址不合法'} rows={3} />
        <table className="data-table" style={{ marginTop: 12 }}>
          <tbody>
            <tr>
              <td style={{ width: 150 }}>参数个数</td>
              <td className="mono">{out.value ? new URL(out.value).searchParams.size : 0}</td>
            </tr>
            <tr>
              <td>链接长度</td>
              <td className="mono">{out.value.length} 字符</td>
            </tr>
          </tbody>
        </table>
      </Panel>

      <Panel title={`检查 · ${out.issues.length ? `${out.issues.length} 条` : '通过'}`}>
        {out.issues.length === 0 ? (
          <p style={{ margin: 0, color: 'var(--success)', fontSize: 13.5 }}>命名规范，可以直接投放</p>
        ) : (
          <div className="stack" style={{ gap: 6 }}>
            {out.issues.map((issue) => (
              <div key={issue} style={{ fontSize: 13.5, lineHeight: 1.7, color: 'var(--warning)' }}>· {issue}</div>
            ))}
          </div>
        )}
        <p className="faint" style={{ marginTop: 12, lineHeight: 1.8 }}>
          五个参数里 source / medium / campaign 是必填，term 与 content 可选。
          GA4 把 source 与 medium 合成「会话来源 / 媒介」，同一个渠道写死一种写法（别一会 wechat 一会 WeChat），
          否则后台会拆成两个来源。
        </p>
      </Panel>
    </ToolLayout>
  )
}
