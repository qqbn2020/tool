import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'

const hex = (value: number, width = 2) => value.toString(16).toUpperCase().padStart(width, '0')

function textToUtf16Units(text: string) {
  const units: number[] = []
  for (let i = 0; i < text.length; i++) units.push(text.charCodeAt(i))
  return units
}

function unitsToEscapes(units: number[]) {
  return units.map(unit => '\\u' + hex(unit, 4)).join('')
}

function codepointsOf(text: string) {
  return [...text].map(char => char.codePointAt(0) ?? 0)
}

function bytesUtf16(units: number[], little: boolean) {
  const bytes: number[] = []
  for (const unit of units) {
    const hi = (unit >> 8) & 0xff
    const lo = unit & 0xff
    if (little) bytes.push(lo, hi)
    else bytes.push(hi, lo)
  }
  return bytes
}

function bytesUtf32(codepoints: number[], little: boolean) {
  const bytes: number[] = []
  for (const cp of codepoints) {
    const b = [(cp >>> 24) & 0xff, (cp >>> 16) & 0xff, (cp >>> 8) & 0xff, cp & 0xff]
    bytes.push(...(little ? [...b].reverse() : b))
  }
  return bytes
}

const toHexBlock = (bytes: number[]) =>
  bytes
    .map(value => hex(value))
    .join(' ')
    .replace(/((?:[0-9A-F]{2} ){15}[0-9A-F]{2})/g, '$1\n')

function parseEscapes(source: string) {
  const text = source.trim()
  if (!text) return ''
  if (/^(?:[0-9A-Fa-f]{2}\s*)+$/.test(text)) {
    const bytes = text.split(/\s+/).filter(Boolean).map(item => parseInt(item, 16))
    return new TextDecoder('utf-16be', { fatal: false }).decode(new Uint8Array(bytes))
  }
  return text
    .replace(/\\u\{([0-9a-fA-F]+)\}/g, (_, group: string) => String.fromCodePoint(parseInt(group, 16)))
    .replace(/\\u([0-9a-fA-F]{4})/g, (_, group: string) => String.fromCharCode(parseInt(group, 16)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, group: string) => String.fromCodePoint(parseInt(group, 16)))
    .replace(/&#(\d+);/g, (_, group: string) => String.fromCodePoint(Number(group)))
}

export default function Utf16Tool() {
  const [mode, setMode] = useState<'text' | 'escape'>('text')
  const [input, setInput] = useState('中文😀')
  const [escapeInput, setEscapeInput] = useState('\\u4E2D\\u6587\\uD83D\\uDE00')

  const result = useMemo(() => {
    const text = mode === 'text' ? input : parseEscapes(escapeInput)
    const units = textToUtf16Units(text)
    const codepoints = codepointsOf(text)
    const surrogates = units.filter(unit => unit >= 0xd800 && unit <= 0xdfff).length
    return {
      text,
      units,
      codepoints,
      escapes: unitsToEscapes(units),
      codepointEscapes: codepoints.map(cp => '\\u{' + cp.toString(16).toUpperCase() + '}').join(''),
      htmlEntities: codepoints.map(cp => `&#x${cp.toString(16).toUpperCase()};`).join(''),
      be: toHexBlock(bytesUtf16(units, false)),
      le: toHexBlock(bytesUtf16(units, true)),
      utf32: toHexBlock(bytesUtf32(codepoints, false)),
      unitsCount: units.length,
      cpCount: codepoints.length,
      surrogates,
      bytes: units.length * 2,
    }
  }, [mode, input, escapeInput])

  const report = useMemo(
    () =>
      [
        `码点个数：${result.cpCount}`,
        `UTF-16 码元个数：${result.unitsCount}（其中代理码元 ${result.surrogates} 个）`,
        `UTF-16 字节数：${result.bytes}`,
        `UTF-8 字节数：${new TextEncoder().encode(result.text).length}`,
        `码点：${result.codepoints.map(cp => 'U+' + hex(cp, 4)).join(' ')}`,
        `\\uXXXX：${result.escapes}`,
        `\\u{...}：${result.codepointEscapes}`,
      ].join('\n'),
    [result]
  )

  return (
    <ToolLayout
      title="UTF-16 / 码点转义"
      description="看清一个字符到底占几个码元：四字节 emoji 在 UTF-16 里是两个代理码元"
    >
      <Panel title="输入">
        <Segmented
          value={mode}
          onChange={setMode}
          options={[
            { value: 'text', label: '文本' },
            { value: 'escape', label: '转义串还原' },
          ]}
        />
        <div style={{ marginTop: 10 }}>
          {mode === 'text' ? (
            <Field label="文本" hint="可以粘 emoji 试试代理对的效果">
              <TextBox value={input} onChange={setInput} rows={3} />
            </Field>
          ) : (
            <Field label="转义串" hint="支持 \uXXXX、\u{1F600}、&#x4E2D;、&#20013; 与 UTF-16BE 十六进制字节">
              <TextBox value={escapeInput} onChange={setEscapeInput} rows={3} />
            </Field>
          )}
        </div>
      </Panel>

      <Panel title="字符与码点">
        <table className="data-table">
          <thead>
            <tr>
              <th>字符</th>
              <th>码点</th>
              <th>UTF-16 码元</th>
              <th>UTF-8 字节</th>
            </tr>
          </thead>
          <tbody>
            {[...result.text].slice(0, 40).map((char, index) => {
              const cp = char.codePointAt(0) ?? 0
              const units = textToUtf16Units(char).map(unit => hex(unit, 4))
              const utf8 = [...new TextEncoder().encode(char)].map(value => hex(value)).join(' ')
              return (
                <tr key={index}>
                  <td style={{ fontSize: 16 }}>{char}</td>
                  <td className="mono">U+{hex(cp, 4)}</td>
                  <td className="mono">{units.join(' + ')}</td>
                  <td className="mono faint">{utf8}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
        {result.cpCount > 40 && <div className="faint" style={{ fontSize: 12, marginTop: 6 }}>仅显示前 40 个字符</div>}
      </Panel>

      <Panel
        title="各种表示"
        action={<span className="chip">{result.cpCount} 码点 · {result.unitsCount} 码元</span>}
      >
        <Field label="\uXXXX（UTF-16 码元）">
          <ResultBox value={result.escapes} rows={2} />
        </Field>
        <Field label="\u{...}（码点）">
          <ResultBox value={result.codepointEscapes} rows={2} />
        </Field>
        <Field label="HTML 实体">
          <ResultBox value={result.htmlEntities} rows={2} />
        </Field>
        <div className="grid2">
          <Field label="UTF-16BE 字节">
            <ResultBox value={result.be} rows={4} />
          </Field>
          <Field label="UTF-16LE 字节">
            <ResultBox value={result.le} rows={4} />
          </Field>
        </div>
        <Field label="UTF-32BE 字节">
          <ResultBox value={result.utf32} rows={4} />
        </Field>
      </Panel>

      <Panel title="统计">
        <ResultBox value={report} rows={8} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>BMP 之外的字符（如 emoji）在 UTF-16 里用一对代理码元表示，所以 JS 里单字 emoji 的 length 是 2。</li>
          <li>截断字符串时按 `length` 切可能把代理对劈开，产生乱码；按 `[...str]` 或 `Array.from` 切割才安全。</li>
          <li>UTF-16BE 与 LE 的区别只在字节顺序，跨平台传输时通常带 BOM（FE FF 或 FF FE）说明顺序。</li>
          <li>MySQL 的 `utf8mb4` 才能存四字节字符，老的 `utf8`（实际是 utf8mb3）会直接报错或截断。</li>
          <li>JavaScript 字符串内部就是 UTF-16，所以码元个数才和「字符个数」不一致。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
