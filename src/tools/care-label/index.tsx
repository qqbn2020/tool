import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input } from '../../shared/components/Controls'

interface CareItem {
  group: string
  symbol: string
  meaning: string
  note: string
  risk: string
}

const ITEMS: CareItem[] = [
  { group: '水洗', symbol: '水盆 + 数字', meaning: '最高洗涤温度（数字为 ℃）', note: '30 表示冷水轻柔，40 常温水洗，60 以上多为棉麻耐洗品', risk: '水温超限最容易导致缩水与变形' },
  { group: '水洗', symbol: '水盆 + 一只手', meaning: '只能手洗', note: '水温不超过 40℃，不要搓拧', risk: '机洗会破坏版型与针织结构' },
  { group: '水洗', symbol: '水盆 + ×', meaning: '不可水洗', note: '只能干洗或擦拭', risk: '遇水可能毡化、掉色或失去定型' },
  { group: '水洗', symbol: '水盆 + 一条横线', meaning: '缓和机洗', note: '轻柔程序、低速脱水', risk: '常规程序转速过高会拉长衣物' },
  { group: '漂白', symbol: '三角形', meaning: '可使用任何漂白剂', note: '含氯漂白剂也可', risk: '彩色衣物仍建议先做局部测试' },
  { group: '漂白', symbol: '三角形 + 两条斜线', meaning: '仅可用氧漂（非氯漂）', note: '彩色衣物常用此标', risk: '氯漂会导致发黄、掉色' },
  { group: '漂白', symbol: '三角形 + ×', meaning: '不可漂白', note: '包括氧漂', risk: '羊毛、蚕丝遇漂白剂会受损' },
  { group: '烘干', symbol: '方框 + 圆 + 点', meaning: '可滚筒烘干，点越多温度越高', note: '一个点低温、两个点常规、三个点高温', risk: '高温烘干是缩水的主要来源' },
  { group: '烘干', symbol: '方框 + 圆 + ×', meaning: '不可烘干', note: '需自然晾干', risk: '弹性面料、真丝、羊毛都不耐热烘' },
  { group: '烘干', symbol: '方框 + 圆 + 一条横线', meaning: '低温缓和烘干', note: '配合防皱程序', risk: '过热会硬化纤维手感' },
  { group: '熨烫', symbol: '熨斗 + 点', meaning: '熨烫温度等级', note: '一点 ≤110℃、两点 ≤150℃、三点 ≤200℃', risk: '超过温度会留下亮痕甚至熔孔' },
  { group: '熨烫', symbol: '熨斗 + ×', meaning: '不可熨烫', note: '含氨纶、涂层、绒面常如此', risk: '高温会使弹力纤维永久失弹' },
  { group: '熨烫', symbol: '熨斗 + 两条虚线', meaning: '需垫布或蒸汽熨烫', note: '避免熨斗直接接触面料', risk: '直接接触易产生极光' },
  { group: '专业护理', symbol: '圆圈 + P', meaning: '可干洗，四氯乙烯常规工艺', note: '最常见的干洗标', risk: '并非所有 P 标都耐水，别自行水洗' },
  { group: '专业护理', symbol: '圆圈 + F', meaning: '仅可用石油溶剂干洗', note: '对四氯乙烯敏感', risk: '普通干洗店设备可能不兼容' },
  { group: '专业护理', symbol: '圆圈 + W', meaning: '可专业湿洗', note: '专业水洗设备与工艺', risk: '家用水洗仍可能变形' },
  { group: '专业护理', symbol: '圆圈 + ×', meaning: '不可干洗', note: '只能水洗', risk: '干洗溶剂会溶解涂层或装饰' },
  { group: '专业护理', symbol: '圆圈 + A', meaning: '任何溶剂均可干洗', note: '限制最少', risk: '仍需告知店员污渍成分' },
]

const GROUPS = ['全部', '水洗', '漂白', '烘干', '熨烫', '专业护理']

export default function CareLabelTool() {
  const [query, setQuery] = useState('')
  const [group, setGroup] = useState('全部')

  const list = useMemo(() => {
    const keyword = query.trim()
    return ITEMS.filter(item => group === '全部' || item.group === group).filter(item =>
      keyword ? [item.symbol, item.meaning, item.note, item.risk].some(field => field.includes(keyword)) : true
    )
  }, [query, group])

  return (
    <ToolLayout
      title="衣物洗护标签速查"
      description="洗完才发现缩水？对着标签上的符号逐条核对水洗、漂白、烘干、熨烫和干洗限制"
    >
      <Panel title="筛选">
        <Field label="搜索" hint="可搜「不可漂白」「圆圈」「羊毛」等">
          <Input value={query} onChange={setQuery} placeholder="输入关键词" />
        </Field>
        <div className="row" style={{ flexWrap: 'wrap', gap: 6 }}>
          {GROUPS.map(item => (
            <button
              key={item}
              type="button"
              className={item === group ? 'chip chip-ok' : 'chip'}
              style={{ cursor: 'pointer', border: '1px solid var(--border)' }}
              onClick={() => setGroup(item)}
            >
              {item}
            </button>
          ))}
        </div>
      </Panel>

      <Panel title="符号含义" action={<span className="chip">{list.length} 条</span>}>
        <table className="data-table">
          <thead>
            <tr>
              <th>类别</th>
              <th>符号形态</th>
              <th>含义</th>
              <th>要点</th>
              <th>踩坑风险</th>
            </tr>
          </thead>
          <tbody>
            {list.map(item => (
              <tr key={item.group + item.symbol}>
                <td className="faint">{item.group}</td>
                <td className="mono" style={{ fontSize: 12 }}>{item.symbol}</td>
                <td>{item.meaning}</td>
                <td className="faint">{item.note}</td>
                <td style={{ color: 'var(--warning)', fontSize: 12 }}>{item.risk}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      <Panel title="按面料记">
        <table className="data-table">
          <thead>
            <tr>
              <th>面料</th>
              <th>水洗</th>
              <th>烘干</th>
              <th>熨烫</th>
            </tr>
          </thead>
          <tbody>
            {[
              ['棉', '40℃ 常规，可机洗', '可中温烘干', '两点，微湿时熨最平'],
              ['麻', '40℃ 以下，易皱属正常', '可烘，取出即挂', '三点，需垫布'],
              ['羊毛', '30℃ 羊毛程序或手洗，忌搓', '不可烘干', '垫布蒸汽熨，忌压'],
              ['蚕丝', '冷水手洗，用专用洗涤剂', '不可烘干', '低温垫布，忌喷水'],
              ['涤纶', '40℃ 常规', '低温烘干', '一点，高温易发亮'],
              ['氨纶混纺', '30℃ 轻柔，勿拧', '不可烘干', '不可熨烫'],
            ].map(row => (
              <tr key={row[0]}>
                <td>{row[0]}</td>
                <td className="faint">{row[1]}</td>
                <td className="faint">{row[2]}</td>
                <td className="faint">{row[3]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>符号顺序一般是：水洗 → 漂白 → 烘干 → 熨烫 → 专业护理，按这个顺序读最快。</li>
          <li>「×」压在符号上表示禁止，横线表示「缓和」，点数表示温度档位，记这三条规律即可。</li>
          <li>标签互相冲突时以最保守的那一条为准，例如既写可水洗又写缓和机洗，就按缓和来。</li>
          <li>羊毛、真丝、带涂层或粘合衬的衣物，即便标了可水洗也建议手洗或送洗。</li>
          <li>新买的深色棉织物第一次单独冷水洗，能挡掉大部分掉色烦恼。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
