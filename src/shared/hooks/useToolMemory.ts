import { useSyncExternalStore } from 'react'

const RECENT_KEY = 'toolhub-recent'
const FAVORITE_KEY = 'toolhub-favorites'
const MAX_RECENT = 8

export interface ToolMemory {
  recent: string[]
  favorites: string[]
}

function readList(key: string): string[] {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter((item): item is string => typeof item === 'string')
  } catch {
    return []
  }
}

function writeList(key: string, list: string[]) {
  try {
    localStorage.setItem(key, JSON.stringify(list))
  } catch {
    /* 隐私模式下写入失败可忽略 */
  }
}

let state: ToolMemory = {
  recent: readList(RECENT_KEY),
  favorites: readList(FAVORITE_KEY),
}

const listeners = new Set<() => void>()

function commit(next: ToolMemory) {
  state = next
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function getSnapshot() {
  return state
}

/** 记录工具访问，用于首页「最近使用」 */
export function recordVisit(id: string) {
  const recent = [id, ...state.recent.filter((item) => item !== id)].slice(0, MAX_RECENT)
  writeList(RECENT_KEY, recent)
  commit({ ...state, recent })
}

/** 收藏 / 取消收藏 */
export function toggleFavorite(id: string) {
  const favorites = state.favorites.includes(id)
    ? state.favorites.filter((item) => item !== id)
    : [id, ...state.favorites]
  writeList(FAVORITE_KEY, favorites)
  commit({ ...state, favorites })
}

export function clearRecent() {
  writeList(RECENT_KEY, [])
  commit({ ...state, recent: [] })
}

/** 订阅收藏与最近使用（跨组件自动同步） */
export function useToolMemory(): ToolMemory {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
}
