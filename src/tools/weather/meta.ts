import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'weather',
  name: '天气查询',
  category: '生活',
  description: '按城市名或经纬度查询当前与未来天气；基于 Open-Meteo 公共接口，需联网且请遵守 CC BY 4.0 署名',
  keywords: ['天气', '天气预报', 'weather', '气温'],
  icon: 'sun',
  color: '#f59e0b',
  order: 911,
}
