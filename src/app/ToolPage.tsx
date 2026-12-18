import { Suspense } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getTool } from '../tools/registry'
import NotFoundPage from './NotFoundPage'
import styles from './ToolPage.module.css'

export default function ToolPage() {
  const { id } = useParams()
  const tool = id ? getTool(id) : undefined

  if (!tool) return <NotFoundPage />

  const ToolComponent = tool.component

  return (
    <div className={styles.page}>
      <Link to="/" className={styles.back}>
        ← 返回工具列表
      </Link>
      <Suspense fallback={<div className={styles.loading}>加载工具中…</div>}>
        <ToolComponent />
      </Suspense>
    </div>
  )
}
