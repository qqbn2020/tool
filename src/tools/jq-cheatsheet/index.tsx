import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Input } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const GROUPS: Array<{ group: string; items: Array<[string, string]> }> = [
  {
    group: '基础过滤',
    items: [
      ['.', '原样输出（默认）'],
      ['.foo', '取字段 foo'],
      ['.foo.bar', '取嵌套字段'],
      ['.[0]', '取数组第一个元素'],
      ['.[-1]', '取数组最后一个元素'],
      ['.[]', '展开数组或对象的所有值'],
      ['.[]?', '展开，遇到非数组静默跳过'],
      ['select(.age > 18)', '条件过滤，保留满足条件的元素'],
      ['map(select(.ok))', '对数组逐项筛选'],
      ['del(.password)', '删除字段'],
      ['keys', '取对象键或数组下标'],
      ['values', '取对象的值'],
      ['length', '字符串长度、数组长度或对象字段数'],
      ['type', '返回 null / boolean / number / string / array / object'],
      ['has("foo")', '判断对象是否含该键'],
      ['empty', '不输出任何内容'],
    ],
  },
  {
    group: '取值与转换',
    items: [
      ['.foo // "默认值"', '字段为空或 false 时取默认值'],
      ['tonumber', '转数字'],
      ['tostring', '转字符串'],
      ['ascii_downcase', '转小写'],
      ['ascii_upcase', '转大写'],
      ['@base64', 'Base64 编码字符串'],
      ['@base64d', 'Base64 解码'],
      ['@csv', '数组输出成 CSV 行'],
      ['@tsv', '数组输出成 TSV 行'],
      ['@json', '值序列化成 JSON 字符串'],
      ['@uri', 'URL 编码'],
      ['fromjson', '把 JSON 字符串解析成结构'],
      ['tojson', '把结构序列化成字符串'],
      ['explode', '字符串拆成码点数组'],
      ['implode', '码点数组拼回字符串'],
      ['split(",")', '按分隔符切分字符串'],
      ['join("-")', '数组拼成字符串'],
      ['ltrimstr("http://")', '去掉前缀'],
      ['sub("a"; "b")', '替换第一个匹配'],
      ['gsub("a"; "b")', '替换全部匹配'],
      ['test("^a")', '正则是否匹配，返回布尔'],
      ['capture("(?<n>\\d+)")', '按命名捕获组提取字段'],
    ],
  },
  {
    group: '数组运算',
    items: [
      ['sort', '升序排序'],
      ['sort_by(.age)', '按字段排序'],
      ['unique', '去重（需先排序）'],
      ['group_by(.type)', '按字段分组'],
      ['reverse', '反转顺序'],
      ['add', '数组求和或拼接'],
      ['min / max', '最小 / 最大值'],
      ['flatten', '拍平嵌套数组'],
      ['flatten(1)', '只拍平一层'],
      ['first / last', '首 / 末元素'],
      ['nth(2)', '第 3 个元素'],
      ['limit(5; .[])', '只取前 5 项'],
      ['range(0; 10; 2)', '生成等差数列'],
      ['index("x")', '元素首次出现的下标'],
      ['contains(["a"])', '是否包含给定元素'],
      ['any / all', '任一 / 全部为真'],
      ['reduce .[] as $x (0; . + $x)', '归约求和'],
    ],
  },
  {
    group: '对象构造',
    items: [
      ['{name, age}', '按同名字段构造对象'],
      ['{n: .name}', '字段重命名'],
      ['{a: .x, b: (.y | length)}', '构造时套用表达式'],
      ['with_entries(.key |= ascii_upcase)', '批量改键名'],
      ['to_entries', '对象转 key / value 数组'],
      ['from_entries', 'key / value 数组转对象'],
      ['map_values(. + 1)', '批量改值'],
      ['paths', '列出所有叶子路径'],
      ['getpath(["a","b"])', '按路径数组取值'],
      ['setpath(["a"]; 1)', '按路径数组写值'],
      ['walk(if type == "string" then ascii_downcase else . end)', '递归处理所有节点'],
    ],
  },
  {
    group: '输出与调试',
    items: [
      ['-r', '原始字符串输出，去掉引号'],
      ['-c', '紧凑输出，每个结果一行'],
      ['-S', '对象键按字典序排序'],
      ['-s', '把输入整体读成一个数组'],
      ['-n', '不读输入，直接构造'],
      ['--arg k v', '注入字符串变量 $k'],
      ['--argjson k v', '注入 JSON 变量 $k'],
      ['--slurpfile f a.json', '把文件读成数组变量 $f'],
      ['-e', '按输出是否为空设置退出码'],
      ['--stream', '流式解析超大 JSON'],
      ['-f filter.jq', '从文件读过滤表达式'],
      ['debug', '把当前值打到 stderr'],
    ],
  },
]

export default function JqCheatsheetTool() {
  const [query, setQuery] = useState('')
  const toast = useToast()

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return GROUPS
    return GROUPS.map(g => ({
      group: g.group,
      items: g.items.filter(([cmd, note]) => cmd.toLowerCase().includes(q) || note.toLowerCase().includes(q)),
    })).filter(g => g.items.length > 0)
  }, [query])

  const total = useMemo(() => filtered.reduce((sum, g) => sum + g.items.length, 0), [filtered])

  return (
    <ToolLayout description="jq 常用写法的速查表：过滤、取值、数组、对象构造与命令行参数，输入关键词即可过滤。">
      <Panel title="搜索" action={<Button variant="ghost" onClick={() => setQuery('')}>清空</Button>}>
        <Input value={query} onChange={setQuery} placeholder="如 select、sort_by、@csv" ariaLabel="搜索 jq 写法" />
        <div className="faint" style={{ marginTop: 8 }}>共 {total} 条</div>
      </Panel>

      {filtered.map(section => (
        <Panel key={section.group} title={section.group}>
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: '42%' }}>写法</th>
                <th>说明</th>
                <th style={{ width: 72 }}>复制</th>
              </tr>
            </thead>
            <tbody>
              {section.items.map(([cmd, note]) => (
                <tr key={cmd}>
                  <td className="mono">{cmd}</td>
                  <td>{note}</td>
                  <td>
                    <Button
                      variant="ghost"
                      onClick={() => {
                        void copyText(cmd)
                        toast('已复制', 'success')
                      }}
                    >
                      复制
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      ))}
    </ToolLayout>
  )
}
