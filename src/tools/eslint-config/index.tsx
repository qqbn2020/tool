import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, ResultBox, Select, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

export default function EslintConfigTool() {
  const toast = useToast()
  const [stack, setStack] = useState('react-ts')
  const [prettier, setPrettier] = useState('yes')
  const [strict, setStrict] = useState('all')
  const [ignore, setIgnore] = useState('dist\nnode_modules\ncoverage\n*.config.js')

  const output = useMemo(() => {
    const isTs = stack.includes('ts')
    const isReact = stack.startsWith('react')
    const isVue = stack === 'vue'
    const deps = ['eslint', '@eslint/js', 'globals']
    if (isTs) deps.push('typescript-eslint')
    if (isReact) deps.push('eslint-plugin-react-hooks', 'eslint-plugin-react-refresh')
    if (isVue) deps.push('eslint-plugin-vue', 'vue-eslint-parser')
    if (prettier === 'yes') deps.push('eslint-config-prettier')

    const imports = [`import js from '@eslint/js'`, `import globals from 'globals'`]
    if (isTs) imports.push(`import tseslint from 'typescript-eslint'`)
    if (isReact) imports.push(`import reactHooks from 'eslint-plugin-react-hooks'`, `import reactRefresh from 'eslint-plugin-react-refresh'`)
    if (isVue) imports.push(`import pluginVue from 'eslint-plugin-vue'`)
    if (prettier === 'yes') imports.push(`import prettier from 'eslint-config-prettier'`)

    const blocks: string[] = [
      `{
    ignores: [${ignore
        .split('\n')
        .map(line => line.trim())
        .filter(Boolean)
        .map(line => `'${line}'`)
        .join(', ')}],
  }`,
      `js.configs.recommended`,
    ]
    if (isTs) blocks.push(`...tseslint.configs.${strict === 'all' ? 'recommendedTypeChecked' : 'recommended'}`)
    if (isVue) blocks.push(`...pluginVue.configs['flat/essential']`)
    const rules: string[] = []
    if (isReact) {
      rules.push(`'react-hooks/rules-of-hooks': 'error'`, `'react-hooks/exhaustive-deps': 'warn'`, `'react-refresh/only-export-components': ['warn', { allowConstantExport: true }]`)
    }
    rules.push(`'no-unused-vars': 'off'`, `'no-console': ['warn', { allow: ['warn', 'error'] }]`)
    if (strict !== 'all') rules.push(`'@typescript-eslint/no-explicit-any': 'warn'`)

    const plugins: string[] = []
    if (isReact) plugins.push('react-hooks', 'react-refresh')
    if (isVue) plugins.push('vue')

    blocks.push(`{
    files: [${isTs ? `'**/*.{ts,tsx}'` : `'**/*.{js,jsx}'`}${isVue ? `, '**/*.vue'` : ''}],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: { ...globals.browser, ...globals.node }${isTs ? ',\n      parserOptions: { projectService: true }' : ''},
    },${plugins.length ? `\n    plugins: { ${plugins.map(name => `'${name}': ${name.replace(/-(\w)/g, (_, c) => c.toUpperCase())}`).join(', ')} },` : ''}
    rules: {
      ${rules.join(',\n      ')},
    },
  }`)
    if (prettier === 'yes') blocks.push('prettier')

    const file = `${imports.join('\n')}\n\nexport default [\n  ${blocks.join(',\n  ')}\n]\n`
    return `# 安装依赖\nnpm i -D ${deps.join(' ')}\n\n# package.json\n"scripts": { "lint": "eslint .", "lint:fix": "eslint . --fix" }\n\n# eslint.config.js\n${file}`
  }, [stack, prettier, strict, ignore])

  return (
    <ToolLayout
      title="ESLint Flat Config 生成"
      description="ESLint 9 起默认用扁平配置，这里按技术栈拼好 eslint.config.js 与依赖安装命令"
    >
      <Panel title="项目类型">
        <div className="grid2">
          <Field label="技术栈">
            <Select
              value={stack}
              onChange={setStack}
              options={[
                { value: 'react-ts', label: 'React + TypeScript' },
                { value: 'vue-ts', label: 'Vue 3 + TypeScript' },
                { value: 'node-ts', label: 'Node + TypeScript' },
                { value: 'vanilla', label: '纯 JS / 浏览器' },
              ]}
            />
          </Field>
          <Field label="类型检查强度">
            <Select
              value={strict}
              onChange={setStrict}
              options={[
                { value: 'all', label: 'recommendedTypeChecked（更严）' },
                { value: 'base', label: 'recommended（基础）' },
              ]}
            />
          </Field>
        </div>
        <Field label="接入 Prettier" hint="关掉与格式化冲突的规则">
          <Select
            value={prettier}
            onChange={setPrettier}
            options={[
              { value: 'yes', label: '是（追加 eslint-config-prettier）' },
              { value: 'no', label: '否' },
            ]}
          />
        </Field>
        <Field label="忽略列表" hint="一行一个目录或文件模式">
          <TextBox value={ignore} onChange={setIgnore} rows={4} />
        </Field>
      </Panel>

      <Panel title="配置与命令">
        <ResultBox value={output} rows={30} />
        <div className="row" style={{ marginTop: 8 }}>
          <Button
            onClick={async () => {
              const ok = await copyText(output)
              toast(ok ? '已复制配置' : '复制失败', ok ? 'success' : 'error')
            }}
          >
            复制
          </Button>
        </div>
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>扁平配置不再用 `.eslintrc`，也不再有 `extends` 字符串，全部改成数组展开配置对象。</li>
          <li>`recommendedTypeChecked` 需要 `parserOptions.projectService`，会让 lint 变慢但能查出更多类型问题。</li>
          <li>同时用 Prettier 时务必把 `eslint-config-prettier` 放在数组最后，否则格式规则会互相打架。</li>
          <li>CI 里建议跑 `eslint . --max-warnings=0`，本地开发保留 warn 更顺手。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
