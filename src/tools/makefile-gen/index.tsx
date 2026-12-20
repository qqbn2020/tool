import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Select } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const TARGETS: Record<string, Record<string, string>> = {
  node: {
    install: 'npm ci',
    dev: 'npm run dev',
    build: 'npm run build',
    test: 'npm test',
    lint: 'npm run lint',
    clean: 'rm -rf dist node_modules',
  },
  php: {
    install: 'composer install --no-interaction',
    dev: 'php -S 127.0.0.1:8000 -t public',
    build: 'composer dump-autoload -o',
    test: 'php artisan test',
    lint: 'php-cs-fixer fix --dry-run --diff',
    clean: 'rm -rf vendor storage/framework/cache/*',
  },
  docker: {
    install: 'docker compose pull',
    dev: 'docker compose up -d',
    build: 'docker compose build',
    test: 'docker compose run --rm app npm test',
    lint: 'docker compose run --rm app npm run lint',
    clean: 'docker compose down -v',
  },
}

export default function MakefileGenTool() {
  const toast = useToast()
  const [project, setProject] = useState('node')
  const [deploy, setDeploy] = useState("ssh deploy@server 'cd /var/www/app && git pull && make build && sudo systemctl reload nginx'")
  const [varName, setVarName] = useState('APP_ENV')

  const output = useMemo(() => {
    const preset = TARGETS[project]
    const lines: string[] = [
      `# ${project === 'php' ? 'PHP' : project === 'docker' ? 'Docker Compose' : 'Node'} 项目通用命令`,
      `SHELL := /bin/bash`,
      `.DEFAULT_GOAL := help`,
      `.PHONY: help install dev build test lint clean deploy`,
      '',
      `${varName} ?= local`,
      '',
      'help: ## 显示所有可用命令',
      "\t@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | awk 'BEGIN {FS = \":.*?## \"}; {printf \"  \\033[36m%-12s\\033[0m %s\\n\", $$1, $$2}'",
    ]
    Object.entries(preset).forEach(([name, command]) => {
      lines.push('', `${name}: ## ${name === 'install' ? '安装依赖' : name === 'dev' ? '启动开发环境' : name === 'build' ? '构建产物' : name === 'test' ? '运行测试' : name === 'lint' ? '代码检查' : '清理缓存与依赖'}`, `\t${command}`)
    })
    lines.push('', 'deploy: ## 部署到服务器（先 make build）', `\t${deploy}`)
    return lines.join('\n')
  }, [project, deploy, varName])

  return (
    <ToolLayout
      title="Makefile 生成"
      description="把零散命令收进 make，新人 clone 后 make install 就能跑起来"
    >
      <Panel title="项目类型">
        <div className="grid2">
          <Field label="预设">
            <Select
              value={project}
              onChange={setProject}
              options={[
                { value: 'node', label: 'Node / 前端' },
                { value: 'php', label: 'PHP / Laravel' },
                { value: 'docker', label: 'Docker Compose' },
              ]}
            />
          </Field>
          <Field label="变量名" hint="会生成 NAME ?= local，可用 make NAME=prod 覆盖">
            <Input value={varName} onChange={setVarName} placeholder="APP_ENV" />
          </Field>
        </div>
        <Field label="部署命令">
          <Input value={deploy} onChange={setDeploy} />
        </Field>
      </Panel>

      <Panel title="Makefile">
        <ResultBox value={output} rows={22} />
        <div className="row" style={{ marginTop: 8 }}>
          <Button
            onClick={async () => {
              const ok = await copyText(output)
              toast(ok ? '已复制 Makefile' : '复制失败', ok ? 'success' : 'error')
            }}
          >
            复制
          </Button>
        </div>
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>Makefile 的命令行缩进必须是 Tab，直接复制粘贴到编辑器时注意别被转成空格。</li>
          <li>`help` 用 grep 提取带 `## 注释` 的目标，新增命令时记得补注释。</li>
          <li>`VAR ?= 默认值` 表示可被命令行或环境变量覆盖，比写死更灵活。</li>
          <li>Windows 上建议用 Git Bash 或 WSL 执行，原生命令行没有 make。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
