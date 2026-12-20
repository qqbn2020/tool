import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = []

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => `浏览器上报信息（本工具需浏览器环境）：\n\n请在页面运行时查看。若你在编辑器中预览，UA 信息不可用。\n\n可获取项:\n- navigator.userAgent\n- navigator.language\n- screen 分辨率\n- Intl 时区\n- 设备像素比\n- 是否支持触摸\n\n注: 本工具为静态说明，实际检测请在浏览器打开。`

export default function Tool() {
  return <TextTool description='查看浏览器上报的 UA、语言、时区等信息。' fields={fields} transform={transform} notes='此为离线说明版，静态构建下无法读取真实浏览器信息。' />
}
