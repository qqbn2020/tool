/** pdfjs-dist 统一入口：worker 走本地打包文件，不依赖 CDN；文档与页面渲染的常用封装。 */
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

type PdfjsModule = typeof import('pdfjs-dist')

let lib: PdfjsModule | null = null

export async function pdfjs(): Promise<PdfjsModule> {
  if (!lib) {
    const mod: any = await import('pdfjs-dist')
    mod.GlobalWorkerOptions.workerSrc = workerUrl
    lib = mod as PdfjsModule
  }
  return lib
}

export interface LoadedPdf {
  doc: any
  pageCount: number
}

export async function openPdf(bytes: ArrayBuffer | Uint8Array): Promise<LoadedPdf> {
  const { getDocument } = await pdfjs()
  const data = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes)
  const doc = await getDocument({ data }).promise
  return { doc, pageCount: doc.numPages }
}

/** 把某一页渲染到画布，scale 越大越清晰 */
export async function renderPage(doc: any, pageNumber: number, scale: number): Promise<HTMLCanvasElement> {
  const page = await doc.getPage(pageNumber)
  const viewport = page.getViewport({ scale })
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(viewport.width))
  canvas.height = Math.max(1, Math.round(viewport.height))
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('当前浏览器不支持 Canvas')
  await page.render({ canvasContext: ctx, viewport, canvas }).promise
  return canvas
}

/** 读取整页纯文本 */
export async function pageText(doc: any, pageNumber: number): Promise<string> {
  const page = await doc.getPage(pageNumber)
  const content = await page.getTextContent()
  const items = content.items as { str: string; hasEOL?: boolean }[]
  return items.map((i) => i.str + (i.hasEOL ? '\n' : '')).join('').replace(/[ \t]+\n/g, '\n').trim()
}
