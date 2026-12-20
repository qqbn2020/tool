import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

export default function GitattributesGenTool() {
  const [eol, setEol] = useState<'lf' | 'crlf' | 'auto'>('lf')
  const [textAuto, setTextAuto] = useState(true)
  const [binary, setBinary] = useState(true)
  const [lfs, setLfs] = useState(true)
  const [linguist, setLinguist] = useState(true)
  const [diff, setDiff] = useState(true)
  const [keepCrlf, setKeepCrlf] = useState(true)
  const [extra, setExtra] = useState('*.psd binary\n*.sketch binary')
  const toast = useToast()

  const content = useMemo(() => {
    const blocks: string[] = []
    blocks.push('# 由 ToolHub .gitattributes 生成器生成')
    blocks.push('# 文档：https://git-scm.com/docs/gitattributes')
    blocks.push('')

    if (eol === 'lf') {
      blocks.push('# 统一使用 LF 换行（跨平台协作推荐）')
      blocks.push('* text=auto eol=lf')
    } else if (eol === 'crlf') {
      blocks.push('# Windows 环境统一 CRLF')
      blocks.push('* text=auto eol=crlf')
    } else {
      blocks.push('# 交给 Git 按平台自动处理')
      blocks.push('* text=auto')
    }
    blocks.push('')

    if (keepCrlf) {
      blocks.push('# 这些文件必须保留 CRLF，否则脚本会报错')
      blocks.push('*.bat text eol=crlf')
      blocks.push('*.cmd text eol=crlf')
      blocks.push('*.ps1 text eol=crlf')
      blocks.push('')
    }

    if (binary) {
      blocks.push('# 二进制文件不要做换行与文本 diff')
      blocks.push('*.png binary')
      blocks.push('*.jpg binary')
      blocks.push('*.jpeg binary')
      blocks.push('*.gif binary')
      blocks.push('*.webp binary')
      blocks.push('*.ico binary')
      blocks.push('*.pdf binary')
      blocks.push('*.zip binary')
      blocks.push('*.woff binary')
      blocks.push('*.woff2 binary')
      blocks.push('*.ttf binary')
      blocks.push('*.mp4 binary')
      blocks.push('*.mp3 binary')
      blocks.push('')
    }

    if (textAuto) {
      blocks.push('# 明确按文本处理并参与换行归一')
      blocks.push('*.md text')
      blocks.push('*.json text')
      blocks.push('*.yml text')
      blocks.push('*.yaml text')
      blocks.push('*.ts text')
      blocks.push('*.tsx text')
      blocks.push('*.php text')
      blocks.push('*.css text')
      blocks.push('')
    }

    if (lfs) {
      blocks.push('# Git LFS：大文件交给 LFS 存储')
      blocks.push('*.psd filter=lfs diff=lfs merge=lfs -text')
      blocks.push('*.ai filter=lfs diff=lfs merge=lfs -text')
      blocks.push('*.zip filter=lfs diff=lfs merge=lfs -text')
      blocks.push('*.mp4 filter=lfs diff=lfs merge=lfs -text')
      blocks.push('*.mov filter=lfs diff=lfs merge=lfs -text')
      blocks.push('')
    }

    if (linguist) {
      blocks.push('# 让 GitHub 语言统计忽略这些目录')
      blocks.push('dist/** linguist-generated=true')
      blocks.push('public/** linguist-vendored=true')
      blocks.push('*.min.js linguist-generated=true')
      blocks.push('*.min.css linguist-generated=true')
      blocks.push('package-lock.json linguist-generated=true -diff')
      blocks.push('')
    }

    if (diff) {
      blocks.push('# 在 git diff 中显示为二进制')
      blocks.push('*.lock -diff')
      blocks.push('*.snap -diff')
      blocks.push('')
    }

    const extraLines = extra
      .split('\n')
      .map(l => l.trim())
      .filter(Boolean)
    if (extraLines.length) {
      blocks.push('# 自定义规则')
      blocks.push(...extraLines)
      blocks.push('')
    }

    return blocks.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd() + '\n'
  }, [eol, textAuto, binary, lfs, linguist, diff, keepCrlf, extra])

  const stats = useMemo(() => {
    const lines = content.split('\n')
    const rules = lines.filter(l => l.trim() && !l.trim().startsWith('#')).length
    return { lines: lines.length, rules, bytes: new TextEncoder().encode(content).length }
  }, [content])

  return (
    <ToolLayout title=".gitattributes 生成" description="按换行策略、二进制识别、Git LFS 与 Linguist 标记拼出可直接提交的 .gitattributes。">
      <Panel title="换行策略">
        <Segmented
          value={eol}
          onChange={v => setEol(v as 'lf' | 'crlf' | 'auto')}
          options={[
            { value: 'lf', label: '统一 LF' },
            { value: 'crlf', label: '统一 CRLF' },
            { value: 'auto', label: '自动（text=auto）' },
          ]}
        />
        <div className="row" style={{ gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
          <Button variant={keepCrlf ? 'primary' : 'ghost'} onClick={() => setKeepCrlf(v => !v)}>
            脚本保留 CRLF：{keepCrlf ? '开' : '关'}
          </Button>
          <Button variant={binary ? 'primary' : 'ghost'} onClick={() => setBinary(v => !v)}>
            二进制识别：{binary ? '开' : '关'}
          </Button>
          <Button variant={textAuto ? 'primary' : 'ghost'} onClick={() => setTextAuto(v => !v)}>
            显式文本类型：{textAuto ? '开' : '关'}
          </Button>
          <Button variant={lfs ? 'primary' : 'ghost'} onClick={() => setLfs(v => !v)}>
            Git LFS：{lfs ? '开' : '关'}
          </Button>
          <Button variant={linguist ? 'primary' : 'ghost'} onClick={() => setLinguist(v => !v)}>
            Linguist 标记：{linguist ? '开' : '关'}
          </Button>
          <Button variant={diff ? 'primary' : 'ghost'} onClick={() => setDiff(v => !v)}>
            lock 文件不 diff：{diff ? '开' : '关'}
          </Button>
        </div>
      </Panel>

      <Panel title="自定义规则">
        <Field label="每行一条 gitattributes 规则" hint="格式：路径模式 属性，例如 *.bin binary">
          <textarea
            className="mono"
            value={extra}
            onChange={e => setExtra(e.target.value)}
            rows={5}
            style={{ width: '100%', padding: 10, borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)', background: 'var(--surface-2)', color: 'var(--text)', resize: 'vertical' }}
            aria-label="自定义规则"
          />
        </Field>
        <div className="faint" style={{ marginTop: 8 }}>
          LFS 建议：单文件超过 5 MB 的二进制素材走 LFS，否则仓库体积会迅速膨胀且无法清理历史。
        </div>
      </Panel>

      <Panel title="统计">
        <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
          <span className="chip mono">{stats.lines} 行</span>
          <span className="chip chip-ok mono">{stats.rules} 条规则</span>
          <span className="chip mono">{stats.bytes} 字节</span>
        </div>
      </Panel>

      <Panel
        title="生成内容"
        action={
          <Button
            onClick={() => {
              void copyText(content)
              toast('已复制', 'success')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={content} rows={22} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>改了 eol 规则后需要重新规范化已有文件：git add --renormalize . 再提交。</li>
          <li>binary 等价于 -text -diff，能避免 Git 把图片当文本做换行转换而损坏文件。</li>
          <li>Linguist 标记只影响 GitHub 的语言统计与 diff 折叠，不改变仓库内容。</li>
          <li>LFS 需要先安装 git-lfs 并执行 git lfs install，否则 filter=lfs 不会生效。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
