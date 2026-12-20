import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const escapeRegExp = (text: string): string => text.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')

const escapeHtml = (text: string): string =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')

const SAMPLE = `他说："路径是 C:\\temp\\a'b"`

export default function JsEscapeTool() {
  const [raw, setRaw] = useState(SAMPLE)
  const toast = useToast()

  const rows = useMemo(() => {
    const text = raw
    const jsDouble = `"${text.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n').replace(/\t/g, '\\t')}"`
    const jsTemplate = `\`${text.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${')}\``
    const json = JSON.stringify(text)
    const regex = escapeRegExp(text)
    const html = escapeHtml(text)
    const url = encodeURIComponent(text)
    const sql = `'${text.replace(/'/g, "''")}'`
    const shell = `'${text.replace(/'/g, `'\\''`)}'`
    const csv = /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
    return [
      { name: 'JS 双引号字符串', value: jsDouble, note: '反斜杠与双引号转义，换行转 \\n' },
      { name: 'JS 模板字符串', value: jsTemplate, note: '反引号与 ${ 需要转义' },
      { name: 'JSON 字符串', value: json, note: '标准 JSON 字符串字面量（含首尾引号）' },
      { name: '正则表达式', value: regex, note: '可用于 new RegExp() 或字面量' },
      { name: 'HTML 文本', value: html, note: '五个字符全部实体化，防 XSS' },
      { name: 'URL 组件', value: url, note: 'encodeURIComponent，查询参数值用这个' },
      { name: 'SQL 字符串', value: sql, note: '单引号翻倍；仍建议改用参数化查询' },
      { name: 'Shell 参数', value: shell, note: "单引号包裹，内部单引号写成 '\\''" },
      { name: 'CSV 字段', value: csv, note: '含逗号/引号/换行时才加引号' },
    ]
  }, [raw])

  return (
    <ToolLayout title="转义工具集" description="同一段文本，贴进 JS、SQL、Shell 到底该怎么转？这里一次全给你">
      <Panel title="原始文本">
        <Field label="内容" hint="按字面处理，不做任何预转义">
          <TextBox value={raw} onChange={setRaw} rows={4} placeholder={'他说："a \\b"'} />
        </Field>
      </Panel>

      <Panel title="各场景写法">
        <table className="data-table">
          <thead>
            <tr>
              <th style={{ width: 150 }}>场景</th>
              <th>写法</th>
              <th style={{ width: 80 }} />
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.name}>
                <td>
                  {row.name}
                  <div className="faint" style={{ fontSize: 12 }}>{row.note}</div>
                </td>
                <td className="mono" style={{ wordBreak: 'break-all', fontSize: 12.5 }}>{row.value}</td>
                <td>
                  <Button variant="ghost" onClick={() => copyText(row.value).then((ok) => toast(ok ? `已复制${row.name}` : '复制失败', ok ? 'success' : 'error'))}>
                    复制
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="faint" style={{ marginTop: 10, lineHeight: 1.8 }}>
          SQL 里转义单引号只是应急手段——真正的安全做法是参数化查询（PDO、mysqli 预处理），
          否则宽字节、反斜杠等字符在特定字符集下仍可能绕过。
        </p>
      </Panel>
    </ToolLayout>
  )
}
