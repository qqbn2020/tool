import type { PDFDocument, PDFFont } from 'pdf-lib'

/** 站点自带的中文字体（Noto Sans SC 子集，约 2.3MB），用于 PDF 中文水印 / 页码 */
export const cjkFontUrl = () => new URL(`${import.meta.env.BASE_URL}fonts/toolhub-sans.ttf`, document.baseURI).href

/**
 * 把中文字体嵌进 PDF。
 * pdf-lib 嵌入自定义字体必须先注册 fontkit，否则会直接抛错。
 */
export async function embedCjkFont(doc: PDFDocument): Promise<PDFFont> {
  const fontkit = (await import('@pdf-lib/fontkit')).default
  doc.registerFontkit(fontkit)
  const bytes = new Uint8Array(await (await fetch(cjkFontUrl())).arrayBuffer())
  return doc.embedFont(bytes, { subset: true })
}
