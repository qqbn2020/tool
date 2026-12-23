import { useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Select, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import { downloadBlob } from '../../shared/lib/file-crypto'
import { generateZod } from './zod'

const SAMPLE = `[
  {
    "id": 1024,
    "name": "张三",
    "email": "zhangsan@example.com",
    "tags": ["vip", "beta"],
    "profile": { "age": 32, "city": "武汉" },
    "createdAt": "2026-12-23T10:00:00Z",
    "balance": 12.5
  },
  {
    "id": 1025,
    "name": "李四",
    "email": "lisi@example.com",
    "tags": [],
    "profile": { "age": 28, "city": "北京", "company": "ACME" },
    "createdAt": "2026-12-22T08:30:00Z",
    "balance": 0
  }
]`

export default function JsonToZodTool() {
  const [input, setInput] = useState(SAMPLE)
  const [name, setName] = useState('User')
  const [strict, setStrict] = useState('loose')
  const [formats, setFormats] = useState('on')
  const [withTypes, setWithTypes] = useState('on')
  const [code, setCode] = useState('')
  const [warnings, setWarnings] = useState<string[]>([])
  const [stats, setStats] = useState('')
  const [error, setError] = useState('')
  const toast = useToast()

  const generate = () => {
    setError('')
    try {
      const raw = input.trim()
      if (!raw) throw new Error('请先粘贴 JSON 样本')
      let parsed: unknown
      try {
        parsed = JSON.parse(raw)
      } catch (err) {
        throw new Error(`JSON 语法错误：${err instanceof Error ? err.message : '无法解析'}`)
      }
      const result = generateZod(parsed, {
        rootName: name || 'Schema',
        strict: strict === 'on',
        detectFormats: formats === 'on',
        withTypes: withTypes === 'on',
      })
      setCode(result.code)
      setWarnings(result.warnings)
      setStats(`对象 ${result.stats.objects} 个 · 数组 ${result.stats.arrays} 个 · 字段 ${result.stats.fields} 个 · 最深 ${result.stats.depth} 层`)
      toast('已生成 Zod 代码', 'success')
    } catch (err) {
      setCode('')
      setWarnings([])
      setStats('')
      setError(err instanceof Error ? err.message : '生成失败')
    }
  }

  const copy = async () => {
    if (!code) return
    const ok = await copyText(code)
    toast(ok ? '代码已复制' : '复制失败，请手动选择', ok ? 'success' : 'error')
  }

  return (
    <ToolLayout title="JSON 转 Zod Schema" description="把接口返回的 JSON 直接变成可用的 Zod 校验代码，支持多样本合并、格式识别与嵌套命名">
      <Panel title="JSON 样本">
        <TextBox value={input} onChange={setInput} rows={12} placeholder='粘贴 JSON；数组里放多份样本可自动推断可选字段' />
        <div className="grid2" style={{ marginTop: 12 }}>
          <Field label="根变量名">
            <Input value={name} onChange={setName} placeholder="User" />
          </Field>
          <Field label="对象策略">
            <Select
              value={strict}
              onChange={setStrict}
              options={[
                { value: 'loose', label: '默认（多余字段被剥离）' },
                { value: 'on', label: 'strict（多余字段报错）' },
              ]}
            />
          </Field>
          <Field label="格式识别">
            <Select
              value={formats}
              onChange={setFormats}
              options={[
                { value: 'on', label: '识别 email / uuid / 日期' },
                { value: 'off', label: '全部当普通字符串' },
              ]}
            />
          </Field>
          <Field label="类型导出">
            <Select
              value={withTypes}
              onChange={setWithTypes}
              options={[
                { value: 'on', label: '导出 z.infer 类型' },
                { value: 'off', label: '只导出 schema' },
              ]}
            />
          </Field>
        </div>
        <div className="row" style={{ marginTop: 12, flexWrap: 'wrap' }}>
          <Button onClick={generate}>生成 Zod 代码</Button>
          <Button variant="ghost" onClick={() => setInput(SAMPLE)}>填入示例</Button>
        </div>
        {error && <div style={{ marginTop: 10, fontSize: 12, color: 'var(--danger)' }}>{error}</div>}
        {stats && <div className="faint" style={{ marginTop: 10, fontSize: 12 }}>{stats}</div>}
        {warnings.length > 0 && (
          <ul className="faint" style={{ marginTop: 8, paddingLeft: 18, fontSize: 12, lineHeight: 1.8 }}>
            {warnings.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel
        title="生成的代码"
        action={
          <div className="row">
            <Button variant="ghost" onClick={() => void copy()} disabled={!code}>复制</Button>
            <Button
              variant="ghost"
              onClick={() => {
                if (!code) return
                downloadBlob(new Blob([code], { type: 'text/plain;charset=utf-8' }), `${name || 'schema'}.schema.ts`)
                toast('已导出 .ts 文件', 'success')
              }}
              disabled={!code}
            >
              下载 .ts
            </Button>
          </div>
        }
      >
        <ResultBox value={code} rows={18} placeholder="点「生成 Zod 代码」后显示" />
      </Panel>

      <Panel title="说明与边界">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>样本是对象数组时会逐个成员合并：某个键在部分样本里缺失，就标记为 <span className="mono">.optional()</span>；类型冲突会合并成 union。顶层是数组时输出的是「单个元素」的 Schema，需要数组就自己外层包一层 <span className="mono">z.array(...)</span>。</li>
          <li>根 Schema 用 <span className="mono">export const</span> 导出（嵌套对象是普通 const 加 <span className="mono">export type</span>），生成结果已在 zod 4 下跑过编译与校验用例。</li>
          <li>空数组推不出元素类型，会生成 <span className="mono">z.array(z.unknown())</span> 并给提示，建议补一份带数据的样本。</li>
          <li>数字全是整数时用 <span className="mono">z.number().int()</span>；出现小数则退化为 <span className="mono">z.number()</span>。</li>
          <li>格式识别基于字符串形态（email / uuid / datetime / date / url / ipv4 / ipv6），不是语义判断，误判时把开关关掉即可。IP 用内联正则表达，不依赖 zod 的 .ip()（该方法在 zod 4 已移除）。</li>
          <li>生成的代码按 zod v3/v4 通用写法输出，嵌套对象会先生成具名常量再被引用于上层，直接粘进项目即可编译。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
