import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { TextBox } from '../../shared/components/Controls'

const ROWS: { base: string; shift: string }[] = [
  { base: '`1234567890-=', shift: '~!@#$%^&*()_+' },
  { base: 'qwertyuiop[]\\', shift: 'QWERTYUIOP{}|' },
  { base: "asdfghjkl;'", shift: 'ASDFGHJKL:"' },
  { base: 'zxcvbnm,./', shift: 'ZXCVBNM<>?' },
]

const KEY_NAMES: Record<string, string> = {
  '`': '反引号 / 波浪号键（Tab 上方）',
  '-': '减号键',
  '=': '等号键',
  '[': '左方括号键',
  ']': '右方括号键',
  '\\': '反斜杠键（回车上方）',
  ';': '分号键',
  "'": '单引号键',
  ',': '逗号键',
  '.': '句点键',
  '/': '斜杠键',
}

const SHIFT_NAMES: Record<string, string> = {
  '~': '波浪号',
  '!': '感叹号',
  '@': 'at 符号',
  '#': '井号',
  $: '美元符',
  '%': '百分号',
  '^': '脱字符',
  '&': '与号',
  '*': '星号',
  '(': '左圆括号',
  ')': '右圆括号',
  _: '下划线',
  '+': '加号',
  '{': '左花括号',
  '}': '右花括号',
  '|': '竖线',
  ':': '冒号',
  '"': '双引号',
  '<': '小于号',
  '>': '大于号',
  '?': '问号',
}

interface KeyInfo {
  char: string
  key: string
  shift: boolean
  how: string
}

const LOOKUP = new Map<string, KeyInfo>()

for (const row of ROWS) {
  for (let i = 0; i < row.base.length; i += 1) {
    const base = row.base[i]
    const shifted = row.shift[i]
    const letter = /[a-z]/.test(base)
    const label = letter ? `${base.toUpperCase()} 键` : (KEY_NAMES[base] ?? `「${base}」键`)
    LOOKUP.set(shifted, {
      char: shifted,
      key: label,
      shift: true,
      how: `Shift + ${letter ? base.toUpperCase() : base}`,
    })
    LOOKUP.set(base, {
      char: base,
      key: label,
      shift: false,
      how: letter ? base.toUpperCase() : base,
    })
  }
}

function describe(char: string): KeyInfo | null {
  if (char === ' ') return { char, key: '空格键', shift: false, how: 'Space' }
  const hit = LOOKUP.get(char)
  if (hit) return hit
  if (/[0-9]/.test(char)) return { char, key: `数字 ${char}`, shift: false, how: char }
  if (/[a-zA-Z]/.test(char)) {
    const lower = char.toLowerCase()
    return { char, key: `${lower.toUpperCase()} 键`, shift: char !== lower, how: char === lower ? lower : `Shift + ${lower}` }
  }
  return null
}

export default function KeyboardUsTool() {
  const [text, setText] = useState('Hello, World! 100% #tag')

  const rows = useMemo(() => {
    const seen = new Set<string>()
    const list: KeyInfo[] = []
    for (const char of text) {
      if (seen.has(char)) continue
      seen.add(char)
      const info = describe(char)
      if (info) list.push(info)
    }
    return list
  }, [text])

  const unknown = useMemo(() => {
    const seen = new Set<string>()
    for (const char of text) {
      if (char === '\n' || char === ' ') continue
      if (!describe(char) && !seen.has(char)) seen.add(char)
    }
    return [...seen]
  }, [text])

  const shiftCount = useMemo(
    () => text.split('').filter((char) => describe(char)?.shift).length,
    [text],
  )

  return (
    <ToolLayout
      title="US 键盘按键对照"
      description="按美式 QWERTY 布局查字符对应的键位与 Shift 组合，写快捷键文档、录按键演示时不用再猜"
    >
      <Panel title="要查的字符">
        <TextBox value={text} onChange={setText} rows={3} />
        <div className="row" style={{ marginTop: 10, gap: 8, flexWrap: 'wrap' }}>
          <span className="chip">{new Set(text).size} 个不同字符</span>
          <span className="chip-ok chip">其中需按 Shift 的键：{shiftCount} 次</span>
          {unknown.length > 0 && <span className="chip">键盘上无直接键位：{unknown.join(' ')}</span>}
        </div>
      </Panel>

      <Panel title="怎么打" action={<span className="chip">{rows.length} 行</span>}>
        {rows.length === 0 ? (
          <div className="faint" style={{ fontSize: 13 }}>输入内容后这里会列出每个字符对应的键。</div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>字符</th>
                <th>键位</th>
                <th>Shift</th>
                <th>按键顺序</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.char}>
                  <td className="mono">{row.char === ' ' ? '␣' : row.char}</td>
                  <td>{row.key}</td>
                  <td>
                    {row.shift ? <span className="chip">需要</span> : <span className="faint">不需要</span>}
                  </td>
                  <td className="mono">{row.how}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>

      <Panel title="完整键位表（美式布局）">
        <table className="data-table">
          <thead>
            <tr>
              <th>行</th>
              <th>不按 Shift</th>
              <th>按住 Shift</th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map((row, index) => (
              <tr key={row.base}>
                <td>{['数字行', '上排字母', '中排字母', '下排字母'][index]}</td>
                <td className="mono">{row.base}</td>
                <td className="mono">
                  {[...row.shift]
                    .map((char) => (SHIFT_NAMES[char] ? `${char}` : char))
                    .join('')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="faint" style={{ fontSize: 12, marginTop: 8, lineHeight: 1.8 }}>
          上表按物理键位对齐：两行同一位置的字符是同一个键。中排与下排的 Shift 行右侧符号依次是冒号、双引号、小于号、大于号、问号。
        </div>
      </Panel>

      <Panel title="各国布局差异提醒">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>英式（UK）布局把 `"` 和 `@` 对调，`#` 与 `~` 位置也不同；同一个代码在英式键盘上可能打出别的符号。</li>
          <li>中文输入法下全角标点（，。！）不走 Shift 逻辑，按的是同一个键但输出不同字符。</li>
          <li>Mac 的 `⌘` 对应 Windows 的 `Ctrl`，`⌥` 对应 `Alt`；写快捷键文档时最好两套都标。</li>
          <li>无直接键位的字符（如 `€`、`©`、`→`）需要 Alt 码、输入法软键盘或复制粘贴。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
