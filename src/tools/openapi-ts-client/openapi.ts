/**
 * OpenAPI 3 → TypeScript 类型 + fetch 客户端
 * 只处理 OpenAPI 3.x 的 JSON 文档；YAML 请先转成 JSON。
 */

export interface OpenApiOptions {
  /** 生成的客户端函数名是否用 operationId */
  useOperationId: boolean
  /** 输出 fetch 客户端还是只输出类型 */
  emitClient: boolean
  /** 生成的接口根路径，会拼在 fetch 调用里 */
  baseUrl: string
}

export interface OpenApiResult {
  code: string
  warnings: string[]
  stats: { schemas: number; paths: number; operations: number }
}

type Json = Record<string, unknown>

interface Ctx {
  schemas: Record<string, Json>
  warnings: string[]
  /** $ref → 生成的名字 */
  names: Map<string, string>
}

const isObj = (value: unknown): value is Json => Boolean(value) && typeof value === 'object' && !Array.isArray(value)

const pascal = (raw: string): string =>
  raw
    .replace(/[^A-Za-z0-9]+/g, ' ')
    .split(' ')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join('') || 'Anonymous'

const refName = (ref: string): string => {
  const parts = ref.split('/')
  return pascal(parts[parts.length - 1] ?? 'Anonymous')
}

/** 把 schema 转成 TS 类型文本 */
function typeOf(schema: unknown, ctx: Ctx, depth = 0): string {
  if (depth > 30) {
    ctx.warnings.push('schema 嵌套超过 30 层，已按 unknown 截断')
    return 'unknown'
  }
  if (!isObj(schema)) return 'unknown'
  const raw = schema as Json
  if (typeof raw.$ref === 'string') {
    const name = refName(raw.$ref)
    if (!ctx.schemas[name]) ctx.warnings.push(`$ref 指向的 ${name} 不在 components.schemas 里（外部引用不支持）`)
    return name
  }
  if (Array.isArray(raw.enum)) {
    const values = raw.enum.map((item) => (typeof item === 'string' ? JSON.stringify(item) : String(item)))
    return values.join(' | ')
  }
  if (Array.isArray(raw.allOf)) {
    const parts = raw.allOf.map((item) => typeOf(item, ctx, depth + 1))
    ctx.warnings.push('allOf 已按交叉类型输出，语义上不完全等价于「合并对象」')
    return parts.join(' & ')
  }
  if (Array.isArray(raw.oneOf) || Array.isArray(raw.anyOf)) {
    const list = (raw.oneOf ?? raw.anyOf) as unknown[]
    return list.map((item) => typeOf(item, ctx, depth + 1)).join(' | ')
  }
  const type = typeof raw.type === 'string' ? raw.type : undefined
  const nullable = raw.nullable === true
  let base: string
  if (type === 'array' || raw.items) {
    const item = typeOf(raw.items, ctx, depth + 1)
    base = /[|&]/.test(item) ? `(${item})[]` : `${item}[]`
  } else if (type === 'string') {
    base = 'string'
  } else if (type === 'integer' || type === 'number') {
    base = 'number'
  } else if (type === 'boolean') {
    base = 'boolean'
  } else if (type === 'null') {
    base = 'null'
  } else if (type === 'object' || raw.properties) {
    base = objectType(raw, ctx, depth)
  } else {
    base = 'unknown'
  }
  return nullable ? `${base} | null` : base
}

function objectType(raw: Json, ctx: Ctx, depth: number): string {
  const properties = isObj(raw.properties) ? (raw.properties as Json) : {}
  const required = Array.isArray(raw.required) ? (raw.required as string[]) : []
  const keys = Object.keys(properties)
  if (!keys.length) {
    const extra = raw.additionalProperties
    if (isObj(extra)) return `Record<string, ${typeOf(extra, ctx, depth + 1)}>`
    return 'Record<string, unknown>'
  }
  const lines = keys.map((key) => {
    const propType = typeOf(properties[key], ctx, depth + 1)
    const safeKey = /^[A-Za-z_$][\w$]*$/.test(key) ? key : JSON.stringify(key)
    const optional = required.includes(key) ? '' : '?'
    return `  ${safeKey}${optional}: ${propType}`
  })
  return `{\n${lines.join('\n')}\n}`
}

const paramType = (param: Json, ctx: Ctx): string => {
  const schema = param.schema ?? param
  const type = typeOf(schema, ctx)
  return type
}

const pathParamNames = (path: string): string[] => {
  const names: string[] = []
  const re = /\{([^}]+)\}/g
  let match: RegExpExecArray | null
  while ((match = re.exec(path))) names.push(match[1])
  return names
}

const bodyTypeOf = (operation: Json, ctx: Ctx): string | null => {
  const body = operation.requestBody
  if (!isObj(body)) return null
  const content = isObj(body.content) ? (body.content as Json) : {}
  const first = Object.values(content)[0]
  if (!isObj(first)) return null
  return typeOf((first as Json).schema, ctx)
}

const responseTypeOf = (operation: Json, ctx: Ctx): string => {
  const responses = isObj(operation.responses) ? (operation.responses as Json) : {}
  const preferred = ['200', '201', '202', '2XX', 'default']
  for (const code of preferred) {
    const response = responses[code]
    if (!isObj(response)) continue
    const content = isObj(response.content) ? (response.content as Json) : {}
    const first = Object.values(content)[0]
    if (isObj(first)) return typeOf((first as Json).schema, ctx)
  }
  return 'void'
}

const toFunctionName = (method: string, path: string): string => {
  const parts = path.split('/').filter((part) => part && part !== '{}')
  const cleaned = parts.map((part) => part.replace(/[{}]/g, ''))
  return method.toLowerCase() + cleaned.map(pascal).join('')
}

export function openApiToTs(input: string, options: OpenApiOptions): OpenApiResult {
  let doc: unknown
  try {
    doc = JSON.parse(input)
  } catch (err) {
    throw new Error('不是合法 JSON：' + (err instanceof Error ? err.message : String(err)) + '（YAML 请先转成 JSON 再粘贴）')
  }
  if (!isObj(doc)) throw new Error('OpenAPI 根节点应该是对象')
  const version = String(doc.openapi ?? doc.swagger ?? '')
  if (!version) throw new Error('缺少 openapi / swagger 字段，看起来不是 OpenAPI 文档')
  if (!version.startsWith('3')) throw new Error('只支持 OpenAPI 3.x，当前是 ' + version + '（Swagger 2 请先转换）')

  const ctx: Ctx = {
    schemas: (isObj(doc.components) && isObj((doc.components as Record<string, unknown>).schemas)
      ? ((doc.components as Record<string, unknown>).schemas as Record<string, Json>)
      : {}),
    warnings: [],
    names: new Map(),
  }

  const blocks: string[] = []
  const schemaKeys = Object.keys(ctx.schemas)
  for (const key of schemaKeys) {
    const name = pascal(key)
    blocks.push(`export interface ${name} ${typeOf(ctx.schemas[key], ctx)}`)
  }

  const stats = { schemas: schemaKeys.length, paths: 0, operations: 0 }
  const clientLines: string[] = []
  const paths = isObj(doc.paths) ? (doc.paths as Json) : {}
  const pathKeys = Object.keys(paths)
  stats.paths = pathKeys.length

  for (const path of pathKeys) {
    const item = paths[path]
    if (!isObj(item)) continue
    for (const method of ['get', 'post', 'put', 'patch', 'delete', 'head', 'options']) {
      const operation = item[method]
      if (!isObj(operation)) continue
      stats.operations += 1
      const operationId = typeof operation.operationId === 'string' ? operation.operationId : ''
      const fnName = options.useOperationId && operationId ? operationId.replace(/[^\w$]/g, '_') : toFunctionName(method, path)

      // 参数：path / query
      const parameters = Array.isArray(item.parameters) ? [...(item.parameters as unknown[])] : []
      if (Array.isArray(operation.parameters)) parameters.push(...(operation.parameters as unknown[]))
      const pathParams: Json[] = []
      const queryParams: Json[] = []
      for (const param of parameters) {
        if (!isObj(param)) continue
        if (typeof param.$ref === 'string') {
          ctx.warnings.push(`${path} 的参数用了 $ref（${param.$ref}），已跳过，请在 components.parameters 里展开后再生成`)
          continue
        }
        const where = param.in
        if (where === 'path') pathParams.push(param)
        else if (where === 'query') queryParams.push(param)
      }
      // 路径里有但没声明的参数，按 string 兜底
      const declared = new Set(pathParams.map((param) => String(param.name)))
      for (const name of pathParamNames(path)) {
        if (!declared.has(name)) pathParams.push({ name, in: 'path', required: true, schema: { type: 'string' } })
      }

      const argParts: string[] = []
      pathParams.forEach((param) => {
        argParts.push(`${String(param.name)}: ${paramType(param, ctx)}`)
      })
      const queryFields = queryParams.map((param) => {
        const safe = /^[A-Za-z_$][\w$]*$/.test(String(param.name)) ? String(param.name) : JSON.stringify(String(param.name))
        return `    ${safe}${param.required === true ? '' : '?'}: ${paramType(param, ctx)}`
      })
      if (queryFields.length) argParts.push(`query${queryParams.some((param) => param.required === true) ? '' : '?'}: {\n${queryFields.join('\n')}\n  }`)
      const bodyType = bodyTypeOf(operation, ctx)
      if (bodyType) argParts.push(`body: ${bodyType}`)
      const returnType = responseTypeOf(operation, ctx)

      if (!options.emitClient) {
        clientLines.push(`// ${method.toUpperCase()} ${path} → ${returnType}`)
        continue
      }

      const urlPath = path.replace(/\{([^}]+)\}/g, (_all, name: string) => '${encodeURIComponent(String(' + name + '))}')
      const queryLines = queryFields.length
        ? [
            "  const search = new URLSearchParams()",
            ...queryParams.map((param) => {
              const key = String(param.name)
              const safe = /^[A-Za-z_$][\w$]*$/.test(key) ? key : JSON.stringify(key)
              return `  if (query${param.required === true ? '' : '?'}.${safe} !== undefined) search.set(${JSON.stringify(key)}, String(query${param.required === true ? '' : '?'}.${safe}))`
            }),
            "  const searchText = search.toString() ? `?${search.toString()}` : ''",
          ]
        : []
      const headerLines = bodyType ? ["    headers: { 'content-type': 'application/json' },"] : []
      const bodyLine = bodyType ? ['    body: JSON.stringify(body),'] : []
      const tail =
        returnType === 'void'
          ? [`  if (response.status === 204) return`, '}']
          : [
              `  if (response.status === 204) return undefined as unknown as ${returnType}`,
              `  return (await response.json()) as ${returnType}`,
              '}',
            ]
      clientLines.push(
        [
          `export async function ${fnName}(${argParts.join(', ')}): Promise<${returnType}> {`,
          ...queryLines,
          `  const response = await fetch(baseUrl + \`${urlPath}\`${queryLines.length ? ' + searchText' : ''}, {`,
          `    method: '${method.toUpperCase()}',`,
          ...headerLines,
          ...bodyLine,
          '  })',
          '  if (!response.ok) throw new Error("请求失败：" + response.status + " " + ' + JSON.stringify(fnName) + ')',
          ...tail,
        ].join('\n'),
      )
    }
  }

  if (!blocks.length && !clientLines.length) throw new Error('文档里既没有 components.schemas，也没有 paths，没有可生成的内容')

  const parts: string[] = []
  if (blocks.length) parts.push(blocks.join('\n\n'))
  if (options.emitClient) {
    const baseUrl = options.baseUrl.trim() || ''
    parts.push(`const baseUrl = ${JSON.stringify(baseUrl)}`)
    if (clientLines.length) parts.push(clientLines.join('\n\n'))
  } else if (clientLines.length) {
    parts.push('/* 只生成类型时，接口清单如下（未生成函数体） */\n' + clientLines.join('\n'))
  }

  return { code: parts.join('\n\n') + '\n', warnings: [...new Set(ctx.warnings)], stats }
}
