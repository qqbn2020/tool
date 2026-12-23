import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Input, ResultBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import { cssToXpath } from './css2xpath'

const SAMPLES = ['#app > .list li:nth-child(2) a', 'input[type="email"][name$="mail"]', '.card:not(.disabled) .title', 'nav ~ section[data-role*="main"]']

export default function CssToLocatorTool() {
  const [input, setInput] = useState(SAMPLES[0] as string)
  const toast = useToast()

  const result = useMemo(() => {
    try {
      return { ok: true as const, data: cssToXpath(input) }
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : '转换失败' }
    }
  }, [input])

  const copy = async (text: string) => {
    const ok = await copyText(text)
    toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error')
  }

  return (
    <ToolLayout title="CSS 选择器转 XPath 与定位代码" description="一条 CSS 选择器换算出等价 XPath，并给出 Playwright / Puppeteer / Selenium / PHP 的定位代码">
      <Panel title="CSS 选择器">
        <Input value={input} onChange={setInput} placeholder="#app .item:nth-child(2)" ariaLabel="CSS 选择器" />
        <div className="row" style={{ flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
          {SAMPLES.map((sample) => (
            <Button key={sample} variant="ghost" onClick={() => setInput(sample)}>
              {sample}
            </Button>
          ))}
        </div>
      </Panel>

      {result.ok ? (
        <>
          <Panel title="等价 XPath" action={<Button variant="ghost" onClick={() => void copy(result.data.xpath)}>复制 XPath</Button>}>
            <ResultBox value={result.data.xpath} rows={4} />
            {result.data.warnings.length > 0 && (
              <ul className="faint" style={{ margin: '10px 0 0', paddingLeft: 18, fontSize: 13, lineHeight: 1.8 }}>
                {result.data.warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="逐步换算">
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr className="faint">
                    <th style={{ textAlign: 'left', padding: '6px 8px' }}>组合器</th>
                    <th style={{ textAlign: 'left', padding: '6px 8px' }}>CSS 片段</th>
                    <th style={{ textAlign: 'left', padding: '6px 8px' }}>XPath 片段</th>
                  </tr>
                </thead>
                <tbody>
                  {result.data.steps.map((step, index) => (
                    <tr key={step.xpath + index} style={{ borderTop: '1px solid var(--line)' }}>
                      <td className="mono faint" style={{ padding: '6px 8px', whiteSpace: 'nowrap' }}>
                        {step.combinator === '' ? '起始' : step.combinator === ' ' ? '后代(空格)' : step.combinator}
                      </td>
                      <td className="mono" style={{ padding: '6px 8px' }}>{step.selector}</td>
                      <td className="mono" style={{ padding: '6px 8px', wordBreak: 'break-all' }}>{step.xpath}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>

          {result.data.code.map((snippet) => (
            <Panel
              key={snippet.key}
              title={snippet.label}
              action={<Button variant="ghost" onClick={() => void copy(snippet.code)}>复制代码</Button>}
            >
              <ResultBox value={snippet.code} rows={8} />
            </Panel>
          ))}
        </>
      ) : (
        <Panel title="转换失败">
          <div style={{ color: 'var(--danger)', fontSize: 13 }}>{result.error}</div>
        </Panel>
      )}

      <Panel title="说明与边界">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>支持：标签、<span className="mono">*</span>、<span className="mono">#id</span>、<span className="mono">.class</span>、属性选择器（<span className="mono">= ^= $= *= ~= |=</span>）、以及组合器 <span className="mono">空格 &gt; + ~</span>。</li>
          <li>伪类支持 <span className="mono">:first-child / :last-child / :nth-child(n) / :nth-of-type(n) / :first-of-type / :last-of-type / :not(简单选择器)</span>。</li>
          <li><span className="mono">:nth-child</span> 用 <span className="mono">position()</span> 近似——浏览器按「同父下所有元素」计数，XPath 的 <span className="mono">*[n]</span> 在有文本/注释节点时可能差一位。</li>
          <li>不支持 <span className="mono">:hover / :focus / :checked</span> 这类状态伪类（静态 XPath 无对应语义），遇到会直接报错而不是给错误结果。</li>
          <li>属性选择器的 <span className="mono">i</span> / <span className="mono">s</span> 大小写标志没有 XPath 1.0 等价写法，会提示改用 <span className="mono">translate()</span>。</li>
          <li>生成的代码只是定位模板，事件等待、滚动、iframe 切换等上下文需要你按项目补。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
