import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import styles from './unicode.module.css'

type Style = 'utf16' | 'codepoint'

function toUtf16Escape(text: string): string {
  let result = ''
  for (let index = 0; index < text.length; index++) {
    const code = text.charCodeAt(index)
    if (code < 128) result += text[index]
    else result += `\\u${code.toString(16).toUpperCase().padStart(4, '0')}`
  }
  return result
}

function toCodePointEscape(text: string): string {
  return Array.from(text)
    .map((char) => {
      const code = char.codePointAt(0) ?? 0
      if (code < 128) return char
      return code > 0xffff
        ? `\\u{${code.toString(16).toUpperCase()}}`
        : `\\u${code.toString(16).toUpperCase().padStart(4, '0')}`
    })
    .join('')
}

function unescapeText(text: string): string {
  return text
    .replace(/\\u\{([0-9a-fA-F]{1,6})\}/g, (_match, hex: string) => {
      const code = Number.parseInt(hex, 16)
      return code <= 0x10ffff ? String.fromCodePoint(code) : _match
    })
    .replace(/\\u([0-9a-fA-F]{4})/g, (_match, hex: string) => String.fromCharCode(Number.parseInt(hex, 16)))
    .replace(/\\x([0-9a-fA-F]{2})/g, (_match, hex: string) => String.fromCharCode(Number.parseInt(hex, 16)))
    .replace(/U\+([0-9a-fA-F]{4,6})/g, (_match, hex: string) => {
      const code = Number.parseInt(hex, 16)
      return code <= 0x10ffff ? String.fromCodePoint(code) : _match
    })
}

function utf8Bytes(char: string): string {
  return Array.from(new TextEncoder().encode(char))
    .map((byte) => byte.toString(16).toUpperCase().padStart(2, '0'))
    .join(' ')
}

export default function UnicodeTool() {
  const [mode, setMode] = useState<'escape' | 'unescape'>('escape')
  const [style, setStyle] = useState<Style>('utf16')
  const [input, setInput] = useState('')
  const toast = useToast()

  const output = useMemo(() => {
    if (!input) return ''
    if (mode === 'unescape') return unescapeText(input)
    return style === 'utf16' ? toUtf16Escape(input) : toCodePointEscape(input)
  }, [input, mode, style])

  const characters = useMemo(() => {
    if (!input) return []
    return Array.from(input)
      .slice(0, 80)
      .map((char) => ({
        char,
        codePoint: char.codePointAt(0) ?? 0,
        units: char.length,
        utf8: utf8Bytes(char),
      }))
  }, [input])

  return (
    <ToolLayout title="Unicode 转义 / 还原" description="把中文或 emoji 转成 \\u 转义序列，也能把服务端返回的转义文本还原成可读字符">
      <Panel
        title="输入"
        action={
          <Segmented
            value={mode}
            onChange={setMode}
            options={[
              { value: 'escape', label: '转义' },
              { value: 'unescape', label: '还原' },
            ]}
          />
        }
      >
        <TextBox
          value={input}
          onChange={setInput}
          placeholder={mode === 'escape' ? '工具 🛠️ 与中文' : '\\u5DE5\\u5177 \\uD83D\\uDEE0\\uFE0F'}
          rows={6}
        />
        {mode === 'escape' && (
          <div className={styles.styleRow}>
            <Segmented
              value={style}
              onChange={setStyle}
              options={[
                { value: 'utf16', label: '\\uXXXX（UTF-16）' },
                { value: 'codepoint', label: '\\u{…}（按码点）' },
              ]}
            />
          </div>
        )}
      </Panel>

      <Panel
        title="结果"
        action={
          <div className="row">
            <Button
              variant="ghost"
              disabled={!output}
              onClick={() => {
                setInput(output)
                setMode(mode === 'escape' ? 'unescape' : 'escape')
              }}
            >
              反向转换
            </Button>
            <Button
              disabled={!output}
              onClick={async () => {
                if (await copyText(output)) toast('已复制', 'success')
                else toast('复制失败', 'error')
              }}
            >
              复制
            </Button>
          </div>
        }
      >
        <ResultBox value={output} rows={6} />
      </Panel>

      {characters.length > 0 && (
        <Panel title={`字符明细（${Array.from(input).length} 个字符）`}>
          <div className={styles.tableWrap}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>字符</th>
                  <th>码点</th>
                  <th>十进制</th>
                  <th>UTF-8</th>
                  <th>UTF-16</th>
                </tr>
              </thead>
              <tbody>
                {characters.map((item, index) => (
                  <tr key={`${item.codePoint}-${index}`}>
                    <td className={styles.char}>{item.char === ' ' ? '␠' : item.char}</td>
                    <td className="mono">U+{item.codePoint.toString(16).toUpperCase()}</td>
                    <td className="mono faint">{item.codePoint}</td>
                    <td className="mono">{item.utf8}</td>
                    <td className="mono faint">{item.units === 2 ? '2 个代理项' : '1 个'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {Array.from(input).length > 80 && (
            <div className={styles.hint}>字符较多，仅展示前 80 个</div>
          )}
        </Panel>
      )}
    </ToolLayout>
  )
}
