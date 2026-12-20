import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const VOID_TAGS = ['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']

export default function HtmlToJsxTool() {
  const [html, setHtml] = useState(`<div class="card" for="a" tabindex="0">
  <img src="a.png" alt="">
  <label>名称</label>
  <input type="text" disabled>
  <p style="color:red;font-size:14px">文本 &mdash; 说明</p>
  <!-- 注释 -->
</div>`)
  const [quote, setQuote] = useState<'double' | 'single'>('double')
  const toast = useToast()

  const result = useMemo(() => {
    let out = html
    let changes = 0
    const bump = () => { changes++ }

    // class -> className, for -> htmlFor
    out = out.replace(/\sclass=/g, () => { bump(); return ' className=' })
    out = out.replace(/\sfor=/g, () => { bump(); return ' htmlFor=' })
    // 事件属性 onclick -> onClick
    out = out.replace(/\son([a-z]+)=/g, (_, ev: string) => {
      bump()
      return ` on${ev.charAt(0).toUpperCase()}${ev.slice(1)}=`
    })
    // 自闭合标签
    const voidRe = new RegExp(`<(${VOID_TAGS.join('|')})((?:[^>"']|"[^"]*"|'[^']*')*?)\\s*/?>`, 'gi')
    out = out.replace(voidRe, (_m, tag: string, attrs: string) => {
      bump()
      return `<${tag}${attrs.replace(/\s+$/, '')} />`
    })
    // style 字符串 -> 对象
    out = out.replace(/style="([^"]*)"/g, (_m, css: string) => {
      bump()
      const entries = css.split(';').map(s => s.trim()).filter(Boolean).map(s => {
        const i = s.indexOf(':')
        const k = s.slice(0, i).trim().replace(/-([a-z])/g, (_, c: string) => c.toUpperCase())
        const v = s.slice(i + 1).trim()
        return `${k}: '${v}'`
      })
      return `style={{ ${entries.join(', ')} }}`
    })
    // HTML 实体保留（JSX 支持），注释转 JSX 注释
    out = out.replace(/<!--([\s\S]*?)-->/g, (_m, c: string) => {
      bump()
      return `{/*${c}*/}`
    })
    // 属性引号统一
    if (quote === 'single') {
      out = out.replace(/([a-zA-Z-]+)="([^"]*)"/g, (_m, k: string, v: string) => {
        if (v.includes("'")) return _m
        return `${k}='${v}'`
      })
    }
    return { ok: true as const, out, changes, lines: out.split('\n').length }
  }, [html, quote])

  return (
    <ToolLayout
      title="HTML 转 JSX"
      description="class→className、for→htmlFor、事件属性驼峰、自闭合标签、style 转对象、注释转 {/* */}。"
    >
      <Panel title="输入">
        <Field label="属性引号">
          <Segmented
            value={quote}
            onChange={value => setQuote(value as 'double' | 'single')}
            options={[
              { value: 'double', label: '双引号' },
              { value: 'single', label: '单引号' },
            ]}
          />
        </Field>
        <Field label="HTML 源码">
          <TextBox value={html} onChange={setHtml} rows={10} placeholder="<div class=&quot;card&quot;></div>" />
        </Field>
      </Panel>

      <Panel title="转换概况">
        <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
          <span className="chip chip-ok mono">{result.changes} 处转换</span>
          <span className="chip mono">{result.lines} 行</span>
        </div>
      </Panel>

      <Panel
        title="JSX 结果"
        action={
          <Button
            onClick={() => {
              void copyText(result.out)
              toast('已复制', 'success')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={result.out} rows={14} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>最常踩的坑就是 `class` 写成 `className`、`for` 写成 `htmlFor`，以及 input / img 忘记闭合导致 JSX 编译报错。</li>
          <li>JSX 的属性值必须是表达式或引号字符串，直接写 `disabled` 可以，写 `disabled=&quot;disabled&quot;` 也可以。</li>
          <li>JSX 里 `&nbsp;` 这类实体是合法的，但 `style` 必须是对象而不能是字符串。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
