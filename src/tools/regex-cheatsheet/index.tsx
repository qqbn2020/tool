import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Input, Segmented } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'

interface Item {
  pattern: string
  desc: string
  example: string
}

const GROUPS: { key: string; label: string; items: Item[] }[] = [
  {
    key: 'basic',
    label: '基础语法',
    items: [
      { pattern: '.', desc: '任意字符（不含换行）', example: 'a.c → abc' },
      { pattern: '\\d', desc: '数字 0–9', example: '\\d+ → 2026' },
      { pattern: '\\D', desc: '非数字', example: '\\D+ → abc' },
      { pattern: '\\w', desc: '字母数字下划线', example: '\\w+ → user_1' },
      { pattern: '\\W', desc: '非单词字符', example: '\\W → -' },
      { pattern: '\\s', desc: '空白（空格、制表、换行）', example: 'a\\sb → a b' },
      { pattern: '\\S', desc: '非空白', example: '\\S+ → word' },
      { pattern: '[abc]', desc: '括号内任一字符', example: '[aeiou] 元音' },
      { pattern: '[^abc]', desc: '不在括号内的字符', example: '[^0-9] 非数字' },
      { pattern: '[a-z0-9]', desc: '字符范围', example: '[A-Za-z] 字母' },
      { pattern: '^', desc: '行首（多行模式每行）', example: '^#' },
      { pattern: '$', desc: '行尾', example: ';$' },
      { pattern: '\\b', desc: '单词边界', example: '\\bcat\\b' },
      { pattern: 'x|y', desc: '或', example: 'cat|dog' },
      { pattern: '(?:...)' , desc: '非捕获分组', example: '(?:ab)+' },
      { pattern: '(?<name>...)', desc: '命名捕获分组', example: '(?<year>\\d{4})' },
    ],
  },
  {
    key: 'quant',
    label: '量词',
    items: [
      { pattern: '*', desc: '0 次或多次', example: 'ab* → a, ab, abb' },
      { pattern: '+', desc: '1 次或多次', example: 'ab+ → ab' },
      { pattern: '?', desc: '0 次或 1 次', example: 'colou?r' },
      { pattern: '{n}', desc: '恰好 n 次', example: '\\d{6} 邮编' },
      { pattern: '{n,}', desc: '至少 n 次', example: '\\d{6,}' },
      { pattern: '{n,m}', desc: 'n 到 m 次', example: '\\d{3,4}' },
      { pattern: '*?', desc: '惰性匹配（尽量少）', example: '<.*?>' },
      { pattern: 'a+?', desc: '惰性一次', example: 'a+?' },
    ],
  },
  {
    key: 'look',
    label: '断言与进阶',
    items: [
      { pattern: '(?=...)', desc: '正向先行断言', example: '\\d+(?=元)' },
      { pattern: '(?!...)', desc: '负向先行断言', example: '\\d+(?!元)' },
      { pattern: '(?<=...)', desc: '正向后行断言', example: '(?<=￥)\\d+' },
      { pattern: '(?<!...)', desc: '负向后行断言', example: '(?<!￥)\\d+' },
      { pattern: '(?i)', desc: '内联忽略大小写（部分引擎）', example: '(?i)abc' },
      { pattern: '\\1', desc: '反向引用第一个分组', example: '(\\w)\\1 叠字' },
    ],
  },
  {
    key: 'real',
    label: '实战模式',
    items: [
      { pattern: '^[\\w.-]+@[\\w-]+(\\.[\\w-]+)+$', desc: '邮箱（宽松）', example: 'a.b@mail.com' },
      { pattern: '^1[3-9]\\d{9}$', desc: '中国大陆手机号', example: '13800138000' },
      { pattern: '^https?:\\/\\/[^\\s/$.?#].[^\\s]*$', desc: 'HTTP(S) 网址', example: 'https://a.cn/x' },
      { pattern: '^\\d{6}$', desc: '6 位邮编', example: '430000' },
      { pattern: '^\\d{17}[\\dXx]$', desc: '18 位身份证', example: '110101199003074512' },
      { pattern: '^\\d{4}-\\d{2}-\\d{2}$', desc: '日期 YYYY-MM-DD', example: '2026-12-20' },
      { pattern: '^([01]\\d|2[0-3]):[0-5]\\d$', desc: '24 小时时间', example: '23:59' },
      { pattern: '^\\d+(\\.\\d{1,2})?$', desc: '金额（最多两位小数）', example: '19.90' },
      { pattern: '^[a-zA-Z_][\\w-]{5,31}$', desc: '用户名 6–32 位', example: 'user_2026' },
      { pattern: '^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d).{8,}$', desc: '密码含大小写与数字', example: 'Abcd1234' },
      { pattern: '^(#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}))$', desc: '十六进制颜色', example: '#4f46e5' },
      { pattern: '^([0-9]{1,3}\\.){3}[0-9]{1,3}$', desc: 'IPv4（宽松）', example: '192.168.1.1' },
      { pattern: '<([a-z][\\w-]*)(?:\\s[^>]*)?>(.*?)<\\/\\1>', desc: '匹配成对标签', example: '<b>x</b>' },
      { pattern: '\\s+', desc: '连续空白（做压缩用）', example: 'a   b' },
      { pattern: '^\\s*$', desc: '空行', example: '（空行）' },
    ],
  },
]

export default function RegexCheatsheetTool() {
  const [group, setGroup] = useState('basic')
  const [query, setQuery] = useState('')
  const toast = useToast()

  const items = useMemo(() => {
    const source = group === 'all' ? GROUPS.flatMap((item) => item.items) : (GROUPS.find((item) => item.key === group)?.items ?? [])
    const keyword = query.trim().toLowerCase()
    if (!keyword) return source
    return source.filter((item) => item.pattern.toLowerCase().includes(keyword) || item.desc.includes(query.trim()) || item.example.toLowerCase().includes(keyword))
  }, [group, query])

  return (
    <ToolLayout title="正则速查表" description="按语法、量词、断言、实战模式分组，点行复制表达式">
      <Panel
        title="筛选"
        action={
          <Segmented
            value={group}
            onChange={setGroup}
            options={[{ value: 'all', label: '全部' }, ...GROUPS.map((item) => ({ value: item.key, label: item.label }))]}
          />
        }
      >
        <Input value={query} onChange={setQuery} placeholder="搜索：邮箱、\\d、分组" ariaLabel="搜索" />
      </Panel>

      <Panel title={`共 ${items.length} 条`}>
        <table className="data-table">
          <thead>
            <tr>
              <th style={{ width: 240 }}>表达式</th>
              <th>说明</th>
              <th style={{ width: 200 }}>示例</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr
                key={`${item.pattern}-${item.desc}`}
                onClick={async () => {
                  if (await copyText(item.pattern)) toast('已复制表达式', 'success')
                }}
                style={{ cursor: 'pointer' }}
              >
                <td className="mono">{item.pattern}</td>
                <td>{item.desc}</td>
                <td className="faint mono">{item.example}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="faint" style={{ marginTop: 10 }}>
          JS 用法：<span className="mono">new RegExp(pattern, 'g')</span> 或字面量 <span className="mono">/pattern/g</span>；需要校验整串时加 <span className="mono">^ $</span>。
        </p>
      </Panel>
    </ToolLayout>
  )
}
