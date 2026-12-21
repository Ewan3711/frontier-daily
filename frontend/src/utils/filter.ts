import type { Channel, ChannelFilter, NewsItem } from '../types'

/** 按频道筛选；'all' 返回全部条目。 */
export function filterByChannel(items: NewsItem[], channel: ChannelFilter): NewsItem[] {
  if (channel === 'all') return items
  return items.filter((item) => item.channel === channel)
}

/** 按标签筛选（精确匹配，不区分大小写）。 */
export function filterByTag(items: NewsItem[], tag: string): NewsItem[] {
  const normalized = tag.trim().toLowerCase()
  if (!normalized) return items
  return items.filter((item) => item.tags.some((t) => t.toLowerCase() === normalized))
}

/** 按推荐权重降序排序，返回新数组（不改原数组）。 */
export function sortByScore(items: NewsItem[]): NewsItem[] {
  return [...items].sort((a, b) => b.score - a.score)
}

/** 取某频道高权重条目（已按 score 降序）。 */
export function getChannelItems(items: NewsItem[], channel: Channel): NewsItem[] {
  return sortByScore(items.filter((item) => item.channel === channel))
}

/** 收集全部标签及出现次数，按出现频次降序、频次相同按名称排序。 */
export function collectTags(items: NewsItem[]): { tag: string; count: number }[] {
  const counts = new Map<string, number>()
  for (const item of items) {
    for (const tag of item.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1)
  }
  return [...counts.entries()]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag))
}
