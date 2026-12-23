/**
 * XPath 测试：用浏览器原生 DOMParser + document.evaluate 执行，纯本地，不发请求。
 * 注意：浏览器 XPath 1.0 实现不支持命名空间前缀（除非提供 resolver），这里明确提示。
 */

export interface XPathOptions {
  sourceType: 'xml' | 'html'
  expression: string
  limit: number
}

export interface XPathMatch {
  index: number
  name: string
  path: string
  text: string
  attrs: [string, string][]
}

export interface XPathResultView {
  kind: 'nodes' | 'string' | 'number' | 'boolean'
  matches: XPathMatch[]
  value: string
  total: number
  truncated: boolean
  warnings: string[]
}

export interface XPathStep {
  raw: string
  note: string
}

/** 静态拆解表达式（不依赖 DOM），用于「这个表达式到底在选什么」 */
export function describeXPath(expression: string): { steps: XPathStep[]; warnings: string[] } {
  const warnings: string[] = []
  const trimmed = expression.trim()
  if (!trimmed) return { steps: [], warnings: ['表达式为空'] }
  if (trimmed.includes(':')) warnings.push('表达式里出现了冒号前缀，浏览器 XPath 1.0 默认不解析命名空间，通常会直接报错')
  if (trimmed.startsWith('/') && trimmed.startsWith('//') === false && trimmed.length > 1) warnings.push('以单个 / 开头表示从根节点出发，路径必须完全匹配，一般比 // 更严格')

  // 按 / 切分，忽略 [] 与引号内部
  const steps: XPathStep[] = []
  let current = ''
  let depth = 0
  let quote = ''
  let axis = ''
  for (let i = 0; i < trimmed.length; i += 1) {
    const ch = trimmed[i]
    if (quote) {
      current += ch
      if (ch === quote) quote = ''
      continue
    }
    if (ch === '"' || ch === "'") {
      quote = ch
      current += ch
      continue
    }
    if (ch === '[' || ch === '(') depth += 1
    if (ch === ']' || ch === ')') depth -= 1
    if (ch === '/' && depth === 0) {
      if (current) steps.push({ raw: current, note: '' })
      axis = trimmed[i + 1] === '/' ? '//' : '/'
      if (axis === '//') i += 1
      steps.push({ raw: axis, note: axis === '//' ? '后代任意层级（descendant-or-self）' : '直接子节点' })
      current = ''
      continue
    }
    current += ch
  }
  if (current) steps.push({ raw: current, note: '' })

  const explain = (step: string): string => {
    const notes: string[] = []
    const predicates: string[] = []
    let base = ''
    let depth = 0
    let buffer = ''
    for (const ch of step) {
      if (ch === '[') {
        depth += 1
        if (depth === 1) {
          buffer = ''
          continue
        }
      }
      if (ch === ']') {
        depth -= 1
        if (depth === 0) {
          predicates.push(buffer)
          continue
        }
      }
      if (depth > 0) {
        buffer += ch
        continue
      }
      base += ch
    }
    const name = base.trim()
    if (name === '*' || name === '') notes.push('匹配任意元素节点')
    else if (name === '.') notes.push('当前节点自身')
    else if (name === '..') notes.push('父节点')
    else if (name === 'text()') notes.push('文本节点')
    else if (name === 'node()') notes.push('任意节点（含文本/注释）')
    else if (name === 'comment()') notes.push('注释节点')
    else if (/^@/.test(name)) notes.push('属性节点 ' + name.slice(1))
    else if (/^[A-Za-z_][\w.-]*$/.test(name)) notes.push('名为 ' + name + ' 的元素')
    if (/^[A-Za-z-]+::/.test(name)) notes.push('使用了轴 ' + name.split('::')[0] + '::')
    predicates.forEach((predicate) => {
      if (/^\d+$/.test(predicate)) notes.push('取第 ' + predicate + ' 个匹配')
      else if (/^last\(\)$/.test(predicate)) notes.push('取最后一个匹配')
      else if (/^@[\w:-]+$/.test(predicate)) notes.push('必须带属性 ' + predicate.slice(1))
      else if (/^@[\w:-]+\s*=/.test(predicate)) notes.push('属性条件：' + predicate)
      else if (/^[\w:-]+\s*=/.test(predicate)) notes.push('子元素文本等于：' + predicate)
      else if (/contains\(/.test(predicate)) notes.push('包含匹配：' + predicate)
      else if (/starts-with\(/.test(predicate)) notes.push('前缀匹配：' + predicate)
      else if (/position\(\)/.test(predicate)) notes.push('按位置过滤：' + predicate)
      else if (/not\(/.test(predicate)) notes.push('取反条件：' + predicate)
      else notes.push('谓词：' + predicate)
    })
    return notes.join('；') || '普通节点测试'
  }

  const detailed = steps.map((step) => (step.raw === '/' || step.raw === '//' ? step : { raw: step.raw, note: explain(step.raw) }))
  return { steps: detailed, warnings }
}

const nodePath = (node: Node, root: Document): string => {
  const parts: string[] = []
  let current: Node | null = node
  while (current && current !== root) {
    const parent: Node | null = current.parentNode
    if (!parent) break
    const tag = current.nodeName
    if (parent.nodeType === 9) {
      parts.unshift(tag)
      break
    }
    let index = 1
    let sibling = current.previousSibling
    while (sibling) {
      if (sibling.nodeName === tag) index += 1
      sibling = sibling.previousSibling
    }
    parts.unshift(tag + '[' + index + ']')
    current = parent
  }
  return '/' + parts.join('/')
}

const attrsOf = (node: Node): [string, string][] => {
  const element = node as Element
  if (!element.attributes) return []
  const list: [string, string][] = []
  for (let i = 0; i < element.attributes.length; i += 1) {
    const attr = element.attributes.item(i)
    if (attr) list.push([attr.name, attr.value.length > 200 ? attr.value.slice(0, 200) + '…' : attr.value])
  }
  return list
}

const textOf = (node: Node): string => {
  const raw = node.nodeType === 2 ? (node as Attr).value : (node.textContent ?? '')
  const compact = raw.replace(/\s+/g, ' ').trim()
  return compact.length > 240 ? compact.slice(0, 240) + '…' : compact
}

export function runXPath(source: string, options: XPathOptions): XPathResultView {
  const warnings: string[] = []
  if (typeof DOMParser === 'undefined' || typeof document === 'undefined') {
    throw new Error('当前环境没有 DOM，需要在浏览器里使用')
  }
  if (!source.trim()) throw new Error('请先粘贴 XML / HTML 内容')
  const expression = options.expression.trim()
  if (!expression) throw new Error('请填写 XPath 表达式')

  const parser = new DOMParser()
  const doc = parser.parseFromString(source, options.sourceType === 'xml' ? 'application/xml' : 'text/html')
  const parseError = doc.getElementsByTagName('parsererror')[0]
  if (parseError) {
    throw new Error('内容解析失败：' + (parseError.textContent ?? '').replace(/\s+/g, ' ').slice(0, 200))
  }

  let result: XPathResult
  try {
    result = doc.evaluate(expression, doc, null, XPathResult.ANY_TYPE, null)
  } catch (err) {
    throw new Error('XPath 语法或执行出错：' + (err instanceof Error ? err.message : String(err)))
  }

  const limit = Math.max(1, Math.min(500, Math.floor(options.limit) || 50))
  const collect = (snapshot: XPathResult): XPathResultView => {
    const total = snapshot.snapshotLength
    const matches: XPathMatch[] = []
    for (let i = 0; i < total && i < limit; i += 1) {
      const node = snapshot.snapshotItem(i)
      if (!node) continue
      matches.push({
        index: i + 1,
        name: node.nodeName,
        path: nodePath(node, doc),
        text: textOf(node),
        attrs: attrsOf(node),
      })
    }
    return { kind: 'nodes', matches, value: '', total, truncated: total > matches.length, warnings }
  }

  switch (result.resultType) {
    case XPathResult.UNORDERED_NODE_SNAPSHOT_TYPE:
    case XPathResult.ORDERED_NODE_SNAPSHOT_TYPE:
      return collect(result)
    case XPathResult.STRING_TYPE:
      return { kind: 'string', matches: [], value: result.stringValue, total: 1, truncated: false, warnings }
    case XPathResult.NUMBER_TYPE:
      return { kind: 'number', matches: [], value: String(result.numberValue), total: 1, truncated: false, warnings }
    case XPathResult.BOOLEAN_TYPE:
      return { kind: 'boolean', matches: [], value: String(result.booleanValue), total: 1, truncated: false, warnings }
    default: {
      // ANY_TYPE 落到具体类型后重新取快照
      const converted = doc.evaluate(expression, doc, null, XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, null)
      if (converted.snapshotLength > 0) return collect(converted)
      warnings.push('表达式没有命中任何节点，也没有返回标量值')
      return { kind: 'nodes', matches: [], value: '', total: 0, truncated: false, warnings }
    }
  }
}
