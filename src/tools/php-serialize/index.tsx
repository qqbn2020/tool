import { useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, ResultBox, Select, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import { downloadBlob } from '../../shared/lib/file-crypto'
import { phpSerialize, phpUnserialize, summarizePhpValue } from './php'

const SAMPLE_PHP = 'a:3:{s:2:"id";i:1024;s:4:"name";s:9:"豆包工作台";s:4:"tags";a:2:{i:0;s:3:"php";i:1;s:3:"工具";}}'
const SAMPLE_JSON = '{"id":1024,"name":"豆包工作台","tags":["php","工具"],"active":true,"score":9.5,"extra":null}'

export default function PhpSerializeTool() {
  const [input, setInput] = useState(SAMPLE_PHP)
  const [output, setOutput] = useState('')
  const [indent, setIndent] = useState('2')
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const toast = useToast()

  const toJson = () => {
    setError('')
    setInfo('')
    try {
      const raw = input.trim()
      if (!raw) throw new Error('请先粘贴 PHP serialize 字符串')
      const value = phpUnserialize(raw)
      const summary = summarizePhpValue(value)
      setOutput(JSON.stringify(value, null, Number(indent)))
      setInfo(`解析成功：根类型 ${summary.type}，共 ${summary.itemCount} 个元素`)
    } catch (err) {
      setOutput('')
      setError(err instanceof Error ? err.message : '解析失败')
    }
  }

  const toPhp = () => {
    setError('')
    setInfo('')
    try {
      const raw = input.trim()
      if (!raw) throw new Error('请先粘贴 JSON')
      let value: unknown
      try {
        value = JSON.parse(raw)
      } catch (err) {
        throw new Error(`JSON 语法错误：${err instanceof Error ? err.message : '无法解析'}`)
      }
      const php = phpSerialize(value)
      setOutput(php)
      const summary = summarizePhpValue(value)
      setInfo(`已生成 PHP serialize：根类型 ${summary.type}，共 ${summary.itemCount} 个元素，长度 ${new TextEncoder().encode(php).length} 字节`)
    } catch (err) {
      setOutput('')
      setError(err instanceof Error ? err.message : '生成失败')
    }
  }

  const copy = async () => {
    if (!output) return
    const ok = await copyText(output)
    toast(ok ? '已复制结果' : '复制失败，请手动选择', ok ? 'success' : 'error')
  }

  const download = () => {
    if (!output) return
    downloadBlob(new Blob([output], { type: 'text/plain;charset=utf-8' }), output.startsWith('a:') || output.startsWith('s:') || output.startsWith('O:') ? 'serialized.txt' : 'data.json')
    toast('已导出文件', 'success')
  }

  return (
    <ToolLayout title="PHP serialize 互转" description="PHP serialize 字符串与 JSON 双向转换，字符串长度按 UTF-8 字节计算，和 PHP 原生行为一致">
      <Panel title="输入">
        <TextBox value={input} onChange={setInput} rows={8} placeholder='粘贴 PHP serialize（a:1:{...}）或 JSON（{"a":1}）' />
        <div className="row" style={{ marginTop: 10, flexWrap: 'wrap' }}>
          <Button onClick={toJson}>PHP serialize → JSON</Button>
          <Button variant="ghost" onClick={toPhp}>JSON → PHP serialize</Button>
          <Button variant="ghost" onClick={() => { setInput(SAMPLE_PHP); setOutput(''); setError(''); setInfo('') }}>填入 PHP 示例</Button>
          <Button variant="ghost" onClick={() => { setInput(SAMPLE_JSON); setOutput(''); setError(''); setInfo('') }}>填入 JSON 示例</Button>
        </div>
        {error && <div style={{ marginTop: 10, fontSize: 12, color: 'var(--danger)' }}>{error}</div>}
        {info && <div style={{ marginTop: 10, fontSize: 12, color: 'var(--success, #15803d)' }}>{info}</div>}
      </Panel>

      <Panel
        title="结果"
        action={
          <div className="row">
            <Button variant="ghost" onClick={() => void copy()} disabled={!output}>复制</Button>
            <Button variant="ghost" onClick={download} disabled={!output}>下载</Button>
          </div>
        }
      >
        <ResultBox value={output} rows={10} placeholder="转换结果会显示在这里" />
        <div className="grid2" style={{ marginTop: 12 }}>
          <Field label="JSON 缩进">
            <Select
              value={indent}
              onChange={setIndent}
              options={[
                { value: '2', label: '2 空格' },
                { value: '4', label: '4 空格' },
                { value: '0', label: '压缩成一行' },
              ]}
            />
          </Field>
          <Field label="说明" hint="对象里的 __class 来自 PHP 的 O: 序列化">
            <div className="faint" style={{ fontSize: 13 }}>对象会保留类名为 __class 字段，转回 PHP 时按普通数组处理</div>
          </Field>
        </div>
      </Panel>

      <Panel title="支持范围与边界">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>支持 N; b:; i:; d:; s:; a:; O:; E:；字符串长度严格按 UTF-8 字节数处理，中文不会错位。</li>
          <li>不支持 R/r 引用和 C: 自定义序列化（如实现了 Serializable 的类），遇到会直接报错，不会给出错误的值。</li>
          <li>PHP 关联数组和 JSON 对象是一一对应的；整数键从 0 连续排列时会还原成 JSON 数组，否则还原成对象。</li>
          <li>JSON 里的整数写成 i:（64 位范围内按原值精确输出），带小数的写成 d:，浮点格式与 PHP 原生 serialize 一致（例如 1e21 → d:1.0E+21;）；超出 64 位范围的超大整数降级为字符串保存。</li>
          <li>已用 PHP 8.5 CLI 逐字节对比过中文、emoji、浮点、大整数和嵌套结构的输出，与原生 serialize 完全一致。</li>
          <li>循环引用无法用 PHP serialize 表达，会提示错误。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
