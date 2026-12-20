import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, ResultBox, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import styles from './markdown.module.css'

type Block =
  | { type: 'heading'; level: number; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'code'; code: string }
  | { type: 'quote'; text: string }
  | { type: 'list'; ordered: boolean; items: string[] }
  | { type: 'hr' }

/** 公众号内联样式：复制到微信编辑器后不依赖外部样式表 */
const WX: Record<string, string> = {
  h1: 'font-size:22px;font-weight:700;line-height:1.5;margin:32px 0 16px;color:#1a1a1a;',
  h2: 'font-size:19px;font-weight:700;line-height:1.5;margin:28px 0 14px;color:#1a1a1a;',
  h3: 'font-size:17px;font-weight:700;line-height:1.5;margin:24px 0 12px;color:#1a1a1a;',
  h4: 'font-size:16px;font-weight:700;line-height:1.5;margin:20px 0 10px;color:#1a1a1a;',
  p: 'font-size:15px;line-height:1.9;margin:0 0 16px;color:#3f3f3f;letter-spacing:0.3px;',
  blockquote: 'margin:0 0 16px;padding:12px 16px;border-left:3px solid #4f46e5;background:#f6f7fb;color:#555;font-size:14px;line-height:1.85;',
  code: 'padding:2px 5px;border-radius:4px;background:#f2f3f5;color:#d6336c;font-size:13px;font-family:Menlo,Consolas,monospace;',
  pre: 'margin:0 0 16px;padding:14px 16px;border-radius:8px;background:#f6f7fb;font-size:13px;line-height:1.7;white-space:pre-wrap;word-break:break-all;color:#333;font-family:Menlo,Consolas,monospace;',
  ul: 'margin:0 0 16px;padding-left:22px;font-size:15px;line-height:1.9;color:#3f3f3f;',
  ol: 'margin:0 0 16px;padding-left:22px;font-size:15px;line-height:1.9;color:#3f3f3f;',
  li: 'margin:0 0 6px;',
  a: 'color:#4f46e5;text-decoration:none;border-bottom:1px solid #c7d2fe;',
  strong: 'font-weight:700;color:#1a1a1a;',
  hr: 'border:none;border-top:1px solid #eaecef;margin:26px 0;',
  img: 'max-width:100%;border-radius:8px;display:block;margin:0 auto 16px;',
  del: 'color:#9aa0a6;',
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function inline(text: string, wx: boolean): string {
  const tag = (name: string, content: string): string =>
    wx ? `<${name} style="${WX[name] ?? ''}">${content}</${name}>` : `<${name}>${content}</${name}>`

  let output = escapeHtml(text)
  output = output.replace(/`([^`]+)`/g, (_match, code: string) => tag('code', code))
  output = output.replace(
    /!\[([^\]]*)\]\(([^)\s]+)\)/g,
    (_match, alt: string, src: string) =>
      wx ? `<img src="${src}" alt="${alt}" style="${WX.img}" />` : `<img src="${src}" alt="${alt}" />`,
  )
  output = output.replace(
    /\[([^\]]+)\]\(([^)\s]+)\)/g,
    (_match, label: string, href: string) =>
      wx
        ? `<a href="${href}" style="${WX.a}" target="_blank" rel="noreferrer">${label}</a>`
        : `<a href="${href}" target="_blank" rel="noreferrer">${label}</a>`,
  )
  output = output.replace(/\*\*([^*]+)\*\*/g, (_match, content: string) => tag('strong', content))
  output = output.replace(/(^|[^*])\*([^*\n]+)\*/g, (_match, prefix: string, content: string) => `${prefix}${tag('em', content)}`)
  output = output.replace(/~~([^~]+)~~/g, (_match, content: string) => tag('del', content))
  return output
}

function parseBlocks(source: string): Block[] {
  const lines = source.split(/\r?\n/)
  const blocks: Block[] = []
  let index = 0

  while (index < lines.length) {
    const line = lines[index]
    const trimmed = line.trim()

    if (!trimmed) {
      index++
      continue
    }

    if (trimmed.startsWith('```')) {
      index++
      const code: string[] = []
      while (index < lines.length && !lines[index].trim().startsWith('```')) {
        code.push(lines[index])
        index++
      }
      index++
      blocks.push({ type: 'code', code: code.join('\n') })
      continue
    }

    const heading = /^(#{1,6})\s+(.*)$/.exec(trimmed)
    if (heading) {
      blocks.push({ type: 'heading', level: heading[1].length, text: heading[2] })
      index++
      continue
    }

    if (/^(---+|\*\*\*+|___+)$/.test(trimmed)) {
      blocks.push({ type: 'hr' })
      index++
      continue
    }

    if (trimmed.startsWith('>')) {
      const quote: string[] = []
      while (index < lines.length && lines[index].trim().startsWith('>')) {
        quote.push(lines[index].trim().replace(/^>\s?/, ''))
        index++
      }
      blocks.push({ type: 'quote', text: quote.join(' ') })
      continue
    }

    if (/^([-*+])\s+/.test(trimmed) || /^\d+\.\s+/.test(trimmed)) {
      const ordered = /^\d+\.\s+/.test(trimmed)
      const items: string[] = []
      while (index < lines.length) {
        const current = lines[index].trim()
        const matched = ordered ? /^\d+\.\s+(.*)$/.exec(current) : /^[-*+]\s+(.*)$/.exec(current)
        if (!matched) break
        items.push(matched[1])
        index++
      }
      blocks.push({ type: 'list', ordered, items })
      continue
    }

    const paragraph: string[] = []
    while (index < lines.length) {
      const current = lines[index].trim()
      if (!current) break
      if (/^(#{1,6}\s|>|```|[-*+]\s|\d+\.\s|---+$)/.test(current)) break
      paragraph.push(current)
      index++
    }
    blocks.push({ type: 'paragraph', text: paragraph.join(' ') })
  }

  return blocks
}

function renderBlocks(blocks: Block[], wx: boolean): string {
  const styled = (name: string, content: string): string =>
    wx ? `<${name} style="${WX[name] ?? ''}">${content}</${name}>` : `<${name}>${content}</${name}>`

  const html = blocks.map((block) => {
    switch (block.type) {
      case 'heading': {
        const name = `h${Math.min(block.level, 4)}`
        return styled(name, inline(block.text, wx))
      }
      case 'paragraph':
        return styled('p', inline(block.text, wx))
      case 'code':
        return styled('pre', wx ? block.code : escapeHtml(block.code))
      case 'quote':
        return styled('blockquote', inline(block.text, wx))
      case 'list': {
        const name = block.ordered ? 'ol' : 'ul'
        const items = block.items
          .map((item) => styled('li', inline(item, wx)))
          .join('')
        return styled(name, items)
      }
      case 'hr':
        return wx ? `<hr style="${WX.hr}" />` : '<hr />'
      default:
        return ''
    }
  })

  return html.join('\n')
}

const SAMPLE = `# 一部被低估的续集

先说结论：**它比第一部更狠**，也更好看。

## 为什么值得看

- 开场十分钟就把悬念拉满
- 主角的动机不再是"复仇"两个字
- 反派的动机甚至比主角更成立

> 真正的好剧本，是让每个人都不觉得自己是坏人。

## 一个细节

第三幕那场雨戏，镜头只给了 47 秒，但埋了三处伏笔：

\`\`\`
1. 雨伞颜色变了
2. 手表停了
3. 台词少了一句"等我"
\`\`\`

参考：[豆瓣条目](https://movie.douban.com)

---

结尾没有彩蛋，但字幕结束后有一段 8mm 胶片。`

async function copyRich(html: string, plain: string): Promise<boolean> {
  try {
    if (navigator.clipboard && 'write' in navigator.clipboard && typeof ClipboardItem !== 'undefined') {
      await navigator.clipboard.write([
        new ClipboardItem({
          'text/html': new Blob([html], { type: 'text/html' }),
          'text/plain': new Blob([plain], { type: 'text/plain' }),
        }),
      ])
      return true
    }
  } catch {
    /* 降级到纯文本 */
  }
  return copyText(html)
}

export default function MarkdownTool() {
  const [source, setSource] = useState(SAMPLE)
  const toast = useToast()

  const { preview, wechat } = useMemo(() => {
    const blocks = parseBlocks(source)
    return { preview: renderBlocks(blocks, false), wechat: renderBlocks(blocks, true) }
  }, [source])

  return (
    <ToolLayout
      title="Markdown 排版预览"
      description="左边写 Markdown，右边实时预览；复制到公众号时会带上内联样式，粘进微信编辑器不掉格式"
    >
      <Panel
        title="Markdown 源文"
        action={
          <div className="row">
            <Button variant="ghost" onClick={() => setSource(SAMPLE)}>
              填入示例
            </Button>
            <Button variant="ghost" onClick={() => setSource('')}>
              清空
            </Button>
          </div>
        }
      >
        <div className={styles.split}>
          <TextBox value={source} onChange={setSource} rows={20} placeholder="# 标题&#10;&#10;正文内容…" />
          <div className={styles.preview} dangerouslySetInnerHTML={{ __html: preview }} />
        </div>
        <p className={styles.note}>
          支持标题、加粗、斜体、删除线、行内代码、代码块、引用、有序/无序列表、链接、图片、分割线。
        </p>
      </Panel>

      <Panel
        title="公众号 HTML"
        action={
          <div className="row">
            <Button
              onClick={async () => {
                const ok = await copyRich(wechat, source)
                toast(ok ? '已复制富文本，粘贴到公众号即可' : '复制失败，请手动复制源码', ok ? 'success' : 'error')
              }}
            >
              复制到公众号
            </Button>
            <Button
              variant="ghost"
              onClick={async () => {
                if (await copyText(wechat)) toast('已复制 HTML 源码', 'success')
                else toast('复制失败', 'error')
              }}
            >
              复制源码
            </Button>
          </div>
        }
      >
        <ResultBox value={wechat} rows={10} placeholder="带内联样式的 HTML 会显示在这里…" />
      </Panel>
    </ToolLayout>
  )
}
