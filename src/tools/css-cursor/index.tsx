import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Input } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'

interface CursorItem {
  value: string
  group: string
  note: string
}

const CURSORS: CursorItem[] = [
  { value: 'auto', group: '通用', note: '浏览器自己决定，通常等于 default' },
  { value: 'default', group: '通用', note: '平台默认箭头，不随上下文变化' },
  { value: 'none', group: '通用', note: '完全隐藏光标，视频全屏、自定义光标时用' },
  { value: 'pointer', group: '通用', note: '可点击（悬停出现手型），链接与按钮的标配' },
  { value: 'context-menu', group: '通用', note: '有右键菜单可用' },
  { value: 'help', group: '通用', note: '带问号的箭头，提示可查看帮助' },
  { value: 'progress', group: '状态', note: '程序忙碌，但用户仍能操作' },
  { value: 'wait', group: '状态', note: '程序忙到不能交互，通常配 loading 遮罩' },
  { value: 'not-allowed', group: '状态', note: '禁止操作，禁用按钮建议配 aria-disabled' },
  { value: 'no-drop', group: '拖拽', note: '当前位置不接受放置' },
  { value: 'copy', group: '拖拽', note: '放下即复制（按住 Ctrl 拖拽时系统常用）' },
  { value: 'alias', group: '拖拽', note: '会创建快捷方式 / 别名' },
  { value: 'move', group: '拖拽', note: '可移动，常配拖拽手柄' },
  { value: 'grab', group: '拖拽', note: '可抓取（可拖动区域默认态）' },
  { value: 'grabbing', group: '拖拽', note: '正在抓取（拖拽进行中切换到此值）' },
  { value: 'all-scroll', group: '拖拽', note: '任意方向可滚动，看板、地图常用' },
  { value: 'text', group: '文本', note: '可选文本，文本段落默认值' },
  { value: 'vertical-text', group: '文本', note: '竖排文本可选中' },
  { value: 'crosshair', group: '精确', note: '十字准星，取色、框选、绘图用' },
  { value: 'cell', group: '精确', note: '选中单元格，表格与电子表格用' },
  { value: 'zoom-in', group: '精确', note: '点击放大图片' },
  { value: 'zoom-out', group: '精确', note: '点击缩小图片' },
  { value: 'col-resize', group: '缩放', note: '左右拖动调整列宽' },
  { value: 'row-resize', group: '缩放', note: '上下拖动调整行高' },
  { value: 'ew-resize', group: '缩放', note: '双向水平拉伸' },
  { value: 'ns-resize', group: '缩放', note: '双向垂直拉伸' },
  { value: 'nesw-resize', group: '缩放', note: '右上—左下斜向拉伸' },
  { value: 'nwse-resize', group: '缩放', note: '左上—右下斜向拉伸' },
  { value: 'n-resize', group: '缩放', note: '只有上边可拉伸' },
  { value: 'e-resize', group: '缩放', note: '只有右边可拉伸' },
  { value: 's-resize', group: '缩放', note: '只有下边可拉伸' },
  { value: 'w-resize', group: '缩放', note: '只有左边可拉伸' },
  { value: 'ne-resize', group: '缩放', note: '右上角可拉伸' },
  { value: 'nw-resize', group: '缩放', note: '左上角可拉伸' },
  { value: 'se-resize', group: '缩放', note: '右下角可拉伸，最常用于拖拽改变尺寸' },
  { value: 'sw-resize', group: '缩放', note: '左下角可拉伸' },
]

export default function CssCursorTool() {
  const [query, setQuery] = useState('')
  const toast = useToast()

  const filtered = useMemo(() => {
    const key = query.trim().toLowerCase()
    if (!key) return CURSORS
    return CURSORS.filter(
      (item) =>
        item.value.includes(key) || item.note.includes(key) || item.group.includes(key),
    )
  }, [query])

  const groups = useMemo(() => {
    const map = new Map<string, CursorItem[]>()
    for (const item of filtered) {
      const list = map.get(item.group) ?? []
      list.push(item)
      map.set(item.group, list)
    }
    return [...map.entries()]
  }, [filtered])

  const pick = (value: string) => {
    void copyText(`cursor: ${value};`).then((ok) => {
      toast(ok ? `已复制 cursor: ${value};` : '复制失败，请手动选择', ok ? 'success' : 'error')
    })
  }

  return (
    <ToolLayout
      title="cursor 光标速查"
      description="36 个 cursor 取值全部真机渲染，鼠标移到格子上就能看到效果，点击复制声明"
    >
      <Panel title="筛选">
        <Input value={query} onChange={setQuery} placeholder="输入 cursor 值或用途，如 resize、拖拽、pointer" />
      </Panel>

      {groups.map(([group, list]) => (
        <Panel key={group} title={group} action={<span className="chip">{list.length} 个</span>}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
              gap: 10,
            }}
          >
            {list.map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => pick(item.value)}
                title={item.note}
                style={{
                  cursor: item.value,
                  textAlign: 'left',
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border)',
                  background: 'var(--surface-2)',
                  color: 'var(--text)',
                }}
              >
                <div className="mono" style={{ fontSize: 13 }}>
                  {item.value}
                </div>
                <div className="faint" style={{ fontSize: 11, marginTop: 4, lineHeight: 1.45 }}>
                  {item.note}
                </div>
              </button>
            ))}
          </div>
        </Panel>
      ))}

      <Panel title="使用提示">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>`cursor` 不继承，但会作用于子元素；给拖拽区域设 `grab`、拖拽开始时切 `grabbing` 体验最好。</li>
          <li>禁用状态优先 `not-allowed`；只想让按钮看起来禁用、仍要响应点击时不要用 `pointer-events: none`。</li>
          <li>改尺寸手柄用 `resize` 系列，别用 `move` 冒充——系统会给出方向箭头，用户更容易命中。</li>
          <li>需要自定义图片光标：`cursor: url(cursor.png) 4 4, auto;`，热点坐标必填，末尾要留 `auto` 兜底。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
