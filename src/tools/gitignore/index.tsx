import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Input } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import styles from './gitignore.module.css'

interface Template {
  key: string
  label: string
  lines: string[]
}

const TEMPLATES: Template[] = [
  {
    key: 'node',
    label: 'Node.js',
    lines: ['node_modules/', 'dist/', 'build/', '.cache/', 'coverage/', '*.log', '.npm', '.pnpm-store/', 'npm-debug.log*', 'yarn-error.log*'],
  },
  {
    key: 'frontend',
    label: '前端 / Vite',
    lines: ['.vite/', '.turbo/', '.parcel-cache/', '.eslintcache', '.stylelintcache', '*.tsbuildinfo'],
  },
  {
    key: 'php',
    label: 'PHP / Laravel',
    lines: ['/vendor/', '.env', '.env.*', '!.env.example', 'storage/*.key', 'storage/logs/*.log', 'bootstrap/cache/*.php', 'public/storage', 'public/build', 'public/hot', '*.sqlite'],
  },
  {
    key: 'wordpress',
    label: 'WordPress',
    lines: ['wp-config.php', 'wp-content/uploads/', 'wp-content/cache/', 'wp-content/upgrade/', '*.log'],
  },
  {
    key: 'python',
    label: 'Python',
    lines: ['__pycache__/', '*.py[cod]', '.venv/', 'venv/', '.pytest_cache/', '.mypy_cache/', '*.egg-info/', 'dist/', '.coverage'],
  },
  {
    key: 'java',
    label: 'Java',
    lines: ['*.class', 'target/', '.gradle/', 'build/', '.idea/', '*.iml'],
  },
  {
    key: 'go',
    label: 'Go',
    lines: ['*.exe', '*.test', '*.out', 'bin/', 'vendor/'],
  },
  {
    key: 'system',
    label: 'macOS / Windows',
    lines: ['.DS_Store', 'Thumbs.db', 'ehthumbs.db', 'Desktop.ini', '$RECYCLE.BIN/'],
  },
  {
    key: 'editor',
    label: '编辑器',
    lines: ['.vscode/', '!.vscode/settings.json', '.idea/', '*.swp', '*.swo', '*~'],
  },
  {
    key: 'env',
    label: '密钥与环境变量',
    lines: ['*.pem', '*.key', '*.p12', '.env.local', '.env.*.local', 'secrets.json'],
  },
]

const DEFAULT_ON = ['node', 'system', 'editor', 'env']

export default function GitignoreTool() {
  const [selected, setSelected] = useState<string[]>(DEFAULT_ON)
  const [header, setHeader] = useState('')
  const toast = useToast()

  const content = useMemo(() => {
    const blocks = TEMPLATES.filter((item) => selected.includes(item.key)).map((item) => {
      const body = item.lines.join('\n')
      return `# ---- ${item.label} ----\n${body}`
    })
    const title = header.trim() ? `# ${header.trim()}\n\n` : ''
    return `${title}${blocks.join('\n\n')}\n`
  }, [selected, header])

  const toggle = (key: string) => {
    setSelected((prev) => (prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]))
  }

  const download = () => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = '.gitignore'
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return (
    <ToolLayout title=".gitignore 生成器" description="按技术栈勾选模板，合并成一份完整的忽略规则">
      <Panel title="选择模板">
        <div className={styles.templates}>
          {TEMPLATES.map((item) => (
            <label key={item.key} className={styles.checkbox}>
              <input type="checkbox" checked={selected.includes(item.key)} onChange={() => toggle(item.key)} />
              <span>{item.label}</span>
              <span className={styles.count}>{item.lines.length} 条</span>
            </label>
          ))}
        </div>
        <div className={styles.headerField}>
          <Input value={header} onChange={setHeader} placeholder="可选：文件顶部注释，如 tool — 工具箱" ariaLabel="顶部注释" />
        </div>
      </Panel>

      <Panel
        title={`输出（${selected.length} 个模板）`}
        action={
          <div className={styles.actions}>
            <Button
              variant="ghost"
              onClick={async () => {
                if (await copyText(content)) toast('已复制', 'success')
                else toast('复制失败', 'error')
              }}
            >
              复制
            </Button>
            <Button onClick={download}>下载 .gitignore</Button>
          </div>
        }
      >
        <pre className={styles.code}>{content}</pre>
      </Panel>
    </ToolLayout>
  )
}
