import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

// 序号,符号,中文名,原子量,分类
const RAW = `1,H,氢,1.008,非金属;2,He,氦,4.0026,稀有气体;3,Li,锂,6.94,碱金属;4,Be,铍,9.0122,碱土金属;5,B,硼,10.81,类金属;6,C,碳,12.011,非金属;7,N,氮,14.007,非金属;8,O,氧,15.999,非金属;9,F,氟,18.998,卤素;10,Ne,氖,20.180,稀有气体;11,Na,钠,22.990,碱金属;12,Mg,镁,24.305,碱土金属;13,Al,铝,26.982,贫金属;14,Si,硅,28.085,类金属;15,P,磷,30.974,非金属;16,S,硫,32.06,非金属;17,Cl,氯,35.45,卤素;18,Ar,氩,39.95,稀有气体;19,K,钾,39.098,碱金属;20,Ca,钙,40.078,碱土金属;21,Sc,钪,44.956,过渡金属;22,Ti,钛,47.867,过渡金属;23,V,钒,50.942,过渡金属;24,Cr,铬,51.996,过渡金属;25,Mn,锰,54.938,过渡金属;26,Fe,铁,55.845,过渡金属;27,Co,钴,58.933,过渡金属;28,Ni,镍,58.693,过渡金属;29,Cu,铜,63.546,过渡金属;30,Zn,锌,65.38,过渡金属;31,Ga,镓,69.723,贫金属;32,Ge,锗,72.630,类金属;33,As,砷,74.922,类金属;34,Se,硒,78.971,非金属;35,Br,溴,79.904,卤素;36,Kr,氪,83.798,稀有气体;37,Rb,铷,85.468,碱金属;38,Sr,锶,87.62,碱土金属;39,Y,钇,88.906,过渡金属;40,Zr,锆,91.224,过渡金属;41,Nb,铌,92.906,过渡金属;42,Mo,钼,95.95,过渡金属;43,Tc,锝,98,过渡金属;44,Ru,钌,101.07,过渡金属;45,Rh,铑,102.91,过渡金属;46,Pd,钯,106.42,过渡金属;47,Ag,银,107.87,过渡金属;48,Cd,镉,112.41,过渡金属;49,In,铟,114.82,贫金属;50,Sn,锡,118.71,贫金属;51,Sb,锑,121.76,类金属;52,Te,碲,127.60,类金属;53,I,碘,126.90,卤素;54,Xe,氙,131.29,稀有气体;55,Cs,铯,132.91,碱金属;56,Ba,钡,137.33,碱土金属;57,La,镧,138.91,镧系;58,Ce,铈,140.12,镧系;59,Pr,镨,140.91,镧系;60,Nd,钕,144.24,镧系;61,Pm,钷,145,镧系;62,Sm,钐,150.36,镧系;63,Eu,铕,151.96,镧系;64,Gd,钆,157.25,镧系;65,Tb,铽,158.93,镧系;66,Dy,镝,162.50,镧系;67,Ho,钬,164.93,镧系;68,Er,铒,167.26,镧系;69,Tm,铥,168.93,镧系;70,Yb,镱,173.05,镧系;71,Lu,镥,174.97,镧系;72,Hf,铪,178.49,过渡金属;73,Ta,钽,180.95,过渡金属;74,W,钨,183.84,过渡金属;75,Re,铼,186.21,过渡金属;76,Os,锇,190.23,过渡金属;77,Ir,铱,192.22,过渡金属;78,Pt,铂,195.08,过渡金属;79,Au,金,196.97,过渡金属;80,Hg,汞,200.59,过渡金属;81,Tl,铊,204.38,贫金属;82,Pb,铅,207.2,贫金属;83,Bi,铋,208.98,贫金属;84,Po,钋,209,类金属;85,At,砹,210,卤素;86,Rn,氡,222,稀有气体;87,Fr,钫,223,碱金属;88,Ra,镭,226,碱土金属;89,Ac,锕,227,锕系;90,Th,钍,232.04,锕系;91,Pa,镤,231.04,锕系;92,U,铀,238.03,锕系;93,Np,镎,237,锕系;94,Pu,钚,244,锕系;95,Am,镅,243,锕系;96,Cm,锔,247,锕系;97,Bk,锫,247,锕系;98,Cf,锎,251,锕系;99,Es,锿,252,锕系;100,Fm,镄,257,锕系;101,Md,钔,258,锕系;102,No,锘,259,锕系;103,Lr,铹,266,锕系;104,Rf,𬬻,267,过渡金属;105,Db,𬭊,268,过渡金属;106,Sg,𬭳,269,过渡金属;107,Bh,𬭛,270,过渡金属;108,Hs,𬭶,269,过渡金属;109,Mt,鿏,278,过渡金属;110,Ds,𫟼,281,过渡金属;111,Rg,𬬭,282,过渡金属;112,Cn,鿔,285,过渡金属;113,Nh,鿭,286,贫金属;114,Fl,𫓧,289,贫金属;115,Mc,镆,290,贫金属;116,Lv,𫟷,293,贫金属;117,Ts,鿬,294,卤素;118,Og,鿫,294,稀有气体`

const elements = RAW.split(';').map(row => {
  const [z, symbol, name, weight, group] = row.split(',')
  return { z: Number(z), symbol, name, weight: Number(weight), group }
})

const groups = ['全部', '非金属', '碱金属', '碱土金属', '过渡金属', '贫金属', '类金属', '卤素', '稀有气体', '镧系', '锕系']

export default function ElementLookupTool() {
  const [query, setQuery] = useState('')
  const [group, setGroup] = useState('全部')
  const toast = useToast()

  const list = useMemo(() => {
    const q = query.trim().toLowerCase()
    return elements.filter(e => {
      if (group !== '全部' && e.group !== group) return false
      if (!q) return true
      return e.symbol.toLowerCase() === q || e.symbol.toLowerCase().includes(q) || e.name.includes(query.trim()) || String(e.z) === q || e.group.includes(query.trim())
    })
  }, [query, group])

  const text = useMemo(
    () => list.map(e => `${e.z}\t${e.symbol}\t${e.name}\t${e.weight}\t${e.group}`).join('\n'),
    [list],
  )

  return (
    <ToolLayout
      title="元素周期表查询"
      description="查 118 个元素的原子序数、符号、中文名、原子量与分类，支持按序号、符号或中文名搜索。"
    >
      <Panel title="查询">
        <div className="grid2">
          <Field label="关键词" hint="序号 26、符号 Fe、中文「铁」都可以">
            <Input value={query} onChange={setQuery} placeholder="Fe 或 铁 或 26" ariaLabel="关键词" />
          </Field>
        </div>
        <div className="row" style={{ gap: 6, flexWrap: 'wrap', marginTop: 10 }}>
          {groups.map(g => (
            <button
              key={g}
              onClick={() => setGroup(g)}
              className={g === group ? 'chip chip-ok' : 'chip'}
              style={{ cursor: 'pointer', border: '1px solid var(--border)', background: 'transparent', color: 'inherit' }}
            >
              {g}
            </button>
          ))}
        </div>
      </Panel>

      <Panel title={`结果（${list.length} 个）`}>
        <table className="data-table">
          <thead>
            <tr><th>序号</th><th>符号</th><th>中文名</th><th>原子量</th><th>分类</th></tr>
          </thead>
          <tbody>
            {list.map(e => (
              <tr key={e.z}>
                <td className="mono">{e.z}</td>
                <td className="mono">{e.symbol}</td>
                <td>{e.name}</td>
                <td className="mono">{e.weight}</td>
                <td className="faint">{e.group}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      <Panel
        title="表格文本"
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
          <li>原子量按 IUPAC 常用值，带方括号意义的放射性元素取最长寿命同位素质量数。</li>
          <li>104 号以后的元素中文名为生僻字，部分字体可能显示为方框。</li>
          <li>分类中的「镧系」「锕系」按周期表习惯单列，实际多归入过渡金属讨论。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
