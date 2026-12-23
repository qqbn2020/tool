import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import FilePicker from '../../shared/components/FilePicker'
import { Button, Field, ResultBox, Select, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { formatFileSize } from '../../shared/lib/file-size'
import { copyText } from '../../shared/lib/clipboard'
import { downloadBlob } from '../../shared/lib/file-crypto'
import { buildNested, parseCsv } from './nested'

const SAMPLE = `id,user.name,user.email,user.tags[0],user.tags[1],items[0].sku,items[0].qty,items[1].sku,items[1].qty
1,张三,zhangsan@example.com,vip,beta,A-100,2,B-200,1
2,李四,lisi@example.com,beta,,C-300,5,,`

export default function CsvToNestedTool() {
  const [input, setInput] = useState(SAMPLE)
  const [delimiter, setDelimiter] = useState('auto')
  const [mode, setMode] = useState('paths')
  const [groupColumn, setGroupColumn] = useState('')
  const [keyColumn, setKeyColumn] = useState('')
  const [coerce, setCoerce] = useState('on')
  const [indent, setIndent] = useState('2')
  const [output, setOutput] = useState('')
  const [stats, setStats] = useState('')
  const [warnings, setWarnings] = useState<string[]>([])
  const [error, setError] = useState('')
  const toast = useToast()

  const headers = useMemo(() => {
    try {
      return parseCsv(input, delimiter).headers
    } catch {
      return []
    }
  }, [input, delimiter])

  const convert = () => {
    setError('')
    try {
      const table = parseCsv(input, delimiter)
      const result = buildNested(table, {
        coerce: coerce === 'on',
        mode: mode as 'paths' | 'group',
        groupColumn,
        keyColumn,
      })
      setOutput(JSON.stringify(result.value, null, Number(indent)))
      setWarnings(result.warnings)
      setStats(
        `${result.stats.rows} 行 · ${result.stats.columns} 列 · 嵌套深度 ${result.stats.depth}${
          result.stats.conflicts ? ` · 结构冲突 ${result.stats.conflicts} 处（已有值被合并为数组）` : ''
        }`,
      )
    } catch (err) {
      setOutput('')
      setStats('')
      setWarnings([])
      setError(err instanceof Error ? err.message : '转换失败')
    }
  }

  const load = async (files: File[]) => {
    const picked = files[0]
    if (!picked) return
    try {
      const text = await picked.text()
      setInput(text)
      setOutput('')
      setError('')
      setWarnings([])
      setStats(`已读取 ${picked.name}（${formatFileSize(picked.size)}）`)
    } catch {
      setError('文件读取失败')
    }
  }

  const copy = async () => {
    if (!output) return
    const ok = await copyText(output)
    toast(ok ? '已复制 JSON' : '复制失败，请手动选择', ok ? 'success' : 'error')
  }

  return (
    <ToolLayout title="CSV 转多维结构" description="用路径式表头把扁平 CSV 展开成嵌套 JSON，或按某列分组、以某列作键">
      <Panel title="CSV 内容">
        <TextBox value={input} onChange={setInput} rows={10} placeholder="粘贴 CSV，或用下面的导入按钮选择文件" />
        <div style={{ marginTop: 12 }}>
          <FilePicker
            accept=".csv,text/csv,text/plain"
            iconName="table"
            label="导入 CSV 文件"
            hint="UTF-8 编码，支持逗号 / 制表符 / 分号 / 竖线分隔"
            compact
            onFiles={(files) => void load(files)}
          />
        </div>
      </Panel>

      <Panel title="转换设置">
        <div className="grid2">
          <Field label="分隔符">
            <Select
              value={delimiter}
              onChange={setDelimiter}
              options={[
                { value: 'auto', label: '自动识别' },
                { value: ',', label: '逗号 ,' },
                { value: '\t', label: '制表符 Tab' },
                { value: ';', label: '分号 ;' },
                { value: '|', label: '竖线 |' },
              ]}
            />
          </Field>
          <Field label="输出方式">
            <Select
              value={mode}
              onChange={setMode}
              options={[
                { value: 'paths', label: '表头路径 → 嵌套数组' },
                { value: 'group', label: '按列分组' },
              ]}
            />
          </Field>
          <Field label="值类型识别">
            <Select
              value={coerce}
              onChange={setCoerce}
              options={[
                { value: 'on', label: '自动转数字/布尔/null' },
                { value: 'off', label: '全部保留为字符串' },
              ]}
            />
          </Field>
          <Field label="JSON 缩进">
            <Select
              value={indent}
              onChange={setIndent}
              options={[
                { value: '2', label: '2 空格' },
                { value: '4', label: '4 空格' },
                { value: '0', label: '压缩' },
              ]}
            />
          </Field>
          {mode === 'group' && (
            <>
              <Field label="分组列" hint="同值的行合并成一个数组">
                <Select
                  value={groupColumn}
                  onChange={setGroupColumn}
                  options={[{ value: '', label: '请选择列' }, ...headers.map((header) => ({ value: header, label: header }))]}
                />
              </Field>
              <Field label="作为键的列（可选）" hint="填了就输出「键 → 行对象」的字典">
                <Select
                  value={keyColumn}
                  onChange={setKeyColumn}
                  options={[{ value: '', label: '不指定（输出数组）' }, ...headers.map((header) => ({ value: header, label: header }))]}
                />
              </Field>
            </>
          )}
        </div>

        <div className="row" style={{ marginTop: 12, flexWrap: 'wrap' }}>
          <Button onClick={convert}>开始转换</Button>
          <Button variant="ghost" onClick={() => { setInput(SAMPLE); setMode('paths'); setOutput(''); setError(''); setWarnings([]); setStats('') }}>
            填入示例
          </Button>
          <Button variant="ghost" onClick={() => void copy()} disabled={!output}>复制 JSON</Button>
          <Button
            variant="ghost"
            onClick={() => {
              if (!output) return
              downloadBlob(new Blob([output], { type: 'application/json;charset=utf-8' }), 'nested.json')
              toast('已导出 nested.json', 'success')
            }}
            disabled={!output}
          >
            下载 JSON
          </Button>
        </div>
        {error && <div style={{ marginTop: 10, fontSize: 12, color: 'var(--danger)' }}>{error}</div>}
        {stats && <div className="faint" style={{ marginTop: 10, fontSize: 12 }}>{stats}</div>}
        {warnings.length > 0 && (
          <ul className="faint" style={{ marginTop: 8, paddingLeft: 18, fontSize: 12, lineHeight: 1.8 }}>
            {warnings.slice(0, 10).map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel title="结果">
        <ResultBox value={output} rows={16} placeholder="转换后的嵌套 JSON 会显示在这里" />
      </Panel>

      <Panel title="表头写法与边界">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>点号表示层级：<span className="mono">user.name</span> → <span className="mono">{'{"user":{"name":...}}'}</span>；方括号数字表示数组下标：<span className="mono">items[0].sku</span>。</li>
          <li>方括号里写非数字会当成对象键：<span className="mono">price[usd]</span> → <span className="mono">{'{"price":{"usd":...}}'}</span>。</li>
          <li>同一路径既有单值又有子属性时，前一个值会被合并进数组并计入「结构冲突」，不会静默丢失。</li>
          <li>数组下标可以不连续（如只填 [0] 和 [1]），没出现的下标会是 null，方便对齐展开。</li>
          <li>只做结构转换，不做类型校验；数值识别基于文本形态，像「007」「+86」这类会保持字符串。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
