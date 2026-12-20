import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, ResultBox, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

interface Rule {
  id: string
  name: string
  level: 'high' | 'mid'
  pattern: RegExp
  group?: number
}

interface Hit {
  rule: string
  level: 'high' | 'mid'
  line: number
  preview: string
  value: string
}

const RULES: Rule[] = [
  { id: 'aws-ak', name: 'AWS Access Key ID', level: 'high', pattern: /\b(AKIA|ASIA)[0-9A-Z]{16}\b/g },
  { id: 'aws-sk', name: 'AWS Secret Access Key 赋值', level: 'high', pattern: /aws_?secret_?access_?key\s*[:=]\s*['"]?([A-Za-z0-9/+=]{40})/gi, group: 1 },
  { id: 'gh-token', name: 'GitHub Token', level: 'high', pattern: /\b(gh[pousr]_[A-Za-z0-9]{36,255})\b/g },
  { id: 'slack', name: 'Slack Token', level: 'high', pattern: /\bxox[abprs]-[A-Za-z0-9-]{10,}/g },
  { id: 'google', name: 'Google API Key', level: 'high', pattern: /\bAIza[0-9A-Za-z_-]{35}\b/g },
  { id: 'stripe', name: 'Stripe 密钥', level: 'high', pattern: /\b(sk|pk|rk)_(live|test)_[0-9A-Za-z]{16,}\b/g },
  { id: 'private-key', name: '私钥块', level: 'high', pattern: /-----BEGIN (RSA |EC |OPENSSH |PGP )?PRIVATE KEY-----/g },
  { id: 'jwt', name: 'JWT Token', level: 'mid', pattern: /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g },
  { id: 'jdbc', name: '数据库连接串含密码', level: 'high', pattern: /\b[a-z]+:\/\/[^\s:@/]+:[^\s:@/]{6,}@[^\s/]+/gi },
  { id: 'passwd-assign', name: '密码类变量赋值', level: 'mid', pattern: /(password|passwd|pwd|secret|token|api_?key|access_?key)\s*[:=]\s*['"]([^'"\s]{6,})['"]/gi, group: 2 },
  { id: 'cn-id', name: '中国身份证号', level: 'mid', pattern: /\b[1-9]\d{5}(19|20)\d{2}(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])\d{3}[\dXx]\b/g },
  { id: 'cn-phone', name: '手机号', level: 'mid', pattern: /(?<!\d)1[3-9]\d{9}(?!\d)/g },
  { id: 'email', name: '邮箱地址', level: 'mid', pattern: /\b[\w.+-]+@[\w-]+\.[\w.-]{2,}\b/g },
  { id: 'ipv4-private', name: '内网 IP', level: 'mid', pattern: /\b(10\.\d{1,3}|192\.168|172\.(1[6-9]|2\d|3[01]))\.\d{1,3}\.\d{1,3}\b/g },
]

const shannon = (text: string): number => {
  const counts = new Map<string, number>()
  for (const char of text) counts.set(char, (counts.get(char) ?? 0) + 1)
  let entropy = 0
  for (const count of counts.values()) {
    const p = count / text.length
    entropy -= p * Math.log2(p)
  }
  return entropy
}

const mask = (value: string): string => {
  if (value.length <= 8) return '*'.repeat(value.length)
  return `${value.slice(0, 4)}${'*'.repeat(Math.min(12, value.length - 8))}${value.slice(-4)}`
}

const scan = (source: string) => {
  const lines = source.split(/\r?\n/)
  const hits: Hit[] = []
  const seen = new Set<string>()
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index]
    for (const rule of RULES) {
      rule.pattern.lastIndex = 0
      let match = rule.pattern.exec(line)
      while (match) {
        const value = rule.group ? (match[rule.group] ?? match[0]) : match[0]
        if (rule.id === 'email') {
          const tokenStart = line.lastIndexOf(' ', match.index)
          const before = line.slice(Math.max(0, tokenStart + 1), match.index)
          if (before.includes('://') || match[0].split('@').length > 2) {
            match = rule.pattern.exec(line)
            continue
          }
        }
        const key = `${rule.id}:${line}:${value}`
        if (!seen.has(key)) {
          seen.add(key)
          hits.push({ rule: rule.name, level: rule.level, line: index + 1, preview: mask(value), value })
        }
        if (match[0].length === 0) break
        match = rule.pattern.exec(line)
      }
    }
    for (const token of line.match(/[A-Za-z0-9+/=_-]{24,}/g) ?? []) {
      if (shannon(token) >= 4.3) {
        const key = `entropy:${line}:${token}`
        if (!seen.has(key)) {
          seen.add(key)
          hits.push({ rule: `高熵字符串（${shannon(token).toFixed(2)} bit/字符）`, level: 'mid', line: index + 1, preview: mask(token), value: token })
        }
      }
    }
  }
  const byRule = new Map<string, number>()
  for (const hit of hits) byRule.set(hit.rule, (byRule.get(hit.rule) ?? 0) + 1)
  return { hits, high: hits.filter((h) => h.level === 'high').length, byRule: Array.from(byRule.entries()) }
}

const SAMPLE = `DB_HOST=10.0.12.8
DB_PASSWORD="Sup3rS3cret!"
AWS_ACCESS_KEY_ID=AKIAIOSFODNN7EXAMPLE
aws_secret_access_key = wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY
GITHUB_TOKEN=ghp_16C7e42F292c6912E7710c838347Ae178B4a
API_KEY=AIzaSyD-1a2b3c4d5e6f7g8h9i0j1k2l3m4n5o6p
token=eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMDAxIn0.abc123def456ghi789
redis://admin:P@ssw0rd2026@10.0.0.9:6379/0
-----BEGIN RSA PRIVATE KEY-----
MIIEowIBAAKCAQEA...`

export default function SecretScanTool() {
  const [raw, setRaw] = useState(SAMPLE)
  const toast = useToast()
  const report = useMemo(() => scan(raw), [raw])

  const lineColor = { high: 'var(--danger)', mid: 'var(--warning)' }

  return (
    <ToolLayout title="密钥泄漏扫描" description="提交前把日志和代码贴进来过一遍：命中的值会打码显示，方便确认位置">
      <Panel title="文本">
        <Field label="粘贴待检查内容" hint="只在本页内存里匹配，不会上传">
          <TextBox value={raw} onChange={setRaw} rows={12} placeholder="DB_PASSWORD=…" />
        </Field>
        <div className="row" style={{ marginTop: 12, gap: 8 }}>
          <Button variant="ghost" onClick={() => setRaw(SAMPLE)}>填入示例</Button>
          <Button variant="ghost" onClick={() => setRaw('')}>清空</Button>
        </div>
      </Panel>

      <Panel
        title={`命中 ${report.hits.length} 处`}
        action={
          <Button
            variant="ghost"
            disabled={report.hits.length === 0}
            onClick={() =>
              copyText(report.hits.map((h) => `第 ${h.line} 行 [${h.level === 'high' ? '高危' : '注意'}] ${h.rule} → ${h.preview}`).join('\n')).then((ok) =>
                toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error'),
              )
            }
          >
            复制清单
          </Button>
        }
      >
        <table className="data-table">
          <tbody>
            <tr>
              <td style={{ width: 140 }}>高危 / 注意</td>
              <td>
                <span style={{ color: 'var(--danger)' }}>{report.high}</span> / <span style={{ color: 'var(--warning)' }}>{report.hits.length - report.high}</span>
              </td>
            </tr>
            <tr>
              <td>行数</td>
              <td className="mono">{raw ? raw.split(/\r?\n/).length : 0}</td>
            </tr>
          </tbody>
        </table>

        {report.hits.length === 0 ? (
          <p className="faint" style={{ marginTop: 12 }}>没有发现已知格式的密钥，但只能说明没命中规则，人工再核一遍更稳</p>
        ) : (
          <div className="stack" style={{ gap: 8, marginTop: 12 }}>
            {report.hits.map((hit, index) => (
              <div key={`${hit.line}-${index}`} className="row" style={{ gap: 10, alignItems: 'center' }}>
                <span className="chip" style={{ color: lineColor[hit.level], borderColor: lineColor[hit.level], flexShrink: 0 }}>
                  第 {hit.line} 行
                </span>
                <span style={{ fontSize: 13.5, minWidth: 0 }}>
                  {hit.rule} <span className="mono faint">{hit.preview}</span>
                </span>
              </div>
            ))}
          </div>
        )}
      </Panel>

      <Panel title="命中的类型">
        <ResultBox
          rows={4}
          value={
            report.byRule.length
              ? report.byRule.map(([name, count]) => `${name} × ${count}`).join('\n')
              : '暂无命中。规则覆盖：AWS / GitHub / Slack / Google / Stripe 密钥、私钥块、JWT、带密码的连接串、密码类赋值、身份证、手机号、邮箱、内网 IP、高熵串。'
          }
        />
        <p className="faint" style={{ marginTop: 10, lineHeight: 1.8 }}>
          规则是模式匹配，误报很常见（示例里的 AKIA 就是 AWS 文档公开的假密钥）。真命中了别只改代码，
          密钥已经进过历史就要吊销重发，并清 git 历史。
        </p>
      </Panel>
    </ToolLayout>
  )
}
