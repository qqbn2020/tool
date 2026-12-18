import type { ReactNode } from 'react'
import styles from './ToolLayout.module.css'

interface ToolLayoutProps {
  title: string
  description: string
  children: ReactNode
}

/** 所有工具页共用的标题 + 说明 + 内容容器 */
export default function ToolLayout({ title, description, children }: ToolLayoutProps) {
  return (
    <div className={styles.wrap}>
      <header className={styles.header}>
        <h1 className={styles.title}>{title}</h1>
        <p className={styles.description}>{description}</p>
      </header>
      <div className={styles.body}>{children}</div>
    </div>
  )
}
