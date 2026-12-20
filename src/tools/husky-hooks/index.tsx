import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { useToast } from '../../shared/components/Toast'
import { Field, TextBox, ResultBox, Button, Select } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'

const LINT_STAGED = `{
  "*.{js,jsx,ts,tsx,vue}": ["eslint --fix", "prettier --write"],
  "*.{css,scss,md,json,yml,yaml}": ["prettier --write"]
}`

const COMMITLINT = `export default {
  extends: ['@commitlint/config-conventional'],
  rules: {
    'header-max-length': [2, 'always', 72],
    'subject-case': [0],
    'type-enum': [
      2,
      'always',
      ['feat', 'fix', 'docs', 'style', 'refactor', 'perf', 'test', 'build', 'ci', 'chore', 'revert'],
    ],
  },
}`

export default function HuskyHooksTool() {
  const toast = useToast()
  const [linter, setLinter] = useState('lint-staged')
  const [typecheck, setTypecheck] = useState('yes')
  const [commitlint, setCommitlint] = useState('yes')
  const [prePush, setPrePush] = useState('test')
  const [extra, setExtra] = useState('')

  const output = useMemo(() => {
    const blocks: string[] = []
    blocks.push(`# 1. 安装依赖
npm i -D husky lint-staged @commitlint/cli @commitlint/config-conventional

# 2. 初始化 husky（会写入 .husky/ 并给 package.json 加 prepare 脚本）
npx husky init

# 3. 给钩子脚本加执行权限（macOS / Linux）
chmod +x .husky/*`)

    blocks.push(`# 4. package.json 需要包含
"scripts": {
  "prepare": "husky"
}`)

    const preCommitLines: string[] = ['#!/usr/bin/env sh']
    if (linter === 'lint-staged') preCommitLines.push('npx lint-staged')
    if (linter === 'eslint') preCommitLines.push('npx eslint . --max-warnings=0')
    if (typecheck === 'yes') preCommitLines.push('npx tsc --noEmit')
    if (extra.trim()) preCommitLines.push(extra.trim())
    blocks.push(`# .husky/pre-commit
${preCommitLines.join('\n')}`)

    if (linter === 'lint-staged') blocks.push(`# .lintstagedrc.json\n${LINT_STAGED}`)

    if (commitlint === 'yes') {
      blocks.push(`# .husky/commit-msg
#!/usr/bin/env sh
npx --no -- commitlint --edit "$1"`)
      blocks.push(`# commitlint.config.js\n${COMMITLINT}`)
    }

    if (prePush !== 'none') {
      const cmd = prePush === 'test' ? 'npm test' : prePush === 'build' ? 'npm run build' : 'npm run lint'
      blocks.push(`# .husky/pre-push
#!/usr/bin/env sh
${cmd}`)
    }
    return blocks.join('\n\n')
  }, [linter, typecheck, commitlint, prePush, extra])

  return (
    <ToolLayout
      title="Git Hooks 配置生成"
      description="生成 husky 提交钩子：提交前跑 lint-staged 与类型检查，提交信息按 Conventional Commits 校验"
    >
      <Panel title="钩子选项">
        <div className="grid2">
          <Field label="pre-commit 检查方式">
            <Select
              value={linter}
              onChange={setLinter}
              options={[
                { value: 'lint-staged', label: 'lint-staged（只查改动的文件）' },
                { value: 'eslint', label: '全量 eslint' },
                { value: 'none', label: '不做 lint' },
              ]}
            />
          </Field>
          <Field label="pre-commit 类型检查">
            <Select
              value={typecheck}
              onChange={setTypecheck}
              options={[
                { value: 'yes', label: 'tsc --noEmit' },
                { value: 'no', label: '不检查' },
              ]}
            />
          </Field>
        </div>
        <div className="grid2">
          <Field label="commit-msg 校验">
            <Select
              value={commitlint}
              onChange={setCommitlint}
              options={[
                { value: 'yes', label: '启用 commitlint' },
                { value: 'no', label: '不启用' },
              ]}
            />
          </Field>
          <Field label="pre-push 检查">
            <Select
              value={prePush}
              onChange={setPrePush}
              options={[
                { value: 'test', label: 'npm test' },
                { value: 'build', label: 'npm run build' },
                { value: 'lint', label: 'npm run lint' },
                { value: 'none', label: '不检查' },
              ]}
            />
          </Field>
        </div>
        <Field label="追加命令（可选）" hint="写进 pre-commit 末尾，一行一条">
          <TextBox value={extra} onChange={setExtra} rows={3} placeholder="npx stylelint '**/*.css'" />
        </Field>
      </Panel>

      <Panel title="配置与命令">
        <ResultBox value={output} rows={26} />
        <div className="row" style={{ marginTop: 8 }}>
          <Button
            onClick={async () => {
              const ok = await copyText(output)
              toast(ok ? '已复制全部配置' : '复制失败', ok ? 'success' : 'error')
            }}
          >
            复制全部
          </Button>
        </div>
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>husky v9 起钩子脚本不再需要 husky.sh 的 source 头部，直接写命令即可。</li>
          <li>钩子脚本没有执行权限时会静默跳过，`chmod +x .husky/*` 别漏；Windows 上靠 git 的 core.fileMode 处理。</li>
          <li>`lint-staged` 只处理暂存区文件，配合 `eslint --fix` 能自动修掉大部分格式问题，比全量检查快一个数量级。</li>
          <li>想临时跳过钩子用 `git commit --no-verify`，但别养成习惯，CI 里仍应跑同样的检查。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
