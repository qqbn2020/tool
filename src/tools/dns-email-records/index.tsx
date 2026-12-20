import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

type Provider = 'generic' | 'google' | 'tencent' | 'aliyun' | 'outlook'

export default function DnsEmailRecordsTool() {
  const [domain, setDomain] = useState('example.com')
  const [provider, setProvider] = useState<Provider>('generic')
  const [selector, setSelector] = useState('default')
  const [dkimKey, setDkimKey] = useState('MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8A...IDAQAB')
  const [policy, setPolicy] = useState<'none' | 'quarantine' | 'reject'>('quarantine')
  const [report, setReport] = useState('dmarc@example.com')
  const [spfInclude, setSpfInclude] = useState('_spf.google.com')
  const toast = useToast()

  const providerInfo = useMemo(() => {
    if (provider === 'google') return { mx: 'smtp.google.com', spf: '_spf.google.com', dkim: 'google' }
    if (provider === 'tencent') return { mx: 'mxbiz1.qq.com / mxbiz2.qq.com', spf: 'spf.mail.qq.com', dkim: 's1024' }
    if (provider === 'aliyun') return { mx: 'mx1.qiye.aliyun.com / mx2.qiye.aliyun.com', spf: 'spf.qiye.aliyun.com', dkim: 'aliyun' }
    if (provider === 'outlook') return { mx: 'example-com.mail.protection.outlook.com', spf: 'spf.protection.outlook.com', dkim: 'selector1' }
    return { mx: 'mail.example.com', spf: spfInclude, dkim: selector }
  }, [provider, spfInclude, selector])

  const records = useMemo(() => {
    const d = domain.trim() || 'example.com'
    const sel = (provider === 'generic' ? selector : providerInfo.dkim) || selector
    const include = provider === 'generic' ? spfInclude : providerInfo.spf
    const dkimValue = `v=DKIM1; k=rsa; p=${dkimKey.trim() || '公钥内容'}`
    const list: Array<{ type: string; host: string; value: string; note: string }> = []

    list.push({
      type: 'TXT',
      host: `@`,
      value: `v=spf1 include:${include} -all`,
      note: 'SPF：声明哪些服务器可以代发本站邮件。一个域名只能有一条 SPF，多条会直接判定失败。',
    })
    list.push({
      type: 'TXT',
      host: `${sel}._domainkey`,
      value: dkimValue,
      note: 'DKIM：用私钥给每封邮件签名，收件方取这条公钥验签，防止正文被改。',
    })
    list.push({
      type: 'TXT',
      host: `_dmarc`,
      value: `v=DMARC1; p=${policy}; rua=mailto:${report.trim() || `dmarc@${d}`}; pct=100; adkim=r; aspf=r`,
      note: 'DMARC：告诉收件方 SPF/DKIM 都不过时怎么处理这封信，并把汇总报告发给你。',
    })
    list.push({
      type: 'MX',
      host: '@',
      value: providerInfo.mx,
      note: 'MX：收信服务器地址，数字越小优先级越高。',
    })
    return list
  }, [domain, provider, providerInfo, selector, dkimKey, policy, report, spfInclude])

  const text = useMemo(() => {
    const lines: string[] = []
    lines.push(`# ${domain} 邮件 DNS 记录`)
    lines.push('')
    for (const record of records) {
      lines.push(`## ${record.type}  ${record.host}`)
      lines.push(record.value)
      lines.push(record.note)
      lines.push('')
    }
    lines.push('## 检查顺序')
    lines.push('1. dig TXT 域名  → 只应有 1 条 SPF 与 1 条 DMARC')
    lines.push('2. dig TXT 选择器._domainkey.域名 → 公钥可读、p= 后面是完整 base64')
    lines.push('3. 用 Gmail 收件查看「显示原始邮件」里的 Authentication-Results 三个字段是否都 pass')
    return lines.join('\n')
  }, [records, domain])

  return (
    <ToolLayout
      title="邮件 DNS 记录生成"
      description="生成 SPF / DKIM / DMARC 三条 TXT 与 MX 记录，邮件进垃圾箱时先照这个核对。记录值可直接粘贴到域名商 DNS 面板。"
    >
      <Panel title="域名与邮箱服务">
        <div className="grid2">
          <Field label="域名">
            <Input value={domain} onChange={setDomain} placeholder="example.com" />
          </Field>
          <Field label="发信服务">
            <Segmented
              value={provider}
              onChange={value => setProvider(value as Provider)}
              options={[
                { value: 'generic', label: '自建' },
                { value: 'google', label: 'Google' },
                { value: 'tencent', label: '腾讯' },
                { value: 'aliyun', label: '阿里' },
              ]}
            />
          </Field>
        </div>
        {provider === 'outlook' && <div className="faint">Outlook 记录已套用</div>}
        <div className="grid2">
          <Field label="DKIM 选择器" hint="常见 default / google / s1 / s1024">
            <Input value={selector} onChange={setSelector} placeholder="default" />
          </Field>
          <Field label="DMARC 策略">
            <Segmented
              value={policy}
              onChange={value => setPolicy(value as 'none' | 'quarantine' | 'reject')}
              options={[
                { value: 'none', label: 'none' },
                { value: 'quarantine', label: 'quarantine' },
                { value: 'reject', label: 'reject' },
              ]}
            />
          </Field>
          <Field label="报告接收邮箱">
            <Input value={report} onChange={setReport} placeholder="dmarc@example.com" />
          </Field>
          <Field label="SPF 额外 include" hint="自建服务器时填自己的发信服务域名">
            <Input value={spfInclude} onChange={setSpfInclude} placeholder="_spf.google.com" />
          </Field>
        </div>
        <Field label="DKIM 公钥（p= 后面的部分）">
          <Input value={dkimKey} onChange={setDkimKey} placeholder="MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8A..." />
        </Field>
      </Panel>

      <Panel title="记录">
        <table className="data-table">
          <thead>
            <tr>
              <th>类型</th>
              <th>主机记录</th>
              <th>值</th>
            </tr>
          </thead>
          <tbody>
            {records.map(record => (
              <tr key={`${record.type}-${record.host}`}>
                <td className="mono">{record.type}</td>
                <td className="mono">{record.host}</td>
                <td className="mono" style={{ wordBreak: 'break-all' }}>{record.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      <Panel
        title="全文"
        action={
          <Button
            onClick={() => {
              void copyText(text)
              toast('已复制', 'success')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={text} rows={18} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>SPF 里 `-all` 是硬失败，`~all` 是软失败；刚上线建议先用 `~all` 观察几天。</li>
          <li>DMARC 建议从 p=none 起步收报告，确认没有误杀自己的正常邮件后再收紧到 reject。</li>
          <li>DKIM 公钥超过 255 字符时，DNS 面板通常会自动分段，不要手工加引号拆行。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
