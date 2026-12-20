import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

type Mode = 'static' | 'proxy' | 'spa'

export default function CaddyfileTool() {
  const toast = useToast()
  const [mode, setMode] = useState<Mode>('static')
  const [domain, setDomain] = useState('example.com')
  const [root, setRoot] = useState('/var/www/example')
  const [upstream, setUpstream] = useState('127.0.0.1:8080')
  const [encode, setEncode] = useState('yes')
  const [cache, setCache] = useState('yes')
  const [security, setSecurity] = useState('yes')
  const [log, setLog] = useState('yes')
  const [php, setPhp] = useState('no')

  const config = useMemo(() => {
    const lines: string[] = []
    lines.push(`# ${domain} —— Caddy v2 配置`)
    lines.push(`${domain} {`)
    if (mode === 'static' || mode === 'spa') {
      lines.push(`\troot * ${root}`)
      if (mode === 'spa') lines.push('\ttry_files {path} /index.html')
      else lines.push('\tfile_server browse')
    } else {
      lines.push(`\treverse_proxy ${upstream} {`)
      lines.push('\t\theader_up X-Real-IP {remote_host}')
      lines.push('\t\theader_up X-Forwarded-Proto {scheme}')
      lines.push('\t}')
    }
    if (php === 'yes') {
      lines.push('')
      lines.push('\tphp_fastcgi unix//run/php/php8.3-fpm.sock')
    }
    if (encode === 'yes') {
      lines.push('')
      lines.push('\tencode zstd gzip')
    }
    if (cache === 'yes') {
      lines.push('')
      lines.push('\t@static path *.css *.js *.woff2 *.png *.jpg *.svg *.webp')
      lines.push('\theader @static Cache-Control "public, max-age=31536000, immutable"')
      lines.push('\theader /index.html Cache-Control "no-cache"')
    }
    if (security === 'yes') {
      lines.push('')
      lines.push('\theader {')
      lines.push('\t\tX-Content-Type-Options nosniff')
      lines.push('\t\tX-Frame-Options SAMEORIGIN')
      lines.push('\t\tReferrer-Policy strict-origin-when-cross-origin')
      lines.push('\t\tPermissions-Policy "geolocation=(), microphone=(), camera=()"')
      lines.push('\t\t-Server')
      lines.push('\t}')
    }
    if (log === 'yes') {
      lines.push('')
      lines.push('\tlog {')
      lines.push('\t\toutput file /var/log/caddy/access.log {')
      lines.push('\t\t\troll_size 50MiB')
      lines.push('\t\t\troll_keep 5')
      lines.push('\t\t}')
      lines.push('\t\tformat json')
      lines.push('\t}')
    }
    lines.push('}')
    return lines.join('\n')
  }, [mode, domain, root, upstream, encode, cache, security, log, php])

  return (
    <ToolLayout
      title="Caddyfile 生成"
      description="按场景拼出 Caddy v2 站点块，HTTPS 证书由 Caddy 自动申请，无需再配 certbot"
    >
      <Panel title="场景">
        <Field label="站点类型">
          <Segmented
            value={mode}
            onChange={setMode}
            options={[
              { value: 'static', label: '静态文件' },
              { value: 'spa', label: '单页应用' },
              { value: 'proxy', label: '反向代理' },
            ]}
          />
        </Field>
        <div className="grid2">
          <Field label="域名" hint="本地调试可写 :8080 或 localhost">
            <Input value={domain} onChange={setDomain} placeholder="example.com" />
          </Field>
          {mode === 'proxy' ? (
            <Field label="上游地址">
              <Input value={upstream} onChange={setUpstream} placeholder="127.0.0.1:8080" />
            </Field>
          ) : (
            <Field label="站点根目录">
              <Input value={root} onChange={setRoot} placeholder="/var/www/example" />
            </Field>
          )}
        </div>
      </Panel>

      <Panel title="开关">
        <div className="grid2">
          <Field label="压缩（zstd + gzip）">
            <Segmented
              value={encode}
              onChange={setEncode}
              options={[
                { value: 'yes', label: '开' },
                { value: 'no', label: '关' },
              ]}
            />
          </Field>
          <Field label="静态资源强缓存">
            <Segmented
              value={cache}
              onChange={setCache}
              options={[
                { value: 'yes', label: '开' },
                { value: 'no', label: '关' },
              ]}
            />
          </Field>
          <Field label="安全响应头">
            <Segmented
              value={security}
              onChange={setSecurity}
              options={[
                { value: 'yes', label: '开' },
                { value: 'no', label: '关' },
              ]}
            />
          </Field>
          <Field label="访问日志">
            <Segmented
              value={log}
              onChange={setLog}
              options={[
                { value: 'yes', label: '开' },
                { value: 'no', label: '关' },
              ]}
            />
          </Field>
          <Field label="PHP-FPM（仅静态站点）">
            <Segmented
              value={php}
              onChange={setPhp}
              options={[
                { value: 'no', label: '不用' },
                { value: 'yes', label: '启用' },
              ]}
            />
          </Field>
        </div>
      </Panel>

      <Panel title="Caddyfile">
        <ResultBox value={config} rows={26} />
        <div className="row" style={{ marginTop: 8 }}>
          <Button
            onClick={async () => {
              const ok = await copyText(config)
              toast(ok ? '已复制 Caddyfile' : '复制失败', ok ? 'success' : 'error')
            }}
          >
            复制配置
          </Button>
        </div>
      </Panel>

      <Panel title="部署命令">
        <ResultBox
          value={[
            '# 校验配置语法',
            'caddy validate --config /etc/caddy/Caddyfile',
            '',
            '# 前台试运行（能看到证书申请日志）',
            'caddy run --config /etc/caddy/Caddyfile',
            '',
            '# 生产用 systemd 托管，改完配置热加载',
            'sudo systemctl reload caddy',
            '',
            '# 格式化（官方推荐的缩进风格）',
            'caddy fmt --overwrite /etc/caddy/Caddyfile',
          ].join('\n')}
          rows={13}
        />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>Caddy 会根据域名自动申请并续期 Let's Encrypt 证书，端口 80/443 必须可达，域名要能解析到本机。</li>
          <li>`reverse_proxy` 默认就会转发 Host、X-Forwarded-* 并处理 WebSocket，不必额外配置升级头。</li>
          <li>`file_server browse` 会开启目录列表，生产环境通常应去掉 browse 只保留 file_server。</li>
          <li>SPA 的 `try_files &#123;path&#125; /index.html` 必须放在 file_server 之前，否则刷新子路由会 404。</li>
          <li>日志文件超过 `roll_size` 会自动切分并保留 `roll_keep` 份，不依赖 logrotate。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
