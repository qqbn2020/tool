import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Select, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import { convertAvro, type AvroMode } from './avro'

const AVRO_SAMPLE = JSON.stringify(
  {
    type: 'record',
    name: 'User',
    namespace: 'com.demo',
    fields: [
      { name: 'id', type: 'long' },
      { name: 'email', type: 'string' },
      { name: 'nickname', type: ['null', 'string'] },
      { name: 'role', type: { type: 'enum', name: 'Role', symbols: ['ADMIN', 'USER'] } },
      { name: 'createdAt', type: { type: 'long', logicalType: 'timestamp-millis' } },
    ],
  },
  null,
  2,
)

const JSON_SAMPLE = JSON.stringify(
  {
    $schema: 'http://json-schema.org/draft-07/schema#',
    title: 'Order',
    type: 'object',
    required: ['id', 'amount'],
    properties: {
      id: { type: 'integer' },
      amount: { type: 'number' },
      note: { type: 'string' },
      status: { type: 'string', enum: ['paid', 'unpaid'] },
      items: { type: 'array', items: { type: 'object', properties: { sku: { type: 'string' } }, required: ['sku'] } },
    },
  },
  null,
  2,
)

export default function AvroSchemaTool() {
  const [mode, setMode] = useState<AvroMode>('avro-to-ts')
  const [source, setSource] = useState(AVRO_SAMPLE)
  const [namespace, setNamespace] = useState('com.demo')
  const toast = useToast()

  const result = useMemo(() => {
    try {
      return { ok: true as const, ...convertAvro(source, { mode, namespace }) }
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : '解析失败' }
    }
  }, [source, mode, namespace])

  const fillSample = () => setSource(mode === 'json-to-avro' ? JSON_SAMPLE : AVRO_SAMPLE)

  const copy = async () => {
    if (!result.ok) return
    const ok = await copyText(result.code)
    toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error')
  }

  return (
    <ToolLayout title="Avro Schema 互转" description="Avro 与 JSON Schema / TypeScript 之间双向转换，认清 union-null 与 optional 的区别">
      <Panel
        title="输入"
        action={
          <Button variant="ghost" onClick={fillSample}>
            填入示例
          </Button>
        }
      >
        <div className="grid2">
          <Field label="转换方向">
            <Select
              value={mode}
              onChange={(value) => setMode(value as AvroMode)}
              options={[
                { value: 'avro-to-ts', label: 'Avro → TypeScript' },
                { value: 'avro-to-json', label: 'Avro → JSON Schema' },
                { value: 'json-to-avro', label: 'JSON Schema → Avro' },
              ]}
            />
          </Field>
          <Field label="namespace" hint="只在 JSON Schema → Avro 时使用">
            <Input value={namespace} onChange={setNamespace} placeholder="com.example" ariaLabel="namespace" />
          </Field>
        </div>
        <div style={{ marginTop: 12 }}>
          <TextBox value={source} onChange={setSource} rows={14} placeholder='{"type":"record","name":"User",…}' />
        </div>
      </Panel>

      {result.ok ? (
        <Panel
          title={mode === 'avro-to-ts' ? 'TypeScript' : mode === 'avro-to-json' ? 'JSON Schema' : 'Avro Schema'}
          action={
            <Button variant="ghost" onClick={() => void copy()}>
              复制
            </Button>
          }
        >
          {mode !== 'json-to-avro' && (
            <div className="row" style={{ flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
              <span className="chip">{result.stats.records} 个 record</span>
              <span className="chip">{result.stats.enums} 个 enum</span>
              <span className="chip">{result.stats.fields} 个字段</span>
            </div>
          )}
          <ResultBox value={result.code} rows={22} />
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
          <li>Avro 的 <span className="mono">['null', T]</span> 表示「可空但字段一定存在」，所以生成的 TS 字段不加 <span className="mono">?</span>，只有 <span className="mono">| null</span>。</li>
          <li>JSON Schema 的 <span className="mono">required</span> 才对应「必须有值」，没在 required 里的字段转成 Avro 会加 <span className="mono">['null', …]</span> 并带 <span className="mono">default: null</span>。</li>
          <li>支持 record / enum / array / map / union / 基本类型 / logicalType（timestamp-* 映射成 Date，decimal 按 number 并提示精度损失）。</li>
          <li>fixed、bytes 没有精确的 TS 等价物，分别按 string 处理并给出提示。</li>
          <li>JSON Schema 的 <span className="mono">$ref</span> 只在同文件内按名字引用；顶层 definitions 不会自动内联，会提示可能缺少声明。</li>
          <li>Avro 默认值（default）在转 TS / JSON Schema 时只用于判断可空，不做取值校验；也不生成 Avro 的序列化代码。</li>
          <li>两种格式的语义并不完全等价（例如 JSON Schema 的 additionalProperties、pattern、format 细节），转换后请以生成结果为准做一次核对。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
