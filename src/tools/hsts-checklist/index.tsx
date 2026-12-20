import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = []

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => `应配置的安全响应头:\n\nStrict-Transport-Security: max-age=31536000; includeSubDomains; preload\nX-Content-Type-Options: nosniff\nX-Frame-Options: DENY (或 SAMEORIGIN)\nReferrer-Policy: strict-origin-when-cross-origin\nContent-Security-Policy: default-src 'self'\nPermissions-Policy: geolocation=(), microphone=()\nX-XSS-Protection: 0 (现代浏览器已废弃)\n\nHSTS 要求全站 HTTPS，preload 需提交浏览器预加载列表。`

export default function Tool() {
  return <TextTool description='列出网站应配置的安全响应头。' fields={fields} transform={transform} />
}
