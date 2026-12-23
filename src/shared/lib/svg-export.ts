/** SVG 导出：下载 .svg 文件或转成高分辨率 PNG */

const ENTITIES: Record<string, string> = {
  '<': '&lt;',
  '>': '&gt;',
  '&': '&amp;',
  '"': '&quot;',
  "'": '&#39;',
}

/** 转义 SVG 文本里的特殊字符 */
export const escapeXml = (text: string) => text.replace(/[<>&"']/g, (char) => ENTITIES[char] ?? char)

export function downloadBlob(blob: Blob, filename: string) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = filename
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 4000)
}

export function downloadSvgFile(svg: string, filename = 'chart.svg') {
  downloadBlob(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }), filename)
}

/** 把 SVG 光栅化成 PNG；scale 为分辨率倍数 */
export function downloadSvgPng(svg: string, filename = 'chart.png', scale = 2, background = '#ffffff') {
  const image = new Image()
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }))
  image.onload = () => {
    const width = image.width || 1200
    const height = image.height || 800
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(width * scale)
    canvas.height = Math.round(height * scale)
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    if (background) {
      ctx.fillStyle = background
      ctx.fillRect(0, 0, canvas.width, canvas.height)
    }
    ctx.scale(scale, scale)
    ctx.drawImage(image, 0, 0, width, height)
    canvas.toBlob((png) => {
      if (png) downloadBlob(png, filename)
    }, 'image/png')
    URL.revokeObjectURL(url)
  }
  image.src = url
}
