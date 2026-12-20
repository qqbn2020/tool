import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

type Target = 'js' | 'ts' | 'react'

const toCamel = (prop: string) => {
  const clean = prop.trim().replace(/^['"]|['"]$/g, '')
  if (clean.startsWith('--')) return clean
  return clean.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase())
}

const parseDecl = (decl: string): [string, string] | null => {
  const idx = decl.indexOf(':')
  if (idx < 0) return null
  const key = decl.slice(0, idx).trim()
  const value = decl.slice(idx + 1).trim()
  if (!key) return null
  return [key, value]
}

export default function CssToJsTool() {
  const [css, setCss] = useState(`.card {
  display: flex;
  gap: 12px;
  background-color: #fff;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, .08);
}`)
  const [target, setTarget] = useState<Target>('js')
  const toast = useToast()

  const result = useMemo(() => {
    const src = css.replace(/\/\*[\s\S]*?\*\//g, '')
    const blocks: Array<{ selector: string; body: string }> = []
    const re = /([^{}]+)\{([^{}]*)\}/g
    let m: RegExpExecArray | null
    while ((m = re.exec(src)) !== null) {
      blocks.push({ selector: m[1].trim(), body: m[2].trim() })
    }
    if (blocks.length === 0) return { ok: false as const, error: '没有解析到 CSS 规则块' }
    const objLines: string[] = []
    for (const b of blocks) {
      const entries = b.body.split(';').map(s => s.trim()).filter(Boolean)
        .map(parseDecl)
        .filter((x): x is [string, string] => x !== null)
      if (entries.length === 0) continue
      objLines.push(`  ${/^[a-zA-Z][\w-]*$/.test(b.selector) ? b.selector : `'${b.selector}'`}: {`)
      for (const [k, v] of entries) {
        const key = toCamel(k)
        const keyText = /^[a-zA-Z_$][\w$]*$/.test(key) ? key : `'${key}'`
        objLines.push(`    ${keyText}: '${v.replace(/'/g, "\\'")}',`)
      }
      objLines.push('  },')
    }
    const typeHead = target === 'ts' || target === 'react'
      ? 'const styles: Record<string, React.CSSProperties> = {\n'
      : 'const styles = {\n'
    const body = objLines.join('\n')
    const output = `${typeHead}${body}\n}\n`
    const reactUsage = target === 'react'
      ? `\n// 使用：<div style={styles['${blocks[0].selector}']}>…</div>`
      : ''
    return {
      ok: true as const,
      output: output + reactUsage,
      rules: blocks.length,
      props: blocks.reduce((sum, b) => sum + b.body.split(';').filter(s => s.trim()).length, 0),
      selectors: blocks.map(b => b.selector).join(' / '),
      plain: output,
    }
  }, [css, target])

  const text = result.ok ? (target === 'react' ? result.output : result.plain) : result.error

  return (
    <ToolLayout
      title="CSS 转 JS 对象"
      description="把 CSS 规则块转成 camelCase 的样式对象字面量，可选输出 TS 类型或 React 用法提示。"
    >
      <Panel title="输入">
        <Field label="输出形式">
          <Segmented
            value={target}
            onChange={value => setTarget(value as Target)}
            options={[
              { value: 'js', label: 'JS 对象' },
              { value: 'ts', label: 'TS 类型' },
              { value: 'react', label: 'React 用法' },
            ]}
          />
        </Field>
        <Field label="CSS 源码">
          <TextBox value={css} onChange={setCss} rows={10} placeholder=".card { display: flex; }" />
        </Field>
      </Panel>

      {result.ok && (
        <Panel title="解析概况">
          <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
            <span className="chip chip-ok mono">{result.rules} 个规则块</span>
            <span className="chip mono">{result.props} 条声明</span>
          </div>
          <div className="faint mono" style={{ marginTop: 8, fontSize: 13 }}>{result.selectors}</div>
        </Panel>
      )}
      {!result.ok && <div style={{ color: 'var(--danger)' }}>{result.error}</div>}

      <Panel
        title="转换结果"
        action={
          <Button
            onClick={() => {
              void copyText(text)
              toast('已复制', 'success')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={text} rows={14} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>属性名按「连字符后字母大写」转成 camelCase，CSS 变量 `--x` 保持原样不转。</li>
          <li>React 内联样式里的数值不需要引号与单位（部分属性除外），本工具为通用安全输出统一加引号，可自行去掉。</li>
          <li>嵌套规则、`@media`、`:hover` 这类伪类不会被展开，只处理最外层的平铺规则块。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
