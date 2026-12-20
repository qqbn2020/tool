import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import styles from './html-entity.module.css'

const NAMED: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: '\u00a0',
  copy: '©',
  reg: '®',
  trade: '™',
  hellip: '…',
  mdash: '—',
  ndash: '–',
  laquo: '«',
  raquo: '»',
  times: '×',
  divide: '÷',
  deg: '°',
  plusmn: '±',
  rarr: '→',
  larr: '←',
  uarr: '↑',
  darr: '↓',
  heart: '♥',
  check: '✓',
  yen: '¥',
  euro: '€',
  middot: '·',
  bull: '•',
}

const REFERENCE = [
  ['&', '&amp;'], ['<', '&lt;'], ['>', '&gt;'], ['"', '&quot;'], ["'", '&#39;'],
  ['空格', '&nbsp;'], ['©', '&copy;'], ['®', '&reg;'], ['™', '&trade;'],
  ['…', '&hellip;'], ['—', '&mdash;'], ['×', '&times;'], ['÷', '&divide;'],
  ['°', '&deg;'], ['±', '&plusmn;'], ['→', '&rarr;'], ['♥', '&heart;'],
  ['¥', '&yen;'], ['€', '&euro;'], ['·', '&middot;'],
]

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function codePointToString(code: number): string | null {
  return code >= 0 && code <= 0x10ffff ? String.fromCodePoint(code) : null
}

function unescapeHtml(text: string): string {
  return text
    .replace(/&#x([0-9a-fA-F]+);/g, (match, hex: string) =>
      codePointToString(Number.parseInt(hex, 16)) ?? match,
    )
    .replace(/&#(\d+);/g, (match, dec: string) => codePointToString(Number.parseInt(dec, 10)) ?? match)
    .replace(/&([a-zA-Z][a-zA-Z0-9]*);/g, (match, name: string) => NAMED[name] ?? match)
}

export default function HtmlEntityTool() {
  const [mode, setMode] = useState<'escape' | 'unescape'>('escape')
  const [input, setInput] = useState('')
  const toast = useToast()

  const output = useMemo(() => {
    if (!input) return ''
    return mode === 'escape' ? escapeHtml(input) : unescapeHtml(input)
  }, [input, mode])

  return (
    <ToolLayout title="HTML 实体编解码" description="把特殊字符转成 HTML 实体，或把实体还原成可读文本，适合排查页面显示异常">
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
          placeholder={mode === 'escape' ? '<div class="box">Tom & Jerry</div>' : '&lt;div&gt;Tom &amp; Jerry&lt;/div&gt;'}
          rows={7}
        />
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
        <ResultBox value={output} rows={7} />
      </Panel>

      <Panel title="常用实体对照">
        <div className={styles.tableWrap}>
          <table className="data-table">
            <thead>
              <tr>
                <th>字符</th>
                <th>实体</th>
                <th>码点</th>
              </tr>
            </thead>
            <tbody>
              {REFERENCE.map(([char, entity]) => (
                <tr
                  key={entity}
                  className={styles.row}
                  onClick={async () => {
                    if (await copyText(entity)) toast(`已复制 ${entity}`, 'success')
                  }}
                >
                  <td className={styles.char}>{char}</td>
                  <td className="mono">{entity}</td>
                  <td className="mono faint">
                    U+{(char.codePointAt(0) ?? 0).toString(16).toUpperCase()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className={styles.hint}>点击任意一行可复制对应实体</div>
      </Panel>
    </ToolLayout>
  )
}
