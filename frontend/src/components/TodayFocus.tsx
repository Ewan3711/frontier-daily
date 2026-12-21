import type { DailyData, NewsItem } from '../types'
import { sortByScore } from '../utils/filter'
import DigestCard from './DigestCard'
import NewsCard from './NewsCard'

interface TodayFocusProps {
  data: DailyData
  bookmarkedIds: Set<string>
  onToggleBookmark: (item: NewsItem) => void
  onTagClick: (tag: string) => void
}

export default function TodayFocus({
  data,
  bookmarkedIds,
  onToggleBookmark,
  onTagClick,
}: TodayFocusProps) {
  const ranked = sortByScore(data.items)
  const headline = ranked[0]
  const express = ranked.slice(1, 7)

  if (!headline) return null

  return (
    <section aria-labelledby="focus-heading">
      <h2 id="focus-heading" className="section-title mb-4">
        今日聚焦
      </h2>
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="flex flex-col gap-5 lg:col-span-2">
          <DigestCard
            summary={data.digest_summary}
            date={data.date}
            generatedAt={data.generated_at}
          />
          <div>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-widest text-muted dark:text-slate-400">
              今日最高分头条
            </h3>
            <NewsCard
              item={headline}
              variant="headline"
              bookmarked={bookmarkedIds.has(headline.id)}
              onToggleBookmark={onToggleBookmark}
              onTagClick={onTagClick}
            />
          </div>
        </div>

        <aside className="card p-4 lg:col-span-1">
          <h3 className="mb-2 flex items-center justify-between text-base font-bold text-ink dark:text-slate-100">
            高权重速递
            <span className="text-xs font-normal text-muted dark:text-slate-400">按 score 降序</span>
          </h3>
          <ul>
            {express.map((item) => (
              <NewsCard
                key={item.id}
                item={item}
                variant="compact"
                bookmarked={bookmarkedIds.has(item.id)}
                onToggleBookmark={onToggleBookmark}
                onTagClick={onTagClick}
              />
            ))}
          </ul>
        </aside>
      </div>
    </section>
  )
}
