import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { useToast } from '../../shared/components/Toast'
import { Field, ResultBox, Button, Select, Input } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'

interface Preset {
  label: string
  queries: string[]
  note: string
  ie: boolean
}

const PRESETS: Record<string, Preset> = {
  modern: {
    label: '现代浏览器（新项目默认）',
    queries: ['defaults', 'not IE 11', 'maintained node versions'],
    note: '覆盖近两年主流浏览器，产物最小，可用 ES2020 语法与原生模块。',
    ie: false,
  },
  esm: {
    label: '支持原生 ESM 的浏览器',
    queries: ['supports es6-module', 'not dead'],
    note: '可输出纯 ESM 双构建，适配大部分现代构建流程。',
    ie: false,
  },
  broad: {
    label: '广覆盖（含老安卓与国产内核）',
    queries: ['> 0.5%', 'last 2 versions', 'not dead', 'not op_mini all'],
    note: '适合面向公众的站点，构建体积明显变大，需要 polyfill。',
    ie: false,
  },
  legacy: {
    label: '兼容到 IE 11',
    queries: ['> 0.3%', 'last 3 versions', 'ie >= 11', 'not dead'],
    note: '需要 core-js 3 + regenerator，产物体积翻倍，能不选就别选。',
    ie: true,
  },
  mobile: {
    label: '移动端优先',
    queries: ['last 3 iOS major versions', 'last 3 ChromeAndroid versions', '> 0.5% in CN', 'not dead'],
    note: '按住国内份额筛选，微信 WebView 与国产浏览器都能覆盖。',
    ie: false,
  },
}

export default function BrowserslistGenTool() {
  const toast = useToast()
  const [preset, setPreset] = useState('modern')
  const [mode, setMode] = useState('browserslist')
  const [extra, setExtra] = useState('')

  const current = PRESETS[preset]
  const queries = useMemo(
    () =>
      [...current.queries, ...extra.split('\n').map(line => line.trim()).filter(Boolean)],
    [current, extra]
  )

  const output = useMemo(() => {
    const list = queries.map(query => `    "${query}"`).join(',\n')
    if (mode === 'browserslist') return `"browserslist": [\n${list}\n]`
    if (mode === 'browserslistrc') return queries.join('\n')
    return `module.exports = [\n${queries.map(query => `  '${query}',`).join('\n')}\n]`
  }, [queries, mode])

  return (
    <ToolLayout
      title="browserslist 生成"
      description="选兼容范围，输出 package.json 字段、.browserslistrc 或 JS 配置，并说明对构建的影响"
    >
      <Panel title="兼容目标">
        <div className="grid2">
          <Field label="预设">
            <Select value={preset} onChange={setPreset} options={Object.entries(PRESETS).map(([value, item]) => ({ value, label: item.label }))} />
          </Field>
          <Field label="输出格式">
            <Select
              value={mode}
              onChange={setMode}
              options={[
                { value: 'browserslist', label: 'package.json 字段' },
                { value: 'browserslistrc', label: '.browserslistrc' },
                { value: 'js', label: 'browserslist.config.js' },
              ]}
            />
          </Field>
        </div>
        <Field label="追加规则" hint="每行一条，如 last 1 safari version">
          <Input value={extra} onChange={setExtra} placeholder="last 1 safari version" />
        </Field>
        <div className="faint" style={{ fontSize: 13, lineHeight: 1.8 }}>{current.note}</div>
      </Panel>

      <Panel title="配置" action={<span className="chip">{queries.length} 条</span>}>
        <ResultBox value={output} rows={10} />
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

      <Panel title="预设覆盖范围">
        <table className="data-table">
          <thead>
            <tr>
              <th>预设</th>
              <th>规则</th>
              <th>是否含 IE</th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(PRESETS).map(([key, item]) => (
              <tr key={key} style={key === preset ? { background: 'color-mix(in srgb, var(--accent) 12%, transparent)' } : undefined}>
                <td>{item.label}</td>
                <td className="mono" style={{ fontSize: 12 }}>
                  {item.queries.join(' / ')}
                </td>
                <td>{item.ie ? '是' : '否'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>Vite 的 build.target 默认 `modules`（支持原生 ESM 的浏览器），要覆盖更老环境就得改成 `es2015` 并配 @vitejs/plugin-legacy。</li>
          <li>Autoprefixer、babel-preset-env、esbuild 都读同一份 browserslist，改一处全链路生效。</li>
          <li>`not dead` 会剔除官方已停止维护的版本，别漏了这条，否则 `&gt; 0.5%` 可能混进废弃浏览器。</li>
          <li>用 `npx browserslist` 可以直接看当前规则选中了哪些具体版本，排查「为什么还在生成 -webkit- 前缀」很有用。</li>
          <li>IE 11 已于 2022 年停止支持，新项目不必再为它付体积代价。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
