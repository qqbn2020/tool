// 第二批：财务商业 + 单位换算 + 时间 + 生活健康 计算类
export const tools = [
  // ===== 三十 财务与商业计算 =====
  {
    id: 'loan-monthly', name: '贷款月供计算器', category: '生活', icon: 'bank', color: '#be185d',
    description: '等额本息/等额本金计算月供、总利息与还款总额。',
    keywords: ['贷款', '月供', '等额本息', '等额本金', '房贷'],
    kind: 'calc',
    fields: [
      { key: 'P', label: '贷款本金', def: '1000000', unit: '元' },
      { key: 'annual', label: '年利率', def: '4.2', unit: '%' },
      { key: 'years', label: '贷款年限', def: '30', unit: '年' },
      { key: 'mode', label: '还款方式', def: 'equal', options: [{ value: 'equal', label: '等额本息' }, { value: 'principal', label: '等额本金' }] },
    ],
    compute: (v, raw) => {
      const n = Math.round(v.years * 12), mr = v.annual / 100 / 12
      if (n <= 0) return { rows: [['错误', '年限须大于 0']], notes: '' }
      if (raw.mode === 'principal') {
        const first = v.P / n + v.P * mr
        const last = v.P / n + (v.P / n) * mr
        const total = v.P * mr * (n + 1) / 2
        return { rows: [['首月月供', f2(first)], ['末月月供', f2(last)], ['每月递减', f2(v.P * mr / n)], ['总利息', f2(total)], ['还款总额', f2(v.P + total)]], chips: [`首月 ${f2(first)}`], notes: '等额本金：每月还固定本金，利息逐月递减。' }
      }
      const m = pmt(v.P, mr, n)
      const total = m * n - v.P
      return { rows: [['每月月供', f2(m)], ['还款月数', String(n)], ['总利息', f2(total)], ['还款总额', f2(m * n)]], chips: [`月供 ${f2(m)}`], notes: '等额本息：每月还款额固定。' }
    },
  },
  {
    id: 'early-repay', name: '提前还款计算器', category: '生活', icon: 'bank', color: '#be185d',
    description: '比较提前还款后缩短期限与减少月供两种方案。',
    keywords: ['提前还款', '房贷', '缩短期限', '减少月供'],
    kind: 'calc',
    fields: [
      { key: 'P', label: '剩余本金', def: '800000', unit: '元' },
      { key: 'annual', label: '年利率', def: '4.2', unit: '%' },
      { key: 'paid', label: '已还月数', def: '60', unit: '月' },
      { key: 'years', label: '原总年限', def: '30', unit: '年' },
      { key: 'extra', label: '提前还款额', def: '100000', unit: '元' },
    ],
    compute: (v) => {
      const n = Math.round(v.years * 12) - v.paid, mr = v.annual / 100 / 12
      if (n <= 0 || v.P <= 0) return { rows: [['错误', '参数不合法']], notes: '' }
      const oldM = pmt(v.P, mr, n)
      const remain = Math.max(0, v.P - v.extra)
      const mShort = pmt(remain, mr, n)
      const saveInterest = (v.extra) * mr
      return {
        rows: [
          ['原月供', f2(oldM)], ['剩余期数', String(n)],
          ['方案A 缩短期限后月供', f2(mShort)],
          ['方案A 预计节省利息', f2(saveInterest * n / 2)],
          ['方案B 减少月供后新本金', f2(remain)],
          ['每月少还约', f2(oldM - mShort)],
        ],
        chips: [`原月供 ${f2(oldM)}`],
        notes: '粗略估算：方案A 保持月供、缩短年限省息更多；方案B 降低月供、期限不变。实际以银行重算为准。',
      }
    },
  },
  {
    id: 'simple-compound', name: '单利与复利对比器', category: '生活', icon: 'chart', color: '#be185d',
    description: '同一笔本金在单利与复利下的收益对比。',
    keywords: ['单利', '复利', '收益', '利息', '对比'],
    kind: 'calc',
    fields: [
      { key: 'P', label: '本金', def: '100000', unit: '元' },
      { key: 'rate', label: '年利率', def: '5', unit: '%' },
      { key: 'years', label: '年数', def: '10', unit: '年' },
    ],
    compute: (v) => {
      const R = v.rate / 100, t = v.years
      const simple = v.P * (1 + R * t)
      const compound = v.P * Math.pow(1 + R, t)
      return {
        rows: [
          ['单利本息', f2(simple)], ['单利利息', f2(simple - v.P)],
          ['复利本息', f2(compound)], ['复利利息', f2(compound - v.P)],
          ['复利多收益', f2(compound - simple)],
        ],
        chips: [`复利 ${f2(compound)}`],
        notes: '复利按年复利计算，长期差距随年限与利率增大。',
      }
    },
  },
  {
    id: 'inflation-power', name: '通胀购买力计算器', category: '生活', icon: 'coins', color: '#be185d',
    description: '计算通胀下未来金额的实际购买力。',
    keywords: ['通胀', '购买力', '贬值', '实际价值'],
    kind: 'calc',
    fields: [
      { key: 'amt', label: '金额', def: '1000000', unit: '元' },
      { key: 'rate', label: '年通胀率', def: '3', unit: '%' },
      { key: 'years', label: '年数', def: '20', unit: '年' },
    ],
    compute: (v) => {
      const factor = Math.pow(1 + v.rate / 100, v.years)
      const real = v.amt / factor
      return {
        rows: [
          ['未来名义金额', f2(v.amt)],
          ['累计通胀倍数', r(factor, 4)],
          ['折合今天购买力', f2(real)],
          ['购买力损失', f2(v.amt - real)],
        ],
        chips: [`购买力 ${f2(real)}`],
      }
    },
  },
  {
    id: 'apr-irr', name: '信用卡分期利率换算器', category: '生活', icon: 'bank', color: '#be185d',
    description: '把分期手续费率换算为实际年化利率(IRR 近似)。',
    keywords: ['信用卡', '分期', '手续费', '年化利率', 'IRR'],
    kind: 'calc',
    fields: [
      { key: 'P', label: '分期本金', def: '12000', unit: '元' },
      { key: 'fee', label: '每期手续费率', def: '0.6', unit: '%' },
      { key: 'n', label: '期数', def: '12', unit: '期' },
    ],
    compute: (v) => {
      const feePer = v.P * v.fee / 100
      const totalFee = feePer * v.n
      const approxApr = (2 * v.n * feePer / (v.P * (v.n + 1))) * 12
      return {
        rows: [
          ['每期手续费', f2(feePer)], ['总手续费', f2(totalFee)],
          ['每期还款', f2(v.P / v.n + feePer)],
          ['实际年化(近似)', pct(approxApr, 2)],
        ],
        chips: [`年化约 ${pct(approxApr, 1)}`],
        notes: '近似公式 IRR≈2·n·费/(本金·(n+1))·12，实际以银行为准。',
      }
    },
  },
  {
    id: 'bonus-tax', name: '年终奖计税对比器', category: '生活', icon: 'bank', color: '#be185d',
    description: '按全年一次性奖金政策计算年终奖个税。',
    keywords: ['年终奖', '个税', '奖金', '计税'],
    kind: 'calc',
    fields: [
      { key: 'bonus', label: '年终奖金额', def: '100000', unit: '元' },
      { key: 'salary', label: '月薪(判断阈值用)', def: '10000', unit: '元' },
    ],
    compute: (v) => {
      const brackets = [
        [3000, 0.03, 0], [12000, 0.1, 210], [25000, 0.2, 1410], [35000, 0.25, 2660],
        [55000, 0.3, 4410], [80000, 0.35, 7160], [Infinity, 0.45, 15160],
      ]
      const m = v.bonus / 12
      let rate = 0.45, quick = 15160
      for (const [cap, rr, qq] of brackets) if (m <= cap) { rate = rr; quick = qq; break }
      const tax = v.bonus * rate - quick
      return {
        rows: [
          ['奖金 ÷ 12', f2(m)], ['适用税率', pct(rate, 0)], ['速算扣除数', f2(quick)],
          ['应缴个税', f2(Math.max(0, tax))], ['税后到手', f2(v.bonus - Math.max(0, tax))],
        ],
        chips: [`税 ${f2(Math.max(0, tax))}`],
        notes: '按 2019 起全年一次性奖金单独计税方法估算，具体以税务机关规定为准。',
      }
    },
  },
  {
    id: 'invoice-tax', name: '发票税额计算器', category: '生活', icon: 'file', color: '#be185d',
    description: '含税价与不含税价、增值税额互算。',
    keywords: ['发票', '增值税', '税额', '含税价'],
    kind: 'calc',
    fields: [
      { key: 'amt', label: '金额', def: '1130', unit: '元' },
      { key: 'rate', label: '税率', def: '13', unit: '%' },
      { key: 'type', label: '金额类型', def: 'with', options: [{ value: 'with', label: '含税价' }, { value: 'without', label: '不含税价' }] },
    ],
    compute: (v, raw) => {
      const R = v.rate / 100
      if (raw.type === 'with') {
        const net = v.amt / (1 + R), tax = v.amt - net
        return { rows: [['含税价', f2(v.amt)], ['不含税价', f2(net)], ['税额', f2(tax)]], chips: [`税额 ${f2(tax)}`] }
      }
      const tax = v.amt * R
      return { rows: [['不含税价', f2(v.amt)], ['税额', f2(tax)], ['含税价', f2(v.amt + tax)]], chips: [`含税 ${f2(v.amt + tax)}`] }
    },
  },
  {
    id: 'margin-markup', name: '毛利率与加价率换算器', category: '生活', icon: 'chart', color: '#be185d',
    description: '成本、售价、毛利率、加价率之间互算。',
    keywords: ['毛利率', '加价率', '成本', '售价', '利润'],
    kind: 'calc',
    fields: [
      { key: 'cost', label: '成本', def: '60', unit: '元' },
      { key: 'price', label: '售价', def: '100', unit: '元' },
    ],
    compute: (v) => {
      const profit = v.price - v.cost
      const gross = v.price > 0 ? profit / v.price : 0
      const markup = v.cost > 0 ? profit / v.cost : 0
      return {
        rows: [
          ['毛利', f2(profit)], ['毛利率', pct(gross, 2)], ['加价率', pct(markup, 2)],
          ['保本售价', f2(v.cost)],
        ],
        chips: [`毛利率 ${pct(gross, 1)}`],
        notes: '毛利率=毛利/售价，加价率=毛利/成本，两者不同。',
      }
    },
  },
  {
    id: 'break-even', name: '盈亏平衡点计算器', category: '生活', icon: 'chart', color: '#be185d',
    description: '计算保本销量与目标利润所需销量。',
    keywords: ['盈亏平衡', '保本', '固定成本', '销量'],
    kind: 'calc',
    fields: [
      { key: 'fixed', label: '固定成本', def: '10000', unit: '元' },
      { key: 'price', label: '单价', def: '50', unit: '元' },
      { key: 'vc', label: '单位变动成本', def: '30', unit: '元' },
      { key: 'target', label: '目标利润', def: '5000', unit: '元' },
    ],
    compute: (v) => {
      const cm = v.price - v.vc
      if (cm <= 0) return { rows: [['错误', '单价须大于单位变动成本']], notes: '' }
      return {
        rows: [
          ['单位贡献毛利', f2(cm)],
          ['保本销量', r(Math.ceil(v.fixed / cm), 0) + ' 件'],
          ['目标利润销量', r(Math.ceil((v.fixed + v.target) / cm), 0) + ' 件'],
          ['保本销售额', f2(Math.ceil(v.fixed / cm) * v.price)],
        ],
        chips: [`保本 ${Math.ceil(v.fixed / cm)} 件`],
      }
    },
  },
  {
    id: 'npv-irr', name: 'NPV 与 IRR 计算器', category: '生活', icon: 'chart', color: '#be185d',
    description: '按现金流计算净现值与内部收益率(二分法)。',
    keywords: ['NPV', 'IRR', '净现值', '现金流', '投资'],
    kind: 'calc',
    fields: [
      { key: 'cf', label: '现金流(第0期起，逗号分隔)', def: '-1000,300,400,500' },
      { key: 'rate', label: '折现率', def: '10', unit: '%' },
    ],
    compute: (v, raw) => {
      const xs = parseNums(raw.cf.replace(/,/g, ' '))
      if (xs.length < 2) return { rows: [['错误', '请输入至少两期现金流']], notes: '' }
      const R = v.rate / 100
      const npv = xs.reduce((a, c, i) => a + c / Math.pow(1 + R, i), 0)
      let lo = -0.9, hi = 10
      for (let i = 0; i < 200; i++) {
        const mid = (lo + hi) / 2
        const val = xs.reduce((a, c, k) => a + c / Math.pow(1 + mid, k), 0)
        if (val > 0) lo = mid; else hi = mid
      }
      const irr = (lo + hi) / 2
      return {
        rows: [['期数', String(xs.length)], ['净现值 NPV', f2(npv)], ['内部收益率 IRR', pct(irr, 2)], ['折现率', pct(R, 2)]],
        chips: [`NPV ${f2(npv)}`],
        notes: 'IRR 用二分法求解，现金流需含至少一负一正值。',
      }
    },
  },
  {
    id: 'savings-goal', name: '储蓄目标计算器', category: '生活', icon: 'coins', color: '#be185d',
    description: '计算达成储蓄目标所需时间或每月存款。',
    keywords: ['储蓄', '目标', '存款', '时间'],
    kind: 'calc',
    fields: [
      { key: 'goal', label: '目标金额', def: '100000', unit: '元' },
      { key: 'have', label: '现有存款', def: '20000', unit: '元' },
      { key: 'monthly', label: '每月存款', def: '2000', unit: '元' },
      { key: 'rate', label: '年化收益率', def: '2', unit: '%' },
    ],
    compute: (v) => {
      const need = Math.max(0, v.goal - v.have), mr = v.rate / 100 / 12
      let bal = v.have, months = 0
      while (bal < v.goal && months < 1200 && v.monthly > 0) { bal = bal * (1 + mr) + v.monthly; months++ }
      const noInterest = v.monthly > 0 ? Math.ceil(need / v.monthly) : 0
      return {
        rows: [
          ['还需储蓄', f2(need)],
          ['不考虑收益所需月数', String(noInterest)],
          ['考虑收益所需月数', v.monthly > 0 ? String(months) : '无法达成'],
          ['预计达成时间', v.monthly > 0 ? r(months / 12, 1) + ' 年' : '—'],
        ],
        chips: [`约 ${r(months / 12, 1)} 年`],
      }
    },
  },
  {
    id: 'debt-snowball', name: '债务雪球/雪崩规划器', category: '生活', icon: 'bank', color: '#be185d',
    description: '对比雪球法(先还小额)与雪崩法(先还高息)的还款顺序。',
    keywords: ['债务', '雪球', '雪崩', '还款顺序'],
    kind: 'calc',
    fields: [
      { key: 'debts', label: '债务(金额:利率%，逗号分隔)', def: '5000:18,20000:6,8000:12' },
      { key: 'budget', label: '每月还款预算', def: '3000', unit: '元' },
    ],
    compute: (v, raw) => {
      const list = raw.debts.split(/[,，]/).map((s) => s.split(/[:：]/)).filter((a) => a.length >= 2)
        .map((a) => ({ amt: Number(a[0]), rate: Number(a[1]) / 100 })).filter((d) => Number.isFinite(d.amt) && d.amt > 0)
      if (!list.length) return { rows: [['错误', '请按 金额:利率 格式输入']], notes: '' }
      const snow = [...list].sort((a, b) => a.amt - b.amt).map((d) => `${f2(d.amt)}(${pct(d.rate, 0)})`).join(' → ')
      const ava = [...list].sort((a, b) => b.rate - a.rate).map((d) => `${f2(d.amt)}(${pct(d.rate, 0)})`).join(' → ')
      const total = list.reduce((a, d) => a + d.amt, 0)
      return {
        rows: [
          ['债务总数', String(list.length)], ['债务合计', f2(total)],
          ['雪球法顺序(先小)', snow], ['雪崩法顺序(先高息)', ava],
          ['按预算理论月数', r(Math.ceil(total / v.budget), 0) + ' 月(不计息)'],
        ],
        chips: [`共 ${list.length} 笔`],
        notes: '雪球法心理激励强，雪崩法总利息通常更低。',
      }
    },
  },
  {
    id: 'rent-yield', name: '房租收益率计算器', category: '生活', icon: 'bank', color: '#be185d',
    description: '计算房产租金回报率与回本年限。',
    keywords: ['房租', '收益率', '回报率', '房产'],
    kind: 'calc',
    fields: [
      { key: 'price', label: '房产总价', def: '2000000', unit: '元' },
      { key: 'rent', label: '月租金', def: '6000', unit: '元' },
      { key: 'cost', label: '年持有成本', def: '5000', unit: '元' },
    ],
    compute: (v) => {
      const annual = v.rent * 12 - v.cost
      const gross = v.rent * 12 / v.price
      const net = annual / v.price
      return {
        rows: [
          ['年租金收入', f2(v.rent * 12)], ['年净收益', f2(annual)],
          ['毛收益率', pct(gross, 2)], ['净收益率', pct(net, 2)],
          ['回本年限(净)', net > 0 ? r(1 / net, 1) + ' 年' : '—'],
        ],
        chips: [`净回报 ${pct(net, 2)}`],
      }
    },
  },
  {
    id: 'secondhand-tax', name: '二手房税费估算器', category: '生活', icon: 'bank', color: '#be185d',
    description: '估算二手房交易契税、增值税与个税。',
    keywords: ['二手房', '契税', '增值税', '个税', '税费'],
    kind: 'calc',
    fields: [
      { key: 'price', label: '成交价', def: '2000000', unit: '元' },
      { key: 'area', label: '建筑面积', def: '100', unit: '㎡' },
      { key: 'first', label: '是否首套', def: 'yes', options: [{ value: 'yes', label: '首套' }, { value: 'no', label: '二套' }] },
      { key: 'years', label: '满几年', def: '2', options: [{ value: '0', label: '不满2年' }, { value: '2', label: '满2年' }, { value: '5', label: '满5年' }] },
    ],
    compute: (v, raw) => {
      const deed = v.price * (raw.first === 'yes' ? (v.area <= 90 ? 0.01 : 0.015) : 0.02)
      const vat = raw.years === '0' ? v.price / 1.05 * 0.05 : 0
      const iit = raw.years === '5' ? 0 : v.price * 0.01
      const total = deed + vat + iit
      return {
        rows: [
          ['契税', f2(deed)], ['增值税及附加', f2(vat)], ['个人所得税', f2(iit)],
          ['税费合计(买方+卖方)', f2(total)],
        ],
        chips: [`合计约 ${f2(total)}`],
        notes: '按常见政策粗略估算，各地税率与征收方式不同，实际以当地规定为准。',
      }
    },
  },
  {
    id: 'budget-allocate', name: '预算分配器', category: '生活', icon: 'coins', color: '#be185d',
    description: '按月收入按 50/30/20 等比例分配预算。',
    keywords: ['预算', '分配', '50/30/20', '收支'],
    kind: 'calc',
    fields: [
      { key: 'income', label: '月收入', def: '15000', unit: '元' },
      { key: 'model', label: '分配模型', def: '532', options: [{ value: '532', label: '50/30/20' }, { value: '631', label: '60/30/10' }, { value: '443', label: '40/40/20' }] },
    ],
    compute: (v, raw) => {
      const p = raw.model === '631' ? [0.6, 0.3, 0.1] : raw.model === '443' ? [0.4, 0.4, 0.2] : [0.5, 0.3, 0.2]
      return {
        rows: [
          ['必要开支', f2(v.income * p[0])], ['想要开支', f2(v.income * p[1])],
          ['储蓄/投资', f2(v.income * p[2])], ['合计', f2(v.income)],
        ],
        chips: [`存 ${f2(v.income * p[2])}`],
      }
    },
  },
  {
    id: 'unit-price', name: '单价对比器', category: '生活', icon: 'coins', color: '#be185d',
    description: '按单位价格对比不同规格商品哪个更划算。',
    keywords: ['单价', '比价', '性价比', '规格'],
    kind: 'calc',
    fields: [
      { key: 'p1', label: '商品1 价格', def: '30' }, { key: 'q1', label: '商品1 数量', def: '500', unit: 'g' },
      { key: 'p2', label: '商品2 价格', def: '45' }, { key: 'q2', label: '商品2 数量', def: '1', unit: 'kg' },
    ],
    compute: (v) => {
      const u1 = v.q1 > 0 ? v.p1 / v.q1 : 0
      const u2 = v.q2 > 0 ? v.p2 / v.q2 : 0
      const winner = u1 < u2 ? '商品1' : u2 < u1 ? '商品2' : '相同'
      return {
        rows: [['商品1 单价', f2(u1)], ['商品2 单价', f2(u2)], ['更划算', winner]],
        chips: [winner],
        notes: '注意统一数量单位(如都换算为克或千克)后再比较。',
      }
    },
  },
  {
    id: 'order-profit', name: '订单利润计算器', category: '生活', icon: 'coins', color: '#be185d',
    description: '计算单个订单的毛利、净利润与利润率。',
    keywords: ['订单', '利润', '毛利', '利润率'],
    kind: 'calc',
    fields: [
      { key: 'rev', label: '销售收入', def: '200', unit: '元' },
      { key: 'cost', label: '商品成本', def: '120', unit: '元' },
      { key: 'ship', label: '运费', def: '10', unit: '元' },
      { key: 'fee', label: '平台/手续费', def: '10', unit: '元' },
    ],
    compute: (v) => {
      const totalCost = v.cost + v.ship + v.fee
      const profit = v.rev - totalCost
      return {
        rows: [['总成本', f2(totalCost)], ['净利润', f2(profit)], ['利润率', pct(v.rev > 0 ? profit / v.rev : 0, 2)]],
        chips: [`利润 ${f2(profit)}`],
      }
    },
  },
  {
    id: 'pricing', name: '定价建议器', category: '生活', icon: 'coins', color: '#be185d',
    description: '按目标毛利率反推建议售价。',
    keywords: ['定价', '售价', '毛利率', '加价'],
    kind: 'calc',
    fields: [
      { key: 'cost', label: '成本', def: '60', unit: '元' },
      { key: 'margin', label: '目标毛利率', def: '40', unit: '%' },
    ],
    compute: (v) => {
      const m = clamp(v.margin / 100, 0, 0.99)
      const price = v.cost / (1 - m)
      return {
        rows: [['建议售价', f2(price)], ['毛利', f2(price - v.cost)], ['加价率', pct((price - v.cost) / v.cost, 2)]],
        chips: [`售价 ${f2(price)}`],
        notes: '售价 = 成本 ÷ (1 − 目标毛利率)。',
      }
    },
  },
  {
    id: 'depreciation', name: '折旧计算器', category: '生活', icon: 'chart', color: '#be185d',
    description: '直线法与余额递减法计算资产折旧。',
    keywords: ['折旧', '直线法', '余额递减', '资产'],
    kind: 'calc',
    fields: [
      { key: 'cost', label: '资产原值', def: '100000', unit: '元' },
      { key: 'salvage', label: '残值', def: '10000', unit: '元' },
      { key: 'years', label: '使用年限', def: '10', unit: '年' },
      { key: 'year', label: '查看第几年', def: '3', unit: '年' },
    ],
    compute: (v) => {
      if (v.years <= 0) return { rows: [['错误', '年限须大于 0']], notes: '' }
      const straight = (v.cost - v.salvage) / v.years
      const rate = 2 / v.years
      const y = Math.min(Math.max(1, Math.round(v.year)), Math.round(v.years))
      const declining = v.cost * Math.pow(1 - rate, y - 1) * rate
      return {
        rows: [['年折旧(直线法)', f2(straight)], ['直线法账面价值', f2(v.cost - straight * y)], [`第${y}年折旧(双倍余额递减)`, f2(declining)]],
        chips: [`直线 ${f2(straight)}/年`],
      }
    },
  },
  {
    id: 'payback', name: '投资回收期计算器', category: '生活', icon: 'chart', color: '#be185d',
    description: '根据初始投资与年现金流计算回收期。',
    keywords: ['回收期', '投资', '回本', '现金流'],
    kind: 'calc',
    fields: [
      { key: 'invest', label: '初始投资', def: '500000', unit: '元' },
      { key: 'annual', label: '年净现金流', def: '80000', unit: '元' },
    ],
    compute: (v) => {
      if (v.annual <= 0) return { rows: [['错误', '年现金流须大于 0']], notes: '' }
      return {
        rows: [['静态回收期', r(v.invest / v.annual, 2) + ' 年'], ['年回报率', pct(v.annual / v.invest, 2)]],
        chips: [`${r(v.invest / v.annual, 1)} 年回本`],
      }
    },
  },
  {
    id: 'income-tax', name: '工资到手计算器', category: '生活', icon: 'bank', color: '#be185d',
    description: '估算五险一金与个税后的到手工资。',
    keywords: ['工资', '个税', '五险一金', '到手'],
    kind: 'calc',
    fields: [
      { key: 'salary', label: '税前月薪', def: '15000', unit: '元' },
      { key: 'rate', label: '社保公积金比例', def: '15', unit: '%' },
      { key: 'threshold', label: '个税起征点', def: '5000', unit: '元' },
    ],
    compute: (v) => {
      const social = v.salary * v.rate / 100
      const taxable = Math.max(0, v.salary - social - v.threshold)
      let tax = 0
      const brackets = [[3000, 0.03, 0], [12000, 0.1, 210], [25000, 0.2, 1410], [35000, 0.25, 2660], [55000, 0.3, 4410], [80000, 0.35, 7160], [Infinity, 0.45, 15160]]
      for (const [cap, rr, qq] of brackets) if (taxable <= cap) { tax = Math.max(0, taxable * rr - qq); break }
      return {
        rows: [['社保公积金', f2(social)], ['应纳税所得额', f2(taxable)], ['个税', f2(tax)], ['到手工资', f2(v.salary - social - tax)]],
        chips: [`到手 ${f2(v.salary - social - tax)}`],
        notes: '按月度税率表粗略估算，未计入专项附加扣除，实际以税务为准。',
      }
    },
  },
  { id: 'hourly-wage', name: '时薪换算器', category: '生活', icon: 'coins', color: '#be185d', description: '年薪、月薪与时薪互相换算。', keywords: ['时薪', '年薪', '月薪', '工资'], kind: 'calc',
    fields: [{ key: 'amount', label: '薪资', def: '15000' }, { key: 'period', label: '周期', def: 'month', options: [{ value: 'year', label: '年薪' }, { value: 'month', label: '月薪' }, { value: 'day', label: '日薪' }] }, { key: 'hours', label: '每天工时', def: '8' }, { key: 'days', label: '每月工作天数', def: '21.75' }],
    compute: (v, raw) => {
      const year = raw.period === 'year' ? v.amount : raw.period === 'month' ? v.amount * 12 : v.amount * v.days * 12
      const month = year / 12
      const hourly = month / (v.hours * v.days)
      return { rows: [['年薪', f2(year)], ['月薪', f2(month)], ['日薪', f2(month / v.days)], ['时薪', f2(hourly)]], chips: [`时薪 ${f2(hourly)}`] }
    } },
  { id: 'tip-split', name: '小费与 AA 分账计算器', category: '生活', icon: 'coins', color: '#be185d', description: '按小费比例与人数计算人均应付。', keywords: ['小费', 'AA', '分账', '人均'], kind: 'calc',
    fields: [{ key: 'bill', label: '账单金额', def: '500' }, { key: 'tip', label: '小费比例', def: '10', unit: '%' }, { key: 'people', label: '人数', def: '4' }],
    compute: (v) => {
      const tip = v.bill * v.tip / 100, total = v.bill + tip
      return { rows: [['小费', f2(tip)], ['总额', f2(total)], ['人均', f2(v.people > 0 ? total / v.people : 0)]], chips: [`人均 ${f2(v.people > 0 ? total / v.people : 0)}`] }
    } },
  { id: 'gross-rate', name: '收益年化换算器', category: '生活', icon: 'chart', color: '#be185d', description: '把任意周期收益率换算为年化收益率。', keywords: ['年化', '收益率', '换算', '复利'], kind: 'calc',
    fields: [{ key: 'rate', label: '周期收益率', def: '2', unit: '%' }, { key: 'periods', label: '每年期数', def: '12' }],
    compute: (v) => {
      const annualSimple = v.rate * v.periods
      const annualCompound = (Math.pow(1 + v.rate / 100, v.periods) - 1) * 100
      return { rows: [['单利年化', pct(annualSimple / 100, 2)], ['复利年化', pct(annualCompound / 100, 2)]], chips: [`年化 ${pct(annualCompound / 100, 1)}`] }
    } },
  { id: 'cost-avg', name: '毛利率与加价率换算器(成本反推)', category: '生活', icon: 'chart', color: '#be185d', description: '由售价与毛利率反推成本。', keywords: ['成本', '毛利', '反推', '售价'], kind: 'calc',
    fields: [{ key: 'price', label: '售价', def: '100' }, { key: 'margin', label: '毛利率', def: '40', unit: '%' }],
    compute: (v) => { const cost = v.price * (1 - clamp(v.margin / 100, 0, 0.99)); return { rows: [['成本', f2(cost)], ['毛利', f2(v.price - cost)]], chips: [`成本 ${f2(cost)}`] } } },
  { id: 'lease-vs-buy', name: '租买对比器', category: '生活', icon: 'bank', color: '#be185d', description: '粗略对比租房与买房的年度成本。', keywords: ['租房', '买房', '对比', '成本'], kind: 'calc',
    fields: [{ key: 'price', label: '房价', def: '2000000' }, { key: 'rent', label: '月租', def: '6000' }, { key: 'rate', label: '房贷利率', def: '4.2', unit: '%' }, { key: 'down', label: '首付比例', def: '30', unit: '%' }],
    compute: (v) => {
      const loan = v.price * (1 - v.down / 100), interest = loan * v.rate / 100
      const rentYear = v.rent * 12
      return { rows: [['买房年利息(估算)', f2(interest)], ['租房年租金', f2(rentYear)], ['每年差额', f2(interest - rentYear)], ['哪种更低', interest < rentYear ? '买房利息更低' : '租房更低']], chips: [interest < rentYear ? '买房' : '租房'] }
    } },
  { id: 'salary-compare', name: '薪资方案对比器', category: '生活', icon: 'coins', color: '#be185d', description: '对比两份工作的年总收入与到手。', keywords: ['薪资', '对比', 'Offer', '收入'], kind: 'calc',
    fields: [{ key: 'a', label: '方案A 月薪', def: '15000' }, { key: 'am', label: '方案A 月薪数', def: '12' }, { key: 'b', label: '方案B 月薪', def: '13000' }, { key: 'bm', label: '方案B 月薪数', def: '14' }],
    compute: (v) => {
      const ya = v.a * v.am, yb = v.b * v.bm
      return { rows: [['方案A 年收入', f2(ya)], ['方案B 年收入', f2(yb)], ['差额', f2(Math.abs(ya - yb))], ['推荐', ya >= yb ? '方案A' : '方案B']], chips: [ya >= yb ? '方案A' : '方案B'] }
    } },
  { id: 'compound-freq', name: '复利频率对比器', category: '生活', icon: 'chart', color: '#be185d', description: '对比年/季/月/日复利的最终收益。', keywords: ['复利', '频率', '年化', '收益'], kind: 'calc',
    fields: [{ key: 'P', label: '本金', def: '100000' }, { key: 'rate', label: '年利率', def: '5', unit: '%' }, { key: 'years', label: '年数', def: '10' }],
    compute: (v) => {
      const R = v.rate / 100
      const yr = v.P * Math.pow(1 + R, v.years)
      const q = v.P * Math.pow(1 + R / 4, v.years * 4)
      const mo = v.P * Math.pow(1 + R / 12, v.years * 12)
      const day = v.P * Math.pow(1 + R / 365, v.years * 365)
      return { rows: [['年复利', f2(yr)], ['季复利', f2(q)], ['月复利', f2(mo)], ['日复利', f2(day)]], chips: [`月复利 ${f2(mo)}`] }
    } },
  { id: 'loan-afford', name: '购房承受能力计算器', category: '生活', icon: 'bank', color: '#be185d', description: '按月收入与首付估算可承受房价。', keywords: ['购房', '承受', '贷款', '房价'], kind: 'calc',
    fields: [{ key: 'income', label: '月收入', def: '20000' }, { key: 'ratio', label: '月供收入比上限', def: '40', unit: '%' }, { key: 'down', label: '首付比例', def: '30', unit: '%' }, { key: 'rate', label: '年利率', def: '4.2', unit: '%' }, { key: 'years', label: '年限', def: '30' }],
    compute: (v) => {
      const maxPay = v.income * v.ratio / 100, mr = v.rate / 100 / 12, n = Math.round(v.years * 12)
      const loan = mr > 0 ? maxPay * (Math.pow(1 + mr, n) - 1) / (mr * Math.pow(1 + mr, n)) : maxPay * n
      const price = loan / (1 - v.down / 100)
      return { rows: [['可承受月供', f2(maxPay)], ['可贷款额', f2(loan)], ['可承受房价', f2(price)], ['所需首付', f2(price * v.down / 100)]], chips: [`房价 ${f2(price)}`] }
    } },
  { id: 'roi-simple', name: '投资回报率计算器', category: '生活', icon: 'chart', color: '#be185d', description: '计算投资 ROI 与年化回报。', keywords: ['ROI', '回报率', '投资', '年化'], kind: 'calc',
    fields: [{ key: 'cost', label: '投入', def: '100000' }, { key: 'value', label: '当前价值', def: '120000' }, { key: 'years', label: '持有年数', def: '2' }],
    compute: (v) => {
      const roi = (v.value - v.cost) / v.cost
      const annual = v.years > 0 ? Math.pow(v.value / v.cost, 1 / v.years) - 1 : 0
      return { rows: [['总收益', f2(v.value - v.cost)], ['ROI', pct(roi, 2)], ['年化回报', pct(annual, 2)]], chips: [`ROI ${pct(roi, 1)}`] }
    } },
  { id: 'installment-real', name: '分期实际利率计算器', category: '生活', icon: 'bank', color: '#be185d', description: '由每期还款额反推实际月利率。', keywords: ['分期', '实际利率', '月供', '反推'], kind: 'calc',
    fields: [{ key: 'P', label: '借款本金', def: '10000' }, { key: 'pay', label: '每期还款', def: '900' }, { key: 'n', label: '期数', def: '12' }],
    compute: (v) => {
      let lo = 0, hi = 1
      if (v.pay * v.n <= v.P) return { rows: [['错误', '总还款需大于本金']], notes: '' }
      for (let i = 0; i < 200; i++) {
        const mid = (lo + hi) / 2
        const pv = v.pay * (Math.pow(1 + mid, v.n) - 1) / (mid * Math.pow(1 + mid, v.n))
        if (pv > v.P) lo = mid; else hi = mid
      }
      const mr = (lo + hi) / 2
      return { rows: [['实际月利率', pct(mr, 3)], ['实际年化(近似)', pct(mr * 12, 2)], ['总还款', f2(v.pay * v.n)]], chips: [`月息 ${pct(mr, 2)}`] }
    } },
  { id: 'property-tax', name: '房产税费总览', category: '生活', icon: 'bank', color: '#be185d', description: '汇总购房各项税费与总成本。', keywords: ['房产', '税费', '购房', '成本'], kind: 'calc',
    fields: [{ key: 'price', label: '房价', def: '2000000' }, { key: 'area', label: '面积', def: '100', unit: '㎡' }, { key: 'rate', label: '契税率', def: '1.5', unit: '%' }],
    compute: (v) => {
      const deed = v.price * v.rate / 100
      const other = v.price * 0.005
      return { rows: [['契税', f2(deed)], ['其他费用(估)', f2(other)], ['税费合计', f2(deed + other)], ['含税总成本', f2(v.price + deed + other)]], chips: [`税费 ${f2(deed + other)}`] }
    } },
  { id: 'discount-back', name: '折扣反推计算器', category: '生活', icon: 'coins', color: '#be185d', description: '由现价与折扣反推原价与节省金额。', keywords: ['折扣', '原价', '反推', '节省'], kind: 'calc',
    fields: [{ key: 'now', label: '现价', def: '85' }, { key: 'discount', label: '折扣(几折)', def: '8.5' }],
    compute: (v) => {
      const rate = v.discount > 0 && v.discount <= 10 ? v.discount / 10 : 1
      const origin = v.now / rate
      return { rows: [['原价', f2(origin)], ['现价', f2(v.now)], ['节省', f2(origin - v.now)], ['折扣', pct(1 - rate, 1) + ' off']], chips: [`原价 ${f2(origin)}`] }
    } },
  { id: 'salary-increase', name: '涨薪计算器', category: '生活', icon: 'coins', color: '#be185d', description: '计算涨薪幅度与新薪资。', keywords: ['涨薪', '加薪', '幅度', '工资'], kind: 'calc',
    fields: [{ key: 'old', label: '原月薪', def: '15000' }, { key: 'pct', label: '涨幅', def: '10', unit: '%' }],
    compute: (v) => { const add = v.old * v.pct / 100; return { rows: [['涨薪金额', f2(add)], ['新月薪', f2(v.old + add)], ['新年薪', f2((v.old + add) * 12)]], chips: [`新月薪 ${f2(v.old + add)}`] } } },
  { id: 'installment-plan', name: '分期还款计划表', category: '生活', icon: 'table', color: '#be185d', description: '生成等额本息每期还款明细。', keywords: ['分期', '还款计划', '明细', '月供'], kind: 'calc',
    fields: [{ key: 'P', label: '本金', def: '12000' }, { key: 'rate', label: '年利率', def: '6', unit: '%' }, { key: 'n', label: '期数', def: '12' }],
    compute: (v, raw) => {
      const mr = v.rate / 100 / 12, n = Math.round(v.n)
      if (n <= 0) return { rows: [['错误', '期数须大于 0']], notes: '' }
      const m = pmt(v.P, mr, n)
      const lines = ['期数\t还款\t本金\t利息\t余额']
      let bal = v.P
      for (let i = 1; i <= n && i <= 60; i++) { const int = bal * mr, prin = m - int; bal -= prin; lines.push(`${i}\t${f2(m)}\t${f2(prin)}\t${f2(int)}\t${f2(Math.max(0, bal))}`) }
      return { rows: [['每期还款', f2(m)], ['总还款', f2(m * n)], ['总利息', f2(m * n - v.P)]], text: lines.join('\n'), notes: '完整计划表可复制，最多显示 60 期。' }
    } },
]
