import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const CANDIDATES = [
  { label: 'utf-8', name: 'UTF-8', cjk: true },
  { label: 'gbk', name: 'GBK / GB2312', cjk: true },
  { label: 'gb18030', name: 'GB18030', cjk: true },
  { label: 'big5', name: 'Big5（繁体）', cjk: true },
  { label: 'shift_jis', name: 'Shift_JIS（日文）', cjk: true },
  { label: 'euc-kr', name: 'EUC-KR（韩文）', cjk: true },
  { label: 'windows-1252', name: 'Windows-1252（西欧）', cjk: false },
  { label: 'iso-8859-1', name: 'ISO-8859-1（Latin-1）', cjk: false },
]

const HEX_SAMPLE = 'e4b8ade69687e6b58be8af95efbc9a546f6f6c487562'

function bytesFromHex(text: string): Uint8Array {
  const clean = text.replace(/0x/gi, '').replace(/[\s,;:]/g, '')
  if (clean.length % 2 !== 0) throw new Error('十六进制长度为奇数，检查是否漏了半个字节')
  if (!/^[0-9a-f]*$/i.test(clean)) throw new Error('包含非十六进制字符')
  const out = new Uint8Array(clean.length / 2)
  for (let i = 0; i < out.length; i++) out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16)
  return out
}

function bytesFromBase64(text: string): Uint8Array {
  const binary = atob(text.replace(/\s+/g, ''))
  return Uint8Array.from(binary, char => char.charCodeAt(0))
}

function detectBom(bytes: Uint8Array): string {
  if (bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) return 'UTF-8 BOM (EF BB BF)'
  if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) return 'UTF-16 LE BOM (FF FE)'
  if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) return 'UTF-16 BE BOM (FE FF)'
  return ''
}

function cjkCount(text: string): number {
  const matched = text.match(/[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]/g)
  return matched ? matched.length : 0
}

export default function CharsetGuessTool() {
  const toast = useToast()
  const [mode, setMode] = useState<'hex' | 'base64' | 'text'>('hex')
  const [input, setInput] = useState(HEX_SAMPLE)

  const parsed = useMemo(() => {
    try {
      if (!input.trim()) return { bytes: new Uint8Array(), error: '' }
      if (mode === 'hex') return { bytes: bytesFromHex(input), error: '' }
      if (mode === 'base64') return { bytes: bytesFromBase64(input), error: '' }
      return { bytes: new TextEncoder().encode(input), error: '' }
    } catch (error) {
      return { bytes: new Uint8Array(), error: error instanceof Error ? error.message : '解析失败' }
    }
  }, [mode, input])

  const rows = useMemo(() => {
    if (!parsed.bytes.length) return []
    return CANDIDATES.map(candidate => {
      try {
        const text = new TextDecoder(candidate.label, { fatal: true }).decode(parsed.bytes)
        return {
          ...candidate,
          ok: true,
          text,
          cjk: cjkCount(text),
          score: cjkCount(text) * 2 + (candidate.label === 'utf-8' ? 1 : 0),
        }
      } catch {
        return { ...candidate, ok: false, text: '', cjk: 0, score: -1 }
      }
    })
  }, [parsed.bytes])

  const conclusion = useMemo(() => {
    if (!rows.length) return ''
    const valid = rows.filter(row => row.ok)
    if (!valid.length) return '所有候选编码都解码失败，字节可能被截断或不是文本数据。'
    const cjkRows = valid.filter(row => row.cjk > 0).sort((a, b) => b.score - a.score)
    const utf8 = rows.find(row => row.label === 'utf-8')
    if (utf8?.ok && utf8.cjk > 0) return '这段字节是合法 UTF-8 且含中文，基本可以确定就是 UTF-8。'
    if (utf8?.ok && cjkRows.length === 0) {
      const latin = valid.find(row => row.label === 'windows-1252')
      if (latin && /[ÃÂåæä]/.test(latin.text)) return 'UTF-8 能解码但看着像乱码，字节很可能是 UTF-8 被当成 Latin-1 保存过（典型 mojibake），应还原成 UTF-8。'
      return 'UTF-8 解码通过，但内容里没有中日韩字符，可能是纯 ASCII 或西文文本。'
    }
    if (cjkRows.length) {
      const best = cjkRows[0]
      return `UTF-8 解码失败，最可能是 ${best.name}（命中 ${best.cjk} 个中日韩字符）。`
    }
    return 'UTF-8 解码失败且各编码都没有中日韩字符，可能是二进制文件或西欧编码文本。'
  }, [rows])

  const hexPreview = useMemo(() => {
    if (!parsed.bytes.length) return ''
    return Array.from(parsed.bytes.slice(0, 64))
      .map(byte => byte.toString(16).padStart(2, '0'))
      .join(' ')
  }, [parsed.bytes])

  const bom = useMemo(() => detectBom(parsed.bytes), [parsed.bytes])

  const report = useMemo(() => {
    if (!rows.length) return ''
    return [
      `字节数：${parsed.bytes.length}`,
      bom ? `BOM：${bom}` : 'BOM：无',
      `结论：${conclusion}`,
      '',
      ...rows.map(row => `${row.name}：${row.ok ? `✓ ${row.text.slice(0, 60).replace(/\n/g, '⏎')}` : '✗ 解码失败'}`),
    ].join('\n')
  }, [rows, parsed.bytes.length, bom, conclusion])

  return (
    <ToolLayout
      title="乱码猜编码"
      description="拿到一段乱码或一堆字节，先试出它到底是 UTF-8、GBK 还是 Big5，再决定怎么转"
    >
      <Panel title="输入格式">
        <Segmented
          value={mode}
          onChange={setMode}
          options={[
            { value: 'hex', label: '十六进制字节' },
            { value: 'base64', label: 'Base64' },
            { value: 'text', label: '直接粘文本' },
          ]}
        />
        <div className="row" style={{ marginTop: 10 }}>
          <Button variant="ghost" onClick={() => setInput(HEX_SAMPLE)}>
            填入示例（“中文测试：ToolHub”的 UTF-8）
          </Button>
        </div>
      </Panel>

      <Panel title="字节内容">
        <TextBox
          value={input}
          onChange={setInput}
          rows={5}
          placeholder={mode === 'hex' ? 'e4b8ad e69687 …' : mode === 'base64' ? '5Lit5paH…' : '直接粘贴乱码文本'}
        />
        {parsed.error && <div style={{ color: 'var(--danger)', fontSize: 13, marginTop: 6 }}>{parsed.error}</div>}
        {hexPreview && (
          <div className="mono faint" style={{ fontSize: 12, marginTop: 8, wordBreak: 'break-all' }}>
            {hexPreview}
            {parsed.bytes.length > 64 ? ' …' : ''}
          </div>
        )}
      </Panel>

      <Panel
        title="尝试解码"
        action={<span className="chip">{parsed.bytes.length} 字节{bom ? ' · 有 BOM' : ''}</span>}
      >
        {rows.length === 0 ? (
          <div className="faint" style={{ fontSize: 13 }}>输入字节后开始尝试</div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>编码</th>
                <th>结果</th>
                <th>中日韩字符</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(row => (
                <tr key={row.label}>
                  <td>{row.name}</td>
                  <td style={{ maxWidth: 420, wordBreak: 'break-all' }}>
                    {row.ok ? row.text.slice(0, 80).replace(/\n/g, '⏎') : <span style={{ color: 'var(--danger)' }}>✗ 解码失败</span>}
                  </td>
                  <td>{row.ok ? row.cjk : '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>

      <Panel title="结论" action={bom ? <span className="chip chip-ok">检测到 BOM</span> : undefined}>
        <div style={{ fontSize: 14, lineHeight: 1.8 }}>{conclusion || '等待输入…'}</div>
        {report && (
          <>
            <ResultBox value={report} rows={10} />
            <div className="row" style={{ marginTop: 8 }}>
              <Button
                onClick={async () => {
                  const ok = await copyText(report)
                  toast(ok ? '已复制报告' : '复制失败', ok ? 'success' : 'error')
                }}
              >
                复制报告
              </Button>
            </div>
          </>
        )}
      </Panel>

      <Panel title="判断思路">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>UTF-8 的校验最严格：一个字节序列能被 UTF-8 严格解码，是 UTF-8 的概率就极高。</li>
          <li>GBK 与 Big5 的字节范围高度重叠，纯靠字节无法 100% 区分，看解出来的字是否讲得通最可靠。</li>
          <li>没 BOM 不代表不是 UTF-8，BOM 只在 Windows 记事本等场景常见，Web 与 Linux 一般不带。</li>
          <li>典型 mojibake「ä¸­æ–‡」是 UTF-8 被当 Latin-1 读，按 UTF-8 重新解码即可还原。</li>
          <li>解码只在本机进行，字节不会离开浏览器。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
