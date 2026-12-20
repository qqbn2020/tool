import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, ResultBox, Select, Input } from '../../shared/components/Controls'

export default function TsconfigGenTool() {
  const [target, setTarget] = useState('ES2022')
  const [moduleMode, setModuleMode] = useState('ESNext')
  const [moduleResolution, setModuleResolution] = useState('bundler')
  const [jsx, setJsx] = useState('react-jsx')
  const [outDir, setOutDir] = useState('dist')
  const [rootDir, setRootDir] = useState('src')
  const [strict, setStrict] = useState('yes')
  const [libDom, setLibDom] = useState('yes')
  const [alias, setAlias] = useState('@/*:src/*')
  const [noEmit, setNoEmit] = useState('yes')

  const config = useMemo(() => {
    const lines: string[] = ['{', '  "compilerOptions": {']
    const push = (key: string, value: string, comment?: string) => {
      lines.push(`    "${key}": ${value},${comment ? ` // ${comment}` : ''}`)
    }
    push('target', `"${target}"`)
    push('module', `"${moduleMode}"`)
    push('moduleResolution', `"${moduleResolution}"`)
    push('jsx', `"${jsx}"`)
    push('lib', libDom === 'yes' ? '["ES2022", "DOM", "DOM.Iterable"]' : '["ES2022"]')
    push('rootDir', `"${rootDir.trim() || 'src'}"`)
    push('outDir', `"${outDir.trim() || 'dist'}"`)
    if (noEmit === 'yes') push('noEmit', 'true')
    push('strict', strict === 'yes' ? 'true' : 'false')
    if (strict === 'yes') {
      push('noUnusedLocals', 'true')
      push('noUnusedParameters', 'true')
      push('noFallthroughCasesInSwitch', 'true')
      push('noUncheckedIndexedAccess', 'true')
    }
    push('esModuleInterop', 'true')
    push('skipLibCheck', 'true')
    push('forceConsistentCasingInFileNames', 'true')
    push('resolveJsonModule', 'true')
    push('isolatedModules', 'true')

    const aliases = alias
      .split(/[\n,;]/)
      .map((item) => item.trim())
      .filter(Boolean)
    if (aliases.length > 0) {
      const map = aliases
        .map((item) => {
          const [key, value] = item.split(':')
          if (!key || !value) return ''
          return `        "${key.trim()}": ["${value.trim()}"]`
        })
        .filter(Boolean)
      if (map.length > 0) {
        lines.push('    "baseUrl": ".",')
        lines.push('    "paths": {')
        lines.push(map.join(',\n'))
        lines.push('    }')
      }
    }
    // 去掉最后一行多余的逗号
    const body = lines.join('\n').replace(/,(\n\s*[}\]])/g, '$1')
    return `${body}\n  },\n  "include": ["${rootDir.trim() || 'src'}"],\n  "exclude": ["node_modules", "${outDir.trim() || 'dist'}"]\n}`
  }, [target, moduleMode, moduleResolution, jsx, outDir, rootDir, strict, libDom, alias, noEmit])

  const commands = `# 只做类型检查、不产出文件（最常用）
npx tsc --noEmit

# 生成 .d.ts（给库用）
npx tsc --declaration --emitDeclarationOnly

# 生成到 outDir（给 Node 用）
npx tsc -p tsconfig.json`

  return (
    <ToolLayout
      title="tsconfig.json 生成"
      description="把 target、module、paths 这些容易配错的项一次选好，生成的配置带取舍说明"
    >
      <Panel title="编译目标">
        <div className="grid2">
          <Field label="target" hint="现代浏览器与 Node 18+ 用 ES2022 即可">
            <Select
              value={target}
              onChange={setTarget}
              options={[
                { value: 'ES5', label: 'ES5（老浏览器）' },
                { value: 'ES2017', label: 'ES2017' },
                { value: 'ES2020', label: 'ES2020' },
                { value: 'ES2022', label: 'ES2022（推荐）' },
                { value: 'ESNext', label: 'ESNext' },
              ]}
            />
          </Field>
          <Field label="module">
            <Select
              value={moduleMode}
              onChange={setModuleMode}
              options={[
                { value: 'ESNext', label: 'ESNext（Vite / Rollup）' },
                { value: 'NodeNext', label: 'NodeNext（Node 原生 ESM）' },
                { value: 'CommonJS', label: 'CommonJS（老 Node）' },
              ]}
            />
          </Field>
        </div>
        <div className="grid2">
          <Field label="moduleResolution" hint="bundler 用于 Vite / webpack 项目">
            <Select
              value={moduleResolution}
              onChange={setModuleResolution}
              options={[
                { value: 'bundler', label: 'bundler' },
                { value: 'NodeNext', label: 'NodeNext' },
                { value: 'node', label: 'node（老式）' },
              ]}
            />
          </Field>
          <Field label="jsx">
            <Select
              value={jsx}
              onChange={setJsx}
              options={[
                { value: 'react-jsx', label: 'react-jsx（React 17+）' },
                { value: 'react-jsxdev', label: 'react-jsxdev' },
                { value: 'preserve', label: 'preserve（交给构建工具）' },
                { value: 'react', label: 'react（旧版）' },
              ]}
            />
          </Field>
        </div>
      </Panel>

      <Panel title="目录与严格度">
        <div className="grid2">
          <Field label="rootDir">
            <Input value={rootDir} onChange={setRootDir} placeholder="src" />
          </Field>
          <Field label="outDir">
            <Input value={outDir} onChange={setOutDir} placeholder="dist" />
          </Field>
        </div>
        <div className="grid2">
          <Field label="strict" hint="打开后包含 strictNullChecks 等一整组检查">
            <Select
              value={strict}
              onChange={setStrict}
              options={[
                { value: 'yes', label: '开启（推荐）' },
                { value: 'no', label: '关闭（老项目迁移可暂关）' },
              ]}
            />
          </Field>
          <Field label="DOM 类型" hint="纯 Node 项目可关掉，避免误用 window">
            <Select
              value={libDom}
              onChange={setLibDom}
              options={[
                { value: 'yes', label: '包含 DOM' },
                { value: 'no', label: '仅 ES2022' },
              ]}
            />
          </Field>
        </div>
        <div className="grid2">
          <Field label="noEmit" hint="只用 Vite / ts-node 编译时开启">
            <Select
              value={noEmit}
              onChange={setNoEmit}
              options={[
                { value: 'yes', label: 'true（只做类型检查）' },
                { value: 'no', label: 'false（tsc 产出文件）' },
              ]}
            />
          </Field>
          <Field label="路径别名" hint="格式 别名:目录，多个用逗号分隔">
            <Input value={alias} onChange={setAlias} placeholder="@/*:src/*" />
          </Field>
        </div>
      </Panel>

      <Panel title="tsconfig.json">
        <ResultBox value={config} rows={22} />
      </Panel>

      <Panel title="常用命令">
        <ResultBox value={commands} rows={8} />
      </Panel>

      <Panel title="取舍说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>`paths` 只是类型层面的别名，运行时还需要打包器（Vite 的 `resolve.alias`）或 `tsc-alias` 配合。</li>
          <li>`noUncheckedIndexedAccess` 会让 `arr[0]` 的类型变成 `T | undefined`，安全性高但要改不少代码，老项目慎开。</li>
          <li>`isolatedModules` 必须开：Vite / esbuild 是单文件转译，不认识跨文件的类型信息。</li>
          <li>`moduleResolution: bundler` 与 `module: NodeNext` 不能混用，会直接报配置冲突。</li>
          <li>库项目要额外开 `declaration`，并把 `strict` 一起打开，否则使用方拿到的类型会带 any。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
