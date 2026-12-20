import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

interface Rule {
  key: string
  name: string
  pattern: string
  note: string
  sample: string
}

const RULES: Rule[] = [
  {
    key: 'email',
    name: '邮箱地址',
    pattern: '^[\\w.!#$%&\'*+/=?^`{|}~-]+@[A-Za-z0-9-]+(?:\\.[A-Za-z0-9-]+)+$',
    note: '不要求 RFC 5322 全量支持，覆盖常见地址并排除连续点',
    sample: 'dev@example.com',
  },
  {
    key: 'cn-mobile',
    name: '中国大陆手机号',
    pattern: '^1[3-9]\\d{9}$',
    note: '11 位、1 开头、第二位 3–9',
    sample: '13812345678',
  },
  {
    key: 'url',
    name: 'HTTP(S) 网址',
    pattern: '^https?:\\/\\/[^\\s/$.?#].[^\\s]*$',
    note: '要求带协议，允许端口与查询串',
    sample: 'https://example.com/path?a=1',
  },
  {
    key: 'ipv4',
    name: 'IPv4 地址',
    pattern: '^(?:(?:25[0-5]|2[0-4]\\d|1\\d{2}|[1-9]?\\d)\\.){3}(?:25[0-5]|2[0-4]\\d|1\\d{2}|[1-9]?\\d)$',
    note: '每段 0–255，不允许前导零',
    sample: '192.168.1.10',
  },
  {
    key: 'ipv6',
    name: 'IPv6 地址',
    pattern: '^(?:[\\da-fA-F]{1,4}:){7}[\\da-fA-F]{1,4}$',
    note: '仅匹配完整的 8 段写法，不含 :: 缩写',
    sample: '2001:0db8:0000:0000:0000:0000:0000:0001',
  },
  {
    key: 'idcard',
    name: '中国大陆身份证号',
    pattern: '^\\d{17}[\\dXx]$',
    note: '只校验格式，校验位需用身份证校验工具',
    sample: '11010519491231002X',
  },
  {
    key: 'password',
    name: '强密码（8–32 位含大小写数字）',
    pattern: '^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)[A-Za-z\\d!@#$%^&*()_+\\-]{8,32}$',
    note: '四条断言分别保证出现小写、大写与数字',
    sample: 'Abcd1234!',
  },
  {
    key: 'date',
    name: '日期 YYYY-MM-DD',
    pattern: '^\\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\\d|3[01])$',
    note: '只校验格式，不判断 2 月 30 日这类非法日期',
    sample: '2026-12-20',
  },
  {
    key: 'time',
    name: '时间 HH:mm(:ss)',
    pattern: '^([01]\\d|2[0-3]):[0-5]\\d(?::[0-5]\\d)?$',
    note: '24 小时制，可选秒',
    sample: '23:59:59',
  },
  {
    key: 'hex-color',
    name: '十六进制颜色',
    pattern: '^#(?:[\\da-fA-F]{3}|[\\da-fA-F]{6}|[\\da-fA-F]{8})$',
    note: '支持 3 / 6 / 8 位（8 位含 alpha）',
    sample: '#6366f1cc',
  },
  {
    key: 'slug',
    name: 'URL 短别名（slug）',
    pattern: '^[a-z0-9]+(?:-[a-z0-9]+)*$',
    note: '小写字母数字，用连字符分隔，不留首尾连字符',
    sample: 'my-first-post',
  },
  {
    key: 'semver',
    name: '语义化版本',
    pattern: '^(0|[1-9]\\d*)\\.(0|[1-9]\\d*)\\.(0|[1-9]\\d*)(?:-[\\da-zA-Z-.]+)?(?:\\+[\\da-zA-Z-.]+)?$',
    note: '主次修订号加可选的预发布与构建标识',
    sample: '1.2.3-beta.1+build.5',
  },
  {
    key: 'chinese',
    name: '纯中文（含标点）',
    pattern: '^[\\u4e00-\\u9fa5\\u3000-\\u303f\\uff00-\\uffef]+$',
    note: 'CJK 统一表意区 + 中文标点与全角符号',
    sample: '这是一段中文。',
  },
  {
    key: 'phone-cn',
    name: '座机（区号-号码）',
    pattern: '^0\\d{2,3}-?\\d{7,8}(?:-\\d{1,6})?$',
    note: '区号 0 开头，支持分机号',
    sample: '027-88886666',
  },
]

export default function RegexGeneratorTool() {
  const [key, setKey] = useState('email')
  const [sample, setSample] = useState('dev@example.com')
  const toast = useToast()

  const rule = RULES.find(item => item.key === key) ?? RULES[0]

  const test = useMemo(() => {
    try {
      const regex = new RegExp(rule.pattern)
      const ok = regex.test(sample)
      const global = new RegExp(rule.pattern, 'g')
      const matches = sample.match(global) ?? []
      return { ok, matches, error: '' }
    } catch (error) {
      return { ok: false, matches: [], error: error instanceof Error ? error.message : '正则语法错误' }
    }
  }, [rule, sample])

  const code = useMemo(() => {
    const js = `const re = /${rule.pattern}/\nre.test(value)`
    const py = `import re\npattern = re.compile(r'''${rule.pattern}''')\npattern.match(value)`
    return `// ${rule.name}\n// ${rule.note}\n\n// JavaScript\n${js}\n\n# Python\n${py}`
  }, [rule])

  return (
    <ToolLayout title="常用正则生成器" description="常见校验场景的现成正则，可直接复制到 JS 或 Python；右侧可粘贴内容实时测试。">
      <Panel title="场景">
        <Segmented value={key} onChange={value => {
          const next = RULES.find(item => item.key === value) ?? RULES[0]
          setKey(value)
          setSample(next.sample)
        }} options={RULES.map(item => ({ value: item.key, label: item.name }))} />
      </Panel>

      <Panel title="正则">
        <ResultBox value={rule.pattern} rows={3} />
        <div className="faint" style={{ marginTop: 8 }}>{rule.note}</div>
      </Panel>

      <Panel title="测试">
        <Field label="待测文本">
          <Input value={sample} onChange={setSample} placeholder={rule.sample} />
        </Field>
        <div className="row" style={{ gap: 12, marginTop: 12, alignItems: 'center' }}>
          <span className={test.ok ? 'chip chip-ok' : 'chip'}>{test.ok ? '匹配通过' : '不匹配'}</span>
          <span className="faint">
            {test.error ? test.error : `全局匹配 ${test.matches.length} 处`}
          </span>
        </div>
      </Panel>

      <Panel
        title="代码片段"
        action={
          <Button
            onClick={() => {
              void copyText(rule.pattern)
              toast('已复制正则', 'success')
            }}
          >
            复制正则
          </Button>
        }
      >
        <ResultBox value={code} rows={12} />
      </Panel>
    </ToolLayout>
  )
}
