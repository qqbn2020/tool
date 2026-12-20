import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const TRACKING = [
  'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'utm_id', 'utm_name',
  'gclid', 'fbclid', 'msclkid', 'yclid', 'dclid', 'twclid', 'ttclid',
  'spm', 'scm', 'from', 'share_source', 'share_medium', 'share_plat', 'share_session_id',
  'ref', 'ref_src', 'mc_cid', 'mc_eid', '_hsenc', '_hsmi', 'igshid', 'si',
]

export default function UrlNormalizeTool() {
  const [raw, setRaw] = useState(
    'https://Example.COM:443/a//b/../c/index.html?utm_source=wx&utm_medium=share&id=42&fbclid=abc#section',
  )
  const [dropHash, setDropHash] = useState('drop')
  const [dropIndex, setDropIndex] = useState('keep')
  const [caseMode, setCaseMode] = useState<'lower' | 'keep'>('lower')
  const toast = useToast()

  const out = useMemo(() => {
    const text = raw.trim()
    if (!text) return { value: '', removed: [] as string[], error: '' }
    let url: URL
    try {
      url = new URL(text)
    } catch {
      return { value: '', removed: [], error: '不是合法 URL，记得带协议（http:// 或 https://）' }
    }
    const removed: string[] = []
    for (const key of [...url.searchParams.keys()]) {
      if (TRACKING.includes(key.toLowerCase())) {
        url.searchParams.delete(key)
        removed.push(key)
      }
    }
    if (caseMode === 'lower') {
      url.hostname = url.hostname.toLowerCase()
      url.protocol = url.protocol.toLowerCase()
    }
    if ((url.protocol === 'http:' && url.port === '80') || (url.protocol === 'https:' && url.port === '443')) url.port = ''
    url.pathname = url.pathname.replace(/\/{2,}/g, '/')
    const parts = url.pathname.split('/')
    const stack: string[] = []
    for (const part of parts) {
      if (part === '..') stack.pop()
      else if (part !== '.') stack.push(part)
    }
    url.pathname = stack.join('/') || '/'
    if (dropIndex === 'drop') url.pathname = url.pathname.replace(/\/index\.(html?|php)$/i, '/')
    if (dropHash === 'drop') url.hash = ''
    let value = url.toString()
    if (url.pathname !== '/' && url.search === '' && url.hash === '') value = value.replace(/\/$/, '')
    return { value, removed, error: '' }
  }, [raw, dropHash, dropIndex, caseMode])

  return (
    <ToolLayout title="URL 清理与规范化" description="从微信、微博复制来的链接带着一堆 utm 与 spm，清一遍再分享或存库更干净">
      <Panel title="输入">
        <Field label="URL">
          <TextBox value={raw} onChange={setRaw} rows={4} placeholder="https://example.com/page?utm_source=..." />
        </Field>
        <div className="row" style={{ marginTop: 12, gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          <Segmented
            value={dropHash}
            onChange={(value) => setDropHash(value)}
            options={[
              { value: 'drop', label: '去掉 #hash' },
              { value: 'keep', label: '保留 hash' },
            ]}
          />
          <Segmented
            value={dropIndex}
            onChange={(value) => setDropIndex(value)}
            options={[
              { value: 'drop', label: '去掉 index.html' },
              { value: 'keep', label: '保留' },
            ]}
          />
          <Segmented
            value={caseMode}
            onChange={(value) => setCaseMode(value as 'lower' | 'keep')}
            options={[
              { value: 'lower', label: '域名小写' },
              { value: 'keep', label: '保持原样' },
            ]}
          />
        </div>
      </Panel>

      <Panel
        title="结果"
        action={<Button variant="ghost" disabled={!out.value} onClick={() => copyText(out.value).then((ok) => toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error'))}>复制</Button>}
      >
        {out.error ? (
          <p style={{ margin: 0, color: 'var(--danger)', fontSize: 13.5 }}>{out.error}</p>
        ) : (
          <>
            <ResultBox value={out.value} rows={3} />
            <table className="data-table" style={{ marginTop: 12 }}>
              <tbody>
                <tr>
                  <td style={{ width: 160 }}>移除的追踪参数</td>
                  <td className="mono">{out.removed.length ? out.removed.join(', ') : '无'}</td>
                </tr>
                <tr>
                  <td>长度变化</td>
                  <td className="mono">{raw.trim().length} → {out.value.length} 字符</td>
                </tr>
              </tbody>
            </table>
          </>
        )}
      </Panel>

      <Panel title="清理了什么">
        <ResultBox
          rows={6}
          value={`· 追踪参数：utm_*、gclid、fbclid、msclkid、spm、scm、share_*、igshid、si 等 30 余个
· 冗余路径：// 折叠、/a/../b 解析、结尾 index.html / index.php
· 默认端口：80（http）、443（https）直接省略
· 域名与协议统一小写（路径大小写保留，服务器可能敏感）

不做的事：不解析短链（需联网）、不改排序参数、不动路径里的大小写。`}
        />
      </Panel>
    </ToolLayout>
  )
}
