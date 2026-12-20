import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, ResultBox, Select, TextBox } from '../../shared/components/Controls'

type Bool = 'true' | 'false'
type Trailing = 'all' | 'es5' | 'none'
type Arrow = 'always' | 'avoid'

export default function PrettierConfigTool() {
  const [semi, setSemi] = useState<Bool>('false')
  const [singleQuote, setSingleQuote] = useState<Bool>('true')
  const [printWidth, setPrintWidth] = useState('100')
  const [tabWidth, setTabWidth] = useState('2')
  const [useTabs, setUseTabs] = useState<Bool>('false')
  const [trailingComma, setTrailingComma] = useState<Trailing>('all')
  const [bracketSpacing, setBracketSpacing] = useState<Bool>('true')
  const [arrowParens, setArrowParens] = useState<Arrow>('always')
  const [endOfLine, setEndOfLine] = useState('lf')
  const [jsxSingleQuote, setJsxSingleQuote] = useState<Bool>('false')
  const [ignore, setIgnore] = useState('dist\nnode_modules\ncoverage\n*.min.js\npnpm-lock.yaml')

  const bool = (value: Bool) => value === 'true'

  const config = useMemo(() => {
    const obj = {
      semi: bool(semi),
      singleQuote: bool(singleQuote),
      printWidth: Math.max(40, Math.min(200, Number(printWidth) || 100)),
      tabWidth: Math.max(1, Math.min(8, Number(tabWidth) || 2)),
      useTabs: bool(useTabs),
      trailingComma,
      bracketSpacing: bool(bracketSpacing),
      arrowParens,
      endOfLine,
      jsxSingleQuote: bool(jsxSingleQuote),
    }
    return JSON.stringify(obj, null, 2)
  }, [semi, singleQuote, printWidth, tabWidth, useTabs, trailingComma, bracketSpacing, arrowParens, endOfLine, jsxSingleQuote])

  const commands = `# 安装（选一个）
npm i -D prettier
# pnpm add -D prettier
# yarn add -D prettier

# 格式化全部文件
npx prettier --write .

# 只检查不改动（放在 CI 里）
npx prettier --check .

# 只格式化暂存文件（配合 lint-staged）
npx prettier --write $(git diff --name-only --cached --diff-filter=ACMR)

# 与 ESLint 共存时，把「风格类规则」交给 Prettier
npm i -D eslint-config-prettier`

  const ignoreFile = ignore
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .join('\n')

  return (
    <ToolLayout
      title="Prettier 配置生成"
      description="把「分号、单引号、打印宽度」这些争论变成一份 JSON，输出 .prettierrc 与 .prettierignore"
    >
      <Panel title="风格选项">
        <div className="grid2">
          <Field label="分号" hint="semi">
            <Select
              value={semi}
              onChange={(value) => setSemi(value as Bool)}
              options={[
                { value: 'true', label: '保留分号 (true)' },
                { value: 'false', label: '去掉分号 (false)' },
              ]}
            />
          </Field>
          <Field label="字符串引号" hint="singleQuote">
            <Select
              value={singleQuote}
              onChange={(value) => setSingleQuote(value as Bool)}
              options={[
                { value: 'true', label: '单引号 (true)' },
                { value: 'false', label: '双引号 (false)' },
              ]}
            />
          </Field>
        </div>
        <div className="grid2">
          <Field label="打印宽度" hint="超过就折行，80–120 之间比较常见">
            <Input value={printWidth} onChange={setPrintWidth} type="number" min={40} max={200} />
          </Field>
          <Field label="缩进宽度">
            <Input value={tabWidth} onChange={setTabWidth} type="number" min={1} max={8} />
          </Field>
        </div>
        <div className="grid2">
          <Field label="用 Tab 缩进" hint="useTabs">
            <Select
              value={useTabs}
              onChange={(value) => setUseTabs(value as Bool)}
              options={[
                { value: 'false', label: '空格 (false)' },
                { value: 'true', label: 'Tab (true)' },
              ]}
            />
          </Field>
          <Field label="尾随逗号" hint="trailingComma，ES5 更保守">
            <Select
              value={trailingComma}
              onChange={(value) => setTrailingComma(value as Trailing)}
              options={[
                { value: 'all', label: '全部 (all)' },
                { value: 'es5', label: '仅 ES5 (es5)' },
                { value: 'none', label: '不要 (none)' },
              ]}
            />
          </Field>
        </div>
        <div className="grid2">
          <Field label="对象括号空格" hint='bracketSpacing：{ a: 1 }'>
            <Select
              value={bracketSpacing}
              onChange={(value) => setBracketSpacing(value as Bool)}
              options={[
                { value: 'true', label: '{ a: 1 }' },
                { value: 'false', label: '{a: 1}' },
              ]}
            />
          </Field>
          <Field label="箭头函数参数括号" hint="arrowParens">
            <Select
              value={arrowParens}
              onChange={(value) => setArrowParens(value as Arrow)}
              options={[
                { value: 'always', label: '(x) => x' },
                { value: 'avoid', label: 'x => x' },
              ]}
            />
          </Field>
        </div>
        <div className="grid2">
          <Field label="JSX 属性引号">
            <Select
              value={jsxSingleQuote}
              onChange={(value) => setJsxSingleQuote(value as Bool)}
              options={[
                { value: 'false', label: '双引号 (false)' },
                { value: 'true', label: '单引号 (true)' },
              ]}
            />
          </Field>
          <Field label="换行符" hint="团队跨平台时统一 lf，别留 auto">
            <Select
              value={endOfLine}
              onChange={setEndOfLine}
              options={[
                { value: 'lf', label: 'lf（Unix / 推荐）' },
                { value: 'crlf', label: 'crlf（Windows）' },
                { value: 'auto', label: 'auto（随文件）' },
              ]}
            />
          </Field>
        </div>
      </Panel>

      <Panel title=".prettierrc">
        <ResultBox value={config} rows={13} />
      </Panel>

      <Panel title=".prettierignore">
        <Field label="忽略路径" hint="一行一个，支持 glob">
          <TextBox value={ignore} onChange={setIgnore} rows={6} />
        </Field>
        <ResultBox value={ignoreFile} rows={6} />
      </Panel>

      <Panel title="命令">
        <ResultBox value={commands} rows={14} />
      </Panel>

      <Panel title="容易踩的坑">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>Prettier 与 ESLint 的风格规则会互相打架：用 `eslint-config-prettier` 关掉 ESLint 的格式类规则。</li>
          <li>`endOfLine: auto` 会让 Windows 上产生的 CRLF 文件在 Linux CI 里报 `--check` 失败，统一 `lf` 更省事。</li>
          <li>`printWidth` 不是硬限制：长字符串、长 import 该超还是会超，别指望它压到 80。</li>
          <li>Prettier 格式化 Markdown 会重排表格与列表缩进，仓库里已有大量文档时先在单独提交里跑一次。</li>
          <li>编辑器插件要在项目根目录找到配置文件才生效，嵌套子项目记得也在子目录放一份。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
