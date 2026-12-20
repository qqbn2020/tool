import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'

interface Toggles {
  https: boolean
  spa: boolean
  gzip: boolean
  cache: boolean
  hide: boolean
  noDirectory: boolean
}

const LABELS: { key: keyof Toggles; text: string }[] = [
  { key: 'https', text: '强制 HTTPS' },
  { key: 'spa', text: 'SPA 前端路由回退' },
  { key: 'gzip', text: '静态压缩' },
  { key: 'cache', text: '静态资源缓存' },
  { key: 'hide', text: '隐藏敏感文件' },
  { key: 'noDirectory', text: '禁止目录浏览' },
]

export default function WebConfigTool() {
  const [domain, setDomain] = useState('example.com')
  const [site, setSite] = useState('MyApp')
  const [on, setOn] = useState<Toggles>({ https: true, spa: true, gzip: true, cache: true, hide: true, noDirectory: true })
  const toast = useToast()

  const xml = useMemo(() => {
    const rules: string[] = []
    if (on.https) {
      rules.push(`        <!-- 强制 HTTPS -->
        <rule name="Force HTTPS" stopProcessing="true">
          <match url="(.*)" />
          <conditions>
            <add input="{HTTPS}" pattern="^OFF$" />
          </conditions>
          <action type="Redirect" url="https://${domain}/{R:1}" redirectType="Permanent" />
        </rule>`)
    }
    if (on.hide) {
      rules.push(`        <!-- 隐藏敏感文件 -->
        <rule name="Block Sensitive" stopProcessing="true">
          <match url="(^|/)(\\.env|\\.git|\\.htaccess|composer\\.(json|lock)|package-lock\\.json)$" />
          <action type="CustomResponse" statusCode="404" statusDescription="Not Found" statusReason="Not Found" />
        </rule>`)
    }
    if (on.spa) {
      rules.push(`        <!-- SPA 前端路由回退：非文件、非目录一律交给 index.html -->
        <rule name="SPA Fallback" stopProcessing="true">
          <match url=".*" />
          <conditions logicalGrouping="MatchAll">
            <add input="{REQUEST_FILENAME}" matchType="IsFile" negate="true" />
            <add input="{REQUEST_FILENAME}" matchType="IsDirectory" negate="true" />
          </conditions>
          <action type="Rewrite" url="/index.html" />
        </rule>`)
    }

    const blocks: string[] = []
    blocks.push(`  <system.webServer>
    <rewrite>
      <rules>
${rules.join('\n') || '        <!-- 未勾选任何重写规则 -->'}
      </rules>
    </rewrite>`)

    if (on.noDirectory) {
      blocks.push(`    <directoryBrowse enabled="false" />`)
    }
    if (on.gzip) {
      blocks.push(`    <httpCompression directory="%SystemDrive%\\inetpub\\temp\\IIS Temporary Compressed Files">
      <scheme name="gzip" dll="%Windir%\\system32\\inetsrv\\gzip.dll" dynamicCompressionLevel="4" />
      <staticTypes>
        <add mimeType="text/*" enabled="true" />
        <add mimeType="application/javascript" enabled="true" />
        <add mimeType="application/json" enabled="true" />
        <add mimeType="image/svg+xml" enabled="true" />
      </staticTypes>
    </httpCompression>`)
    }
    if (on.cache) {
      blocks.push(`    <staticContent>
      <!-- IIS 不认 "immutable"，这里只设置长短缓存，文件名带 hash 才安全 -->
      <clientCache cacheControlMode="UseMaxAge" cacheControlMaxAge="30.00:00:00" />
      <remove fileExtension=".json" />
      <mimeMap fileExtension=".json" mimeType="application/json" />
      <remove fileExtension=".woff2" />
      <mimeMap fileExtension=".woff2" mimeType="font/woff2" />
    </staticContent>`)
    }
    blocks.push(`    <httpProtocol>
      <customHeaders>
        <add name="X-Content-Type-Options" value="nosniff" />
        <add name="Referrer-Policy" value="strict-origin-when-cross-origin" />
        <remove name="X-Powered-By" />
      </customHeaders>
    </httpProtocol>
  </system.webServer>`)

    return `<?xml version="1.0" encoding="utf-8"?>
<!-- 由 ToolHub 生成 · ${site} · web.config -->
<configuration>
${blocks.join('\n')}
</configuration>`
  }, [domain, on, site])

  const toggle = (key: keyof Toggles) => setOn((prev) => ({ ...prev, [key]: !prev[key] }))

  return (
    <ToolLayout title="web.config 生成" description="IIS 上的等价物：URL 重写模块负责跳转与回退，静态压缩与缓存靠 system.webServer 配置">
      <Panel title="站点">
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="域名" inline hint="强制 HTTPS 时拼重定向地址">
            <Input value={domain} onChange={setDomain} ariaLabel="域名" style={{ width: 200 }} />
          </Field>
          <Field label="站点名（注释用）" inline>
            <Input value={site} onChange={setSite} ariaLabel="站点名" style={{ width: 160 }} />
          </Field>
        </div>
        <div className="row" style={{ gap: 8, flexWrap: 'wrap', marginTop: 14 }}>
          {LABELS.map((item) => (
            <Button key={item.key} variant={on[item.key] ? 'primary' : 'ghost'} onClick={() => toggle(item.key)}>
              {on[item.key] ? '✓ ' : ''}{item.text}
            </Button>
          ))}
        </div>
      </Panel>

      <Panel
        title="web.config"
        action={
          <Button
            variant="ghost"
            onClick={async () => {
              const ok = await copyText(xml)
              toast(ok ? '已复制 web.config' : '复制失败', ok ? 'success' : 'error')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={xml} rows={26} />
        <ul className="faint" style={{ margin: '10px 0 0', paddingLeft: 18, fontSize: 13, lineHeight: 1.8 }}>
          <li>URL 重写需要装 <span className="mono">URL Rewrite Module 2</span>，否则 <span className="mono">&lt;rewrite&gt;</span> 会直接报 500.50。</li>
          <li><span className="mono">httpCompression</span> 里的 <span className="mono">directory</span> 路径在部分主机上需换成主机商指定目录，改不动就删掉该节点用主机面板的压缩开关。</li>
          <li>IIS 默认不允许 <span className="mono">clientCache</span> 之外的按扩展名缓存，需要更细粒度时上 <span className="mono">outboundRules</span>。</li>
          <li>Linux / Nginx 站点请用「htaccess 配置生成」，两套语法不通用。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
