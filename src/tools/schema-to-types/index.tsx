import { useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Select, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import { downloadBlob } from '../../shared/lib/file-crypto'
import { jsonSchemaToTypes } from './schema'

const SAMPLE = `{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "title": "User",
  "type": "object",
  "required": ["id", "name", "email", "status", "tags"],
  "properties": {
    "id": { "type": "integer", "minimum": 1, "description": "用户 ID" },
    "name": { "type": "string", "minLength": 1, "maxLength": 64 },
    "email": { "type": "string", "format": "email" },
    "status": { "type": "string", "enum": ["active", "banned", "pending"] },
    "age": { "type": ["integer", "null"], "minimum": 0, "maximum": 150 },
    "balance": { "type": "number", "description": "余额，单位元" },
    "avatar": { "type": "string", "format": "uri" },
    "tags": { "type": "array", "items": { "type": "string" } },
    "address": { "$ref": "#/definitions/Address" },
    "profile": {
      "type": "object",
      "properties": {
        "company": { "type": "string" },
        "level": { "type": "integer" }
      }
    },
    "contact": {
      "oneOf": [
        { "type": "object", "required": ["email"], "properties": { "email": { "type": "string", "format": "email" } } },
        { "type": "object", "required": ["phone"], "properties": { "phone": { "type": "string", "pattern": "^1[3-9]\\\\d{9}$" } } }
      ]
    }
  },
  "definitions": {
    "Address": {
      "type": "object",
      "required": ["city"],
      "properties": {
        "province": { "type": "string" },
        "city": { "type": "string" },
        "zip": { "type": "string", "pattern": "^\\\\d{6}$" }
      }
    }
  }
}`

export default function SchemaToTypesTool() {
  const [input, setInput] = useState(SAMPLE)
  const [name, setName] = useState('User')
  const [target, setTarget] = useState('both')
  const [strict, setStrict] = useState('loose')
  const [code, setCode] = useState('')
  const [warnings, setWarnings] = useState<string[]>([])
  const [stats, setStats] = useState('')
  const [error, setError] = useState('')
  const toast = useToast()

  const generate = () => {
    setError('')
    try {
      const result = jsonSchemaToTypes(input, {
        rootName: name || 'Root',
        target: target as 'ts' | 'zod' | 'both',
        strict: strict === 'on',
      })
      setCode(result.code)
      setWarnings(result.warnings)
      setStats(`类型 ${result.stats.types} 个 · 字段 ${result.stats.fields} 个 · 最深 ${result.stats.depth} 层`)
      toast('已生成类型代码', 'success')
    } catch (err) {
      setCode('')
      setWarnings([])
      setStats('')
      setError(err instanceof Error ? err.message : '生成失败')
    }
  }

  const suffix = target === 'zod' ? 'schema.ts' : 'types.ts'

  return (
    <ToolLayout title="JSON Schema 转 TS / Zod" description="把已有的 JSON Schema 直接变成 TypeScript 接口或 Zod 校验代码，支持本地 $ref 与组合关键字">
      <Panel title="JSON Schema">
        <TextBox value={input} onChange={setInput} rows={14} placeholder="粘贴 draft-07 JSON Schema" />
        <div className="grid2" style={{ marginTop: 12 }}>
          <Field label="根类型名">
            <Input value={name} onChange={setName} placeholder="User" />
          </Field>
          <Field label="输出目标">
            <Select
              value={target}
              onChange={setTarget}
              options={[
                { value: 'both', label: 'TypeScript + Zod' },
                { value: 'ts', label: '只出 TypeScript' },
                { value: 'zod', label: '只出 Zod' },
              ]}
            />
          </Field>
          <Field label="对象策略（仅 Zod）">
            <Select
              value={strict}
              onChange={setStrict}
              options={[
                { value: 'loose', label: '默认（剥离多余字段）' },
                { value: 'on', label: 'strict（多余字段报错）' },
              ]}
            />
          </Field>
        </div>
        <div className="row" style={{ marginTop: 12, flexWrap: 'wrap' }}>
          <Button onClick={generate}>生成代码</Button>
          <Button variant="ghost" onClick={() => setInput(SAMPLE)}>填入示例</Button>
        </div>
        {error && <div style={{ marginTop: 10, fontSize: 12, color: 'var(--danger)' }}>{error}</div>}
        {stats && <div className="faint" style={{ marginTop: 10, fontSize: 12 }}>{stats}</div>}
        {warnings.length > 0 && (
          <ul className="faint" style={{ marginTop: 8, paddingLeft: 18, fontSize: 12, lineHeight: 1.8 }}>
            {warnings.map((item) => <li key={item}>{item}</li>)}
          </ul>
        )}
      </Panel>

      <Panel
        title="生成的代码"
        action={
          <div className="row">
            <Button
              variant="ghost"
              disabled={!code}
              onClick={async () => {
                const ok = await copyText(code)
                toast(ok ? '代码已复制' : '复制失败', ok ? 'success' : 'error')
              }}
            >
              复制
            </Button>
            <Button
              variant="ghost"
              disabled={!code}
              onClick={() => {
                downloadBlob(new Blob([code], { type: 'text/plain;charset=utf-8' }), `${name || 'schema'}.${suffix}`)
                toast('已导出文件', 'success')
              }}
            >
              下载 {suffix}
            </Button>
          </div>
        }
      >
        <ResultBox value={code} rows={22} placeholder="点「生成代码」后显示" />
      </Panel>

      <Panel title="说明与边界">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>按 draft-07 子集处理：<span className="mono">type / properties / required / items / enum / const / oneOf / anyOf / allOf / $ref / additionalProperties / format / minimum / maximum / minLength / maxLength / pattern / nullable</span>。</li>
          <li><span className="mono">$ref</span> 只支持文档内引用（<span className="mono">#/definitions/X</span>、<span className="mono">#/$defs/X</span>）；外部文件引用会明确报错，请先把引用的 Schema 合并进来。</li>
          <li>循环引用（例如树节点引用自身）在 TypeScript 里天然可用，Zod 侧会自动包一层 <span className="mono">z.lazy(() =&gt; X)</span>。</li>
          <li><span className="mono">allOf</span> 只有成员都是对象时才合并成单个接口，否则退化为交叉类型；<span className="mono">patternProperties</span> 在 TS 无法表达，会被忽略并提示。</li>
          <li>Zod 侧使用 <span className="mono">z.string().email()</span> 这类写法，但 IP 用内联正则（zod 4 已移除 .ip()）；动态键暂不生成 <span className="mono">.catchall()</span>，需要请手工补。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
