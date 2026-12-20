import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { useToast } from '../../shared/components/Toast'
import { Field, ResultBox, Button, Select, Input } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'

const REGISTRIES = [
  { value: 'https://registry.npmjs.org/', label: 'npm 官方源' },
  { value: 'https://registry.npmmirror.com/', label: 'npmmirror 淘宝镜像' },
  { value: 'https://mirrors.cloud.tencent.com/npm/', label: '腾讯云镜像' },
  { value: 'https://mirrors.huaweicloud.com/repository/npm/', label: '华为云镜像' },
]

export default function NpmrcGenTool() {
  const toast = useToast()
  const [registry, setRegistry] = useState('https://registry.npmmirror.com/')
  const [scope, setScope] = useState('')
  const [scopeRegistry, setScopeRegistry] = useState('')
  const [exact, setExact] = useState('no')
  const [engineStrict, setEngineStrict] = useState('yes')
  const [legacyPeer, setLegacyPeer] = useState('no')
  const [token, setToken] = useState('')
  const [strictSsl, setStrictSsl] = useState('yes')

  const output = useMemo(() => {
    const lines: string[] = ['# 包源', `registry=${registry}`]
    if (scope.trim() && scopeRegistry.trim()) {
      lines.push('', '# 作用域包走私有源', `@${scope.trim().replace(/^@/, '')}:registry=${scopeRegistry.trim()}`)
    }
    lines.push('', '# 安装行为', `save-exact=${exact === 'yes' ? 'true' : 'false'}`, `engine-strict=${engineStrict === 'yes' ? 'true' : 'false'}`)
    if (legacyPeer === 'yes') lines.push('legacy-peer-deps=true')
    lines.push(`strict-ssl=${strictSsl === 'yes' ? 'true' : 'false'}`, 'fund=false', 'audit=false', 'fetch-timeout=60000')
    if (token.trim()) {
      lines.push('', '# 私有源令牌（务必只放本机或 CI 密钥，不要提交）', `//${scopeRegistry.replace(/^https?:\/\//, '').replace(/\/$/, '')}/:_authToken=\${NPM_TOKEN}`)
    }
    return lines.join('\n')
  }, [registry, scope, scopeRegistry, exact, engineStrict, legacyPeer, token, strictSsl])

  return (
    <ToolLayout
      title=".npmrc 配置生成"
      description="换镜像、配私有源、锁精确版本，团队与 CI 环境保持一致"
    >
      <Panel title="源">
        <Field label="默认 registry">
          <Select
            value={registry}
            onChange={setRegistry}
            options={[...REGISTRIES, { value: 'custom', label: '自定义（在下方手改可拷贝文本后替换）' }]}
          />
        </Field>
        <div className="grid2">
          <Field label="作用域（不带 @ 也可）" hint="如 company，表示 @company 开头的包">
            <Input value={scope} onChange={setScope} placeholder="company" />
          </Field>
          <Field label="作用域 registry">
            <Input value={scopeRegistry} onChange={setScopeRegistry} placeholder="https://npm.company.com/" />
          </Field>
        </div>
        <Field label="私有源令牌" hint="填 ${NPM_TOKEN} 这类占位符最安全，避免把真令牌写进文件">
          <Input value={token} onChange={setToken} placeholder="${NPM_TOKEN}" />
        </Field>
      </Panel>

      <Panel title="安装行为">
        <div className="grid2">
          <Field label="精确版本（save-exact）">
            <Select
              value={exact}
              onChange={setExact}
              options={[
                { value: 'no', label: '保留 ^ 范围（默认）' },
                { value: 'yes', label: '锁死版本号' },
              ]}
            />
          </Field>
          <Field label="engines 严格校验">
            <Select
              value={engineStrict}
              onChange={setEngineStrict}
              options={[
                { value: 'yes', label: '是（Node 版本不符直接失败）' },
                { value: 'no', label: '否' },
              ]}
            />
          </Field>
        </div>
        <div className="grid2">
          <Field label="legacy-peer-deps">
            <Select
              value={legacyPeer}
              onChange={setLegacyPeer}
              options={[
                { value: 'no', label: '关闭（推荐）' },
                { value: 'yes', label: '开启（老项目救急）' },
              ]}
            />
          </Field>
          <Field label="strict-ssl">
            <Select
              value={strictSsl}
              onChange={setStrictSsl}
              options={[
                { value: 'yes', label: '开启（安全）' },
                { value: 'no', label: '关闭（仅内网自签证书时）' },
              ]}
            />
          </Field>
        </div>
      </Panel>

      <Panel title=".npmrc">
        <ResultBox value={output} rows={16} />
        <div className="row" style={{ marginTop: 8 }}>
          <Button
            onClick={async () => {
              const ok = await copyText(output)
              toast(ok ? '已复制 .npmrc' : '复制失败', ok ? 'success' : 'error')
            }}
          >
            复制
          </Button>
        </div>
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>项目根目录的 `.npmrc` 只影响该项目，用户目录下的 `~/.npmrc` 影响全局，两者会合并。</li>
          <li>镜像源同步有延迟，刚发布的包可能找不到；发包（npm publish）时要切回官方源。</li>
          <li>令牌写进 `.npmrc` 后必须确保它被 `.gitignore` 排除，CI 里用环境变量注入更稳。</li>
          <li>`legacy-peer-deps` 会跳过 peer 依赖检查，只建议在依赖树本身冲突时临时开启。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
