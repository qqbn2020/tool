import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, ResultBox, Select, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import { tsToZod } from './ts'

const SAMPLE = `export interface User {
  id: number
  name: string
  email?: string
  role: 'admin' | 'user' | 'guest'
  tags: string[]
  profile: Profile | null
  meta: Record<string, unknown>
  coords: [number, number]
}

export interface Profile {
  avatar: string
  bio?: string
}

export interface TreeNode {
  value: string
  children: TreeNode[]
}`

export default function TsToZodTool() {
  const [source, setSource] = useState(SAMPLE)
  const [exported, setExported] = useState(true)
  const [annotate, setAnnotate] = useState(true)
  const toast = useToast()

  const result = useMemo(() => {
    try {
      return { ok: true as const, ...tsToZod(source, { exported, annotateRecursive: annotate }) }
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : '解析失败' }
    }
  }, [source, exported, annotate])

  const copy = async () => {
    if (!result.ok) return
    const ok = await copyText(result.code)
    toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error')
  }

  return (
    <ToolLayout title="TypeScript 类型转 Zod" description="把现成的 interface / type 变成运行时校验器，避免类型和校验规则两头维护">
      <Panel
        title="TypeScript 类型"
        action={
          <Button variant="ghost" onClick={() => setSource(SAMPLE)}>
            填入示例
          </Button>
        }
      >
        <TextBox value={source} onChange={setSource} rows={16} placeholder="interface User { id: number }" />
        <div className="grid2" style={{ marginTop: 12 }}>
          <Field label="导出形式">
            <Select
              value={exported ? 'yes' : 'no'}
              onChange={(value) => setExported(value === 'yes')}
              options={[
                { value: 'yes', label: 'export' },
                { value: 'no', label: '不加 export' },
              ]}
            />
          </Field>
          <Field label="递归类型标注" hint="递归类型必须写成 z.ZodType<T>，否则 TS 报 7022">
            <Select
              value={annotate ? 'yes' : 'no'}
              onChange={(value) => setAnnotate(value === 'yes')}
              options={[
                { value: 'yes', label: '补 z.ZodType<T> 标注' },
                { value: 'no', label: '不标注' },
              ]}
            />
          </Field>
        </div>
      </Panel>

      {result.ok ? (
        <Panel
          title="Zod Schema"
          action={
            <Button variant="ghost" onClick={() => void copy()}>
              复制
            </Button>
          }
        >
          <div className="row" style={{ flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
            <span className="chip">{result.stats.interfaces} 个 interface</span>
            <span className="chip">{result.stats.types} 个 type</span>
            <span className="chip">{result.stats.fields} 个字段</span>
            {result.stats.recursive > 0 && <span className="chip chip-warn">{result.stats.recursive} 个递归类型</span>}
          </div>
          <ResultBox value={result.code} rows={20} />
          {result.warnings.length > 0 && (
            <ul className="faint" style={{ margin: '10px 0 0', paddingLeft: 18, fontSize: 13, lineHeight: 1.8 }}>
              {result.warnings.map((warning) => (
                <li key={warning}>{warning}</li>
              ))}
            </ul>
          )}
        </Panel>
      ) : (
        <Panel title="解析出错">
          <div style={{ color: 'var(--danger)', fontSize: 13 }}>{result.error}</div>
        </Panel>
      )}

      <Panel title="说明与边界">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>支持 interface / type 声明、嵌套对象、数组、元组、Record、联合类型、字符串与数字字面量、可选字段 <span className="mono">?</span>、以及 <span className="mono">| null</span> / <span className="mono">| undefined</span>。</li>
          <li>字符串字面量联合会生成 <span className="mono">z.enum([...])</span>；只有部分字面量时退化成 <span className="mono">z.union</span>。</li>
          <li>递归类型（例如树节点引用自身）会自动识别，输出 <span className="mono">z.lazy</span> 并补上 <span className="mono">z.ZodType&lt;T&gt;</span> 标注，保证能通过 tsc。</li>
          <li>交叉类型 <span className="mono">A &amp; B</span>、条件类型、映射类型、泛型参数、函数签名、装饰器都不支持；遇到会按 <span className="mono">z.unknown()</span> 处理并提示。</li>
          <li>没有声明在本文件里的类型名同样会退化成 <span className="mono">z.unknown()</span>，请在下方 warnings 里确认哪些需要手工补。</li>
          <li>生成结果依赖 zod 4 的 API（<span className="mono">z.enum</span>、<span className="mono">z.record(key, value)</span>）；zod 3 项目需要自行调整 <span className="mono">z.record</span> 的写法。</li>
          <li>不做类型名与变量名的冲突检查，也不要指望它理解 JSDoc 约束（min/max 之类需要手工补）。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
