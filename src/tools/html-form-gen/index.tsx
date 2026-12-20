import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented, Select, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

type FieldType = 'text' | 'email' | 'password' | 'number' | 'tel' | 'url' | 'date' | 'textarea' | 'select' | 'checkbox' | 'radio'

const TYPES: Array<{ value: FieldType; label: string }> = [
  { value: 'text', label: '单行文本' },
  { value: 'email', label: '邮箱' },
  { value: 'password', label: '密码' },
  { value: 'number', label: '数字' },
  { value: 'tel', label: '电话' },
  { value: 'url', label: '网址' },
  { value: 'date', label: '日期' },
  { value: 'textarea', label: '多行文本' },
  { value: 'select', label: '下拉选择' },
  { value: 'checkbox', label: '复选' },
  { value: 'radio', label: '单选' },
]

interface Row {
  id: number
  label: string
  name: string
  type: FieldType
  required: boolean
  placeholder: string
}

const SAMPLE = `姓名|name|text|true|请输入姓名
邮箱|email|email|true|you@example.com
意见反馈|remark|textarea|false|随便写点什么
城市|city|select|false|北京,上海,广州`

const parseRows = (text: string): Row[] =>
  text
    .split('\n')
    .map(line => line.trim())
    .filter(Boolean)
    .map((line, index) => {
      const [label = '', name = '', type = 'text', required = 'false', placeholder = ''] = line.split('|').map(part => part.trim())
      const valid = TYPES.some(item => item.value === type)
      return {
        id: index + 1,
        label: label || `字段${index + 1}`,
        name: name || `field${index + 1}`,
        type: valid ? (type as FieldType) : 'text',
        required: required.toLowerCase() === 'true' || required === '是',
        placeholder,
      }
    })

const escapeHtml = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

export default function HtmlFormGenTool() {
  const [source, setSource] = useState(SAMPLE)
  const [method, setMethod] = useState<'post' | 'get'>('post')
  const [action, setAction] = useState('/submit')
  const [inline, setInline] = useState<'stack' | 'inline'>('stack')
  const toast = useToast()

  const rows = useMemo(() => parseRows(source), [source])

  const html = useMemo(() => {
    const lines: string[] = []
    lines.push(`<form action="${escapeHtml(action)}" method="${method}">`)
    for (const row of rows) {
      const required = row.required ? ' required' : ''
      const placeholder = row.placeholder ? ` placeholder="${escapeHtml(row.placeholder)}"` : ''
      const block = inline === 'inline' ? ' form-field--inline' : ''
      lines.push(`  <div class="form-field${block}">`)
      if (row.type === 'checkbox' || row.type === 'radio') {
        lines.push(`    <span class="form-label">${escapeHtml(row.label)}</span>`)
        lines.push('    <label class="form-option">')
        lines.push(
          `      <input type="${row.type}" name="${escapeHtml(row.name)}" value="选项1"${required}${row.type === 'radio' ? ' checked' : ''} /> 选项1`,
        )
        lines.push('    </label>')
        lines.push('    <label class="form-option">')
        lines.push(`      <input type="${row.type}" name="${escapeHtml(row.name)}" value="选项2"${required} /> 选项2`)
        lines.push('    </label>')
      } else if (row.type === 'textarea') {
        lines.push(`    <label for="${escapeHtml(row.name)}">${escapeHtml(row.label)}</label>`)
        lines.push(
          `    <textarea id="${escapeHtml(row.name)}" name="${escapeHtml(row.name)}" rows="4"${placeholder}${required}></textarea>`,
        )
      } else if (row.type === 'select') {
        const options = (row.placeholder || '选项1,选项2').split(/,/).map(item => item.trim()).filter(Boolean)
        lines.push(`    <label for="${escapeHtml(row.name)}">${escapeHtml(row.label)}</label>`)
        lines.push(`    <select id="${escapeHtml(row.name)}" name="${escapeHtml(row.name)}"${required}>`)
        lines.push('      <option value="">请选择</option>')
        for (const option of options) lines.push(`      <option value="${escapeHtml(option)}">${escapeHtml(option)}</option>`)
        lines.push('    </select>')
      } else {
        const extra = row.type === 'email' ? ' autocomplete="email"' : row.type === 'password' ? ' autocomplete="current-password"' : ''
        lines.push(`    <label for="${escapeHtml(row.name)}">${escapeHtml(row.label)}</label>`)
        lines.push(
          `    <input id="${escapeHtml(row.name)}" type="${row.type}" name="${escapeHtml(row.name)}"${placeholder}${required}${extra} />`,
        )
      }
      lines.push('  </div>')
    }
    lines.push('  <button type="submit">提交</button>')
    lines.push('</form>')
    return lines.join('\n')
  }, [rows, method, action, inline])

  return (
    <ToolLayout description="每行写一个字段：标签|name|类型|是否必填|占位提示，类型支持 text / email / password / number / tel / url / date / textarea / select / checkbox / radio。">
      <Panel
        title="字段清单"
        action={<Button variant="ghost" onClick={() => setSource(SAMPLE)}>载入示例</Button>}
      >
        <TextBox value={source} onChange={setSource} rows={8} />
        <div className="faint" style={{ marginTop: 8 }}>已识别 {rows.length} 个字段</div>
      </Panel>

      <Panel title="表单属性">
        <div className="grid2">
          <Field label="提交地址 action">
            <Input value={action} onChange={setAction} placeholder="/submit" />
          </Field>
          <Field label="提交方式">
            <Select
              value={method}
              onChange={value => setMethod(value as 'post' | 'get')}
              options={[
                { value: 'post', label: 'POST' },
                { value: 'get', label: 'GET' },
              ]}
            />
          </Field>
        </div>
        <Field label="布局">
          <Segmented
            value={inline}
            onChange={value => setInline(value as 'stack' | 'inline')}
            options={[
              { value: 'stack', label: '上下排列' },
              { value: 'inline', label: '标签在左' },
            ]}
          />
        </Field>
      </Panel>

      <Panel
        title="生成的 HTML"
        action={
          <Button
            onClick={() => {
              void copyText(html)
              toast('已复制 HTML', 'success')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={html} rows={20} />
      </Panel>
    </ToolLayout>
  )
}
