import { useEffect, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const toHex = (buffer: ArrayBuffer) => [...new Uint8Array(buffer)].map(byte => byte.toString(16).padStart(2, '0')).join('')

export default function CsrfTokenTool() {
  const [token, setToken] = useState('')
  const [bytes, setBytes] = useState('32')
  const [fieldName, setFieldName] = useState('_csrf')
  const [cookieName, setCookieName] = useState('csrf_token')
  const [framework, setFramework] = useState<'php' | 'node' | 'html'>('php')
  const toast = useToast()

  const generate = () => {
    const length = Math.max(16, Math.min(64, Number(bytes) || 32))
    const buffer = new Uint8Array(length)
    crypto.getRandomValues(buffer)
    setToken(toHex(buffer.buffer))
  }

  useEffect(() => {
    generate()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const snippets = {
    php: `<?php
// 生成（session 里存一份）
$_SESSION['${fieldName}'] = bin2hex(random_bytes(${Number(bytes) || 32}));
?>
<input type="hidden" name="${fieldName}" value="<?= $_SESSION['${fieldName}'] ?>">

// 校验（用 hash_equals 防时序攻击）
if (!hash_equals($_SESSION['${fieldName}'] ?? '', $_POST['${fieldName}'] ?? '')) {
    http_response_code(419);
    exit('CSRF token mismatch');
}`,
    node: `// express + cookie-parser
const crypto = require('crypto');
app.use((req, res, next) => {
  if (!req.cookies['${cookieName}']) {
    res.cookie('${cookieName}', crypto.randomBytes(${Number(bytes) || 32}).toString('hex'), {
      httpOnly: false, sameSite: 'lax', secure: true,
    });
  }
  next();
});
// 校验：双提交 Cookie，比较 header 与 cookie
const header = req.get('x-csrf-token');
if (!header || header !== req.cookies['${cookieName}']) return res.status(403).end();`,
    html: `<form method="post" action="/submit">
  <input type="hidden" name="${fieldName}" value="${token}">
  <input type="text" name="title">
  <button type="submit">提交</button>
</form>`,
  }

  const current = snippets[framework]

  return (
    <ToolLayout
      title="CSRF Token 生成"
      description="生成加密安全的随机 token，并给出表单隐藏域、PHP 校验、Node 双提交 Cookie 三套代码骨架。Token 只在浏览器生成，不联网。"
    >
      <Panel title="参数">
        <div className="grid2">
          <Field label="随机字节数">
            <Segmented
              value={bytes}
              onChange={setBytes}
              options={[
                { value: '16', label: '16 字节' },
                { value: '32', label: '32 字节' },
                { value: '48', label: '48 字节' },
              ]}
            />
          </Field>
          <Field label="表单字段名">
            <Input value={fieldName} onChange={setFieldName} placeholder="_csrf" ariaLabel="表单字段名" />
          </Field>
          <Field label="Cookie 名">
            <Input value={cookieName} onChange={setCookieName} placeholder="csrf_token" ariaLabel="Cookie 名" />
          </Field>
          <Field label="代码版本">
            <Segmented
              value={framework}
              onChange={value => setFramework(value as 'php' | 'node' | 'html')}
              options={[
                { value: 'php', label: 'PHP' },
                { value: 'node', label: 'Node' },
                { value: 'html', label: 'HTML' },
              ]}
            />
          </Field>
        </div>
        <div className="row" style={{ marginTop: 12, gap: 10, flexWrap: 'wrap' }}>
          <Button onClick={generate}>重新生成</Button>
          <span className="chip mono">{token.length} 个十六进制字符</span>
        </div>
      </Panel>

      <Panel
        title="Token"
        action={
          <Button
            onClick={() => {
              void copyText(token)
              toast('已复制', 'success')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={token} rows={3} />
      </Panel>

      <Panel
        title="代码片段"
        action={
          <Button
            variant="ghost"
            onClick={() => {
              void copyText(current)
              toast('已复制代码', 'success')
            }}
          >
            复制代码
          </Button>
        }
      >
        <ResultBox value={current} rows={20} />
      </Panel>

      <Panel title="要点">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>Token 必须每次会话（或每次表单）重新生成，且与用户会话绑定，否则攻击者能自己取一个来用。</li>
          <li>比较时用常数时间函数（PHP `hash_equals`、Node `crypto.timingSafeEqual`），普通 `===` 会泄露前缀信息。</li>
          <li>SameSite=Lax/Strict 能挡掉大部分跨站表单提交，是 CSRF 的第一道防线，但老浏览器不支持。</li>
          <li>纯前端 SPA 若用 Bearer Token 而非 Cookie，天然不受 CSRF 影响；一旦用 Cookie 存凭证就必须加防护。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
