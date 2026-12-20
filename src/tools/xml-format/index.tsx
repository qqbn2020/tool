import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

type Node = { kind: 'open' | 'close' | 'self' | 'text' | 'decl'; raw: string; name: string }

const tokenize = (source: string): Node[] => {
  const nodes: Node[] = []
  const pattern = /<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<\?[\s\S]*?\?>|<!DOCTYPE[^>]*>|<[^>]+>|[^<]+/g
  const chunks = source.match(pattern) ?? []
  for (const chunk of chunks) {
    const trimmed = chunk.trim()
    if (!trimmed) continue
    if (trimmed.startsWith('<!--') || trimmed.startsWith('<?') || trimmed.startsWith('<!DOCTYPE') || trimmed.startsWith('<![CDATA[')) {
      nodes.push({ kind: 'decl', raw: trimmed, name: '' })
    } else if (trimmed.startsWith('</')) {
      nodes.push({ kind: 'close', raw: trimmed, name: trimmed.slice(2, -1).trim() })
    } else if (trimmed.startsWith('<')) {
      const selfClosing = /\/>$/.test(trimmed)
      const name = trimmed.slice(1).replace(/\/>$/, '').replace(/>$/, '').trim().split(/\s+/)[0]
      nodes.push({ kind: selfClosing ? 'self' : 'open', raw: trimmed, name })
    } else {
      nodes.push({ kind: 'text', raw: trimmed, name: '' })
    }
  }
  return nodes
}

const format = (nodes: Node[]): string => {
  const lines: string[] = []
  let depth = 0
  for (let index = 0; index < nodes.length; index++) {
    const node = nodes[index]
    const indent = '  '.repeat(Math.max(0, depth))
    if (node.kind === 'close') {
      depth = Math.max(0, depth - 1)
      lines.push('  '.repeat(depth) + node.raw)
    } else if (node.kind === 'open') {
      const textNode = nodes[index + 1]
      const closeNode = nodes[index + 2]
      if (textNode?.kind === 'text' && closeNode?.kind === 'close' && closeNode.name === node.name) {
        lines.push(`${indent}${node.raw}${textNode.raw}${closeNode.raw}`)
        index += 2
        continue
      }
      lines.push(indent + node.raw)
      depth += 1
    } else if (node.kind === 'self') {
      lines.push(indent + node.raw)
    } else if (node.kind === 'text') {
      lines.push(indent + node.raw)
    } else {
      lines.push(indent + node.raw)
    }
  }
  return lines.join('\n')
}

const validate = (nodes: Node[]): { error: string; depth: number; elements: number; attributes: number; textNodes: number } => {
  const stack: string[] = []
  let maxDepth = 0
  let elements = 0
  let attributes = 0
  let textNodes = 0
  for (const node of nodes) {
    if (node.kind === 'open') {
      elements += 1
      attributes += Math.max(0, (node.raw.match(/\s+[\w:-]+\s*=/g) ?? []).length)
      stack.push(node.name)
      maxDepth = Math.max(maxDepth, stack.length)
    } else if (node.kind === 'self') {
      elements += 1
      attributes += Math.max(0, (node.raw.match(/\s+[\w:-]+\s*=/g) ?? []).length)
    } else if (node.kind === 'close') {
      const top = stack.pop()
      if (top !== node.name) return { error: `标签不配对：遇到 </${node.name}>，但栈顶是 <${top ?? '空'}>`, depth: maxDepth, elements, attributes, textNodes }
    } else if (node.kind === 'text') {
      textNodes += 1
    }
  }
  if (stack.length > 0) return { error: `以下标签没有闭合：${stack.join(', ')}`, depth: maxDepth, elements, attributes, textNodes }
  return { error: '', depth: maxDepth, elements, attributes, textNodes }
}

const SAMPLE = `<?xml version="1.0" encoding="UTF-8"?>
<note id="1"><to>工具站</to><from>开发者</from><body>全部本地运行<!-- 注释 --></body><items><item n="1">编码</item><item n="2">数学</item></items></note>`

export default function XmlFormatTool() {
  const [raw, setRaw] = useState(SAMPLE)
  const [mode, setMode] = useState<'pretty' | 'minify'>('pretty')
  const toast = useToast()

  const out = useMemo(() => {
    if (!raw.trim()) return { text: '', error: '', stats: null }
    try {
      const nodes = tokenize(raw)
      const report = validate(nodes)
      const text = mode === 'pretty' ? format(nodes) : raw.replace(/>\s+</g, '><').trim()
      return { text, error: report.error, stats: report }
    } catch (err) {
      return { text: '', error: err instanceof Error ? err.message : '解析失败', stats: null }
    }
  }, [raw, mode])

  return (
    <ToolLayout title="XML 格式化与校验" description="一手 fromXML 字符串直接贴进来，缩进、压缩、配对检查一次做完">
      <Panel
        title="XML 源码"
        action={
          <Segmented
            value={mode}
            onChange={setMode}
            options={[
              { value: 'pretty', label: '缩进美化' },
              { value: 'minify', label: '压缩单行' },
            ]}
          />
        }
      >
        <TextBox value={raw} onChange={setRaw} rows={9} placeholder="<root><a>1</a></root>" />
        <div className="row" style={{ marginTop: 12 }}>
          <Button
            variant="ghost"
            onClick={() => copyText(out.text).then((ok) => toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error'))}
          >
            复制结果
          </Button>
        </div>
      </Panel>

      <Panel title={out.error ? '校验未通过' : '结果'}>
        {out.error && <p className="faint" style={{ margin: '0 0 10px', color: 'var(--danger)' }}>{out.error}</p>}
        <ResultBox value={out.text} rows={12} />
        {out.stats && (
          <table className="data-table" style={{ marginTop: 12 }}>
            <tbody>
              <tr>
                <td style={{ width: 150 }}>元素数</td>
                <td className="mono">{out.stats.elements}</td>
              </tr>
              <tr>
                <td>属性数</td>
                <td className="mono">{out.stats.attributes}</td>
              </tr>
              <tr>
                <td>文本节点</td>
                <td className="mono">{out.stats.textNodes}</td>
              </tr>
              <tr>
                <td>最大嵌套</td>
                <td className="mono">{out.stats.depth} 层</td>
              </tr>
            </tbody>
          </table>
        )}
        <p className="faint" style={{ marginTop: 10 }}>
          校验只做标签配对与嵌套检查，不校验 DTD / XSD；注释、CDATA、处理指令会原样保留，不做内容改写。
        </p>
      </Panel>
    </ToolLayout>
  )
}
