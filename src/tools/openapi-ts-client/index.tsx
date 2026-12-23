import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Select, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import { openApiToTs } from './openapi'

const SAMPLE = JSON.stringify(
  {
    openapi: '3.0.3',
    info: { title: '示例 API', version: '1.0.0' },
    components: {
      schemas: {
        User: {
          type: 'object',
          required: ['id', 'email'],
          properties: {
            id: { type: 'integer' },
            email: { type: 'string', format: 'email' },
            nickname: { type: 'string', nullable: true },
            role: { type: 'string', enum: ['admin', 'user'] },
            tags: { type: 'array', items: { type: 'string' } },
            profile: { $ref: '#/components/schemas/Profile' },
          },
        },
        Profile: { type: 'object', properties: { avatar: { type: 'string' }, bio: { type: 'string' } } },
        UserList: { type: 'object', properties: { items: { type: 'array', items: { $ref: '#/components/schemas/User' } }, total: { type: 'integer' } } },
      },
    },
    paths: {
      '/users': {
        get: {
          operationId: 'listUsers',
          parameters: [
            { name: 'page', in: 'query', schema: { type: 'integer' } },
            { name: 'keyword', in: 'query', schema: { type: 'string' } },
          ],
          responses: { '200': { content: { 'application/json': { schema: { $ref: '#/components/schemas/UserList' } } } } },
        },
        post: {
          requestBody: { content: { 'application/json': { schema: { $ref: '#/components/schemas/User' } } } },
          responses: { '201': { content: { 'application/json': { schema: { $ref: '#/components/schemas/User' } } } } },
        },
      },
      '/users/{id}': {
        get: {
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
          responses: { '200': { content: { 'application/json': { schema: { $ref: '#/components/schemas/User' } } } } },
        },
        delete: { parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }], responses: { '204': {} } },
      },
    },
  },
  null,
  2,
)

export default function OpenApiTsClientTool() {
  const [source, setSource] = useState(SAMPLE)
  const [useOperationId, setUseOperationId] = useState(true)
  const [emitClient, setEmitClient] = useState(true)
  const [baseUrl, setBaseUrl] = useState('https://api.example.com')
  const toast = useToast()

  const result = useMemo(() => {
    try {
      return { ok: true as const, ...openApiToTs(source, { useOperationId, emitClient, baseUrl }) }
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : '解析失败' }
    }
  }, [source, useOperationId, emitClient, baseUrl])

  const copy = async () => {
    if (!result.ok) return
    const ok = await copyText(result.code)
    toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error')
  }

  return (
    <ToolLayout title="OpenAPI 3 转 TS 客户端" description="从 OpenAPI 3 文档生成类型和带类型的 fetch 函数，省掉手写接口层">
      <Panel
        title="OpenAPI 3 JSON"
        action={
          <Button variant="ghost" onClick={() => setSource(SAMPLE)}>
            填入示例
          </Button>
        }
      >
        <TextBox value={source} onChange={setSource} rows={14} placeholder='{"openapi":"3.0.3","paths":{…}}' />
        <div className="grid2" style={{ marginTop: 12 }}>
          <Field label="函数命名">
            <Select
              value={useOperationId ? 'op' : 'auto'}
              onChange={(value) => setUseOperationId(value === 'op')}
              options={[
                { value: 'op', label: '优先用 operationId' },
                { value: 'auto', label: '按 method + path 生成' },
              ]}
            />
          </Field>
          <Field label="输出内容">
            <Select
              value={emitClient ? 'client' : 'types'}
              onChange={(value) => setEmitClient(value === 'client')}
              options={[
                { value: 'client', label: '类型 + fetch 函数' },
                { value: 'types', label: '只生成类型' },
              ]}
            />
          </Field>
        </div>
        <div style={{ marginTop: 12 }}>
          <Field label="baseUrl" hint="会作为常量写进生成代码">
            <Input value={baseUrl} onChange={setBaseUrl} placeholder="https://api.example.com" ariaLabel="baseUrl" />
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
            <span className="chip">{result.stats.schemas} 个 schema</span>
            <span className="chip">{result.stats.paths} 条路径</span>
            <span className="chip">{result.stats.operations} 个接口</span>
          </div>
          <ResultBox value={result.code} rows={24} />
          {result.warnings.length > 0 && (
            <ul className="faint" style={{ margin: '10px 0 0', paddingLeft: 18, fontSize: 13, lineHeight: 1.8 }}>
              {result.warnings.slice(0, 20).map((warning) => (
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
          <li>只接受 OpenAPI 3.x 的 JSON；YAML 文档请先转成 JSON（Swagger 2 也不支持，会提示版本不符）。</li>
          <li>components.schemas 里的每个 schema 生成一个 interface，<span className="mono">$ref</span> 会解析成类型名。</li>
          <li>required 里的字段是必填，其余自动加 <span className="mono">?</span>；<span className="mono">nullable: true</span> 生成 <span className="mono">| null</span>。</li>
          <li>allOf 按交叉类型输出，oneOf / anyOf 按联合类型输出，enum 按字面量联合输出。</li>
          <li>接口参数支持 path / query / JSON body；header、cookie 参数、form-data、文件上传、OAuth 安全方案都不会生成。</li>
          <li>响应类型取第一个 2xx（或 default）里的第一个 content 类型，忽略状态码分支差异。</li>
          <li>生成的 fetch 函数不做重试、鉴权和错误映射，返回 204 时返回 undefined，需要按业务自行封装。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
