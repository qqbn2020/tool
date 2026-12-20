import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, ResultBox, Segmented, Select, TextBox } from '../../shared/components/Controls'

type Case2 = 'keep' | 'lower' | 'upper'
type Mode = 'preview' | 'script'

const splitName = (name: string) => {
  const index = name.lastIndexOf('.')
  if (index <= 0) return { base: name, ext: '' }
  return { base: name.slice(0, index), ext: name.slice(index) }
}

export default function FileRenameBatchTool() {
  const [names, setNames] = useState('photo_01.jpg\nphoto_02.jpg\nphoto_03.jpg')
  const [prefix, setPrefix] = useState('旅行-')
  const [suffix, setSuffix] = useState('')
  const [find, setFind] = useState('photo_')
  const [replace, setReplace] = useState('IMG_')
  const [start, setStart] = useState('1')
  const [pad, setPad] = useState('3')
  const [numbering, setNumbering] = useState(true)
  const [letterCase, setLetterCase] = useState<Case2>('keep')
  const [mode, setMode] = useState<Mode>('preview')

  const out = useMemo(() => {
    const list = names
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
    const begin = Number(start) || 1
    const width = Math.max(1, Math.min(10, Number(pad) || 3))
    const mapped = list.map((name, index) => {
      const { base, ext } = splitName(name)
      let next = find ? base.split(find).join(replace) : base
      if (numbering) {
        // 先去掉尾部已有的数字，再补统一宽度的序号，避免 IMG_01 变成 IMG_01001
        const head = next.replace(/\d+$/, '').replace(/[-_\s]+$/, '')
        next = `${head ? `${head}-` : ''}${String(begin + index).padStart(width, '0')}`
      }
      next = `${prefix}${next}${suffix}`
      if (letterCase === 'lower') next = next.toLowerCase()
      if (letterCase === 'upper') next = next.toUpperCase()
      return { from: name, to: `${next}${ext}` }
    })
    const conflicts = mapped.length !== new Set(mapped.map((item) => item.to)).size

    const psRename = `# PowerShell（先跑一遍预览，再去掉 -WhatIf）
Get-ChildItem -File | Rename-Item -NewName { param($f) "${prefix}$($f.BaseName -replace '${find.replace(/'/g, "''")}','${replace}')$($f.Extension)" } -WhatIf`

    const shellScript = mapped
      .map((item) => `mv -- ${JSON.stringify(item.from)} ${JSON.stringify(item.to)}`)
      .join('\n')

    return {
      mapped,
      conflicts,
      text: mapped.map((item) => `${item.from}  →  ${item.to}`).join('\n'),
      script: mode === 'script' ? shellScript : psRename,
    }
  }, [find, letterCase, mode, names, numbering, pad, prefix, replace, start, suffix])

  return (
    <ToolLayout title="批量重命名规则" description="改名最怕撞名和丢扩展名：这里先算好新旧对应，再输出可直接执行的命令，执行前记得先备份">
      <Panel title="文件列表">
        <Field label="每行一个文件名" hint="含扩展名，如 IMG_0001.jpg">
          <TextBox value={names} onChange={setNames} rows={7} />
        </Field>
      </Panel>

      <Panel title="规则">
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="前缀" inline>
            <Input value={prefix} onChange={setPrefix} ariaLabel="前缀" style={{ width: 140 }} />
          </Field>
          <Field label="后缀" inline hint="加在扩展名之前">
            <Input value={suffix} onChange={setSuffix} ariaLabel="后缀" style={{ width: 140 }} />
          </Field>
          <Field label="查找" inline>
            <Input value={find} onChange={setFind} ariaLabel="查找" style={{ width: 140 }} />
          </Field>
          <Field label="替换为" inline>
            <Input value={replace} onChange={setReplace} ariaLabel="替换为" style={{ width: 140 }} />
          </Field>
        </div>
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'flex-end', marginTop: 12 }}>
          <Segmented
            value={numbering ? 'on' : 'off'}
            onChange={(value) => setNumbering(value === 'on')}
            options={[
              { value: 'on', label: '追加序号' },
              { value: 'off', label: '不编号' },
            ]}
          />
          <Field label="起始" inline>
            <Input value={start} onChange={setStart} type="number" min={0} step={1} ariaLabel="起始序号" style={{ width: 100 }} />
          </Field>
          <Field label="位数" inline hint="不足补 0">
            <Input value={pad} onChange={setPad} type="number" min={1} max={10} step={1} ariaLabel="序号位数" style={{ width: 100 }} />
          </Field>
          <Field label="大小写" inline>
            <Select
              value={letterCase}
              onChange={(value) => setLetterCase(value as Case2)}
              options={[
                { value: 'keep', label: '保持原样' },
                { value: 'lower', label: '全小写' },
                { value: 'upper', label: '全大写' },
              ]}
              ariaLabel="大小写"
            />
          </Field>
        </div>
      </Panel>

      <Panel title="预览">
        <div className="row" style={{ gap: 8, marginBottom: 10 }}>
          <div className="chip mono">{out.mapped.length} 个文件</div>
          {out.conflicts && <div className="chip" style={{ color: 'var(--danger)' }}>存在重名，执行会相互覆盖</div>}
        </div>
        <table className="data-table">
          <thead>
            <tr>
              <th>原名</th>
              <th>新名</th>
            </tr>
          </thead>
          <tbody>
            {out.mapped.map((item) => (
              <tr key={item.from}>
                <td className="mono faint">{item.from}</td>
                <td className="mono">{item.to}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      <Panel title="执行命令">
        <div className="row" style={{ gap: 8, marginBottom: 10 }}>
          <Segmented
            value={mode}
            onChange={(value) => setMode(value as Mode)}
            options={[
              { value: 'preview', label: 'PowerShell（-WhatIf 预览）' },
              { value: 'script', label: 'Shell（mv 逐条）' },
            ]}
          />
        </div>
        <ResultBox value={out.script} rows={10} />
        <p className="faint" style={{ margin: '10px 0 0', fontSize: 13 }}>
          PowerShell 那条只包含前缀与替换，编号规则建议用 <span className="mono">Sort-Object</span> 排序后配合 <span className="mono">ForEach-Object</span> 手动生成；先加 <span className="mono">-WhatIf</span> 看结果，确认后再真正执行。
        </p>
      </Panel>

      <Panel title="新旧对照（纯文本）">
        <ResultBox value={out.text || '—'} rows={8} />
      </Panel>
    </ToolLayout>
  )
}
