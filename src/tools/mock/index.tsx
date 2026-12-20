import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented, Select } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import styles from './mock.module.css'

type FieldType =
  | 'id' | 'name' | 'phone' | 'email' | 'idcard' | 'bankcard' | 'city' | 'address'
  | 'company' | 'job' | 'int' | 'float' | 'bool' | 'date' | 'timestamp' | 'uuid' | 'sentence' | 'enum'

interface FieldRow {
  id: number
  key: string
  type: FieldType
}

type OutputFormat = 'json' | 'csv'

const TYPE_OPTIONS: { value: FieldType; label: string }[] = [
  { value: 'id', label: '自增 ID' },
  { value: 'name', label: '中文姓名' },
  { value: 'phone', label: '手机号' },
  { value: 'email', label: '邮箱' },
  { value: 'idcard', label: '身份证号' },
  { value: 'bankcard', label: '银行卡号' },
  { value: 'city', label: '城市' },
  { value: 'address', label: '地址' },
  { value: 'company', label: '公司名' },
  { value: 'job', label: '职位' },
  { value: 'int', label: '整数' },
  { value: 'float', label: '小数' },
  { value: 'bool', label: '布尔值' },
  { value: 'date', label: '日期' },
  { value: 'timestamp', label: '时间戳（秒）' },
  { value: 'uuid', label: 'UUID' },
  { value: 'sentence', label: '中文短句' },
  { value: 'enum', label: '枚举值' },
]

const SURNAMES = '王李张刘陈杨黄赵周吴徐孙马朱胡林郭何高罗郑梁谢宋唐许韩冯邓曹彭曾萧田董袁潘蒋蔡余杜叶程苏魏吕丁沈任姚卢傅钟姜崔谭廖范汪陆金石戴贾韦夏邱方侯邹熊孟秦白江阎薛尹段雷黎史龙陶贺顾毛郝龚邵万钱严覃武戚莫孔向汤'
const GIVEN = ['伟', '芳', '娜', '秀英', '敏', '静', '丽', '强', '磊', '军', '洋', '勇', '艳', '杰', '娟', '涛', '明', '超', '霞', '平', '刚', '桂英', '建华', '文博', '子涵', '雨欣', '浩然', '思远']
const CITIES = ['北京市', '上海市', '广州市', '深圳市', '杭州市', '成都市', '武汉市', '西安市', '南京市', '重庆市', '苏州市', '天津市', '长沙市', '郑州市', '青岛市']
const DISTRICTS = ['朝阳区', '海淀区', '浦东新区', '天河区', '南山区', '西湖区', '武侯区', '江岸区', '雁塔区', '鼓楼区', '渝北区', '工业园区']
const STREETS = ['中山路', '人民路', '科技大道', '长江路', '解放大道', '文化路', '金光大道', '创业大街', '滨江路']
const COMPANY_PREFIX = ['星辰', '云图', '智联', '拓维', '天启', '汇通', '优联', '恒信', '锐驰', '博远']
const COMPANY_SUFFIX = ['科技有限公司', '网络科技有限公司', '信息技术有限公司', '电子商务有限公司', '文化传媒有限公司']
const JOBS = ['产品经理', '前端工程师', '后端工程师', '测试工程师', '运营专员', 'UI 设计师', '数据分析师', '销售经理', '项目经理']
const EMAIL_WORDS = ['kite', 'echo', 'nova', 'luna', 'ray', 'ash', 'iris', 'moss', 'pixel', 'stone']
const EMAIL_DOMAINS = ['example.com', 'test.com', 'mail.com', 'demo.cn']
const SENTENCE_PARTS = [
  '本周重点推进接口联调',
  '老站迁移到新框架后性能明显提升',
  '活动页转化率比上周高出一截',
  '数据库慢查询需要加索引',
  '缓存命中率还有优化空间',
  '素材审核流程要再简化一步',
  '移动端适配存在两处错位',
  '定时任务已改为队列执行',
]
const IDCARD_AREAS = ['110101', '310101', '440106', '440304', '330106', '510107', '420102', '610113', '320106', '500112']
const IDCARD_WEIGHTS = [7, 9, 10, 5, 8, 4, 2, 1, 6, 3, 7, 9, 10, 5, 8, 4, 2]
const IDCARD_CHECK = '10X98765432'

function mulberry32(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

type Rng = () => number

const pick = <T,>(rng: Rng, list: readonly T[]): T => list[Math.floor(rng() * list.length)]
const intBetween = (rng: Rng, min: number, max: number): number => min + Math.floor(rng() * (max - min + 1))

function pad(value: number, length = 2): string {
  return String(value).padStart(length, '0')
}

function randomDate(rng: Rng): string {
  const now = Date.now()
  const past = now - intBetween(rng, 0, 730) * 86400000
  const date = new Date(past)
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function randomIdCard(rng: Rng): string {
  const area = pick(rng, IDCARD_AREAS)
  const year = intBetween(rng, 1965, 2004)
  const month = intBetween(rng, 1, 12)
  const day = intBetween(rng, 1, 28)
  const body = `${area}${year}${pad(month)}${pad(day)}${pad(intBetween(rng, 1, 999), 3)}`
  let sum = 0
  for (let index = 0; index < 17; index++) {
    sum += Number(body[index]) * IDCARD_WEIGHTS[index]
  }
  return body + IDCARD_CHECK[sum % 11]
}

function randomBankCard(rng: Rng): string {
  const digits = `6222${Array.from({ length: 11 }, () => intBetween(rng, 0, 9)).join('')}`
  let sum = 0
  for (let index = 0; index < digits.length; index++) {
    let digit = Number(digits[digits.length - 1 - index])
    if (index % 2 === 0) {
      digit *= 2
      if (digit > 9) digit -= 9
    }
    sum += digit
  }
  return digits + String((10 - (sum % 10)) % 10)
}

function randomUuid(rng: Rng): string {
  const hex = '0123456789abcdef'
  let output = ''
  for (let index = 0; index < 36; index++) {
    if (index === 8 || index === 13 || index === 18 || index === 23) output += '-'
    else if (index === 14) output += '4'
    else if (index === 19) output += hex[(Math.floor(rng() * 4) + 8) % 16]
    else output += hex[Math.floor(rng() * 16)]
  }
  return output
}

function makeValue(rng: Rng, type: FieldType, index: number, enumPool: string[]): string | number | boolean {
  switch (type) {
    case 'id':
      return index + 1
    case 'name':
      return `${SURNAMES[Math.floor(rng() * SURNAMES.length)]}${pick(rng, GIVEN)}`
    case 'phone':
      return `1${pick(rng, ['3', '5', '7', '8', '9'])}${Array.from({ length: 9 }, () => intBetween(rng, 0, 9)).join('')}`
    case 'email':
      return `${pick(rng, EMAIL_WORDS)}${intBetween(rng, 1, 999)}@${pick(rng, EMAIL_DOMAINS)}`
    case 'idcard':
      return randomIdCard(rng)
    case 'bankcard':
      return randomBankCard(rng)
    case 'city':
      return pick(rng, CITIES)
    case 'address':
      return `${pick(rng, CITIES)}${pick(rng, DISTRICTS)}${pick(rng, STREETS)}${intBetween(rng, 1, 288)} 号`
    case 'company':
      return `${pick(rng, COMPANY_PREFIX)}${pick(rng, COMPANY_SUFFIX)}`
    case 'job':
      return pick(rng, JOBS)
    case 'int':
      return intBetween(rng, 1, 1000)
    case 'float':
      return Math.round(rng() * 100000) / 100
    case 'bool':
      return rng() > 0.5
    case 'date':
      return randomDate(rng)
    case 'timestamp':
      return Math.floor(Date.now() / 1000) - intBetween(rng, 0, 86400 * 365)
    case 'uuid':
      return randomUuid(rng)
    case 'sentence':
      return pick(rng, SENTENCE_PARTS)
    case 'enum':
      return enumPool.length > 0 ? pick(rng, enumPool) : 'A'
    default:
      return ''
  }
}

function escapeCsv(value: unknown): string {
  const text = String(value ?? '')
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

const DEFAULT_ROWS: FieldRow[] = [
  { id: 1, key: 'id', type: 'id' },
  { id: 2, key: 'name', type: 'name' },
  { id: 3, key: 'phone', type: 'phone' },
  { id: 4, key: 'email', type: 'email' },
  { id: 5, key: 'city', type: 'city' },
  { id: 6, key: 'created_at', type: 'date' },
]

const PRESETS: { label: string; rows: { key: string; type: FieldType }[] }[] = [
  {
    label: '用户列表',
    rows: [
      { key: 'id', type: 'id' },
      { key: 'name', type: 'name' },
      { key: 'phone', type: 'phone' },
      { key: 'email', type: 'email' },
      { key: 'id_card', type: 'idcard' },
      { key: 'city', type: 'city' },
    ],
  },
  {
    label: '订单列表',
    rows: [
      { key: 'order_no', type: 'uuid' },
      { key: 'user_name', type: 'name' },
      { key: 'amount', type: 'float' },
      { key: 'status', type: 'enum' },
      { key: 'created_at', type: 'date' },
    ],
  },
  {
    label: '商品列表',
    rows: [
      { key: 'sku', type: 'uuid' },
      { key: 'title', type: 'sentence' },
      { key: 'price', type: 'float' },
      { key: 'stock', type: 'int' },
      { key: 'on_sale', type: 'bool' },
    ],
  },
]

export default function MockTool() {
  const [rows, setRows] = useState<FieldRow[]>(DEFAULT_ROWS)
  const [count, setCount] = useState('10')
  const [seed, setSeed] = useState('20261220')
  const [format, setFormat] = useState<OutputFormat>('json')
  const [enumText, setEnumText] = useState('待付款,已付款,已发货,已完成,已取消')
  const toast = useToast()

  const enumPool = useMemo(
    () => enumText.split(/[,，\n]/).map((item) => item.trim()).filter(Boolean),
    [enumText],
  )

  const { output, rowsCount } = useMemo(() => {
    const total = Math.min(Math.max(Number(count) || 10, 1), 500)
    const rng = mulberry32(Number(seed) || 1)
    const records = Array.from({ length: total }, (_, index) => {
      const record: Record<string, string | number | boolean> = {}
      for (const row of rows) {
        const key = row.key.trim() || `field_${row.id}`
        record[key] = makeValue(rng, row.type, index, enumPool)
      }
      return record
    })

    if (format === 'csv') {
      const keys = rows.map((row) => row.key.trim() || `field_${row.id}`)
      const lines = [keys.map(escapeCsv).join(',')]
      for (const record of records) {
        lines.push(keys.map((key) => escapeCsv(record[key])).join(','))
      }
      return { output: lines.join('\n'), rowsCount: records.length }
    }

    return { output: JSON.stringify(records, null, 2), rowsCount: records.length }
  }, [rows, count, seed, format, enumPool])

  const updateRow = (id: number, patch: Partial<FieldRow>) => {
    setRows((prev) => prev.map((row) => (row.id === id ? { ...row, ...patch } : row)))
  }

  const download = () => {
    const blob = new Blob([output], { type: format === 'json' ? 'application/json' : 'text/csv' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `mock-data.${format}`
    anchor.click()
    URL.revokeObjectURL(url)
  }

  return (
    <ToolLayout title="Mock 数据生成" description="按字段名和类型批量造测试数据，结果可复制或下载，接口联调、造演示数据都能用">
      <Panel title="生成设置">
        <div className={styles.form}>
          <Field label="生成条数" hint="1 - 500">
            <Input type="number" value={count} onChange={setCount} min={1} max={500} ariaLabel="生成条数" />
          </Field>
          <Field label="随机种子" hint="同种子可复现同一批数据">
            <Input value={seed} onChange={setSeed} ariaLabel="随机种子" />
          </Field>
          <Field label="输出格式">
            <Segmented
              value={format}
              onChange={setFormat}
              options={[
                { value: 'json', label: 'JSON' },
                { value: 'csv', label: 'CSV' },
              ]}
            />
          </Field>
          <Field label="枚举值" hint="供「枚举值」类型字段随机挑选">
            <Input value={enumText} onChange={setEnumText} ariaLabel="枚举值" />
          </Field>
        </div>
      </Panel>

      <Panel
        title="字段配置"
        action={
          <div className="row">
            {PRESETS.map((preset) => (
              <Button
                key={preset.label}
                variant="ghost"
                onClick={() =>
                  setRows(preset.rows.map((row, index) => ({ id: index + 1, key: row.key, type: row.type })))
                }
              >
                {preset.label}
              </Button>
            ))}
            <Button
              onClick={() =>
                setRows((prev) => [
                  ...prev,
                  { id: Date.now(), key: `field_${prev.length + 1}`, type: 'sentence' },
                ])
              }
            >
              添加字段
            </Button>
          </div>
        }
      >
        <div className={styles.fields}>
          {rows.map((row) => (
            <div key={row.id} className={styles.fieldRow}>
              <Input
                value={row.key}
                onChange={(value) => updateRow(row.id, { key: value })}
                placeholder="字段名"
                ariaLabel="字段名"
              />
              <Select
                value={row.type}
                onChange={(value) => updateRow(row.id, { type: value as FieldType })}
                ariaLabel="字段类型"
                options={TYPE_OPTIONS}
              />
              <Button
                variant="ghost"
                onClick={() => setRows((prev) => (prev.length > 1 ? prev.filter((item) => item.id !== row.id) : prev))}
              >
                删除
              </Button>
            </div>
          ))}
        </div>
      </Panel>

      <Panel
        title={`生成结果（${rowsCount} 条）`}
        action={
          <div className="row">
            <Button
              variant="ghost"
              onClick={async () => {
                if (await copyText(output)) toast('已复制生成数据', 'success')
                else toast('复制失败', 'error')
              }}
            >
              复制
            </Button>
            <Button variant="ghost" onClick={download}>
              下载 {format.toUpperCase()}
            </Button>
          </div>
        }
      >
        <ResultBox value={output} rows={16} placeholder="生成的数据会显示在这里…" />
      </Panel>
    </ToolLayout>
  )
}
