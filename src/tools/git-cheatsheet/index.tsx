import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Input } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

interface Item {
  cmd: string
  desc: string
}

const GROUPS: { name: string; items: Item[] }[] = [
  {
    name: '提交与修改',
    items: [
      { cmd: 'git status -sb', desc: '当前分支 + 暂存情况，最常用的一条' },
      { cmd: 'git add -p', desc: '按块挑选要提交的改动，避免误提交调试代码' },
      { cmd: 'git commit --amend --no-edit', desc: '把改动并进上一次提交，不改提交信息' },
      { cmd: 'git commit --amend -m "新的说明"', desc: '改上一次提交信息（还没推送时）' },
      { cmd: 'git restore --staged 文件', desc: '取消暂存，改动保留在工作区' },
      { cmd: 'git restore 文件', desc: '丢弃工作区改动，不可恢复' },
      { cmd: 'git clean -nd', desc: '先看哪些未跟踪文件会被删（-n 是演练）' },
      { cmd: 'git clean -fd', desc: '删除未跟踪文件与目录，慎用' },
    ],
  },
  {
    name: '撤销与回滚',
    items: [
      { cmd: 'git revert <commit>', desc: '生成一个反向提交，已推送的历史用这个' },
      { cmd: 'git reset --soft HEAD~1', desc: '撤销提交，改动回到暂存区' },
      { cmd: 'git reset --mixed HEAD~1', desc: '撤销提交，改动回到工作区（默认）' },
      { cmd: 'git reset --hard HEAD~1', desc: '彻底丢弃，本地未推送才用' },
      { cmd: 'git reflog', desc: '找回误删的分支或提交，救命的命令' },
      { cmd: 'git checkout <commit> -- 文件', desc: '把某个文件恢复到指定提交的版本' },
      { cmd: 'git stash push -m "说明"', desc: '临时收起改动去切分支' },
      { cmd: 'git stash pop', desc: '取回最近一次 stash（保留记录用 apply）' },
    ],
  },
  {
    name: '分支与合并',
    items: [
      { cmd: 'git switch -c 新分支', desc: '建并切到新分支（新版写法）' },
      { cmd: 'git switch -', desc: '在两个分支之间来回切' },
      { cmd: 'git branch -vv', desc: '看本地分支、上游与领先/落后数' },
      { cmd: 'git branch -d 分支', desc: '删除已合并分支（-D 强删）' },
      { cmd: 'git merge --no-ff 分支', desc: '保留合并提交，历史更清楚' },
      { cmd: 'git rebase main', desc: '把自己的提交挪到 main 之后，保持线性' },
      { cmd: 'git rebase -i HEAD~3', desc: '整理最近 3 个提交：合并、改词、调序' },
      { cmd: 'git cherry-pick <commit>', desc: '把某个提交搬到当前分支' },
    ],
  },
  {
    name: '远程与同步',
    items: [
      { cmd: 'git fetch --prune', desc: '拉取远程并清掉已删除的远程分支引用' },
      { cmd: 'git pull --rebase', desc: '拉取时用 rebase，避免无意义的合并提交' },
      { cmd: 'git push -u origin 分支', desc: '首推并绑定上游' },
      { cmd: 'git push --force-with-lease', desc: '改完历史后安全强推，比 --force 可靠' },
      { cmd: 'git remote -v', desc: '查看远程地址' },
      { cmd: 'git remote set-url origin <url>', desc: '换仓库地址' },
    ],
  },
  {
    name: '排查与定位',
    items: [
      { cmd: 'git log --oneline --graph --decorate -20', desc: '图形化看最近 20 条' },
      { cmd: 'git log -p -- 文件', desc: '看某个文件的逐次改动' },
      { cmd: 'git log -S"关键字" --oneline', desc: '找出引入/删除某段代码的提交（pickaxe）' },
      { cmd: 'git blame -L 10,30 文件', desc: '看某几行是谁改的' },
      { cmd: 'git bisect start && git bisect bad && git bisect good <commit>', desc: '二分定位引入 bug 的提交' },
      { cmd: 'git diff --stat HEAD~3', desc: '看最近三次改了哪些文件、多少行' },
      { cmd: 'git show <commit> --stat', desc: '看某次提交涉及的文件' },
      { cmd: 'git fsck --lost-found', desc: '找游离对象，配合 reflog 恢复' },
    ],
  },
  {
    name: '配置与清理',
    items: [
      { cmd: 'git config --global user.name "名字"', desc: '设置提交者姓名' },
      { cmd: 'git config --global core.autocrlf input', desc: 'Windows 换行符处理，避免整文件 diff' },
      { cmd: 'git config --global alias.lg "log --oneline --graph --decorate"', desc: '自定义短命令' },
      { cmd: 'git gc --prune=now', desc: '压缩仓库、清理悬空对象' },
      { cmd: 'git count-objects -vH', desc: '看仓库体积构成' },
      { cmd: 'git archive -o 发布.zip HEAD', desc: '导出干净源码包，不带 .git' },
    ],
  },
]

export default function GitCheatsheetTool() {
  const [query, setQuery] = useState('')
  const toast = useToast()

  const groups = useMemo(() => {
    const keyword = query.trim().toLowerCase()
    if (!keyword) return GROUPS
    return GROUPS.map((group) => ({
      ...group,
      items: group.items.filter((item) => item.cmd.toLowerCase().includes(keyword) || item.desc.toLowerCase().includes(keyword)),
    })).filter((group) => group.items.length > 0)
  }, [query])

  return (
    <ToolLayout title="Git 命令速查" description="想不起“怎么撤销刚推的提交”时，搜一个词就够了；点命令即复制">
      <Panel title="检索">
        <div className="row" style={{ gap: 12, alignItems: 'center' }}>
          <Input value={query} onChange={setQuery} placeholder="撤销 / reflog / rebase / 分支" ariaLabel="检索命令" />
          <span className="faint mono">{groups.reduce((sum, group) => sum + group.items.length, 0)} 条</span>
        </div>
      </Panel>

      {groups.map((group) => (
        <Panel key={group.name} title={group.name}>
          <table className="data-table">
            <tbody>
              {group.items.map((item) => (
                <tr key={item.cmd}>
                  <td style={{ width: '52%' }}>
                    <button
                      onClick={() => copyText(item.cmd).then((ok) => toast(ok ? '已复制命令' : '复制失败', ok ? 'success' : 'error'))}
                      className="mono"
                      style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', color: 'var(--accent)', textAlign: 'left', fontSize: 12.5, wordBreak: 'break-all' }}
                    >
                      {item.cmd}
                    </button>
                  </td>
                  <td className="faint" style={{ fontSize: 13 }}>{item.desc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      ))}

      {groups.length === 0 && (
        <Panel title="没有结果">
          <p className="faint" style={{ margin: 0 }}>换个关键词试试，比如 reset、stash、bisect</p>
        </Panel>
      )}
    </ToolLayout>
  )
}
