import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'dice-roll',
  name: '骰子概率模拟',
  category: '生活',
  description: '解析 2d6+3 这类骰子表达式，算出和的概率分布与累计概率，并可模拟掷骰',
  keywords: ['骰子', 'dnd', '概率', 'trpg', 'dice'],
  icon: 'coins',
  color: '#c2410c',
  order: 259,
}
