import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Select, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import { gqlToTs } from './gql'

const SAMPLE = `"""商品"""
type Product implements Node {
  id: ID!
  title: String!
  price: Float!
  tags: [String!]!
  desc: String
  images: [String]
  status: Status!
  variants(first: Int! = 10, after: String): [Variant!]!
}

interface Node {
  id: ID!
}

type Variant {
  sku: String!
  stock: Int!
}

enum Status {
  DRAFT
  ONLINE
  OFFLINE
}

union SearchResult = Product | Variant

input ProductFilter {
  keyword: String
  status: Status = ONLINE
  minPrice: Float
}`

export default function GraphqlToTsTool() {
  const [source, setSource] = useState(SAMPLE)
  const [target, setTarget] = useState<'interface' | 'type'>('interface')
  const [argsInterfaces, setArgsInterfaces] = useState(true)
  const [dateTime, setDateTime] = useState('string')
  const [jsonScalar, setJsonScalar] = useState('Record<string, unknown>')
  const toast = useToast()

  const result = useMemo(() => {
    try {
      const scalarMap: Record<string, string> = {}
      if (dateTime.trim()) scalarMap.DateTime = dateTime.trim()
      if (jsonScalar.trim()) scalarMap.JSON = jsonScalar.trim()
      return { ok: true as const, ...gqlToTs(source, { target, argsInterfaces, scalarMap }) }
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : '解析失败' }
    }
  }, [source, target, argsInterfaces, dateTime, jsonScalar])

  const copy = async () => {
    if (!result.ok) return
    const ok = await copyText(result.code)
    toast(ok ? '已复制 TypeScript' : '复制失败', ok ? 'success' : 'error')
  }

  return (
    <ToolLayout title="GraphQL Schema 转 TypeScript" description="把 SDL 定义转成可直接用的 TS 类型，保留可空、列表嵌套和枚举字面量">
      <Panel
        title="GraphQL SDL"
        action={
          <Button variant="ghost" onClick={() => setSource(SAMPLE)}>
            填入示例
          </Button>
        }
      >
        <TextBox value={source} onChange={setSource} rows={16} placeholder="type Query { … }" />
        <div className="grid2" style={{ marginTop: 12 }}>
          <Field label="输出形式" hint="interface 便于 extends；type 便于交叉合并">
            <Select
              value={target}
              onChange={(value) => setTarget(value as 'interface' | 'type')}
              options={[
                { value: 'interface', label: 'interface' },
                { value: 'type', label: 'type 别名' },
              ]}
            />
          </Field>
          <Field label="为带参字段生成 Args" hint="例如 ProductVariantsArgs">
            <Select
              value={argsInterfaces ? 'yes' : 'no'}
              onChange={(value) => setArgsInterfaces(value === 'yes')}
              options={[
                { value: 'yes', label: '生成' },
                { value: 'no', label: '不生成' },
              ]}
            />
          </Field>
        </div>
        <div className="grid2" style={{ marginTop: 12 }}>
          <Field label="自定义标量 DateTime →" hint="留空则按 unknown 处理">
            <Input value={dateTime} onChange={setDateTime} placeholder="string" ariaLabel="DateTime 映射" />
          </Field>
          <Field label="自定义标量 JSON →">
            <Input value={jsonScalar} onChange={setJsonScalar} placeholder="Record<string, unknown>" ariaLabel="JSON 映射" />
          </Field>
        </div>
      </Panel>

      {result.ok ? (
        <Panel
          title="TypeScript"
          action={
            <Button variant="ghost" onClick={() => void copy()}>
              复制
            </Button>
          }
        >
          <div className="row" style={{ flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
            <span className="chip">{result.stats.types} 个 type/interface</span>
            <span className="chip">{result.stats.inputs} 个 input</span>
            <span className="chip">{result.stats.enums} 个 enum</span>
            <span className="chip">{result.stats.unions} 个 union</span>
            <span className="chip">{result.stats.fields} 个字段</span>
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
          <li>支持 type / interface / input / enum / union / scalar 六种顶层定义，以及 implements、字段参数和默认值。</li>
          <li>可空规则严格按 GraphQL：没有 <span className="mono">!</span> 的字段生成 <span className="mono">T | null</span>；<span className="mono">[String]</span> 生成 <span className="mono">(string | null)[] | null</span>。</li>
          <li>枚举生成字符串字面量联合类型，并额外给一份 <span className="mono">XxxValues</span> 常量数组，方便做下拉选项。</li>
          <li>不支持：query / mutation / subscription 定义、directive 定义、extend 扩展（会被跳过）、interface 字段的抽象解析。</li>
          <li>字段上标注 <span className="mono">@deprecated</span> 等信息会被忽略；描述文本（"""…"""）不进入输出。</li>
          <li>没有做的映射（例如 federation 的 <span className="mono">_Any</span>、<span className="mono">_FieldSet</span>）会提示可用 unknown 兜底。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
