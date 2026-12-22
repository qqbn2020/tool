import { useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, Select, TextBox, ResultBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'

type Lang = 'babel' | 'typescript' | 'css' | 'html' | 'json' | 'markdown'

const LANGS: { value: Lang; label: string }[] = [
  { value: 'babel', label: 'JavaScript / JSX' },
  { value: 'typescript', label: 'TypeScript' },
  { value: 'css', label: 'CSS / SCSS' },
  { value: 'html', label: 'HTML' },
  { value: 'json', label: 'JSON' },
  { value: 'markdown', label: 'Markdown' },
]

const SAMPLE = `const  list=[1,2,3];
function sum(a,b){return a+b}
export default {list,sum:sum}`

/** 按语言加载 Prettier 对应插件（standalone 版按需拆包，不拉 CDN） */
async function loadPlugins(lang: Lang) {
  const [babel, estree, postcss, html, markdown] = await Promise.all([
    import('prettier/plugins/babel'),
    import('prettier/plugins/estree'),
    import('prettier/plugins/postcss'),
    import('prettier/plugins/html'),
    import('prettier/plugins/markdown'),
  ])
  const p = (m: any) => m.default ?? m
  if (lang === 'babel' || lang === 'typescript' || lang === 'json') return [p(babel), p(estree), p(postcss)]
  if (lang === 'css') return [p(postcss)]
  if (lang === 'html') return [p(html), p(postcss), p(babel), p(estree)]
  return [p(markdown), p(babel), p(estree), p(html), p(postcss)]
}

export default function CodeFormatTool() {
  const [lang, setLang] = useState<Lang>('babel')
  const [code, setCode] = useState(SAMPLE)
  const [width, setWidth] = useState('100')
  const [quote, setQuote] = useState<'single' | 'double'>('single')
  const [semi, setSemi] = useState(true)
  const [result, setResult] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const toast = useToast()

  const run = async () => {
    setBusy(true); setError(''); setResult('')
    try {
      const prettier: any = await import('prettier/standalone')
      const plugins = await loadPlugins(lang)
      const output = await prettier.format(code, {
        parser: lang,
        plugins,
        printWidth: Math.max(40, Number(width) || 100),
        tabWidth: 2,
        semi,
        singleQuote: quote === 'single',
        trailingComma: 'all',
      })
      setResult(output)
      toast('格式化完成', 'success')
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      setError(msg.split('\n').slice(0, 3).join('\n'))
    } finally { setBusy(false) }
  }

  const ext = { babel: 'js', typescript: 'ts', css: 'css', html: 'html', json: 'json', markdown: 'md' }[lang]

  return (
    <ToolLayout description="用与编辑器相同的 Prettier 规则美化代码，支持 JS / TS / CSS / HTML / JSON / Markdown，全部在本地运行">
      <Panel title="代码输入">
        <TextBox value={code} onChange={setCode} rows={10} placeholder="粘贴要格式化的代码…" />
        <div className="grid2" style={{ marginTop: 12 }}>
          <Field label="语言">
            <Select value={lang} onChange={(v) => setLang(v as Lang)} options={LANGS} ariaLabel="语言" />
          </Field>
          <Field label="每行宽度">
            <Input type="number" value={width} onChange={setWidth} min={40} max={200} />
          </Field>
          <Field label="引号">
            <Select
              value={quote}
              onChange={(v) => setQuote(v as 'single' | 'double')}
              options={[{ value: 'single', label: '单引号' }, { value: 'double', label: '双引号' }]}
              ariaLabel="引号"
            />
          </Field>
          <Field label="语句末尾分号">
            <label className="row" style={{ gap: 8, alignItems: 'center' }}>
              <input type="checkbox" checked={semi} onChange={(e) => setSemi(e.target.checked)} />
              <span className="faint">{semi ? '保留分号' : '去掉分号'}</span>
            </label>
          </Field>
        </div>
        <div className="row" style={{ gap: 8, marginTop: 12 }}>
          <Button onClick={() => void run()} disabled={busy || !code.trim()}>{busy ? '格式化中…' : '格式化'}</Button>
          <Button variant="ghost" disabled={!result} onClick={() => { setCode(result); toast('结果已回填到输入框', 'success') }}>用结果覆盖输入</Button>
        </div>
        {error && <pre className="faint" style={{ color: 'var(--danger)', marginTop: 10, whiteSpace: 'pre-wrap' }}>{error}</pre>}
      </Panel>

      {result && (
        <Panel title="格式化结果" action={<span className="chip">.{ext}</span>}>
          <ResultBox value={result} rows={16} />
        </Panel>
      )}
    </ToolLayout>
  )
}
