import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { useToast } from '../../shared/components/Toast'
import { Field, TextBox, ResultBox, Button, Input, Select } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'

const SCRIPT_PRESETS: Record<string, Record<string, string>> = {
  vite: {
    dev: 'vite',
    build: 'tsc -b && vite build',
    preview: 'vite preview',
    lint: 'eslint .',
    format: 'prettier --write .',
  },
  node: {
    dev: 'tsx watch src/index.ts',
    build: 'tsc -p tsconfig.build.json',
    start: 'node dist/index.js',
    lint: 'eslint .',
  },
  lib: {
    build: 'tsc -p tsconfig.build.json',
    test: 'vitest run',
    lint: 'eslint .',
    prepublishOnly: 'npm run build',
  },
  php: {
    dev: 'php -S localhost:8000 -t public',
    lint: 'php -l src',
  },
  none: {},
}

function parseDeps(text: string): Record<string, string> {
  const result: Record<string, string> = {}
  text
    .split('\n')
    .map(line => line.trim())
    .filter(Boolean)
    .forEach(line => {
      const matched = /^(@?[^@\s]+)(?:@|\s+)?(.+)?$/.exec(line)
      if (!matched) return
      const name = matched[1]
      const raw = (matched[2] ?? '').trim()
      result[name] = raw || '^1.0.0'
    })
  return result
}

export default function PackageJsonTool() {
  const toast = useToast()
  const [name, setName] = useState('my-app')
  const [version, setVersion] = useState('0.1.0')
  const [description, setDescription] = useState('一个基于 TypeScript 的项目')
  const [keywords, setKeywords] = useState('typescript, tool')
  const [author, setAuthor] = useState('')
  const [license, setLicense] = useState('MIT')
  const [moduleType, setModuleType] = useState('module')
  const [preset, setPreset] = useState('vite')
  const [main, setMain] = useState('dist/index.js')
  const [hasTypes, setHasTypes] = useState('yes')
  const [nodeEngine, setNodeEngine] = useState('>=20')
  const [repo, setRepo] = useState('')
  const [isPrivate, setIsPrivate] = useState('yes')
  const [deps, setDeps] = useState('react@^19.0.0\nreact-dom@^19.0.0')
  const [devDeps, setDevDeps] = useState('typescript@^5.6.0\nvite@^6.0.0\n@types/react@^19.0.0')

  const output = useMemo(() => {
    const pkg: Record<string, unknown> = {
      name: name.trim() || 'my-app',
      version: version.trim() || '0.1.0',
      private: isPrivate === 'yes',
      description: description.trim(),
      type: moduleType,
      main: main.trim(),
      types: hasTypes === 'yes' ? main.trim().replace(/\.js$/, '.d.ts') : undefined,
      keywords: keywords
        .split(',')
        .map(word => word.trim())
        .filter(Boolean),
      license: license.trim(),
      author: author.trim() || undefined,
      repository: repo.trim() ? { type: 'git', url: repo.trim() } : undefined,
      engines: { node: nodeEngine.trim() },
      scripts: SCRIPT_PRESETS[preset],
      dependencies: parseDeps(deps),
      devDependencies: parseDeps(devDeps),
    }
    Object.keys(pkg).forEach(key => {
      const value = pkg[key]
      if (value === undefined || value === '') delete pkg[key]
      if (typeof value === 'object' && value !== null && Object.keys(value as object).length === 0 && key !== 'private') {
        delete pkg[key]
      }
    })
    return JSON.stringify(pkg, null, 2)
  }, [name, version, description, keywords, author, license, moduleType, preset, main, hasTypes, nodeEngine, repo, isPrivate, deps, devDeps])

  const issues = useMemo(() => {
    const list: string[] = []
    const trimmed = name.trim()
    if (!trimmed) list.push('`name` 不能为空')
    else if (!/^(@[a-z0-9-.]+\/)?[a-z0-9][a-z0-9._-]*$/.test(trimmed)) {
      list.push('`name` 只能小写字母、数字、`.` `_` `-`，作用域包写 `@scope/name`')
    }
    if (trimmed.length > 214) list.push('`name` 超过 214 字符上限')
    if (!/^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/.test(version.trim())) list.push('`version` 需为合法 semver，如 `1.0.0` 或 `1.0.0-beta.1`')
    if (!description.trim()) list.push('缺少 `description`，npm 搜索页会只显示包名')
    if (moduleType === 'module' && !main.trim().endsWith('.js')) list.push('ESM 项目的 `main` 通常指向 `.js` 文件')
    if (isPrivate === 'no' && !license.trim()) list.push('要发布到 npm 时必须声明 `license`')
    if (isPrivate === 'no' && !repo.trim()) list.push('要发布建议补 `repository`，方便溯源')
    if (parseDeps(deps)['typescript'] && !parseDeps(devDeps)['typescript']) list.push('`typescript` 属于开发依赖，应放进 devDependencies')
    return list
  }, [name, version, description, moduleType, main, isPrivate, license, repo, deps, devDeps])

  const installCmd = useMemo(() => {
    const d = Object.entries(parseDeps(deps))
    const dev = Object.entries(parseDeps(devDeps))
    const lines: string[] = []
    if (d.length) lines.push(`npm i ${d.map(([key, val]) => `${key}@${val}`).join(' ')}`)
    if (dev.length) lines.push(`npm i -D ${dev.map(([key, val]) => `${key}@${val}`).join(' ')}`)
    return lines.join('\n') || '（未填写依赖）'
  }, [deps, devDeps])

  return (
    <ToolLayout
      title="package.json 生成"
      description="按项目类型拼出 package.json，少踩 name 规则、devDependencies 放错这类坑"
    >
      <Panel title="基本信息">
        <div className="grid2">
          <Field label="包名" hint="小写，可带 @scope/">
            <Input value={name} onChange={setName} placeholder="my-app" />
          </Field>
          <Field label="版本">
            <Input value={version} onChange={setVersion} placeholder="0.1.0" />
          </Field>
        </div>
        <Field label="描述">
          <Input value={description} onChange={setDescription} placeholder="一句话说明这个包做什么" />
        </Field>
        <div className="grid2">
          <Field label="关键词" hint="英文逗号分隔，利于 npm 搜索">
            <Input value={keywords} onChange={setKeywords} placeholder="cli, tool" />
          </Field>
          <Field label="作者" hint="可写 名字 <邮箱> (主页)">
            <Input value={author} onChange={setAuthor} placeholder="Tom <tom@example.com>" />
          </Field>
        </div>
        <div className="grid2">
          <Field label="许可证">
            <Input value={license} onChange={setLicense} placeholder="MIT" />
          </Field>
          <Field label="仓库地址">
            <Input value={repo} onChange={setRepo} placeholder="git+https://github.com/user/repo.git" />
          </Field>
        </div>
      </Panel>

      <Panel title="构建配置">
        <div className="grid2">
          <Field label="模块类型">
            <Select
              value={moduleType}
              onChange={setModuleType}
              options={[
                { value: 'module', label: 'module（ESM）' },
                { value: 'commonjs', label: 'commonjs（CJS）' },
              ]}
            />
          </Field>
          <Field label="脚本预设">
            <Select
              value={preset}
              onChange={setPreset}
              options={[
                { value: 'vite', label: 'Vite + React 前端' },
                { value: 'node', label: 'Node 服务 / CLI' },
                { value: 'lib', label: '发布 npm 库' },
                { value: 'php', label: 'PHP 项目（无 node 构建）' },
                { value: 'none', label: '不生成 scripts' },
              ]}
            />
          </Field>
        </div>
        <div className="grid2">
          <Field label="入口 main">
            <Input value={main} onChange={setMain} placeholder="dist/index.js" />
          </Field>
          <Field label="生成 types 字段">
            <Select
              value={hasTypes}
              onChange={setHasTypes}
              options={[
                { value: 'yes', label: '是（main 换 .d.ts）' },
                { value: 'no', label: '否' },
              ]}
            />
          </Field>
        </div>
        <div className="grid2">
          <Field label="Node 版本要求">
            <Input value={nodeEngine} onChange={setNodeEngine} placeholder=">=20" />
          </Field>
          <Field label="私有包（不发布）">
            <Select
              value={isPrivate}
              onChange={setIsPrivate}
              options={[
                { value: 'yes', label: 'private: true' },
                { value: 'no', label: '公开发布' },
              ]}
            />
          </Field>
        </div>
      </Panel>

      <Panel title="依赖" action={<span className="chip">每行一个 name@version</span>}>
        <div className="grid2">
          <Field label="dependencies">
            <TextBox value={deps} onChange={setDeps} rows={6} placeholder="react@^19.0.0" />
          </Field>
          <Field label="devDependencies">
            <TextBox value={devDeps} onChange={setDevDeps} rows={6} placeholder="typescript@^5.6.0" />
          </Field>
        </div>
      </Panel>

      <Panel title="package.json">
        <ResultBox value={output} rows={20} />
        <div className="row" style={{ marginTop: 8 }}>
          <Button
            onClick={async () => {
              const ok = await copyText(output)
              toast(ok ? '已复制 package.json' : '复制失败', ok ? 'success' : 'error')
            }}
          >
            复制
          </Button>
        </div>
      </Panel>

      <Panel title="安装命令">
        <ResultBox value={installCmd} rows={2} />
      </Panel>

      <Panel title="检查结果" action={<span className={`chip ${issues.length ? '' : 'chip-ok'}`}>{issues.length ? `${issues.length} 条提醒` : '字段正常'}</span>}>
        {issues.length === 0 ? (
          <div className="faint" style={{ fontSize: 13 }}>没有发现明显的字段问题，可以直接 `npm install` 使用。</div>
        ) : (
          <ul style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
            {issues.map(item => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        )}
      </Panel>
    </ToolLayout>
  )
}
