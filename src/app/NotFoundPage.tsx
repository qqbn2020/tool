import { Link } from 'react-router-dom'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { icon } from '../shared/lib/icons'
import styles from './NotFoundPage.module.css'

export default function NotFoundPage() {
  return (
    <div className={styles.wrap}>
      <div className={styles.illustration}>
        <span className={styles.code}>404</span>
        <span className={styles.icon}>
          <FontAwesomeIcon icon={icon('search')} />
        </span>
      </div>
      <h2 className={styles.title}>页面走丢了</h2>
      <p className={styles.text}>这个页面或工具不存在，可能已被移除或链接有误</p>
      <Link to="/" className={styles.link}>
        <FontAwesomeIcon icon={icon('arrowLeft')} />
        返回首页
      </Link>
    </div>
  )
}
