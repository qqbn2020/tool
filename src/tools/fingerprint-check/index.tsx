import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = []

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => `网站可读取的浏览器特征（指纹来源）:\n\n1. User-Agent\n2. 屏幕分辨率与色深\n3. 时区\n4. 语言\n5. 字体列表\n6. Canvas 渲染指纹\n7. WebGL 渲染器信息\n8. AudioContext 指纹\n9. 硬件并发数 / 内存\n10. 插件列表\n\n减少暴露: 使用隐私浏览器、禁用第三方 Cookie、统一字体环境。`

export default function Tool() {
  return <TextTool description='列出网站可能读取的浏览器指纹项。' fields={fields} transform={transform} />
}
