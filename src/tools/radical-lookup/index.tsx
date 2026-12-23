import { useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'

const RADICALS = [
  ['1', '一丨丶丿乙亅'],
  ['2', '二亠人儿入八冂冖冫几凵刀力勹匕匚匸十卜卩厂厶又'],
  ['3', '口囗土士夂夊夕大女子宀寸小尢尸屮山巛工己巾干幺广廴廾弋弓彐彡彳'],
  ['4', '心戈戶手支攴文斗斤方无日曰月木欠止歹殳毋比毛氏气水火爪父爻爿片牙牛犬'],
  ['5', '玄玉瓜瓦甘生用田疋疒癶白皮皿目矛矢石示禸禾穴立'],
  ['6', '竹米糸缶网羊羽老而耒耳聿肉臣自至臼舌舛舟艮色艸虍虫血行衣襾'],
  ['7', '見角言谷豆豕豸貝赤走足身車辛辰辵邑酉釆里'],
  ['8', '金長門阜隶隹雨靑非'],
  ['9', '面革韋韭音頁風飛食首香'],
  ['10', '馬骨高髟鬥鬯鬲鬼'],
  ['11', '魚鳥鹵鹿麥麻'],
  ['12', '黃黍黑黹'],
  ['13', '黽鼎鼓鼠'],
  ['14', '鼻齊'],
  ['15', '齒'],
  ['16', '龍龜'],
  ['17', '龠'],
]

const CHARS: { char: string; strokes: number }[] = RADICALS.flatMap(([strokes, list]) =>
  list.split('').map((char) => ({ char, strokes: Number(strokes) })),
)

export default function RadicalLookupTool() {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('全部')

  const found = CHARS.filter((item) => item.char === query.trim())
  const groups = RADICALS.map(([strokes, list]) => ({ strokes: Number(strokes), chars: list.split('') }))
    .filter((group) => filter === '全部' || String(group.strokes) === filter)

  return (
    <ToolLayout description="康熙字典 214 个部首按笔画数速查表，输入一个部首即可查到它的笔画数">
      <Panel title="查笔画">
        <div className="row" style={{ gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="输入一个部首，例如 氵 忄 艹"
            aria-label="部首"
            style={{ padding: '8px 12px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--surface-2)', color: 'var(--text)', width: 240 }}
          />
          {query.trim() && (
            <span className="chip">
              {found.length > 0 ? '「' + query.trim() + '」是 ' + found[0].strokes + ' 画部首' : '不在 214 部首表内'}
            </span>
          )}
          <span className="chip">共 {CHARS.length} 个部首</span>
        </div>
        <div className="row" style={{ gap: 6, marginTop: 12, flexWrap: 'wrap' }}>
          {['全部'].concat(RADICALS.map(([strokes]) => strokes + ' 画')).map((label) => {
            const value = label === '全部' ? '全部' : label.replace(' 画', '')
            return (
              <button
                key={label}
                type="button"
                className="chip"
                onClick={() => setFilter(value)}
                style={{ cursor: 'pointer', borderColor: filter === value ? 'var(--accent)' : undefined, color: filter === value ? 'var(--accent)' : undefined }}
              >
                {label}
              </button>
            )
          })}
        </div>
      </Panel>

      <Panel title="部首表">
        <div className="stack" style={{ gap: 12 }}>
          {groups.map((group) => (
            <div key={group.strokes} className="row" style={{ gap: 10, alignItems: 'flex-start' }}>
              <span className="chip" style={{ minWidth: 62, textAlign: 'center' }}>{group.strokes} 画</span>
              <div className="row" style={{ gap: 6, flexWrap: 'wrap', flex: 1 }}>
                {group.chars.map((char) => (
                  <span
                    key={char}
                    style={{
                      width: 30,
                      height: 30,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      borderRadius: 6,
                      border: '1px solid var(--border)',
                      background: query.trim() && char === query.trim() ? 'var(--accent)' : 'var(--surface-2)',
                      color: query.trim() && char === query.trim() ? '#fff' : 'var(--text)',
                      fontSize: 15,
                    }}
                  >
                    {char}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Panel>

      <Panel title="用法说明">
        <p className="faint" style={{ margin: 0, lineHeight: 1.9, fontSize: 12.5 }}>
          这里列的是《康熙字典》214 部首，现代字典在此基础上做过合并与变形，所以像「氵（水）」「忄（心）」「扌（手）」「艹（艸）」这类偏旁要按原形查。
          查字时先数清部首笔画，再到对应笔画段里找形状相同的那个，就能定位部首。
        </p>
      </Panel>
    </ToolLayout>
  )
}
