import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const SAMPLE_PARAMS = `q=工具 箱
page=2
tags=编码
tags=开发
utm_source=wechat`

export default function UrlBuilderTool() {
  const [base, setBase] = useState('https://example.com/search')
  const [params, setParams] = useState(SAMPLE_PARAMS)
  const [sort, setSort] = useState<'keep' | 'sort'>('keep')
  const [encode, setEncode] = useState<'on' | 'raw'>('on')
  const toast = useToast()

  const out = useMemo(() => {
    const pairs: { key: string; value: string }[] = []
    const warnings: string[] = []
    params.split(/\r?\n/).forEach((line, index) => {
      const text = line.trim()
      if (!text || text.startsWith('#')) return
      const at = text.indexOf('=')
      if (at < 0) {
        warnings.push(`第 ${index + 1} 行「${text}」没有等号，按空值处理`)
        pairs.push({ key: text, value: '' })
        return
      }
      pairs.push({ key: text.slice(0, at), value: text.slice(at + 1) })
    })
    const ordered = sort === 'sort' ? [...pairs].sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0)) : pairs
    const query = ordered
      .map((pair) => {
        const key = encode === 'on' ? encodeURIComponent(pair.key) : pair.key
        const value = encode === 'on' ? encodeURIComponent(pair.value) : pair.value
        return value === '' && encode === 'on' ? `${key}=` : `${key}=${value}`
      })
      .join('&')
    const trimmed = base.trim()
    const url = query ? `${trimmed}${trimmed.includes('?') ? '&' : '?'}${query}` : trimmed
    let parsed: { protocol: string; host: string; path: string; count: number } | null = null
    try {
      const object = new URL(url)
      parsed = { protocol: object.protocol.replace(':', ''), host: object.host, path: object.pathname, count: [...object.searchParams.keys()].length }
    } catch {
      parsed = null
    }
    const duplicates = Object.entries(
      ordered.reduce<Record<string, number>>((acc, pair) => {
        acc[pair.key] = (acc[pair.key] ?? 0) + 1
        return acc
      }, {}),
    )
      .filter(([, count]) => count > 1)
      .map(([key, count]) => `${key} × ${count}`)
    return { url, query, warnings, parsed, duplicates, pairCount: pairs.length }
  }, [base, params, sort, encode])

  return (
    <ToolLayout title="URL 查询参数构造" description="别再手拼 & 和 ? 了：参数列表贴进来，编码、排序、重复键一次处理干净">
      <Panel
        title="参数"
        action={
          <Segmented
            value={sort}
            onChange={(value) => setSort(value as 'keep' | 'sort')}
            options={[
              { value: 'keep', label: '保持顺序' },
              { value: 'sort', label: '按 key 排序' },
            ]}
          />
        }
      >
        <Field label="基础地址" hint="可带已有查询串">
          <Input value={base} onChange={setBase} placeholder="https://example.com/search" ariaLabel="基础地址" />
        </Field>
        <Field label="参数（一行一个 key=value）" hint="同名键保留多次，适合数组参数">
          <TextBox value={params} onChange={setParams} rows={7} placeholder="page=2" />
        </Field>
        <div className="row" style={{ marginTop: 12, gap: 12, alignItems: 'center' }}>
          <Segmented
            value={encode}
            onChange={(value) => setEncode(value as 'on' | 'raw')}
            options={[
              { value: 'on', label: '自动编码' },
              { value: 'raw', label: '原样输出' },
            ]}
          />
          <Button
            variant="ghost"
            onClick={() => copyText(out.url).then((ok) => toast(ok ? '已复制 URL' : '复制失败', ok ? 'success' : 'error'))}
          >
            复制 URL
          </Button>
        </div>
      </Panel>

      <Panel title="结果">
        <ResultBox value={out.url} rows={4} />
        <table className="data-table" style={{ marginTop: 12 }}>
          <tbody>
            <tr>
              <td style={{ width: 160 }}>查询串</td>
              <td className="mono" style={{ wordBreak: 'break-all' }}>{out.query || '（无）'}</td>
            </tr>
            <tr>
              <td>参数个数</td>
              <td className="mono">{out.pairCount}</td>
            </tr>
            <tr>
              <td>重复键</td>
              <td className="mono">{out.duplicates.length ? out.duplicates.join('、') : '无'}</td>
            </tr>
            <tr>
              <td>解析校验</td>
              <td className="mono">
                {out.parsed ? `${out.parsed.protocol}://${out.parsed.host}${out.parsed.path}，${out.parsed.count} 个参数` : '地址不完整或格式不合法（缺少协议或域名）'}
              </td>
            </tr>
          </tbody>
        </table>
        {out.warnings.length > 0 && (
          <div style={{ marginTop: 10 }}>
            {out.warnings.map((warning) => (
              <p key={warning} className="faint" style={{ margin: '4px 0', color: 'var(--warning)' }}>· {warning}</p>
            ))}
          </div>
        )}
      </Panel>
    </ToolLayout>
  )
}
