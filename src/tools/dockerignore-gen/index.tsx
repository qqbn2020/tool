import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, ResultBox, Select } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const STACKS: Record<string, string[]> = {
  node: ['node_modules', 'npm-debug.log*', 'yarn-error.log*', 'pnpm-debug.log*', '.pnpm-store', '.npm', '.yarn/cache', 'coverage'],
  php: ['vendor', '.phpunit.result.cache', 'storage/logs/*.log', 'storage/framework/cache/data', 'bootstrap/cache/*.php'],
  python: ['__pycache__', '*.py[cod]', '.venv', 'venv', '.pytest_cache', '.mypy_cache', '.ruff_cache', '*.egg-info'],
  go: ['bin', 'tmp', '*.test', '*.out'],
  java: ['target', '.gradle', 'build', '*.class', '*.jar', '!gradle/wrapper/gradle-wrapper.jar'],
}

export default function DockerignoreGenTool() {
  const toast = useToast()
  const [stack, setStack] = useState('node')
  const [git, setGit] = useState('yes')
  const [ide, setIde] = useState('yes')
  const [docs, setDocs] = useState('yes')
  const [docker, setDocker] = useState('yes')
  const [env, setEnv] = useState('yes')
  const [tests, setTests] = useState('yes')
  const [dist, setDist] = useState('yes')

  const output = useMemo(() => {
    const blocks: string[] = []
    if (git === 'yes') {
      blocks.push(['# 版本控制与 CI', '.git', '.gitignore', '.gitattributes', '.github', '.gitlab-ci.yml', '.husky'].join('\n'))
    }
    blocks.push(['# 依赖与缓存（' + stack + '）', ...STACKS[stack]].join('\n'))
    if (dist === 'yes') {
      blocks.push(['# 构建产物（镜像内重新构建）', 'dist', 'build', 'out', '.next', '.nuxt', '.output', 'public/build'].join('\n'))
    }
    if (tests === 'yes') {
      blocks.push(['# 测试与覆盖率', 'test', 'tests', '__tests__', '__mocks__', '*.spec.*', '*.test.*', 'cypress', 'playwright-report'].join('\n'))
    }
    if (docs === 'yes') {
      blocks.push(['# 文档与素材', 'README.md', 'CHANGELOG.md', 'LICENSE', 'docs', '*.md', '!README.docker.md', '.vscode/extensions.json'].join('\n'))
    }
    if (ide === 'yes') {
      blocks.push(['# 编辑器与系统文件', '.idea', '.vscode', '*.swp', '.DS_Store', 'Thumbs.db', '*.iml'].join('\n'))
    }
    if (env === 'yes') {
      blocks.push(['# 环境与密钥（绝不能进镜像）', '.env', '.env.*', '!.env.example', '*.pem', '*.key', '*.p12', 'id_rsa*', '.npmrc', '.docker'].join('\n'))
    }
    if (docker === 'yes') {
      blocks.push(['# Docker 自身', 'Dockerfile*', 'docker-compose*.yml', 'compose*.yaml', '.dockerignore'].join('\n'))
    }
    blocks.push(['# 临时文件', 'tmp', 'temp', '*.log', '!.gitkeep'].join('\n'))
    return blocks.join('\n\n') + '\n'
  }, [stack, git, ide, docs, docker, env, tests, dist])

  const counts = useMemo(() => output.split('\n').filter(line => line.trim() && !line.startsWith('#')).length, [output])

  return (
    <ToolLayout
      title=".dockerignore 生成"
      description="勾选要排除的目录，减小构建上下文体积，并挡住 .env、私钥这类不该进镜像的文件"
    >
      <Panel title="项目类型">
        <div className="grid2">
          <Field label="技术栈">
            <Select
              value={stack}
              onChange={setStack}
              options={[
                { value: 'node', label: 'Node / 前端' },
                { value: 'php', label: 'PHP / Laravel' },
                { value: 'python', label: 'Python' },
                { value: 'go', label: 'Go' },
                { value: 'java', label: 'Java / Gradle' },
              ]}
            />
          </Field>
          <Field label="包含哪些块">
            <div className="faint" style={{ fontSize: 12, lineHeight: 1.7 }}>
              当前已选 {counts} 条规则
            </div>
          </Field>
        </div>
        <div className="grid2">
          <Field label="版本控制 (.git)">
            <Select value={git} onChange={setGit} options={[{ value: 'yes', label: '排除' }, { value: 'no', label: '保留' }]} />
          </Field>
          <Field label="构建产物 (dist)">
            <Select value={dist} onChange={setDist} options={[{ value: 'yes', label: '排除' }, { value: 'no', label: '保留' }]} />
          </Field>
        </div>
        <div className="grid2">
          <Field label="测试目录">
            <Select value={tests} onChange={setTests} options={[{ value: 'yes', label: '排除' }, { value: 'no', label: '保留' }]} />
          </Field>
          <Field label="文档与 Markdown">
            <Select value={docs} onChange={setDocs} options={[{ value: 'yes', label: '排除' }, { value: 'no', label: '保留' }]} />
          </Field>
        </div>
        <div className="grid2">
          <Field label="编辑器配置">
            <Select value={ide} onChange={setIde} options={[{ value: 'yes', label: '排除' }, { value: 'no', label: '保留' }]} />
          </Field>
          <Field label="环境变量与密钥">
            <Select value={env} onChange={setEnv} options={[{ value: 'yes', label: '排除（推荐）' }, { value: 'no', label: '保留' }]} />
          </Field>
        </div>
        <Field label="Docker 相关文件">
          <Select value={docker} onChange={setDocker} options={[{ value: 'yes', label: '排除' }, { value: 'no', label: '保留' }]} />
        </Field>
      </Panel>

      <Panel title=".dockerignore" action={<span className="chip">{counts} 条规则</span>}>
        <ResultBox value={output} rows={30} />
        <div className="row" style={{ marginTop: 8 }}>
          <Button
            onClick={async () => {
              const ok = await copyText(output)
              toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error')
            }}
          >
            复制
          </Button>
        </div>
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>构建上下文会先整体打包发给 Docker daemon，`node_modules` 动辄几百 MB，忽略后构建明显变快。</li>
          <li>`.env`、`*.pem`、`.npmrc` 这类文件务必忽略，否则 `COPY . .` 会把密钥固化进镜像层，删文件也删不掉。</li>
          <li>以 `!` 开头的规则是例外，例如 `!.env.example` 用于保留示例文件，但要求父目录未被整体排除。</li>
          <li>Dockerfile 里用 `COPY package.json` 先装依赖的写法，需要保证 `package.json` 没被忽略。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
