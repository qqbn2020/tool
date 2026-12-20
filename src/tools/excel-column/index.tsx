import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const toLetters = (index: number): string => {
  let n = Math.floor(index)
  let out = ''
  while (n > 0) {
    const rem = (n - 1) % 26
    out = String.fromCharCode(65 + rem) + out
    n = Math.floor((n - 1) / 26)
  }
  return out
}

const toNumber = (letters: string): number => {
  let out = 0
  for (const char of letters.toUpperCase()) {
    const code = char.charCodeAt(0) - 64
    if (code < 1 || code > 26) return 0
    out = out * 26 + code
  }
  return out
}

const parseRef = (ref: string): string => {
  const match = ref.trim().match(/^\$?([A-Za-z]{1,3})\$?(\d+)$/)
  if (!match) return ''
  const col = toNumber(match[1])
  return `${match[1].toUpperCase()}${match[2]} → 第 ${col} 列，第 ${match[2]} 行；R${match[2]}C${col}`
}

export default function ExcelColumnTool() {
  const [letters, setLetters] = useState('AB')
  const [numbers, setNumbers] = useState('1, 26, 27, 256, 702, 16384')
  const [ref, setRef] = useState('$AB$12')
  const toast = useToast()

  const list = useMemo(() => {
    return numbers
      .split(/[\s,，]+/)
      .map((item) => item.trim())
      .filter(Boolean)
      .slice(0, 60)
      .map((item) => {
        const value = Number(item)
        const valid = Number.isFinite(value) && value > 0 && value <= 16384
        return { input: item, valid, letters: valid ? toLetters(value) : '—' }
      })
  }, [numbers])

  const letterValue = useMemo(() => {
    const value = toNumber(letters)
    return value > 0 && value <= 16384 ? value : 0
  }, [letters])

  const refInfo = useMemo(() => parseRef(ref), [ref])

  return (
    <ToolLayout title="Excel 列号互转" description="写脚本生成报表时老要把第 28 列写成 AB，这里两个方向都能算，还支持 A1 引用解析">
      <Panel title="字母 → 列号">
        <div className="row" style={{ gap: 12, alignItems: 'flex-end', flexWrap: 'wrap' }}>
          <Field label="列字母" inline hint="A、Z、AA、XFD">
            <Input value={letters} onChange={setLetters} ariaLabel="列字母" />
          </Field>
          <div className="mono" style={{ padding: '10px 14px', borderRadius: 'var(--radius-sm)', background: 'var(--surface-2)', fontSize: 15, fontWeight: 600 }}>
            {letterValue ? `第 ${letterValue.toLocaleString('en-US')} 列` : '超出 A–XFD 范围'}
          </div>
          <Button variant="ghost" onClick={() => setLetters('XFD')}>最后一行 XFD</Button>
        </div>
      </Panel>

      <Panel title="列号 → 字母（批量）">
        <Field label="列号，逗号或空格分隔" hint="最大 16384（XFD）">
          <Input value={numbers} onChange={setNumbers} ariaLabel="列号列表" />
        </Field>
        <table className="data-table" style={{ marginTop: 12 }}>
          <thead>
            <tr>
              <th style={{ width: 140 }}>列号</th>
              <th style={{ width: 120 }}>列字母</th>
              <th>说明</th>
            </tr>
          </thead>
          <tbody>
            {list.map((item) => (
              <tr key={item.input}>
                <td className="mono">{item.input}</td>
                <td className="mono" style={{ fontWeight: 600, color: item.valid ? 'var(--accent)' : 'var(--danger)' }}>{item.letters}</td>
                <td style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                  {item.valid ? (item.input === '16384' ? 'XFD，Excel 最大列' : '有效') : '无效（应为 1–16384）'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      <Panel
        title="单元格引用解析"
        action={
          <Button variant="ghost" disabled={!refInfo} onClick={() => copyText(refInfo).then((ok) => toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error'))}>
            复制
          </Button>
        }
      >
        <Field label="A1 写法" hint="支持 $AB$12 这类绝对引用">
          <Input value={ref} onChange={setRef} ariaLabel="单元格引用" />
        </Field>
        <div className="stack" style={{ gap: 8, marginTop: 12 }}>
          <div className="mono" style={{ fontSize: 13.5 }}>{refInfo || '格式如 B7、$AA$100'}</div>
          <div className="mono faint" style={{ fontSize: 12.5 }}>
            R1C1 写法：{refInfo ? `R${ref.replace(/\$/g, '').match(/\d+/)?.[0]}C${toNumber(ref.replace(/[\d$]/g, ''))}` : '—'}
          </div>
        </div>
        <ResultBox
          rows={3}
          value={`首列 A = 1，之后每 26 进一位：Z = 26、AA = 27、AZ = 52、BA = 53、ZZ = 702、AAA = 703。
Excel 最大 16384 列（XFD）× 1048576 行。
CSV / 表格库（如 PhpSpreadsheet）常用 0 基索引，写代码时记得 +1 才是这里的结果。`}
        />
      </Panel>
    </ToolLayout>
  )
}
