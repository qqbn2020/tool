import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'

const fields: CalcToolProps['fields'] = [
  { key: 'n', label: '正整数 n', def: '360' },
]

const compute: CalcToolProps['compute'] = (v) => {
      const n = Math.floor(v.n)
      if (n < 1) return { rows: [['错误', '请输入正整数']], notes: '' }
      const ds = [] as any[]
      for (let i = 1; i * i <= n; i++) if (n % i === 0) { ds.push(i); if (i !== n / i) ds.push(n / i) }
      ds.sort((a, b) => a - b)
      return {
        rows: [['因数个数', String(ds.length)], ['所有因数', ds.join(', ')], ['是否为质数', ds.length === 2 ? '是' : '否']],
        chips: [`共 ${ds.length} 个因数`],
        notes: ds.length > 40 ? '因数较多，仅展示前若干：' + ds.slice(0, 40).join(', ') + ' …' : '',
      }
    }

export default function Tool() {
  return <CalcTool description='列出一个正整数的所有因数并判断是否为质数。' fields={fields} compute={compute} />
}
