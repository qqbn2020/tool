/**
 * HTTP 响应头安全体检：按常见安全头逐项判断，输出等级、问题与修复建议。
 * 规则来自公开的最佳实践（OWASP Secure Headers / MDN），不做漏洞扫描。
 */

export type Level = '通过' | '建议改进' | '高风险'

export interface HeaderCheck {
  key: string
  name: string
  value: string
  level: Level
  issue: string
  fix: string
}

export interface AuditResult {
  checks: HeaderCheck[]
  score: number
  level: Level
  counts: Record<Level, number>
  headers: { name: string; value: string }[]
  warnings: string[]
}

const parseHeaders = (input: string): { headers: { name: string; value: string }[]; warnings: string[] } => {
  const warnings: string[] = []
  const lines = input.replace(/\r\n/g, '\n').split('\n')
  const headers: { name: string; value: string }[] = []
  let last: { name: string; value: string } | null = null
  lines.forEach((raw) => {
    const line = raw.replace(/\s+$/, '')
    if (!line.trim()) return
    if (/^HTTP\//.test(line.trim())) return
    if (/^[ \t]/.test(line) && last) {
      last.value += ' ' + line.trim()
      return
    }
    const colon = line.indexOf(':')
    if (colon === -1) {
      warnings.push('忽略无法解析的行：「' + line.slice(0, 60) + '」')
      return
    }
    const pair = { name: line.slice(0, colon).trim(), value: line.slice(colon + 1).trim() }
    headers.push(pair)
    last = pair
  })
  return { headers, warnings }
}

const toNumber = (value: string): number => {
  const match = value.match(/(\d+)/)
  return match ? Number(match[1]) : 0
}

export function auditHeaders(input: string): AuditResult {
  if (!input.trim()) throw new Error('请输入响应头')
  const { headers, warnings } = parseHeaders(input)
  if (!headers.length) throw new Error('没有解析出任何响应头，每行格式应为 `名称: 值`')

  const map = new Map<string, string>()
  headers.forEach((header) => map.set(header.name.toLowerCase(), header.value))
  const get = (name: string): string => map.get(name.toLowerCase()) ?? ''

  const checks: HeaderCheck[] = []
  const add = (key: string, name: string, level: Level, issue: string, fix: string) => {
    checks.push({ key, name, value: get(name), level, issue, fix })
  }

  // HSTS
  const hsts = get('strict-transport-security')
  if (!hsts) add('hsts', 'Strict-Transport-Security', '高风险', '缺少 HSTS，首次访问仍可能被降级到 http', '加 Strict-Transport-Security: max-age=31536000; includeSubDomains')
  else {
    const maxAge = toNumber(hsts)
    if (maxAge === 0) add('hsts', 'Strict-Transport-Security', '高风险', 'max-age=0 等于关闭 HSTS', '改成 max-age=31536000 以上')
    else if (maxAge < 15552000) add('hsts', 'Strict-Transport-Security', '建议改进', 'max-age 只有 ' + maxAge + ' 秒，业界建议至少 180 天', '改为 max-age=31536000; includeSubDomains')
    else if (!/includeSubDomains/i.test(hsts)) add('hsts', 'Strict-Transport-Security', '建议改进', '没有 includeSubDomains，子域仍可走明文', '补上 includeSubDomains（确认所有子域都支持 https）')
    else add('hsts', 'Strict-Transport-Security', '通过', '配置合理', '可考虑预加载（preload），但需谨慎评估')
  }

  // CSP
  const csp = get('content-security-policy') || get('content-security-policy-report-only')
  if (!csp) add('csp', 'Content-Security-Policy', '高风险', '没有 CSP，XSS 一旦注入就能执行任意脚本', "至少加 default-src 'self'; object-src 'none'; base-uri 'self'")
  else {
    const problems: string[] = []
    if (/unsafe-inline/i.test(csp)) problems.push("含 'unsafe-inline'，几乎等于放弃内联脚本保护")
    if (/unsafe-eval/i.test(csp)) problems.push("含 'unsafe-eval'，可执行字符串代码")
    if (/(script-src|default-src)[^;]*\*/i.test(csp)) problems.push('脚本源里用了通配符 *')
    if (!/object-src/i.test(csp)) problems.push('缺少 object-src，旧插件类漏洞面未封')
    if (!/base-uri/i.test(csp)) problems.push('缺少 base-uri，存在 base 标签劫持风险')
    if (get('content-security-policy-report-only') && !get('content-security-policy')) problems.push('当前只是 Report-Only，不会真正拦截')
    if (!problems.length) add('csp', 'Content-Security-Policy', '通过', '策略存在且未发现明显宽松项', '持续观察 report 上报')
    else add('csp', 'Content-Security-Policy', problems.length >= 2 ? '高风险' : '建议改进', problems.join('；'), "逐步收紧脚本源，用 nonce 或 hash 替代 'unsafe-inline'")
  }

  // X-Frame-Options / frame-ancestors
  const xfo = get('x-frame-options')
  const hasFrameAncestors = /frame-ancestors/i.test(csp)
  if (!xfo && !hasFrameAncestors) add('xfo', 'X-Frame-Options', '高风险', '既没有 X-Frame-Options 也没有 CSP frame-ancestors，可被点击劫持', '加 X-Frame-Options: DENY（或 CSP frame-ancestors \'none\'）')
  else if (xfo && !/^(deny|sameorigin)$/i.test(xfo)) add('xfo', 'X-Frame-Options', '建议改进', '取值为 ' + xfo + '，ALLOW-FROM 已被主流浏览器废弃', '改用 DENY / SAMEORIGIN 或 CSP frame-ancestors')
  else add('xfo', 'X-Frame-Options', '通过', '点击劫持防护到位', '保持')

  // X-Content-Type-Options
  const nosniff = get('x-content-type-options')
  if (!nosniff) add('nosniff', 'X-Content-Type-Options', '建议改进', '缺少 nosniff，浏览器可能按内容嗅探类型', '加 X-Content-Type-Options: nosniff')
  else if (!/nosniff/i.test(nosniff)) add('nosniff', 'X-Content-Type-Options', '建议改进', '取值不是 nosniff，该头只有一个合法值', '改为 nosniff')
  else add('nosniff', 'X-Content-Type-Options', '通过', '已开启 MIME 嗅探防护', '保持')

  // Referrer-Policy
  const referrer = get('referrer-policy')
  if (!referrer) add('referrer', 'Referrer-Policy', '建议改进', '未设置，默认策略会把完整 URL 传给跨站请求', '加 Referrer-Policy: strict-origin-when-cross-origin')
  else if (/unsafe-url/i.test(referrer)) add('referrer', 'Referrer-Policy', '高风险', 'unsafe-url 会把完整路径（可能含 token）传给第三方', '改为 strict-origin-when-cross-origin')
  else if (/no-referrer-when-downgrade/i.test(referrer)) add('referrer', 'Referrer-Policy', '建议改进', '该值会把完整 URL 传给 https 第三方', '改为 strict-origin-when-cross-origin')
  else add('referrer', 'Referrer-Policy', '通过', '策略较保守', '保持')

  // Permissions-Policy
  const permissions = get('permissions-policy')
  if (!permissions) add('permissions', 'Permissions-Policy', '建议改进', '未限制摄像头、麦克风、地理位置等能力', '加 Permissions-Policy: camera=(), microphone=(), geolocation=()')
  else add('permissions', 'Permissions-Policy', '通过', '已显式声明能力策略', '按业务细化白名单')

  // 信息泄露
  const powered = get('x-powered-by')
  const server = get('server')
  const via = get('x-aspnet-version')
  const leaks: string[] = []
  if (powered) leaks.push('X-Powered-By: ' + powered)
  if (via) leaks.push('X-AspNet-Version: ' + via)
  if (server && /\d/.test(server)) leaks.push('Server: ' + server)
  if (leaks.length) add('leak', '信息泄露头', '建议改进', '暴露了技术栈与版本：' + leaks.join('、'), '移除 X-Powered-By、X-AspNet-Version，Server 只保留产品名不带版本')
  else add('leak', '信息泄露头', '通过', '没有暴露框架版本', '保持')

  // Cookie
  const cookies = headers.filter((header) => header.name.toLowerCase() === 'set-cookie')
  if (cookies.length) {
    const weak = cookies
      .map((header, index) => ({ header, index }))
      .filter(({ header }) => {
        const value = header.value.toLowerCase()
        return !/httponly/.test(value) || !/secure/.test(value)
      })
    if (weak.length) add('cookie', 'Set-Cookie', '高风险', weak.length + ' 个 Cookie 缺少 HttpOnly 或 Secure', '给会话 Cookie 加 HttpOnly; Secure; SameSite=Lax')
    else add('cookie', 'Set-Cookie', '通过', cookies.length + ' 个 Cookie 都带 HttpOnly 与 Secure', '再确认 SameSite 是否合适')
  } else {
    add('cookie', 'Set-Cookie', '通过', '响应里没有下发 Cookie', '如后续需要会话，记得补 HttpOnly / Secure / SameSite')
  }

  // CORS 通配
  const cors = get('access-control-allow-origin')
  if (cors === '*') {
    const credentials = /true/i.test(get('access-control-allow-credentials'))
    add('cors', 'Access-Control-Allow-Origin', credentials ? '高风险' : '建议改进', credentials ? 'ACAO 为 * 同时又允许携带凭证，浏览器会直接拒绝，但也说明配置思路有误' : 'ACAO 为 *，任何站点都能读你的响应', '改成明确的白名单域名，并按请求 Origin 回显')
  } else if (cors) {
    add('cors', 'Access-Control-Allow-Origin', '通过', '已限定来源：' + cors, '保持白名单校验')
  }

  const counts: Record<Level, number> = { 通过: 0, 建议改进: 0, 高风险: 0 }
  checks.forEach((check) => {
    counts[check.level] += 1
  })
  const total = checks.length
  const score = Math.round(((counts.通过 + counts.建议改进 * 0.5) / total) * 100)
  const level: Level = counts.高风险 > 0 ? '高风险' : counts.建议改进 > 0 ? '建议改进' : '通过'

  return { checks, score, level, counts, headers, warnings }
}
