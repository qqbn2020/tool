import { useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'

const NAME_TABLE = [
  ['alice', '爱丽丝'], ['anna', '安娜'], ['amy', '艾米'], ['andrew', '安德鲁'], ['arthur', '亚瑟'],
  ['bob', '鲍勃'], ['ben', '本'], ['bill', '比尔'], ['bella', '贝拉'], ['bruce', '布鲁斯'],
  ['catherine', '凯瑟琳'], ['chris', '克里斯'], ['clark', '克拉克'], ['cindy', '辛迪'], ['daniel', '丹尼尔'],
  ['david', '大卫'], ['diana', '戴安娜'], ['dora', '朵拉'], ['edward', '爱德华'], ['emma', '艾玛'],
  ['eric', '埃里克'], ['frank', '弗兰克'], ['fiona', '菲奥娜'], ['george', '乔治'], ['grace', '格蕾丝'],
  ['harry', '哈里'], ['helen', '海伦'], ['henry', '亨利'], ['jack', '杰克'], ['james', '詹姆斯'],
  ['jane', '简'], ['jason', '杰森'], ['jennifer', '珍妮弗'], ['john', '约翰'], ['julia', '朱莉娅'],
  ['kevin', '凯文'], ['lily', '莉莉'], ['linda', '琳达'], ['lucy', '露西'], ['mark', '马克'],
  ['mary', '玛丽'], ['michael', '迈克尔'], ['nancy', '南希'], ['nick', '尼克'], ['olivia', '奥利维娅'],
  ['paul', '保罗'], ['peter', '彼得'], ['rachel', '瑞秋'], ['richard', '理查德'], ['robert', '罗伯特'],
  ['rose', '罗斯'], ['sam', '萨姆'], ['sarah', '莎拉'], ['sophia', '索菲娅'], ['steve', '史蒂夫'],
  ['thomas', '托马斯'], ['tom', '汤姆'], ['tony', '托尼'], ['victor', '维克托'], ['william', '威廉'],
  ['york', '约克'], ['zeus', '宙斯'], ['adam', '亚当'], ['alex', '亚历克斯'], ['brown', '布朗'],
]

const SYLLABLES: [string, string][] = [
  ['ai', '艾'], ['ay', '艾'], ['ea', '伊'], ['ee', '伊'], ['ei', '埃'], ['eu', '尤'], ['ie', '伊'],
  ['oa', '奥'], ['oi', '奥'], ['oo', '乌'], ['ou', '欧'], ['ua', '瓦'], ['ue', '尤'], ['ui', '维'], ['au', '奥'],
  ['a', '阿'], ['e', '埃'], ['i', '伊'], ['o', '奥'], ['u', '乌'],
  ['ba', '巴'], ['be', '贝'], ['bi', '比'], ['bo', '博'], ['bu', '布'],
  ['ca', '卡'], ['ce', '塞'], ['ci', '西'], ['co', '科'], ['cu', '库'],
  ['da', '达'], ['de', '德'], ['di', '迪'], ['do', '多'], ['du', '杜'],
  ['fa', '法'], ['fe', '费'], ['fi', '菲'], ['fo', '福'], ['fu', '富'],
  ['ga', '加'], ['ge', '格'], ['gi', '吉'], ['go', '戈'], ['gu', '古'],
  ['ha', '哈'], ['he', '赫'], ['hi', '希'], ['ho', '霍'], ['hu', '胡'],
  ['ja', '贾'], ['je', '杰'], ['ji', '吉'], ['jo', '乔'], ['ju', '朱'],
  ['ka', '卡'], ['ke', '凯'], ['ki', '基'], ['ko', '科'], ['ku', '库'],
  ['la', '拉'], ['le', '勒'], ['li', '利'], ['lo', '洛'], ['lu', '卢'],
  ['ma', '马'], ['me', '梅'], ['mi', '米'], ['mo', '莫'], ['mu', '穆'],
  ['na', '纳'], ['ne', '内'], ['ni', '尼'], ['no', '诺'], ['nu', '努'],
  ['pa', '帕'], ['pe', '佩'], ['pi', '皮'], ['po', '波'], ['pu', '普'],
  ['ra', '拉'], ['re', '雷'], ['ri', '里'], ['ro', '罗'], ['ru', '鲁'],
  ['sa', '萨'], ['se', '塞'], ['si', '西'], ['so', '索'], ['su', '苏'],
  ['ta', '塔'], ['te', '特'], ['ti', '蒂'], ['to', '托'], ['tu', '图'],
  ['va', '瓦'], ['ve', '维'], ['vi', '维'], ['vo', '沃'],
  ['wa', '瓦'], ['we', '韦'], ['wi', '威'], ['wo', '沃'],
  ['ya', '亚'], ['ye', '耶'], ['yo', '约'], ['yu', '尤'],
  ['za', '扎'], ['ze', '泽'], ['zi', '齐'], ['zo', '佐'], ['zu', '祖'],
]

const ENDINGS: Record<string, string> = { n: '恩', r: '尔', s: '斯', t: '特', m: '姆', l: '尔', k: '克', d: '德', x: '克斯' }

const transliterate = (name: string) => {
  const lower = name.toLowerCase().replace(/[^a-z]/g, '')
  const syllables = lower.match(/[^aeiouy]*[aeiouy]+(?:[^aeiouy]*$)?/g) || []
  const out = syllables.map((syllable) => {
    const keys = SYLLABLES.filter(([key]) => syllable.startsWith(key)).sort((a, b) => b[0].length - a[0].length)
    if (keys.length === 0) {
      const ending = ENDINGS[syllable.slice(-1)]
      return ending || syllable
    }
    const [key, char] = keys[0]
    const rest = syllable.slice(key.length)
    if (!rest) return char
    let suffix = ''
    rest.split('').forEach((letter) => {
      suffix += ENDINGS[letter] || ''
    })
    return char + suffix
  })
  return out.join('')
}

export default function NameTranslitTool() {
  const [name, setName] = useState('Alice')
  const [query, setQuery] = useState('')

  const lower = name.trim().toLowerCase()
  const known = NAME_TABLE.filter(([key]) => key === lower).map(([, value]) => value)[0]
  const guessed = transliterate(name)
  const rows = NAME_TABLE.filter(([key, value]) => !query.trim() || key.includes(query.trim().toLowerCase()) || value.includes(query.trim()))

  return (
    <ToolLayout description="常见英文名的通行中文译名速查，不在表里的名字按音节规则给出近似音译">
      <Panel title="音译">
        <div className="row" style={{ gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="输入英文名，例如 Michael"
            aria-label="英文名"
            style={{ padding: '9px 12px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--surface-2)', color: 'var(--text)', width: 240 }}
          />
          <span className="chip">通行译名：{known || '未收录'}</span>
          <span className="chip">规则音译：{guessed || '—'}</span>
        </div>
        <p className="faint" style={{ marginTop: 12, marginBottom: 0, lineHeight: 1.9, fontSize: 12.5 }}>
          表里收录的是约定俗成的译名（例如 John 译「约翰」而不是「约翰」按字母读），正式场合请优先用通行译名。
          规则音译只按音节与常见对应关系拼出近似读法，适合给生僻名字一个参考写法的场景。
        </p>
      </Panel>

      <Panel title="常见英文名对照">
        <div className="row" style={{ gap: 10, marginBottom: 12, flexWrap: 'wrap' }}>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="搜索英文或中文"
            aria-label="搜索名字"
            style={{ padding: '8px 12px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--surface-2)', color: 'var(--text)', width: 220 }}
          />
          <span className="chip">{rows.length} 条</span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 8 }}>
          {rows.map(([key, value]) => (
            <button
              key={key}
              type="button"
              onClick={() => setName(key.charAt(0).toUpperCase() + key.slice(1))}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                gap: 8,
                padding: '7px 10px',
                borderRadius: 8,
                border: '1px solid var(--border)',
                background: key === lower ? 'color-mix(in srgb, var(--accent) 12%, transparent)' : 'var(--surface-2)',
                color: 'var(--text)',
                cursor: 'pointer',
                fontSize: 13,
              }}
            >
              <span style={{ textTransform: 'capitalize' }}>{key}</span>
              <span className="faint">{value}</span>
            </button>
          ))}
        </div>
      </Panel>
    </ToolLayout>
  )
}
