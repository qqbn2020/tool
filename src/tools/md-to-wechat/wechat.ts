/**
 * Markdown → 公众号可粘贴的内联样式 HTML
 * 公众号编辑器会丢掉 <style> 与外链样式，所以这里所有样式都写在 style 属性里；
 * 输入的 HTML 会先整体转义，只生成白名单标签，链接只放行 http/https/mailto。
 */

export interface WechatOptions {
  theme: 'classic' | 'minimal' | 'warm'
  fontSize: number
  lineHeight: number
  /** 是否在段落之间额外留白 */
  spacious: boolean
}

export interface WechatResult {
  html: string
  warnings: string[]
}

interface Theme {
  text: string
  heading: string
  primary: string
  bold: string
  quoteBg: string
  quoteBorder: string
  codeBg: string
  codeText: string
  tableHeadBg: string
  border: string
  link: string
}

const THEMES: Record<WechatOptions['theme'], Theme> = {
  classic: {
    text: '#3f3f3f',
    heading: '#111111',
    primary: '#0f766e',
    bold: '#111111',
    quoteBg: '#f7f7f7',
    quoteBorder: '#d4d4d4',
    codeBg: '#1f2430',
    codeText: '#e6e6e6',
    tableHeadBg: '#f2f4f5',
    border: '#e5e7eb',
    link: '#2563eb',
  },
  minimal: {
    text: '#333333',
    heading: '#000000',
    primary: '#333333',
    bold: '#000000',
    quoteBg: '#fafafa',
    quoteBorder: '#e0e0e0',
    codeBg: '#2b2b2b',
    codeText: '#f0f0f0',
    tableHeadBg: '#f6f6f6',
    border: '#e6e6e6',
    link: '#333333',
  },
  warm: {
    text: '#4a3f35',
    heading: '#2b2118',
    primary: '#c2410c',
    bold: '#7c2d12',
    quoteBg: '#fdf6ec',
    quoteBorder: '#f0c9a0',
    codeBg: '#2f2620',
    codeText: '#f7efe6',
    tableHeadBg: '#fbeedd',
    border: '#efe0cf',
    link: '#b45309',
  },
}

const escapeHtml = (text: string): string =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const safeUrl = (url: string, kind: 'link' | 'image'): string | null => {
  const trimmed = url.trim()
  if (/^https?:\/\//i.test(trimmed) || /^mailto:/i.test(trimmed)) return trimmed
  if (kind === 'image' && /^data:image\//i.test(trimmed)) return trimmed
  return null
}

export function markdownToWechat(markdown: string, options: WechatOptions): WechatResult {
  const theme = THEMES[options.theme]
  const warnings: string[] = []
  const base = `font-size:${options.fontSize}px;line-height:${options.lineHeight};color:${theme.text};letter-spacing:0.3px;`
  const paragraphGap = options.spacious ? 22 : 14

  const inline = (text: string): string => {
    const tokens: string[] = []
    const hold = (html: string) => {
      tokens.push(html)
      return `\u0000${tokens.length - 1}\u0000`
    }

    let work = escapeHtml(text)
    // 行内代码先抽出，避免内部再被加粗/斜体
    work = work.replace(/`([^`\n]+)`/g, (_all, code: string) =>
      hold(
        `<code style="background:${theme.tableHeadBg};color:${theme.primary};padding:2px 5px;border-radius:4px;font-size:${options.fontSize - 1}px;font-family:Menlo,Consolas,monospace;">${code}</code>`,
      ),
    )

    work = work.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g, (all, alt: string, src: string) => {
      const url = safeUrl(src, 'image')
      if (!url) {
        warnings.push(`图片地址「${src}」不是 http/https 或 data:image，已按普通链接文字保留`)
        return all
      }
      return hold(`<img src="${url}" alt="${alt}" style="max-width:100%;display:block;margin:12px auto;border-radius:6px;" />`)
    })

    work = work.replace(/\[([^\]]+)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g, (_all, label: string, href: string) => {
      const url = safeUrl(href, 'link')
      if (!url) {
        warnings.push(`链接「${href}」不是 http/https/mailto，已只保留文字`)
        return label
      }
      return hold(`<a href="${url}" style="color:${theme.link};text-decoration:none;border-bottom:1px solid ${theme.link}33;">${label}</a>`)
    })

    work = work
      .replace(/\*\*([^*]+)\*\*/g, `<strong style="color:${theme.bold};font-weight:600;">$1</strong>`)
      .replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, `$1<em style="font-style:italic;color:${theme.text};">$2</em>`)
      .replace(/~~([^~]+)~~/g, '<span style="text-decoration:line-through;opacity:0.7;">$1</span>')
      .replace(/==([^=]+)==/g, `<span style="background:#fff3bf;padding:0 2px;">$1</span>`)

    return work.replace(/\u0000(\d+)\u0000/g, (_all, index: string) => tokens[Number(index)] ?? '')
  }

  const lines = markdown.replace(/\r\n?/g, '\n').split('\n')
  const blocks: string[] = []
  let index = 0

  const headingStyle = (level: number): string => {
    const sizes = [22, 20, 18, 17, 16, 16]
    const size = sizes[level - 1] ?? 16
    if (level === 1) return `font-size:${size + 2}px;font-weight:700;color:${theme.heading};margin:26px 0 14px;text-align:center;`
    if (level === 2) return `font-size:${size}px;font-weight:700;color:${theme.heading};margin:24px 0 12px;padding-left:10px;border-left:4px solid ${theme.primary};`
    return `font-size:${size}px;font-weight:600;color:${theme.heading};margin:20px 0 10px;`
  }

  const parseTable = (start: number): { html: string; next: number } | null => {
    const headerLine = lines[start]
    const separator = lines[start + 1]
    if (!headerLine?.includes('|') || !separator || !/^\s*\|?[\s:|-]+\|?\s*$/.test(separator)) return null
    const cellsOf = (line: string) =>
      line
        .replace(/^\s*\|/, '')
        .replace(/\|\s*$/, '')
        .split('|')
        .map((cell) => cell.trim())
    const headers = cellsOf(headerLine)
    const rows: string[][] = []
    let cursor = start + 2
    while (cursor < lines.length && lines[cursor].includes('|') && lines[cursor].trim()) {
      rows.push(cellsOf(lines[cursor]))
      cursor += 1
    }
    const headHtml = headers
      .map((cell) => `<th style="border:1px solid ${theme.border};background:${theme.tableHeadBg};padding:8px 10px;font-weight:600;text-align:left;font-size:${options.fontSize - 1}px;">${inline(cell)}</th>`)
      .join('')
    const bodyHtml = rows
      .map(
        (row) =>
          `<tr>${headers
            .map((_header, cellIndex) => `<td style="border:1px solid ${theme.border};padding:8px 10px;font-size:${options.fontSize - 1}px;">${inline(row[cellIndex] ?? '')}</td>`)
            .join('')}</tr>`,
      )
      .join('')
    return {
      html: `<table style="border-collapse:collapse;width:100%;margin:16px 0;font-size:${options.fontSize - 1}px;"><thead><tr>${headHtml}</tr></thead><tbody>${bodyHtml}</tbody></table>`,
      next: cursor,
    }
  }

  const parseList = (start: number): { html: string; next: number } => {
    const items: { indent: number; ordered: boolean; text: string }[] = []
    let cursor = start
    while (cursor < lines.length) {
      const line = lines[cursor]
      if (!line.trim()) break
      const match = line.match(/^(\s*)([-*+]|\d+[.)])\s+(.*)$/)
      if (!match) break
      items.push({ indent: match[1].length, ordered: /^\d/.test(match[2]), text: match[3] })
      cursor += 1
      // 缩进续行并回上一项
      while (cursor < lines.length && /^\s+\S/.test(lines[cursor]) && !/^\s*([-*+]|\d+[.)])\s+/.test(lines[cursor])) {
        items[items.length - 1].text += ` ${lines[cursor].trim()}`
        cursor += 1
      }
    }
    let pointer = 0
    const render = (indent: number): string => {
      const tag = items[pointer].ordered ? 'ol' : 'ul'
      const listStyle = items[pointer].ordered ? 'list-style:decimal;' : 'list-style:disc;'
      let body = ''
      while (pointer < items.length && items[pointer].indent >= indent) {
        if (items[pointer].indent > indent) {
          // 比当前层更深：作为上一层 li 的子弹列表
          body += render(items[pointer].indent)
          continue
        }
        const item = items[pointer]
        pointer += 1
        let nested = ''
        if (pointer < items.length && items[pointer].indent > indent) nested = render(items[pointer].indent)
        body += `<li style="margin:6px 0;line-height:${options.lineHeight};color:${theme.text};">${inline(item.text)}${nested}</li>`
      }
      return `<${tag} style="margin:12px 0;padding-left:22px;${listStyle}${base}">${body}</${tag}>`
    }
    return { html: render(items[0]?.indent ?? 0), next: cursor }
  }

  while (index < lines.length) {
    const line = lines[index]

    if (!line.trim()) {
      index += 1
      continue
    }

    // 代码块
    const fence = line.match(/^\s*(```|~~~)(.*)$/)
    if (fence) {
      const marker = fence[1]
      const lang = fence[2].trim()
      const buffer: string[] = []
      index += 1
      while (index < lines.length && !lines[index].trim().startsWith(marker)) {
        buffer.push(lines[index])
        index += 1
      }
      index += 1
      if (index > lines.length) warnings.push('代码块没有闭合，已按到文末处理')
      const code = escapeHtml(buffer.join('\n'))
      const langTag = lang ? `<div style="font-size:11px;color:#9aa4b2;margin-bottom:6px;">${escapeHtml(lang)}</div>` : ''
      blocks.push(
        `<pre style="background:${theme.codeBg};color:${theme.codeText};padding:14px 16px;border-radius:8px;overflow-x:auto;margin:16px 0;">${langTag}<code style="font-family:Menlo,Consolas,monospace;font-size:${options.fontSize - 1}px;line-height:1.7;white-space:pre;">${code}</code></pre>`,
      )
      continue
    }

    // 分隔线
    if (/^\s*([-*_])\s*\1\s*\1[\s\-*_]*$/.test(line)) {
      blocks.push(`<div style="border-top:1px solid ${theme.border};margin:22px 0;"></div>`)
      index += 1
      continue
    }

    // 标题
    const heading = line.match(/^\s{0,3}(#{1,6})\s+(.*)$/)
    if (heading) {
      const level = heading[1].length
      blocks.push(`<h${level} style="${headingStyle(level)}${base}">${inline(heading[2].replace(/\s+#+\s*$/, ''))}</h${level}>`)
      index += 1
      continue
    }

    // 表格
    const table = parseTable(index)
    if (table) {
      blocks.push(table.html)
      index = table.next
      continue
    }

    // 列表
    if (/^\s*([-*+]|\d+[.)])\s+/.test(line)) {
      const list = parseList(index)
      blocks.push(list.html)
      index = list.next
      continue
    }

    // 引用
    if (/^\s*>/.test(line)) {
      const buffer: string[] = []
      while (index < lines.length && /^\s*>/.test(lines[index])) {
        buffer.push(lines[index].replace(/^\s*>\s?/, ''))
        index += 1
      }
      blocks.push(
        `<blockquote style="margin:16px 0;padding:12px 16px;background:${theme.quoteBg};border-left:4px solid ${theme.quoteBorder};border-radius:0 6px 6px 0;color:#666666;font-size:${options.fontSize - 1}px;line-height:${options.lineHeight};">${inline(buffer.join('<br />'))}</blockquote>`,
      )
      continue
    }

    // 段落（连续非空行合并，行内换行用 <br />）
    const buffer: string[] = []
    while (index < lines.length && lines[index].trim() && !/^\s*(#{1,6}\s|```|~~~|>|[-*+]\s|\d+[.)]\s)/.test(lines[index]) && !/^\s*([-*_])\s*\1\s*\1/.test(lines[index])) {
      if (lines[index].includes('|') && /^\s*\|?[\s:|-]+\|?\s*$/.test(lines[index + 1] ?? '')) break
      buffer.push(lines[index].trim())
      index += 1
    }
    if (buffer.length) {
      blocks.push(`<p style="margin:0 0 ${paragraphGap}px;${base}text-align:justify;">${inline(buffer.join('<br />'))}</p>`)
    } else {
      index += 1
    }
  }

  const html = `<section style="padding:0 2px;${base}">\n${blocks.join('\n')}\n</section>`
  return { html, warnings: [...new Set(warnings)] }
}
