import {
  faCode, faFileCode, faLink, faClock, faTerminal, faFont,
  faKey, faLock, faHashtag, faPalette, faImage, faSignature,
  faFolderClosed, faChartSimple, faShieldHalved, faFingerprint,
  faGrip, faMagnifyingGlass, faMoon, faSun, faArrowLeft, faArrowRight,
  faCheck, faCopy, faRotate, faTrash, faUpload, faDownload,
  faCircleCheck, faCircleXmark, faCircleInfo, faTriangleExclamation,
  faHeart, faWrench, faStar, faBolt, faGear, faRightToBracket,
  faBars, faHouse, faClockRotateLeft, faChevronRight, faChevronLeft,
  faXmark, faKeyboard, faTurnDown, faPlus, faPenToSquare,
  faArrowRightArrowLeft, faArrowsUpDown, faWandMagicSparkles, faDatabase,
  faTableCells, faCalculator, faFileLines, faQuoteLeft, faListUl,
  faBuildingColumns, faRulerCombined, faCompress, faSitemap, faCodeCompare,
  faCalendarDays, faCoins, faFilter, faLayerGroup,
  type IconDefinition,
} from '@fortawesome/free-solid-svg-icons'

/**
 * 图标注册表：工具 meta 里只写字符串名，这里映射到具体 FontAwesome 图标。
 * 新增工具若需新图标，在此处加一行即可。
 */
const registry: Record<string, IconDefinition> = {
  code: faCode,
  braces: faFileCode,
  link: faLink,
  clock: faClock,
  terminal: faTerminal,
  font: faFont,
  key: faKey,
  lock: faLock,
  hashtag: faHashtag,
  palette: faPalette,
  image: faImage,
  signature: faSignature,
  folder: faFolderClosed,
  chart: faChartSimple,
  shield: faShieldHalved,
  fingerprint: faFingerprint,
  grip: faGrip,
  search: faMagnifyingGlass,
  moon: faMoon,
  sun: faSun,
  arrowLeft: faArrowLeft,
  arrowRight: faArrowRight,
  check: faCheck,
  copy: faCopy,
  rotate: faRotate,
  trash: faTrash,
  upload: faUpload,
  download: faDownload,
  success: faCircleCheck,
  error: faCircleXmark,
  info: faCircleInfo,
  warn: faTriangleExclamation,
  heart: faHeart,
  wrench: faWrench,
  star: faStar,
  bolt: faBolt,
  gear: faGear,
  enter: faRightToBracket,

  /* 导航与界面 */
  bars: faBars,
  home: faHouse,
  history: faClockRotateLeft,
  chevronRight: faChevronRight,
  chevronLeft: faChevronLeft,
  close: faXmark,
  command: faKeyboard,
  enterKey: faTurnDown,
  plus: faPlus,
  edit: faPenToSquare,

  /* 新增工具用 */
  diff: faCodeCompare,
  exchange: faArrowRightArrowLeft,
  arrowsUpDown: faArrowsUpDown,
  wand: faWandMagicSparkles,
  database: faDatabase,
  table: faTableCells,
  calculator: faCalculator,
  file: faFileLines,
  quote: faQuoteLeft,
  list: faListUl,
  bank: faBuildingColumns,
  ruler: faRulerCombined,
  compress: faCompress,
  sitemap: faSitemap,
  calendar: faCalendarDays,
  coins: faCoins,
  filter: faFilter,
  layers: faLayerGroup,
}

/** 按名称取图标，未注册时回退到扳手，避免渲染报错 */
export function icon(name: string): IconDefinition {
  return registry[name] ?? faWrench
}

/** 分类图标映射 */
export const categoryIcons: Record<string, string> = {
  文本: 'font',
  数学: 'calculator',
  编码: 'code',
  开发: 'terminal',
  图片: 'image',
  时间: 'clock',
  生活: 'heart',
  安全: 'shield',
}

/** 分类主题色 */
export const categoryColors: Record<string, string> = {
  文本: '#0ea5e9',
  数学: '#6366f1',
  编码: '#8b5cf6',
  开发: '#06b6d4',
  图片: '#f43f5e',
  时间: '#f59e0b',
  生活: '#ec4899',
  安全: '#10b981',
}
