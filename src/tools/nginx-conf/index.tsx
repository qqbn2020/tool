import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

type Kind = 'proxy' | 'spa' | 'php' | 'https'

export default function NginxConfTool() {
  const [kind, setKind] = useState<Kind>('proxy')
  const [domain, setDomain] = useState('api.example.com')
  const [root, setRoot] = useState('/var/www/app/dist')
  const [upstream, setUpstream] = useState('http://127.0.0.1:8080')
  const [phpSock, setPhpSock] = useState('/run/php/php8.3-fpm.sock')
  const [certPath, setCertPath] = useState('/etc/letsencrypt/live/example.com')
  const [gzip, setGzip] = useState<'on' | 'off'>('on')
  const toast = useToast()

  const conf = useMemo(() => {
    const gzipBlock =
      gzip === 'on'
        ? `    gzip on;
    gzip_comp_level 5;
    gzip_min_length 1024;
    gzip_types text/plain text/css application/javascript application/json image/svg+xml;
`
        : ''
    const staticCache = `    location ~* \\.(?:css|js|png|jpe?g|gif|svg|webp|woff2?)$ {
        expires 30d;
        add_header Cache-Control "public, immutable";
        access_log off;
    }
`

    if (kind === 'proxy') {
      return `# ${domain} 反向代理
server {
    listen 80;
    server_name ${domain};

    client_max_body_size 20m;
${gzipBlock}
    location / {
        proxy_pass ${upstream};
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_read_timeout 60s;
        proxy_buffering off;
    }
}`
    }

    if (kind === 'spa') {
      return `# ${domain} 前端单页应用
server {
    listen 80;
    server_name ${domain};

    root ${root};
    index index.html;
${gzipBlock}
${staticCache}
    location / {
        try_files $uri $uri/ /index.html;
    }

    location = /index.html {
        add_header Cache-Control "no-cache";
    }
}`
    }

    if (kind === 'php') {
      return `# ${domain} PHP 站点
server {
    listen 80;
    server_name ${domain};

    root ${root};
    index index.php index.html;
    charset utf-8;
${gzipBlock}
${staticCache}
    location / {
        try_files $uri $uri/ /index.php?$query_string;
    }

    location ~ \\.php$ {
        include fastcgi_params;
        fastcgi_pass unix:${phpSock};
        fastcgi_index index.php;
        fastcgi_param SCRIPT_FILENAME $document_root$fastcgi_script_name;
        fastcgi_read_timeout 60s;
    }

    location ~ /\\.(?!well-known) {
        deny all;
    }
}`
    }

    return `# ${domain} 强制 HTTPS
server {
    listen 80;
    server_name ${domain} www.${domain};
    return 301 https://${domain}$request_uri;
}

server {
    listen 443 ssl;
    http2 on;
    server_name ${domain};

    ssl_certificate     ${certPath}/fullchain.pem;
    ssl_certificate_key ${certPath}/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_session_cache shared:SSL:10m;
    ssl_session_timeout 1d;

    add_header Strict-Transport-Security "max-age=31536000" always;

    root ${root};
    index index.html;
${gzipBlock}
    location / {
        try_files $uri $uri/ /index.html;
    }
}`
  }, [kind, domain, root, upstream, phpSock, certPath, gzip])

  const check = `# 语法检查与生效
nginx -t && systemctl reload nginx`

  return (
    <ToolLayout title="Nginx 配置生成" description="四类常见 server 块直接抄，改域名就能用；配好先 nginx -t 再 reload">
      <Panel
        title="场景"
        action={
          <Segmented
            value={kind}
            onChange={(value) => setKind(value as Kind)}
            options={[
              { value: 'proxy', label: '反向代理' },
              { value: 'spa', label: 'SPA 静态' },
              { value: 'php', label: 'PHP 站点' },
              { value: 'https', label: 'HTTPS' },
            ]}
          />
        }
      >
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="域名" inline>
            <Input value={domain} onChange={setDomain} ariaLabel="域名" />
          </Field>
          {kind === 'proxy' && (
            <Field label="上游地址" inline hint="proxy_pass 目标">
              <Input value={upstream} onChange={setUpstream} ariaLabel="上游地址" />
            </Field>
          )}
          {kind !== 'proxy' && (
            <Field label="站点根目录" inline>
              <Input value={root} onChange={setRoot} ariaLabel="根目录" />
            </Field>
          )}
          {kind === 'php' && (
            <Field label="PHP-FPM 套接字" inline>
              <Input value={phpSock} onChange={setPhpSock} ariaLabel="PHP 套接字" />
            </Field>
          )}
          {kind === 'https' && (
            <Field label="证书目录" inline hint="fullchain.pem 与 privkey.pem 所在目录">
              <Input value={certPath} onChange={setCertPath} ariaLabel="证书目录" />
            </Field>
          )}
        </div>
        <div className="row" style={{ marginTop: 12, gap: 12, alignItems: 'center' }}>
          <Segmented
            value={gzip}
            onChange={(value) => setGzip(value as 'on' | 'off')}
            options={[
              { value: 'on', label: '开 gzip' },
              { value: 'off', label: '不开' },
            ]}
          />
          <span className="faint" style={{ fontSize: 12.5 }}>静态资源会自带 30 天缓存头</span>
        </div>
      </Panel>

      <Panel
        title="配置"
        action={
          <Button variant="ghost" onClick={() => copyText(`${conf}\n\n${check}`).then((ok) => toast(ok ? '已复制配置' : '复制失败', ok ? 'success' : 'error'))}>
            复制
          </Button>
        }
      >
        <ResultBox value={conf} rows={22} />
      </Panel>

      <Panel title="上线前检查">
        <ResultBox rows={3} value={check} />
        <p className="faint" style={{ marginTop: 10, lineHeight: 1.8 }}>
          放在 <code className="mono">/etc/nginx/sites-available/</code> 后软链到 <code className="mono">sites-enabled/</code>；
          反代场景记得在应用侧信任 X-Forwarded-* 头，否则 Laravel 生成的 URL 会变成 http。
        </p>
      </Panel>
    </ToolLayout>
  )
}
