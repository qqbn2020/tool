import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import styles from './minify.module.css'

type Lang = 'html' | 'css' | 'js'
type Action = 'minify' | 'beautify'

const PLACEHOLDER: Record<Lang, string> = {
  html: '<div class="card">\n  <!-- 注释会被移除 -->\n  <h2> 标题 </h2>\n  <p>正文内容</p>\n</div>',
  css: '.card {\n  /* 注释会被移除 */\n  padding: 16px;\n  color: #333;\n}',
  js: '// 行注释会被移除\nfunction greet(name) {\n  /* 块注释 */\n  return `hello, ${name}`;\n}',
}

function protectBlocks(html: string): { text: string; blocks: string[] } {
  const blocks: string[] = []
  const text = html.replace(/<(pre|textarea|script|style)[\s\S]*?<\/\1>/gi, (match) => {
    blocks.push(match)
    return `\u0000${blocks.length - 1}\u0000`
  })
  return { text, blocks }
}

function minifyHtml(source: string): string {
  const { text, blocks } = protectBlocks(source)
  let output = text.replace(/<!--(?!\[if)[\s\S]*?-->/g, '')
  output = output.replace(/\s+/g, ' ')
  output = output.replace(/>\s+</g, '><')
  output = output.trim()
  return output.replace(/\u0000(\d+)\u0000/g, (_match, index: string) => blocks[Number(index)].trim())
}

const VOID_TAGS = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr'])

function beautifyHtml(source: string): string {
  const { text, blocks } = protectBlocks(source)
  const lines = text.replace(/>\s*</g, '>\n<').split('\n')
  const output: string[] = []
  let depth = 0

  for (const raw of lines) {
    const line = raw.trim()
    if (!line) continue
    const isClosing = /^<\//.test(line)
    const tagName = /^<\/?([a-zA-Z][a-zA-Z0-9-]*)/.exec(line)?.[1]?.toLowerCase() ?? ''
    const isSelfClosing = /\/>$/.test(line) || VOID_TAGS.has(tagName)

    if (isClosing && depth > 0) depth--
    output.push('  '.repeat(depth) + line)
    if (!isClosing && !isSelfClosing && /^<[a-zA-Z]/.test(line) && !/<[^>]+>.*<\/[^>]+>/.test(line)) depth++
  }

  return output
    .join('\n')
    .replace(/\u0000(\d+)\u0000/g, (_match, index: string) => `\n${blocks[Number(index)].trim()}\n`)
}

function minifyCss(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*([{}:;,])\s*/g, '$1')
    .replace(/;}/g, '}')
    .trim()
}

function beautifyCss(source: string): string {
  const cleaned = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ').trim()
  let output = ''
  let depth = 0
  for (const char of cleaned) {
    if (char === '{') {
      output += ' {\n' + '  '.repeat(++depth)
    } else if (char === '}') {
      depth = Math.max(0, depth - 1)
      output = output.replace(/[;\s]+$/, '')
      output += `\n${'  '.repeat(depth)}}\n` + '  '.repeat(depth)
    } else if (char === ';') {
      output += `;\n${'  '.repeat(depth)}`
    } else {
      output += char
    }
  }
  return output
    .split('\n')
    .map((line) => line.replace(/\s+$/, ''))
    .filter((line, index, array) => line.trim() || (index > 0 && array[index - 1].trim()))
    .join('\n')
    .trim()
}

/** 扫描 JS 源码，识别字符串、模板字符串与注释（不处理正则字面量） */
function scanJs(source: string, onCode: (char: string) => void): void {
  let index = 0
  const length = source.length
  while (index < length) {
    const char = source[index]
    const next = source[index + 1]

    if (char === '/' && next === '/') {
      while (index < length && source[index] !== '\n') index++
      continue
    }
    if (char === '/' && next === '*') {
      index += 2
      while (index < length && !(source[index] === '*' && source[index + 1] === '/')) index++
      index += 2
      continue
    }
    if (char === '"' || char === "'" || char === '`') {
      const quote = char
      onCode(char)
      index++
      while (index < length) {
        const current = source[index]
        onCode(current)
        if (current === '\\') {
          index++
          if (index < length) onCode(source[index])
          index++
          continue
        }
        index++
        if (current === quote) break
      }
      continue
    }
    onCode(char)
    index++
  }
}

function stripJsComments(source: string): string {
  let output = ''
  scanJs(source, (char) => {
    output += char
  })
  return output
    .split('\n')
    .map((line) => line.replace(/\s+$/, ''))
    .filter((line, index, array) => line.trim() || (index > 0 && array[index - 1].trim()))
    .join('\n')
    .trim()
}

function beautifyJs(source: string): string {
  const stripped = stripJsComments(source)
  let output = ''
  let depth = 0
  let index = 0

  const newline = () => {
    if (!output.endsWith('\n')) output += '\n'
    output += '  '.repeat(Math.max(0, depth))
  }

  while (index < stripped.length) {
    const char = stripped[index]

    if (char === '"' || char === "'" || char === '`') {
      const quote = char
      output += char
      index++
      while (index < stripped.length) {
        const current = stripped[index]
        output += current
        if (current === '\\') {
          index++
          if (index < stripped.length) output += stripped[index]
          index++
          continue
        }
        index++
        if (current === quote) break
      }
      continue
    }

    if (char === '{') {
      output = output.replace(/\s+$/, '')
      output += ' {\n'
      depth++
      index++
      while (index < stripped.length && /\s/.test(stripped[index])) index++
      output += '  '.repeat(depth)
      continue
    }
    if (char === '}') {
      output = output.replace(/\s+$/, '')
      depth = Math.max(0, depth - 1)
      output += `\n${'  '.repeat(depth)}}\n` + '  '.repeat(depth)
      index++
      while (index < stripped.length && /\s/.test(stripped[index])) index++
      if (stripped[index] === ';' || stripped[index] === ',' || stripped[index] === ')') {
        output += stripped[index]
        index++
        newline()
      }
      continue
    }
    if (char === ';') {
      output = output.replace(/\s+$/, '') + ';'
      index++
      newline()
      while (index < stripped.length && /\s/.test(stripped[index])) index++
      continue
    }
    output += char
    index++
  }

  return output
    .split('\n')
    .map((line) => line.replace(/\s+$/, ''))
    .filter((line, index, array) => line.trim() || (index > 0 && array[index - 1].trim()))
    .join('\n')
    .trim()
}

function transform(source: string, lang: Lang, action: Action): string {
  if (lang === 'html') return action === 'minify' ? minifyHtml(source) : beautifyHtml(source)
  if (lang === 'css') return action === 'minify' ? minifyCss(source) : beautifyCss(source)
  return action === 'minify' ? stripJsComments(source) : beautifyJs(source)
}

const sizeOf = (text: string): number => new TextEncoder().encode(text).length

export default function MinifyTool() {
  const [lang, setLang] = useState<Lang>('html')
  const [action, setAction] = useState<Action>('minify')
  const [input, setInput] = useState(PLACEHOLDER.html)
  const toast = useToast()

  const { output, before, after, saved } = useMemo(() => {
    if (!input.trim()) return { output: '', before: 0, after: 0, saved: 0 }
    const result = transform(input, lang, action)
    const beforeSize = sizeOf(input)
    const afterSize = sizeOf(result)
    return {
      output: result,
      before: beforeSize,
      after: afterSize,
      saved: beforeSize > 0 ? Math.round(((beforeSize - afterSize) / beforeSize) * 1000) / 10 : 0,
    }
  }, [input, lang, action])

  return (
    <ToolLayout
      title="HTML / CSS / JS 压缩美化"
      description="上线前压一压体积，或者把压缩过的代码还原成可读格式；全部在本地处理"
    >
      <Panel
        title="代码输入"
        action={
          <div className="row">
            <Button variant="ghost" onClick={() => setInput(PLACEHOLDER[lang])}>
              填入示例
            </Button>
            <Button variant="ghost" onClick={() => setInput('')}>
              清空
            </Button>
          </div>
        }
      >
        <div className={styles.options}>
          <Segmented
            value={lang}
            onChange={setLang}
            options={[
              { value: 'html', label: 'HTML' },
              { value: 'css', label: 'CSS' },
              { value: 'js', label: 'JS' },
            ]}
          />
          <Segmented
            value={action}
            onChange={setAction}
            options={[
              { value: 'minify', label: '压缩' },
              { value: 'beautify', label: '美化' },
            ]}
          />
        </div>
        <TextBox value={input} onChange={setInput} rows={12} placeholder={PLACEHOLDER[lang]} />
        {lang === 'js' && (
          <p className={styles.note}>
            JS 采用轻量处理：压缩只去掉注释与多余空行（不改语义），美化按括号与分号换行缩进；正则字面量里含 <code>{'{ } ;'}</code> 的极端写法请人工核对。
          </p>
        )}
      </Panel>

      <Panel
        title="处理结果"
        action={
          <div className="row">
            {before > 0 && (
              <>
                <span className="chip">
                  {before} → {after} 字节
                </span>
                <span className={`chip ${saved > 0 ? 'chip-ok' : ''}`}>
                  {saved > 0 ? `节省 ${saved}%` : `增加 ${Math.abs(saved)}%`}
                </span>
              </>
            )}
            <Button
              disabled={!output}
              onClick={async () => {
                if (await copyText(output)) toast('已复制处理结果', 'success')
                else toast('复制失败', 'error')
              }}
            >
              复制
            </Button>
          </div>
        }
      >
        <ResultBox value={output} rows={14} placeholder="处理后的代码会显示在这里…" />
      </Panel>
    </ToolLayout>
  )
}
