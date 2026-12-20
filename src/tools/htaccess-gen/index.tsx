import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

type OnOff = 'on' | 'off'

export default function HtaccessGenTool() {
  const [https, setHttps] = useState<OnOff>('on')
  const [www, setWww] = useState<'none' | 'add' | 'strip'>('none')
  const [cache, setCache] = useState<OnOff>('on')
  const [gzip, setGzip] = useState<OnOff>('on')
  const [spa, setSpa] = useState<OnOff>('off')
  const [hotlink, setHotlink] = useState<OnOff>('off')
  const [blockEnv, setBlockEnv] = useState<OnOff>('on')
  const [domain, setDomain] = useState('example.com')
  const toast = useToast()

  const out = useMemo(() => {
    const host = domain.trim().replace(/^https?:\/\//, '').replace(/\/$/, '') || 'example.com'
    const blocks: string[] = ['# 由 ToolHub 生成 · .htaccess', 'Options -Indexes', '']

    if (blockEnv === 'on') {
      blocks.push(
        '# 隐藏敏感文件',
        '<FilesMatch "^\\.(env|git|htaccess|htpasswd|cache)$|(\\.env|composer\\.(json|lock)|package-lock\\.json)$">',
        '  Require all denied',
        '</FilesMatch>',
        '',
      )
    }

    if (https === 'on' || www !== 'none') {
      blocks.push('<IfModule mod_rewrite.c>', '  RewriteEngine On', '')
      if (https === 'on') {
        blocks.push('  # 强制 HTTPS', '  RewriteCond %{HTTPS} !=on', `  RewriteRule ^ https://${www === 'add' ? 'www.' : ''}${host}%{REQUEST_URI} [L,R=301]`, '')
      }
      if (www === 'add') {
        blocks.push('  # 统一加 www', `  RewriteCond %{HTTP_HOST} !^www\\. [NC]`, `  RewriteRule ^ https://www.${host}%{REQUEST_URI} [L,R=301]`, '')
      }
      if (www === 'strip') {
        blocks.push('  # 统一去掉 www', `  RewriteCond %{HTTP_HOST} ^www\\.${host.replace(/\./g, '\\.')}$ [NC]`, `  RewriteRule ^ https://${host}%{REQUEST_URI} [L,R=301]`, '')
      }
      if (spa === 'on') {
        blocks.push(
          '  # SPA 前端路由回退（只回退不存在的文件与目录）',
          '  RewriteCond %{REQUEST_FILENAME} -f [OR]',
          '  RewriteCond %{REQUEST_FILENAME} -d',
          '  RewriteRule ^ - [L]',
          '  RewriteRule ^ index.html [L]',
          '',
        )
      }
      blocks.push('</IfModule>', '')
    }

    if (gzip === 'on') {
      blocks.push(
        '<IfModule mod_deflate.c>',
        '  AddOutputFilterByType DEFLATE text/html text/plain text/css text/xml',
        '  AddOutputFilterByType DEFLATE application/javascript application/json',
        '  AddOutputFilterByType DEFLATE application/xml image/svg+xml',
        '  # 老 IE 的兼容处理',
        '  BrowserMatch ^Mozilla/4 gzip-only-text/html',
        '  BrowserMatch ^Mozilla/4\\.0[678] no-gzip',
        '</IfModule>',
        '',
      )
    }

    if (cache === 'on') {
      blocks.push(
        '<IfModule mod_expires.c>',
        '  ExpiresActive On',
        '  ExpiresByType image/jpeg "access plus 30 days"',
        '  ExpiresByType image/png "access plus 30 days"',
        '  ExpiresByType image/webp "access plus 30 days"',
        '  ExpiresByType image/svg+xml "access plus 7 days"',
        '  ExpiresByType font/woff2 "access plus 1 year"',
        '  ExpiresByType text/css "access plus 7 days"',
        '  ExpiresByType application/javascript "access plus 7 days"',
        '  ExpiresByType text/html "access plus 0 seconds"',
        '</IfModule>',
        '',
      )
    }

    if (hotlink === 'on') {
      blocks.push(
        '# 防盗链（放行本站与空 Referer）',
        '<IfModule mod_rewrite.c>',
        '  RewriteEngine On',
        `  RewriteCond %{HTTP_REFERER} !^https?://(www\\.)?${host.replace(/\./g, '\\.')} [NC]`,
        '  RewriteCond %{HTTP_REFERER} !^$',
        '  RewriteRule \\.(jpe?g|png|gif|webp|svg)$ - [F,NC,L]',
        '</IfModule>',
        '',
      )
    }

    blocks.push(
      '# 安全响应头（Nginx 下需写在 server 块，Apache 需启用 mod_headers）',
      '<IfModule mod_headers.c>',
      '  Header set X-Content-Type-Options "nosniff"',
      '  Header set Referrer-Policy "strict-origin-when-cross-origin"',
      '  Header always set X-Frame-Options "SAMEORIGIN"',
      '</IfModule>',
    )
    return blocks.join('\n')
  }, [https, www, cache, gzip, spa, hotlink, blockEnv, domain])

  return (
    <ToolLayout title=".htaccess 规则生成" description="Apache 站点常见的一套：跳转、缓存、压缩、SPA 回退，勾选即生成">
      <Panel title="选项">
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="主域名" inline hint="不带协议与斜杠">
            <Input value={domain} onChange={setDomain} ariaLabel="主域名" style={{ minWidth: 200 }} />
          </Field>
          <Field label="强制 HTTPS" inline>
            <Segmented value={https} onChange={(value) => setHttps(value as OnOff)} options={[{ value: 'on', label: '开启' }, { value: 'off', label: '关闭' }]} />
          </Field>
          <Field label="www 归一" inline>
            <Segmented
              value={www}
              onChange={(value) => setWww(value as 'none' | 'add' | 'strip')}
              options={[
                { value: 'none', label: '不处理' },
                { value: 'add', label: '加 www' },
                { value: 'strip', label: '去 www' },
              ]}
            />
          </Field>
        </div>
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'flex-end', marginTop: 12 }}>
          <Field label="gzip 压缩" inline>
            <Segmented value={gzip} onChange={(value) => setGzip(value as OnOff)} options={[{ value: 'on', label: '开启' }, { value: 'off', label: '关闭' }]} />
          </Field>
          <Field label="静态缓存" inline>
            <Segmented value={cache} onChange={(value) => setCache(value as OnOff)} options={[{ value: 'on', label: '开启' }, { value: 'off', label: '关闭' }]} />
          </Field>
          <Field label="SPA 回退" inline hint="前端路由用">
            <Segmented value={spa} onChange={(value) => setSpa(value as OnOff)} options={[{ value: 'on', label: '开启' }, { value: 'off', label: '关闭' }]} />
          </Field>
          <Field label="防盗链" inline>
            <Segmented value={hotlink} onChange={(value) => setHotlink(value as OnOff)} options={[{ value: 'on', label: '开启' }, { value: 'off', label: '关闭' }]} />
          </Field>
          <Field label="隐藏敏感文件" inline>
            <Segmented value={blockEnv} onChange={(value) => setBlockEnv(value as OnOff)} options={[{ value: 'on', label: '开启' }, { value: 'off', label: '关闭' }]} />
          </Field>
        </div>
      </Panel>

      <Panel
        title=".htaccess"
        action={<Button variant="ghost" onClick={() => copyText(out).then((ok) => toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error'))}>复制</Button>}
      >
        <ResultBox value={out} rows={24} />
      </Panel>

      <Panel title="使用提醒">
        <table className="data-table">
          <tbody>
            <tr>
              <td style={{ width: 160 }}>必需模块</td>
              <td><code className="mono">mod_rewrite</code>（跳转 / SPA）、<code className="mono">mod_expires</code>、<code className="mono">mod_deflate</code>、<code className="mono">mod_headers</code></td>
            </tr>
            <tr>
              <td>放置位置</td>
              <td>站点根目录；改完先 <code className="mono">apachectl configtest</code>，再刷新页面看是否 500</td>
            </tr>
            <tr>
              <td>AllowOverride</td>
              <td>需为 <code className="mono">All</code>，否则 .htaccess 完全不生效（很多宝塔面板默认已开）</td>
            </tr>
            <tr>
              <td>Nginx 用户</td>
              <td>这套语法不适用，需改写 <code className="mono">rewrite</code> / <code className="mono">expires</code> / <code className="mono">gzip</code> 指令</td>
            </tr>
          </tbody>
        </table>
      </Panel>
    </ToolLayout>
  )
}
