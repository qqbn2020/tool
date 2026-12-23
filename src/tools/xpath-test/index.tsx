import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Select, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import { describeXPath, runXPath } from './xpath'

const SAMPLE = `<?xml version="1.0" encoding="UTF-8"?>
<shop>
  <item id="1" stock="3">
    <name>机械键盘</name>
    <price currency="CNY">499</price>
  </item>
  <item id="2" stock="0">
    <name>无线鼠标</name>
    <price currency="CNY">129</price>
  </item>
  <item id="3" stock="12">
    <name>显示器支架</name>
    <price currency="USD">39</price>
  </item>
</shop>`

export default function XPathTestTool() {
  const [source, setSource] = useState(SAMPLE)
  const [expression, setExpression] = useState('//item[@stock>0]/name')
  const [sourceType, setSourceType] = useState<'xml' | 'html'>('xml')
  const [limit, setLimit] = useState('50')
  const [view, setView] = useState<ReturnType<typeof runXPath> | null>(null)
  const [error, setError] = useState('')
  const toast = useToast()

  const description = useMemo(() => describeXPath(expression), [expression])

  const run = () => {
    setError('')
    try {
      const parsedLimit = Number(limit)
      const result = runXPath(source, {
        sourceType,
        expression,
        limit: Number.isFinite(parsedLimit) && parsedLimit > 0 ? parsedLimit : 50,
      })
      setView(result)
      toast('已执行，命中 ' + (result.kind === 'nodes' ? result.total : 1) + ' 条', 'success')
    } catch (err) {
      setView(null)
      setError(err instanceof Error ? err.message : '执行失败')
      toast('执行失败', 'error')
    }
  }

  const copyResult = async () => {
    if (!view) return
    const payload =
      view.kind === 'nodes'
        ? JSON.stringify(
            view.matches.map((match) => ({ path: match.path, name: match.name, text: match.text, attrs: Object.fromEntries(match.attrs) })),
            null,
            2,
          )
        : view.value
    const ok = await copyText(payload)
    toast(ok ? '已复制结果' : '复制失败', ok ? 'success' : 'error')
  }

  return (
    <ToolLayout title="XPath 测试与提取" description="在本地对 XML / HTML 跑 XPath，看命中节点的真实路径、文本和属性，不联网">
      <Panel
        title="文档与表达式"
        action={
          <Button variant="ghost" onClick={() => setSource(SAMPLE)}>
            填入示例
          </Button>
        }
      >
        <TextBox value={source} onChange={setSource} rows={10} placeholder="<root><item>…</item></root>" />
        <div style={{ marginTop: 12 }}>
          <Field label="XPath 表达式" hint="浏览器执行的是 XPath 1.0；命名空间前缀默认不支持">
            <TextBox value={expression} onChange={setExpression} rows={2} mono placeholder="//item[@id='1']/name/text()" />
          </Field>
        </div>
        <div className="grid2" style={{ marginTop: 12 }}>
          <Field label="文档类型">
            <Select
              value={sourceType}
              onChange={(value) => setSourceType(value as 'xml' | 'html')}
              options={[
                { value: 'xml', label: 'XML（严格解析）' },
                { value: 'html', label: 'HTML（宽容解析）' },
              ]}
            />
          </Field>
          <Field label="最多展示条数" hint="1–500">
            <Input value={limit} onChange={setLimit} placeholder="50" ariaLabel="展示条数" />
          </Field>
        </div>
        <div className="row" style={{ marginTop: 12 }}>
          <Button onClick={run}>执行 XPath</Button>
          <Button variant="ghost" onClick={copyResult} disabled={!view}>
            复制结果
          </Button>
        </div>
        {error && <div style={{ marginTop: 10, fontSize: 13, color: 'var(--danger)' }}>{error}</div>}
      </Panel>

      <Panel title="表达式拆解">
        {description.steps.length === 0 ? (
          <div className="faint" style={{ fontSize: 13 }}>填写表达式后显示拆解结果</div>
        ) : (
          <ol style={{ margin: 0, paddingLeft: 20, lineHeight: 1.9, fontSize: 13 }}>
            {description.steps.map((step, index) => (
              <li key={index}>
                <span className="mono">{step.raw}</span>
                <span className="faint"> — {step.note}</span>
              </li>
            ))}
          </ol>
        )}
        {description.warnings.length > 0 && (
          <ul className="faint" style={{ margin: '8px 0 0', paddingLeft: 18, fontSize: 13 }}>
            {description.warnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        )}
      </Panel>

      {view && (
        <Panel title="执行结果">
          <div className="row" style={{ flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
            <span className="chip">{view.kind === 'nodes' ? '节点集' : view.kind === 'string' ? '字符串' : view.kind === 'number' ? '数字' : '布尔'}</span>
            <span className="chip">命中 {view.kind === 'nodes' ? view.total : 1} 条</span>
            {view.truncated && <span className="chip chip-warn">只展示前 {view.matches.length} 条</span>}
          </div>
          {view.kind !== 'nodes' && <ResultBox value={view.value} rows={3} />}
          {view.kind === 'nodes' && view.matches.length > 0 && (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr className="faint">
                    <th style={{ textAlign: 'left', padding: '6px 8px' }}>#</th>
                    <th style={{ textAlign: 'left', padding: '6px 8px' }}>节点</th>
                    <th style={{ textAlign: 'left', padding: '6px 8px' }}>路径</th>
                    <th style={{ textAlign: 'left', padding: '6px 8px' }}>文本</th>
                    <th style={{ textAlign: 'left', padding: '6px 8px' }}>属性</th>
                  </tr>
                </thead>
                <tbody>
                  {view.matches.map((match) => (
                    <tr key={match.index} style={{ borderTop: '1px solid var(--line)' }}>
                      <td style={{ padding: '6px 8px' }}>{match.index}</td>
                      <td className="mono" style={{ padding: '6px 8px', whiteSpace: 'nowrap' }}>{match.name}</td>
                      <td className="mono faint" style={{ padding: '6px 8px', wordBreak: 'break-all' }}>{match.path}</td>
                      <td style={{ padding: '6px 8px' }}>{match.text || '—'}</td>
                      <td className="mono faint" style={{ padding: '6px 8px' }}>
                        {match.attrs.length ? match.attrs.map(([key, value]) => key + '=' + value).join(' · ') : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {view.kind === 'nodes' && view.matches.length === 0 && <div className="faint" style={{ fontSize: 13 }}>没有命中任何节点</div>}
          {view.warnings.length > 0 && (
            <ul className="faint" style={{ margin: '10px 0 0', paddingLeft: 18, fontSize: 13 }}>
              {view.warnings.map((warning) => (
                <li key={warning}>{warning}</li>
              ))}
            </ul>
          )}
        </Panel>
      )}

      <Panel title="说明与边界">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>使用浏览器原生 DOMParser 与 document.evaluate，文档和表达式都不会上传。</li>
          <li>执行的是 XPath 1.0：支持 //、*、@属性、谓词、text()、contains()、starts-with()、last()、position() 等常用写法。</li>
          <li>不支持命名空间前缀（<span className="mono">ns:tag</span>），因为没有提供 resolver；遇到会直接报错，请先去掉前缀或用 local-name()。</li>
          <li>XML 模式按严格规则解析，标签不闭合会直接提示解析错误；HTML 模式更宽容，但结构会被浏览器自动修正。</li>
          <li>结果里的路径是带序号的绝对路径（如 <span className="mono">/shop/item[2]/name</span>），方便回到原文定位。</li>
          <li>只展示前 N 条（默认 50，最多 500），命中总数仍会如实显示；不会帮你抓网页，需要先把内容粘进来。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
