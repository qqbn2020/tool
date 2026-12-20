import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Input, Segmented } from '../../shared/components/Controls'

const CONTROL: Record<number, string> = {
  0: 'NUL 空字符',
  1: 'SOH 标题开始',
  2: 'STX 正文开始',
  3: 'ETX 正文结束',
  4: 'EOT 传输结束',
  5: 'ENQ 询问',
  6: 'ACK 确认',
  7: 'BEL 响铃',
  8: 'BS 退格',
  9: 'HT 水平制表',
  10: 'LF 换行',
  11: 'VT 垂直制表',
  12: 'FF 换页',
  13: 'CR 回车',
  14: 'SO 移位输出',
  15: 'SI 移位输入',
  16: 'DLE 数据链路转义',
  17: 'DC1 设备控制 1',
  18: 'DC2 设备控制 2',
  19: 'DC3 设备控制 3',
  20: 'DC4 设备控制 4',
  21: 'NAK 否定应答',
  22: 'SYN 同步空闲',
  23: 'ETB 块传输结束',
  24: 'CAN 取消',
  25: 'EM 介质结束',
  26: 'SUB 替换',
  27: 'ESC 转义',
  28: 'FS 文件分隔符',
  29: 'GS 组分隔符',
  30: 'RS 记录分隔符',
  31: 'US 单元分隔符',
  32: 'SP 空格',
  127: 'DEL 删除',
}

const NAMED: Record<string, string> = {
  ' ': '空格',
  '!': '感叹号',
  '"': '双引号',
  '#': '井号',
  $: '美元符',
  '%': '百分号',
  '&': '与号',
  "'": '单引号',
  '(': '左圆括号',
  ')': '右圆括号',
  '*': '星号',
  '+': '加号',
  ',': '逗号',
  '-': '连字符',
  '.': '句点',
  '/': '斜杠',
  ':': '冒号',
  ';': '分号',
  '<': '小于号',
  '=': '等号',
  '>': '大于号',
  '?': '问号',
  '@': 'at 符',
  '[': '左方括号',
  '\\': '反斜杠',
  ']': '右方括号',
  '^': '脱字符',
  _: '下划线',
  '`': '反引号',
  '{': '左花括号',
  '|': '竖线',
  '}': '右花括号',
  '~': '波浪号',
}

interface Row {
  code: number
  char: string
  name: string
  kind: string
}

const buildRows = (extended: boolean): Row[] => {
  const rows: Row[] = []
  for (let code = 0; code <= 127; code++) {
    const char = code < 32 ? String.fromCharCode(0x2400 + code) : code === 127 ? '␡' : String.fromCharCode(code)
    const kind = code < 32 || code === 127 ? '控制符' : code === 32 ? '空白' : /[0-9]/.test(char) ? '数字' : /[a-zA-Z]/.test(char) ? '字母' : '符号'
    rows.push({ code, char, name: CONTROL[code] ?? NAMED[char] ?? char, kind })
  }
  if (extended) {
    for (let code = 160; code <= 255; code++) {
      const char = String.fromCharCode(code)
      rows.push({ code, char, name: `Latin-1 扩展 ${char}`, kind: '扩展' })
    }
  }
  return rows
}

export default function AsciiTableTool() {
  const [query, setQuery] = useState('')
  const [scope, setScope] = useState<'basic' | 'all'>('basic')

  const rows = useMemo(() => {
    const all = buildRows(scope === 'all')
    const keyword = query.trim().toLowerCase()
    if (!keyword) return all
    return all.filter(
      (row) =>
        String(row.code) === keyword ||
        row.char.toLowerCase() === keyword ||
        row.name.toLowerCase().includes(keyword) ||
        row.code.toString(16) === keyword,
    )
  }, [query, scope])

  return (
    <ToolLayout title="ASCII 码表" description="0–127 全量对照，可搜索十进制、十六进制、字符或含义">
      <Panel
        title="筛选"
        action={
          <Segmented
            value={scope}
            onChange={setScope}
            options={[
              { value: 'basic', label: '0–127' },
              { value: 'all', label: '含 Latin-1 扩展' },
            ]}
          />
        }
      >
        <Input value={query} onChange={setQuery} placeholder="搜索：65、A、41、换行、空格" ariaLabel="搜索" />
        <p className="faint" style={{ marginTop: 10 }}>
          共 {rows.length} 行。十六进制可直接输入，如 41 对应字母 A。
        </p>
      </Panel>

      <Panel title="对照表">
        <div style={{ maxHeight: 620, overflow: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>十进制</th>
                <th>十六进制</th>
                <th>八进制</th>
                <th>二进制</th>
                <th>字符</th>
                <th>类型</th>
                <th>说明</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.code}>
                  <td className="mono">{row.code}</td>
                  <td className="mono">{row.code.toString(16).toUpperCase().padStart(2, '0')}</td>
                  <td className="mono">{row.code.toString(8).padStart(3, '0')}</td>
                  <td className="mono">{row.code.toString(2).padStart(8, '0')}</td>
                  <td className="mono" style={{ fontSize: 15 }}>{row.char}</td>
                  <td className="faint">{row.kind}</td>
                  <td>{row.name}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </ToolLayout>
  )
}
