import type { Channel, NewsItem } from '../types'
import { today } from './format'

const STORAGE_KEY = 'frontier-daily-bookmarks-v1'

const VALID_CHANNELS: Channel[] = ['ai', 'embodied', 'cv', 'smart_agri', 'agri_tech', 'opensource']

/** 校验一条记录是否满足 NewsItem 契约（导入与读取 localStorage 时共用）。 */
function isNewsItem(value: unknown): value is NewsItem {
  if (!value || typeof value !== 'object') return false
  const v = value as Record<string, unknown>
  return (
    typeof v.id === 'string' &&
    v.id.length > 0 &&
    typeof v.title_en === 'string' &&
    v.title_en.length > 0 &&
    typeof v.url === 'string' &&
    typeof v.summary_zh === 'string' &&
    typeof v.source === 'string' &&
    typeof v.channel === 'string' &&
    VALID_CHANNELS.includes(v.channel as Channel) &&
    Array.isArray(v.tags) &&
    v.tags.every((tag) => typeof tag === 'string') &&
    Array.isArray(v.highlights_zh) &&
    v.highlights_zh.every((h) => typeof h === 'string') &&
    typeof v.score === 'number' &&
    typeof v.published_at === 'string'
  )
}

/** 从 localStorage 读取收藏快照，损坏数据会被安全忽略。 */
export function loadBookmarks(): NewsItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(isNewsItem)
  } catch (error) {
    console.error('[bookmarks] 读取收藏失败:', error)
    return []
  }
}

/** 将完整收藏快照写入 localStorage。 */
export function saveBookmarks(items: NewsItem[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
  } catch (error) {
    console.error('[bookmarks] 保存收藏失败:', error)
  }
}

/** 判断某条资讯是否已收藏。 */
export function isBookmarked(items: NewsItem[], id: string): boolean {
  return items.some((item) => item.id === id)
}

/** 导出收藏为 JSON 文件：bookmarks-backup-YYYY-MM-DD.json。 */
export function exportBookmarks(items: NewsItem[]): void {
  const payload = {
    exported_at: new Date().toISOString(),
    count: items.length,
    items,
  }
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = `bookmarks-backup-${today()}.json`
  document.body.appendChild(anchor)
  anchor.click()
  document.body.removeChild(anchor)
  URL.revokeObjectURL(url)
}

export interface ImportResult {
  /** 成功新增（去重后）的条数。 */
  added: number
  /** 因 id 重复被跳过的条数。 */
  duplicates: number
  /** 格式校验失败的条数。 */
  invalid: number
  /** 合并后的完整收藏列表。 */
  merged: NewsItem[]
  /** 错误说明，供界面提示。 */
  errors: string[]
}

/**
 * 导入 JSON 备份：接受“数组”或“包含 items 数组的对象”，
 * 按 id 去重合并到当前收藏，并给出新增数量与格式错误校验结果。
 */
export function importBookmarks(jsonText: string, current: NewsItem[]): ImportResult {
  const errors: string[] = []
  let parsed: unknown
  try {
    parsed = JSON.parse(jsonText)
  } catch (error) {
    return {
      added: 0,
      duplicates: 0,
      invalid: 0,
      merged: current,
      errors: [`JSON 解析失败：${error instanceof Error ? error.message : String(error)}`],
    }
  }

  let rawItems: unknown[] | null = null
  if (Array.isArray(parsed)) {
    rawItems = parsed
  } else if (parsed && typeof parsed === 'object') {
    const maybeItems = (parsed as { items?: unknown }).items
    if (Array.isArray(maybeItems)) rawItems = maybeItems
  }

  if (!rawItems) {
    return {
      added: 0,
      duplicates: 0,
      invalid: 0,
      merged: current,
      errors: ['格式错误：应为条目数组，或包含 items 数组的对象。'],
    }
  }

  const merged = [...current]
  const seen = new Set(current.map((item) => item.id))
  let added = 0
  let duplicates = 0
  let invalid = 0

  rawItems.forEach((entry, index) => {
    if (!isNewsItem(entry)) {
      invalid += 1
      errors.push(`第 ${index + 1} 条格式不合法，已跳过。`)
      return
    }
    if (seen.has(entry.id)) {
      duplicates += 1
      return
    }
    seen.add(entry.id)
    merged.push(entry)
    added += 1
  })

  return { added, duplicates, invalid, merged, errors }
}
