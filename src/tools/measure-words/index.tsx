import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

interface Entry { noun: string; classifiers: string[]; example: string }

const entries: Entry[] = [
  { noun: '马', classifiers: ['匹'], example: '一匹马' },
  { noun: '牛', classifiers: ['头'], example: '一头牛' },
  { noun: '羊', classifiers: ['只', '头'], example: '一只羊' },
  { noun: '鱼', classifiers: ['条', '尾'], example: '一条鱼' },
  { noun: '狗', classifiers: ['只', '条'], example: '一只狗' },
  { noun: '鸟', classifiers: ['只'], example: '一只鸟' },
  { noun: '花', classifiers: ['朵', '枝'], example: '一朵花' },
  { noun: '树', classifiers: ['棵'], example: '一棵树' },
  { noun: '草', classifiers: ['株', '根'], example: '一株草' },
  { noun: '纸张', classifiers: ['张'], example: '一张纸' },
  { noun: '书', classifiers: ['本', '册'], example: '一本书' },
  { noun: '信', classifiers: ['封'], example: '一封信' },
  { noun: '画', classifiers: ['幅'], example: '一幅画' },
  { noun: '照片', classifiers: ['张', '幅'], example: '一张照片' },
  { noun: '桌子', classifiers: ['张'], example: '一张桌子' },
  { noun: '椅子', classifiers: ['把'], example: '一把椅子' },
  { noun: '伞', classifiers: ['把'], example: '一把伞' },
  { noun: '刀', classifiers: ['把'], example: '一把刀' },
  { noun: '钥匙', classifiers: ['把'], example: '一把钥匙' },
  { noun: '枪', classifiers: ['支', '把'], example: '一支枪' },
  { noun: '笔', classifiers: ['支'], example: '一支笔' },
  { noun: '烟', classifiers: ['支', '根'], example: '一支烟' },
  { noun: '蜡烛', classifiers: ['支', '根'], example: '一支蜡烛' },
  { noun: '线', classifiers: ['根', '条'], example: '一根线' },
  { noun: '头发', classifiers: ['根'], example: '一根头发' },
  { noun: '河', classifiers: ['条'], example: '一条河' },
  { noun: '路', classifiers: ['条'], example: '一条路' },
  { noun: '裤子', classifiers: ['条'], example: '一条裤子' },
  { noun: '船', classifiers: ['艘', '条'], example: '一艘船' },
  { noun: '飞机', classifiers: ['架'], example: '一架飞机' },
  { noun: '汽车', classifiers: ['辆'], example: '一辆汽车' },
  { noun: '自行车', classifiers: ['辆'], example: '一辆自行车' },
  { noun: '火车', classifiers: ['列'], example: '一列火车' },
  { noun: '楼', classifiers: ['栋', '幢', '座'], example: '一栋楼' },
  { noun: '桥', classifiers: ['座'], example: '一座桥' },
  { noun: '山', classifiers: ['座'], example: '一座山' },
  { noun: '城市', classifiers: ['座'], example: '一座城市' },
  { noun: '房子', classifiers: ['间', '套', '栋'], example: '一间房子' },
  { noun: '教室', classifiers: ['间'], example: '一间教室' },
  { noun: '窗户', classifiers: ['扇'], example: '一扇窗户' },
  { noun: '门', classifiers: ['扇'], example: '一扇门' },
  { noun: '镜子', classifiers: ['面'], example: '一面镜子' },
  { noun: '旗', classifiers: ['面'], example: '一面旗' },
  { noun: '墙', classifiers: ['堵', '面'], example: '一堵墙' },
  { noun: '砖', classifiers: ['块'], example: '一块砖' },
  { noun: '石头', classifiers: ['块'], example: '一块石头' },
  { noun: '糖', classifiers: ['块', '颗'], example: '一块糖' },
  { noun: '巧克力', classifiers: ['块', '盒'], example: '一块巧克力' },
  { noun: '手表', classifiers: ['块', '只'], example: '一块手表' },
  { noun: '布', classifiers: ['块', '匹'], example: '一块布' },
  { noun: '米', classifiers: ['粒'], example: '一粒米' },
  { noun: '沙子', classifiers: ['粒'], example: '一粒沙子' },
  { noun: '珍珠', classifiers: ['颗'], example: '一颗珍珠' },
  { noun: '星星', classifiers: ['颗'], example: '一颗星星' },
  { noun: '牙', classifiers: ['颗'], example: '一颗牙' },
  { noun: '药', classifiers: ['片', '粒'], example: '一片药' },
  { noun: '西瓜', classifiers: ['个', '块'], example: '一个西瓜' },
  { noun: '苹果', classifiers: ['个'], example: '一个苹果' },
  { noun: '香蕉', classifiers: ['根', '串'], example: '一根香蕉' },
  { noun: '葡萄', classifiers: ['串', '颗'], example: '一串葡萄' },
  { noun: '水', classifiers: ['杯', '瓶', '滴'], example: '一杯水' },
  { noun: '酒', classifiers: ['瓶', '杯', '盅'], example: '一瓶酒' },
  { noun: '咖啡', classifiers: ['杯'], example: '一杯咖啡' },
  { noun: '饭', classifiers: ['顿', '碗'], example: '一顿饭' },
  { noun: '菜', classifiers: ['道', '个'], example: '一道菜' },
  { noun: '汤', classifiers: ['碗', '锅'], example: '一碗汤' },
  { noun: '戏', classifiers: ['出'], example: '一出戏' },
  { noun: '电影', classifiers: ['部'], example: '一部电影' },
  { noun: '小说', classifiers: ['部', '本'], example: '一部小说' },
  { noun: '诗', classifiers: ['首'], example: '一首诗' },
  { noun: '歌', classifiers: ['首'], example: '一首歌' },
  { noun: '话', classifiers: ['句'], example: '一句话' },
  { noun: '事情', classifiers: ['件'], example: '一件事' },
  { noun: '衣服', classifiers: ['件', '套'], example: '一件衣服' },
  { noun: '礼物', classifiers: ['份', '件'], example: '一份礼物' },
  { noun: '报纸', classifiers: ['份', '张'], example: '一份报纸' },
  { noun: '工作', classifiers: ['份', '项'], example: '一份工作' },
  { noun: '钱', classifiers: ['笔'], example: '一笔钱' },
  { noun: '账', classifiers: ['笔'], example: '一笔账' },
  { noun: '生意', classifiers: ['桩', '笔'], example: '一桩生意' },
  { noun: '会议', classifiers: ['场', '次'], example: '一场会议' },
  { noun: '比赛', classifiers: ['场'], example: '一场比赛' },
  { noun: '雨', classifiers: ['场'], example: '一场雨' },
  { noun: '雪', classifiers: ['场'], example: '一场雪' },
  { noun: '梦', classifiers: ['场', '个'], example: '一场梦' },
  { noun: '云', classifiers: ['朵'], example: '一朵云' },
]

export default function MeasureWordsTool() {
  const [query, setQuery] = useState('')
  const toast = useToast()

  const list = useMemo(() => {
    const q = query.trim()
    if (!q) return entries
    return entries.filter(e => e.noun.includes(q) || e.classifiers.some(c => c.includes(q)) || e.example.includes(q))
  }, [query])

  const text = useMemo(() => list.map(e => `${e.noun}：${e.classifiers.join(' / ')}（${e.example}）`).join('\n'), [list])

  return (
    <ToolLayout
      title="中文量词搭配查询"
      description="查常见名词该用什么量词，支持按名词、量词或例句反查，写文案与校对时很实用。"
    >
      <Panel title="查询">
        <Field label="关键词" hint="名词或量词都可以，如「鱼」「匹」「把」">
          <Input value={query} onChange={setQuery} placeholder="例如：纸" ariaLabel="关键词" />
        </Field>
      </Panel>

      <Panel title={`结果（${list.length} 条）`}>
        <table className="data-table">
          <thead>
            <tr><th>名词</th><th>常用量词</th><th>示例</th></tr>
          </thead>
          <tbody>
            {list.map(e => (
              <tr key={e.noun}>
                <td>{e.noun}</td>
                <td className="mono">{e.classifiers.join(' / ')}</td>
                <td className="faint">{e.example}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      <Panel
        title="对照文本"
        action={
          <Button
            onClick={() => {
              void copyText(text)
              toast('已复制', 'success')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={text} rows={12} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>同一名词可能有多个量词，语义侧重不同：「一条鱼」看形体，「一尾鱼」更书面、多用于计数鱼苗。</li>
          <li>量词也有地域与行业习惯差异，菜谱里的「一道菜」与「一个菜」都可接受。</li>
          <li>覆盖 80 余个高频名词，超出范围请按「形状 / 容器 / 动作」三原则推断。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
