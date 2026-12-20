import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, ResultBox, Select, TextBox } from '../../shared/components/Controls'

interface EmailOut {
  html: string
  text: string
  error: string
}

const EMPTY: EmailOut = { html: '', text: '', error: '' }

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export default function HtmlEmailTool() {
  const [brand, setBrand] = useState('ToolHub')
  const [title, setTitle] = useState('你的订单已发货')
  const [body, setBody] = useState(
    '订单号 TH20261220 已于今天上午从武汉仓发出，预计 1-2 天送达。\n如有疑问可直接回复这封邮件。',
  )
  const [cta, setCta] = useState('查看物流')
  const [link, setLink] = useState('https://example.com/orders/TH20261220')
  const [color, setColor] = useState('#2563eb')
  const [footer, setFooter] = useState('这是一封系统通知邮件，请勿直接回复。')
  const [width, setWidth] = useState('600')
  const [layout, setLayout] = useState<'card' | 'plain'>('card')

  const result = useMemo<EmailOut>(() => {
    const w = Math.max(320, Math.min(720, Number(width) || 600))
    if (!title.trim()) return { ...EMPTY, error: '标题不能为空' }
    const paragraphs = body
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
    if (paragraphs.length === 0) return { ...EMPTY, error: '正文不能为空' }

    const bodyHtml = paragraphs
      .map(
        (line) =>
          `            <p style="margin:0 0 14px;font-size:15px;line-height:1.75;color:#374151;">${escapeHtml(line)}</p>`,
      )
      .join('\n')

    const buttonHtml = cta.trim() && link.trim()
      ? `            <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0 8px;">
              <tr>
                <td align="center" bgcolor="${color}" style="border-radius:6px;">
                  <a href="${escapeHtml(link.trim())}" target="_blank" style="display:inline-block;padding:12px 26px;font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:6px;">${escapeHtml(cta.trim())}</a>
                </td>
              </tr>
            </table>
            <p style="margin:0;font-size:12px;line-height:1.6;color:#9ca3af;">按钮无法点击时，复制链接到浏览器打开：<br /><a href="${escapeHtml(link.trim())}" style="color:${color};text-decoration:none;word-break:break-all;">${escapeHtml(link.trim())}</a></p>`
      : ''

    const cardInner = layout === 'card'
      ? `      <tr>
        <td style="padding:0 32px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#ffffff;border-radius:10px;border:1px solid #e5e7eb;">
            <tr>
              <td style="padding:28px 28px 8px;">
                <div style="width:44px;height:4px;background:${color};border-radius:2px;margin-bottom:20px;"></div>
                <h1 style="margin:0 0 18px;font-size:20px;line-height:1.4;color:#111827;">${escapeHtml(title)}</h1>
${bodyHtml}
${buttonHtml}
              </td>
            </tr>
          </table>
        </td>
      </tr>`
      : `      <tr>
        <td style="padding:0 8px;">
          <h1 style="margin:0 0 18px;font-size:20px;line-height:1.4;color:#111827;">${escapeHtml(title)}</h1>
${bodyHtml}
${buttonHtml}
        </td>
      </tr>`

    const html = `<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">
<html xmlns="http://www.w3.org/1999/xhtml" lang="zh-CN">
<head>
  <meta http-equiv="Content-Type" content="text/html; charset=UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="x-apple-disable-message-reformatting" />
  <title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:0;background:#f3f4f6;">
  <!-- 外层表格负责背景色：Outlook 不支持 body 背景，必须靠 table 撑 -->
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f3f4f6;">
    <tr>
      <td align="center" style="padding:28px 12px;">
        <table role="presentation" width="${w}" cellpadding="0" cellspacing="0" border="0" style="width:${w}px;max-width:100%;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI','PingFang SC','Microsoft YaHei',sans-serif;">
          <tr>
            <td style="padding:0 8px 18px;font-size:15px;font-weight:700;color:${color};letter-spacing:0.3px;">${escapeHtml(brand)}</td>
          </tr>
${cardInner}
          <tr>
            <td style="padding:22px 8px 0;font-size:12px;line-height:1.7;color:#9ca3af;">
              ${escapeHtml(footer)}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`

    const text = [
      `${brand} — ${title}`,
      '',
      ...paragraphs,
      ...(cta.trim() && link.trim() ? ['', `${cta.trim()}：${link.trim()}`] : []),
      '',
      '--',
      footer,
    ].join('\n')

    return { html, text, error: '' }
  }, [brand, title, body, cta, link, color, footer, width, layout])

  return (
    <ToolLayout
      title="HTML 邮件模板生成"
      description="邮件客户端只认 table 布局和内联样式：这里生成的 HTML 在 Outlook、Gmail、QQ 邮箱里都不会走形"
    >
      <Panel title="内容">
        <div className="grid2">
          <Field label="品牌 / 发件人">
            <Input value={brand} onChange={setBrand} placeholder="ToolHub" />
          </Field>
          <Field label="标题">
            <Input value={title} onChange={setTitle} placeholder="你的订单已发货" />
          </Field>
        </div>
        <Field label="正文" hint="一行一段，空行会被忽略">
          <TextBox value={body} onChange={setBody} rows={5} />
        </Field>
        <div className="grid2">
          <Field label="按钮文字" hint="留空则不显示按钮">
            <Input value={cta} onChange={setCta} placeholder="查看物流" />
          </Field>
          <Field label="按钮链接">
            <Input value={link} onChange={setLink} placeholder="https://…" />
          </Field>
        </div>
        <div className="grid2">
          <Field label="主色">
            <Input value={color} onChange={setColor} placeholder="#2563eb" />
          </Field>
          <Field label="邮件宽度 (px)" hint="600 是主流邮件客户端的舒适宽度">
            <Input value={width} onChange={setWidth} type="number" />
          </Field>
        </div>
        <div className="grid2">
          <Field label="布局">
            <Select
              value={layout}
              onChange={(value) => setLayout(value as 'card' | 'plain')}
              options={[
                { value: 'card', label: '卡片（白底圆角）' },
                { value: 'plain', label: '极简（无卡片）' },
              ]}
            />
          </Field>
          <Field label="页脚说明">
            <Input value={footer} onChange={setFooter} placeholder="这是一封系统通知邮件" />
          </Field>
        </div>
      </Panel>

      {result.error ? (
        <Panel title="提示">
          <div style={{ color: 'var(--danger)', fontSize: 13 }}>{result.error}</div>
        </Panel>
      ) : (
        <>
          <Panel title="效果预览" action={<span className="chip">{width}px</span>}>
            <div
              style={{
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-md)',
                overflow: 'hidden',
                background: '#f3f4f6',
                maxHeight: 460,
                overflowY: 'auto',
              }}
            >
              <iframe
                title="邮件预览"
                srcDoc={result.html}
                style={{ width: '100%', height: 420, border: 'none', background: '#f3f4f6' }}
                sandbox=""
              />
            </div>
          </Panel>

          <Panel title="HTML">
            <ResultBox value={result.html} rows={12} />
          </Panel>

          <Panel title="纯文本版（必须一起发）">
            <ResultBox value={result.text} rows={7} />
          </Panel>

          <Panel title="避坑清单">
            <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
              <li>只能用 table 布局与内联样式：Gmail 会删 `&lt;style&gt;`，Outlook 用 Word 渲染引擎，flex / grid 一律失效。</li>
              <li>图片要给绝对地址并写 `width` 属性，同时配 `alt`——默认屏蔽图片的客户端里，alt 就是文案。</li>
              <li>宽度用 `width="600"` 属性 + `style="width:600px;max-width:100%"`，只写 CSS 的 Outlook 会撑满。</li>
              <li>按钮用「td 加底色 + a 内 padding」，不要用 HTML 的 button 标签或 `background-image`。</li>
              <li>纯文本版一定要发：只发 HTML 的邮件更容易被判垃圾邮件，且部分客户端默认只看纯文本。</li>
            </ul>
          </Panel>
        </>
      )}
    </ToolLayout>
  )
}
