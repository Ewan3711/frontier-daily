import type { NewsItem } from '../types'

/**
 * 关键词搜索：同时匹配 title_en / summary_zh / source / tags，不区分大小写。
 * 多个空格分隔的词按“全部命中”处理（AND 语义）。
 */
export function searchItems(items: NewsItem[], query: string): NewsItem[] {
  const keywords = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  if (keywords.length === 0) return items

  return items.filter((item) => {
    const haystack = [item.title_en, item.summary_zh, item.source, ...item.tags]
      .join(' ')
      .toLowerCase()
    return keywords.every((keyword) => haystack.includes(keyword))
  })
}
