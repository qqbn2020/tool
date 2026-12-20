import { useCallback, useEffect, useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

interface Entry {
  key: string
  value: string
  size: number
}

const readStore = (store: Storage | null): Entry[] => {
  if (!store) return []
  const entries: Entry[] = []
  for (let i = 0; i < store.length; i++) {
    const key = store.key(i)
    if (key === null) continue
    const value = store.getItem(key) ?? ''
    entries.push({ key, value, size: new Blob([key + value]).size })
  }
  return entries.sort((a, b) => b.size - a.size)
}

export default function StorageInspectorTool() {
  const [scope, setScope] = useState<'local' | 'session'>('local')
  const [entries, setEntries] = useState<Entry[]>([])
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState('')
  const [blocked, setBlocked] = useState(false)
  const toast = useToast()

  const refresh = useCallback(() => {
    try {
      const store = scope === 'local' ? window.localStorage : window.sessionStorage
      const data = readStore(store)
      setEntries(data)
      setBlocked(false)
      if (data.length > 0 && !data.some(item => item.key === selected)) setSelected(data[0].key)
    } catch {
      setBlocked(true)
      setEntries([])
    }
  }, [scope, selected])

  useEffect(() => {
    refresh()
  }, [refresh])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return entries
    return entries.filter(item => item.key.toLowerCase().includes(q) || item.value.toLowerCase().includes(q))
  }, [entries, query])

  const current = entries.find(item => item.key === selected)

  const exportJson = useMemo(() => {
    const object: Record<string, string> = {}
    for (const item of entries) object[item.key] = item.value
    return JSON.stringify(object, null, 2)
  }, [entries])

  const totalSize = entries.reduce((sum, item) => sum + item.size, 0)

  const removeKey = (key: string) => {
    try {
      const store = scope === 'local' ? window.localStorage : window.sessionStorage
      store.removeItem(key)
      toast('已删除该键', 'info')
      refresh()
    } catch {
      toast('删除失败', 'error')
    }
  }

  return (
    <ToolLayout
      title="本地存储查看器"
      description="列出当前站点在 localStorage / sessionStorage 中的键值，按体积排序，可搜索、复制单个值或整体导出 JSON，也支持删除。数据只在你的浏览器里。"
    >
      <Panel
        title="存储"
        action={
          <div className="row" style={{ gap: 8 }}>
            <Button variant="ghost" onClick={refresh}>刷新</Button>
          </div>
        }
      >
        <Segmented
          value={scope}
          onChange={value => setScope(value as 'local' | 'session')}
          options={[
            { value: 'local', label: 'localStorage' },
            { value: 'session', label: 'sessionStorage' },
          ]}
        />
        <div className="faint" style={{ marginTop: 8 }}>
          {blocked
            ? '浏览器禁用了该存储（可能是隐私模式或第三方 iframe 限制）'
            : `${entries.length} 个键，合计 ${(totalSize / 1024).toFixed(1)} KB`}
        </div>
        <div style={{ marginTop: 12 }}>
          <Input value={query} onChange={setQuery} placeholder="按键名或值搜索" ariaLabel="搜索存储键" />
        </div>
      </Panel>

      <Panel title={`键列表（${filtered.length}）`}>
        <table className="data-table">
          <thead>
            <tr>
              <th>键</th>
              <th>大小</th>
              <th>值预览</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(item => (
              <tr
                key={item.key}
                onClick={() => setSelected(item.key)}
                style={{ cursor: 'pointer', background: item.key === selected ? 'var(--surface-3)' : undefined }}
              >
                <td className="mono">{item.key}</td>
                <td className="mono">{item.size} B</td>
                <td className="faint" style={{ maxWidth: 320, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {item.value.slice(0, 80)}
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={3} className="faint">没有匹配的键</td>
              </tr>
            )}
          </tbody>
        </table>
      </Panel>

      {current && (
        <Panel
          title={`值：${current.key}`}
          action={
            <div className="row" style={{ gap: 8 }}>
              <Button
                variant="ghost"
                onClick={() => {
                  void copyText(current.value)
                  toast('已复制值', 'success')
                }}
              >
                复制值
              </Button>
              <Button variant="danger" onClick={() => removeKey(current.key)}>删除</Button>
            </div>
          }
        >
          <ResultBox value={current.value} rows={8} />
        </Panel>
      )}

      <Panel
        title="导出"
        action={
          <Button
            variant="ghost"
            onClick={() => {
              void copyText(exportJson)
              toast('已复制 JSON', 'success')
            }}
          >
            复制 JSON
          </Button>
        }
      >
        <ResultBox value={exportJson} rows={10} />
      </Panel>
    </ToolLayout>
  )
}
