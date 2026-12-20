import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Select, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

export default function ViteConfigTool() {
  const toast = useToast()
  const [framework, setFramework] = useState('react')
  const [base, setBase] = useState('./')
  const [alias, setAlias] = useState('yes')
  const [port, setPort] = useState('5173')
  const [proxy, setProxy] = useState('/api http://localhost:8000')
  const [outDir, setOutDir] = useState('dist')
  const [sourcemap, setSourcemap] = useState('no')
  const [target, setTarget] = useState('es2020')
  const [manualChunks, setManualChunks] = useState('no')

  const output = useMemo(() => {
    const react = framework === 'react'
    const vue = framework === 'vue'
    const imports: string[] = [`import { defineConfig } from 'vite'`, `import { fileURLToPath, URL } from 'node:url'`]
    if (react) imports.push(`import react from '@vitejs/plugin-react'`)
    if (vue) imports.push(`import vue from '@vitejs/plugin-vue'`)

    const proxyLines = proxy
      .split('\n')
      .map(line => line.trim())
      .filter(Boolean)
      .map(line => {
        const [path, targetUrl] = line.split(/\s+/)
        return `      '${path}': {\n        target: '${targetUrl}',\n        changeOrigin: true,\n        rewrite: (path) => path.replace(/^${path}/, ''),\n      },`
      })

    const parts: string[] = []
    parts.push(`  base: '${base}',`)
    if (react) parts.push(`  plugins: [react()],`)
    if (vue) parts.push(`  plugins: [vue()],`)
    parts.push(`  resolve: {${alias === 'yes' ? `\n    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },\n  },` : '\n  },'}`)
    parts.push(`  server: {
    port: ${port},
    host: true,${proxyLines.length ? `\n    proxy: {\n${proxyLines.join('\n')}\n    },` : ''}
  },`)
    parts.push(`  build: {
    outDir: '${outDir}',
    sourcemap: ${sourcemap === 'yes' ? 'true' : 'false'},
    target: '${target}',${manualChunks === 'yes' ? `\n    rollupOptions: {\n      output: {\n        manualChunks: {\n          vendor: ['react', 'react-dom'],\n        },\n      },\n    },` : ''}
  },`)

    return `${imports.join('\n')}\n\nexport default defineConfig({\n${parts.join('\n')}\n})\n`
  }, [framework, base, alias, port, proxy, outDir, sourcemap, target, manualChunks])

  return (
    <ToolLayout
      title="vite.config 生成"
      description="别名、开发代理、构建输出、分包策略一次配好，React 与 Vue 都支持"
    >
      <Panel title="基础">
        <div className="grid2">
          <Field label="框架插件">
            <Select
              value={framework}
              onChange={setFramework}
              options={[
                { value: 'react', label: 'React（@vitejs/plugin-react）' },
                { value: 'vue', label: 'Vue 3（@vitejs/plugin-vue）' },
                { value: 'none', label: '无框架' },
              ]}
            />
          </Field>
          <Field label="base" hint="GitHub Pages 项目页用 './'">
            <Input value={base} onChange={setBase} placeholder="./" />
          </Field>
        </div>
        <div className="grid2">
          <Field label="@ 别名指向 src">
            <Select
              value={alias}
              onChange={setAlias}
              options={[
                { value: 'yes', label: '启用' },
                { value: 'no', label: '不用' },
              ]}
            />
          </Field>
          <Field label="开发端口">
            <Input value={port} onChange={setPort} type="number" min={1024} max={65535} />
          </Field>
        </div>
      </Panel>

      <Panel title="开发代理" action={<span className="chip">路径 目标地址</span>}>
        <TextBox value={proxy} onChange={setProxy} rows={4} placeholder="/api http://localhost:8000" />
        <div className="faint" style={{ fontSize: 12, marginTop: 6 }}>
          每行一条，例如 `/api http://localhost:8000` 表示把 /api 前缀的请求转发到后端并去掉前缀。
        </div>
      </Panel>

      <Panel title="构建">
        <div className="grid2">
          <Field label="输出目录">
            <Input value={outDir} onChange={setOutDir} placeholder="dist" />
          </Field>
          <Field label="sourcemap">
            <Select
              value={sourcemap}
              onChange={setSourcemap}
              options={[
                { value: 'no', label: '不生成（生产推荐）' },
                { value: 'yes', label: '生成' },
              ]}
            />
          </Field>
        </div>
        <div className="grid2">
          <Field label="编译目标">
            <Select
              value={target}
              onChange={setTarget}
              options={[
                { value: 'es2020', label: 'es2020' },
                { value: 'es2018', label: 'es2018（兼容更老）' },
                { value: 'esnext', label: 'esnext（最新浏览器）' },
              ]}
            />
          </Field>
          <Field label="依赖分包">
            <Select
              value={manualChunks}
              onChange={setManualChunks}
              options={[
                { value: 'no', label: '不分包' },
                { value: 'yes', label: '把 react 拆成 vendor' },
              ]}
            />
          </Field>
        </div>
      </Panel>

      <Panel title="vite.config.ts">
        <ResultBox value={output} rows={24} />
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
          <li>`base` 设成相对路径 `./` 时，站点部署到任意子目录都能跑，配合 HashRouter 最省心。</li>
          <li>代理只对开发服务器的 XHR 生效，生产环境要由 Nginx 等反向代理处理同样的路径。</li>
          <li>`host: true` 让局域网手机能访问，方便真机调试，公网暴露时注意别开。</li>
          <li>`sourcemap` 生产开启会把源码暴露出去，需要调试时改成 `hidden` 并只上传到监控平台。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
