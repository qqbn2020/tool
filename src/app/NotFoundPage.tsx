import { Link } from 'react-router-dom'
import styles from './NotFoundPage.module.css'

export default function NotFoundPage() {
  return (
    <div className={styles.wrap}>
      <div className={styles.code}>404</div>
      <p className={styles.text}>这个页面或工具不存在</p>
      <Link to="/" className={styles.link}>
        返回首页
      </Link>
    </div>
  )
}
