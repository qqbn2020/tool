import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { ResultBox, TextBox } from '../../shared/components/Controls'

interface CharInfo {
  char: string
  label: string
  codePoint: string
  decimal: number
  utf8: string
  utf16: string
  html: string
  js: string
  bmp: string
  length: number
}

const NAMES: Record<string, string> = {
  ' ': '空格',
  '\t': '制表符',
  '\n': '换行',
  '\r': '回车',
  '\u200b': '零宽空格',
  '\u200c': '零宽非连接符',
  '\u200d': '零宽连接符',
  '\ufeff': 'BOM / 零宽不换行空格',
  '\u00a0': '不换行空格',
}

function describe(char: string): CharInfo {
  const codePoint = char.codePointAt(0) ?? 0
  const bytes = new TextEncoder().encode(char)
  const units: string[] = []
  for (let i = 0; i < char.length; i += 1) {
    units.push(`0x${char.charCodeAt(i).toString(16).toUpperCase().padStart(4, '0')}`)
  }
  const hex = codePoint.toString(16).toUpperCase().padStart(4, '0')
  const escaped = codePoint > 0xffff
    ? `\\u{${codePoint.toString(16).toUpperCase()}}`
    : `\\u${hex}`
  return {
    char,
    label: NAMES[char] ?? (/[\u4e00-\u9fa5]/.test(char) ? '汉字' : /[a-zA-Z]/.test(char) ? '拉丁字母' : /[0-9]/.test(char) ? '数字' : '符号'),
    codePoint: `U+${hex}`,
    decimal: codePoint,
    utf8: [...bytes].map((byte) => byte.toString(16).toUpperCase().padStart(2, '0')).join(' '),
    utf16: units.join(' '),
    html: `&#${codePoint}; / &#x${hex};`,
    js: escaped,
    bmp: codePoint > 0xffff ? '否（代理对）' : '是',
    length: char.length,
  }
}

export default function UnicodeCharTool() {
  const [text, setText] = useState('ToolHub 中文😀')

  const chars = useMemo(() => {
    const seen = new Set<string>()
    const list: CharInfo[] = []
    for (const char of text) {
      if (seen.has(char)) continue
      seen.add(char)
      list.push(describe(char))
    }
    return list
  }, [text])

  const summary = useMemo(() => {
    const points = [...text]
    const invisible = points.filter((char) => /[\u200b-\u200f\ufeff\u00a0]/.test(char))
    const nonBmp = points.filter((char) => (char.codePointAt(0) ?? 0) > 0xffff)
    return {
      chars: points.length,
      units: text.length,
      bytes: new TextEncoder().encode(text).length,
      invisible: invisible.length,
      nonBmp: nonBmp.length,
    }
  }, [text])

  const report = useMemo(
    () =>
      chars
        .map(
          (row) =>
            `${row.char === ' ' ? '␣' : row.char}\t${row.codePoint}\tUTF-8: ${row.utf8}\tUTF-16: ${row.utf16}\tJS: ${row.js}`,
        )
        .join('\n'),
    [chars],
  )

  return (
    <ToolLayout
      title="字符编码详情"
      description="一个字符占几个字节、码点是多少、转义怎么写，粘贴进来就能看全，查乱码和隐形字符特别快"
    >
      <Panel title="输入">
        <TextBox value={text} onChange={setText} rows={3} />
        <div className="row" style={{ marginTop: 10, gap: 8, flexWrap: 'wrap' }}>
          <span className="chip">{summary.chars} 个字符</span>
          <span className="chip">{summary.units} 个 UTF-16 单元</span>
          <span className="chip">{summary.bytes} 字节（UTF-8）</span>
          {summary.nonBmp > 0 && <span className="chip">超出 BMP：{summary.nonBmp} 个（emoji 等）</span>}
          {summary.invisible > 0 && <span className="chip">不可见字符：{summary.invisible} 个</span>}
        </div>
      </Panel>

      <Panel title="逐字符明细" action={<span className="chip">{chars.length} 种</span>}>
        <table className="data-table">
          <thead>
            <tr>
              <th>字符</th>
              <th>类型</th>
              <th>码点</th>
              <th>UTF-8</th>
              <th>UTF-16</th>
              <th>JS 转义</th>
            </tr>
          </thead>
          <tbody>
            {chars.map((row, index) => (
              <tr key={`${row.codePoint}-${index}`}>
                <td className="mono">
                  {row.char === ' ' ? '␣' : row.char === '\n' ? '⏎' : row.char === '\t' ? '⇥' : row.char}
                </td>
                <td className="faint">{row.label}</td>
                <td className="mono">{row.codePoint}</td>
                <td className="mono faint">{row.utf8}</td>
                <td className="mono faint">{row.utf16}</td>
                <td className="mono">{row.js}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      <Panel title="文本报表">
        <ResultBox value={report} rows={8} />
      </Panel>

      <Panel title="编码常识">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>UTF-8 是变长编码：ASCII 占 1 字节，常用汉字 3 字节，emoji 等补充平面字符 4 字节。</li>
          <li>UTF-16 用「代理对」表示 BMP 以外的字符，所以一个 emoji 在 JS 里 `length` 是 2，遍历要用 `for…of`。</li>
          <li>`U+FEFF`（BOM）和 `U+200B`（零宽空格）肉眼看不见，是「代码明明一样却跑不通」的常见原因。</li>
          <li>HTML 实体 `&#20013;`（十进制）与 `&#x4E2D;`（十六进制）等价，都能表示同一个字符。</li>
          <li>「乱码」本质是解码时用错了编码：UTF-8 字节被按 GBK 解释就会出现「锟斤拷」这类结果。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
