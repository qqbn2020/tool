import type { ReactNode } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { icon } from '../lib/icons'
import styles from './ToolLayout.module.css'

interface ToolLayoutProps {
  title?: string
  description: string
  children: ReactNode
}

/** 所有工具页共用的描述引导 + 内容容器（标题由 ToolPage 统一展示，此处 title 仅保留接口兼容） */
export default function ToolLayout({ description, children }: ToolLayoutProps) {
  return (
    <div className={styles.wrap}>
      {description && (
        <div className={styles.description}>
          <FontAwesomeIcon icon={icon('info')} />
          <span>{description}</span>
        </div>
      )}
      <div className={styles.body}>{children}</div>
    </div>
  )
}
